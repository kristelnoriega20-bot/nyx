/**
 * Traducir al inglés lo que se escribe en el panel.
 *
 * Quien administra el sitio escribe en español y nada más. El inglés se
 * rellena solo al guardar, así que no hay que teclear cada texto dos veces ni
 * acordarse de volver para traducirlo.
 *
 * TRES REGLAS QUE NO SE NEGOCIAN
 *
 * 1. GUARDAR NUNCA FALLA POR ESTO. Si no hay clave, si DeepL está caído o si
 *    tarda demasiado, se devuelve null y quien llama guarda el español igual.
 *    Perder un texto recién escrito porque un servicio de fuera no contestó
 *    sería mucho peor que quedarse sin la traducción: la web ya cae al español
 *    cuando el inglés está vacío (ver enIdioma en lib/consultas.ts).
 *
 * 2. UNA SOLA LLAMADA POR GUARDADO. DeepL acepta varios textos en la misma
 *    petición, así que una categoría con nombre y descripción gasta una
 *    petición y no dos.
 *
 * 3. SE RESPETA EL ORDEN. La respuesta vuelve en el mismo orden en que se
 *    mandó, y aquí se cuenta con ello para devolver una lista que encaja
 *    posición a posición con la de entrada.
 */

/**
 * El plan gratuito y el de pago viven en dominios distintos y la clave dice
 * cuál es: las gratuitas terminan en `:fx`. Mandar una clave gratuita al
 * dominio de pago devuelve 403, que es el tipo de fallo que parece un permiso
 * mal puesto y es solo la dirección equivocada.
 */
function extremo(clave: string): string {
  return clave.endsWith(':fx')
    ? 'https://api-free.deepl.com/v2/translate'
    : 'https://api.deepl.com/v2/translate'
}

/** Si tarda más que esto, se guarda sin traducir y se sigue. */
const ESPERA_MAXIMA = 8000

/**
 * Traduce varios textos de español a inglés.
 *
 * Devuelve una lista del MISMO LARGO que la de entrada. Cada posición trae su
 * traducción, o null si ese texto estaba vacío o si no se pudo traducir nada.
 * Quien llama decide qué hacer con los null: lo normal es dejar el inglés como
 * estaba en vez de borrarlo.
 */
export async function traducirAIngles(
  textos: (string | null | undefined)[]
): Promise<(string | null)[]> {
  const vacio = textos.map(() => null)

  const clave = process.env.DEEPL_API_KEY?.trim()
  if (!clave) return vacio

  // Las posiciones que de verdad hay que mandar. Un texto vacío no se traduce
  // —DeepL cobraría por nada y devolvería vacío— pero su hueco se conserva
  // para poder reconstruir la lista al final.
  const aMandar: { posicion: number; texto: string }[] = []
  textos.forEach((t, posicion) => {
    const limpio = (t ?? '').trim()
    if (limpio) aMandar.push({ posicion, texto: limpio })
  })

  if (aMandar.length === 0) return vacio

  try {
    const cuerpo = new URLSearchParams()
    cuerpo.set('source_lang', 'ES')
    cuerpo.set('target_lang', 'EN-US')
    for (const { texto } of aMandar) cuerpo.append('text', texto)

    const respuesta = await fetch(extremo(clave), {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${clave}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: cuerpo,
      signal: AbortSignal.timeout(ESPERA_MAXIMA),
      // Una traducción no se cachea: cada guardado manda un texto distinto.
      cache: 'no-store',
    })

    if (!respuesta.ok) {
      console.error('[nyx] DeepL respondió', respuesta.status, await respuesta.text())
      return vacio
    }

    const datos = (await respuesta.json()) as {
      translations?: { text?: string }[]
    }

    const traducciones = datos.translations ?? []

    // Si vuelven menos de las que se mandaron, algo no cuadra y es mejor no
    // adivinar a qué texto corresponde cada una: se descarta todo.
    if (traducciones.length !== aMandar.length) {
      console.error('[nyx] DeepL devolvió otra cantidad de textos', {
        enviados: aMandar.length,
        recibidos: traducciones.length,
      })
      return vacio
    }

    const resultado: (string | null)[] = [...vacio]
    aMandar.forEach(({ posicion }, i) => {
      const traducido = traducciones[i]?.text?.trim()
      if (traducido) resultado[posicion] = traducido
    })

    return resultado
  } catch (error) {
    console.error('[nyx] no se pudo traducir', error)
    return vacio
  }
}
