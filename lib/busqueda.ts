/**
 * COMPARAR LO QUE SE ESCRIBE EN LA LUPA CON LO QUE HAY EN LA BASE.
 *
 * Quien busca escribe lo que ve y como le sale: «t shirts» cuando la categoría
 * se llama «T-shirts», «tshirts» del tirón, «hoodies» cuando en el panel está
 * escrito «Hooded sweatshirts», «gorras» en español aunque la web esté en
 * inglés, o «cap» en singular cuando la categoría es «Caps».
 *
 * Comparar esas cadenas tal cual falla en casi todos esos casos, y falla en
 * silencio: la web contesta «no encontramos nada» y quien pregunta se queda
 * convencido de que NYX no hace camisetas ni sudaderas. El guion de «T-shirts»
 * y la diferencia entre «hoodies» y «Hooded sweatshirts» no son detalles de
 * escritura: son la diferencia entre vender y no vender.
 *
 * Aquí hay tres capas, de la más barata a la más lista:
 *
 *   1. NORMALIZAR. Fuera mayúsculas, tildes y signos.
 *   2. PALABRA A PALABRA. «hoodie» y «hooded» son la misma cosa para quien
 *      busca, y comparten las cuatro primeras letras.
 *   3. SINÓNIMOS. «gorra» y «cap» no se parecen en nada escritas; es una lista
 *      corta, escrita a mano, con las palabras del negocio de NYX.
 */

/**
 * Deja un texto en lo que de verdad importa para compararlo: sin mayúsculas,
 * sin tildes y con cualquier signo —guiones, puntos, comas, el símbolo &—
 * convertido en un espacio.
 *
 *   'T-shirts'            → 't shirts'
 *   'Tumblers & bottles'  → 'tumblers bottles'
 *   'Sublimación'         → 'sublimacion'
 */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    // Los acentos salen aparte al descomponer: se tiran.
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Las palabras de un texto, ya normalizadas. */
function palabras(texto: string | null | undefined): string[] {
  const limpio = normalizar(texto)
  return limpio ? limpio.split(' ') : []
}

/**
 * Todas las formas de pegar palabras ENTERAS Y SEGUIDAS de un texto.
 *
 *   'Hooded sweatshirts' → 'hooded', 'hoodedsweatshirts', 'sweatshirts'
 *   'T-shirts'           → 't', 'tshirts', 'shirts'
 *
 * Son nombres de tres o cuatro palabras, así que esto es una lista corta.
 */
function pegados(texto: string): Set<string> {
  const trozos = palabras(texto)
  const salida = new Set<string>()
  for (let i = 0; i < trozos.length; i++) {
    let junto = ''
    for (let j = i; j < trozos.length; j++) {
      junto += trozos[j]
      salida.add(junto)
    }
  }
  return salida
}

/**
 * LO QUE SE LLAMA IGUAL AUNQUE NO SE ESCRIBA IGUAL.
 *
 * Cada fila es un grupo: cualquier palabra del grupo encuentra a las demás.
 * Están los dos idiomas a propósito. La web está en inglés porque NYX vende en
 * Estados Unidos, pero mucha de su clientela piensa en español y escribe
 * «gorras» en la lupa; si eso no encuentra «Caps», esa persona se va.
 *
 * ES UNA LISTA CORTA Y ESCRITA A MANO, no un diccionario. Solo lleva las
 * palabras con las que NYX nombra lo que hace. Una lista larga empieza a
 * encontrar cosas que nadie pidió, que se nota más que no encontrar nada.
 *
 * Los plurales normales —«caps» para «cap»— NO hacen falta aquí: de eso se
 * encarga la comparación por principio de palabra de más abajo.
 */
const GRUPOS: string[][] = [
  // La categoría se llama «Hooded sweatshirts». Nadie escribe eso.
  ['hoodie', 'hooded', 'sweatshirt', 'sudadera', 'buzo', 'chaqueta'],
  ['t shirt', 'tshirt', 'tee', 'camiseta', 'camisa', 'playera', 'polo'],
  ['cap', 'gorra', 'hat', 'sombrero'],
  ['mug', 'taza', 'jarro'],
  ['tumbler', 'bottle', 'termo', 'vaso', 'botella', 'cilindro'],
  ['blanket', 'cobija', 'manta', 'frazada'],
  ['keychain', 'llavero'],
  ['pillow', 'cojin', 'almohada'],
  ['sign', 'letrero', 'rotulo', 'cartel'],
  ['wristband', 'manilla', 'pulsera', 'brazalete'],
  ['notebook', 'libreta', 'cuaderno', 'agenda'],
  ['corporate', 'empresa', 'corporativo', 'oficina', 'company'],
  ['gift', 'regalo', 'obsequio'],
  ['christmas', 'navidad', 'navideno'],
  // Las técnicas, que también se escriben en la lupa.
  ['embroidery', 'embroidered', 'bordado'],
  ['sublimation', 'sublimated', 'sublimacion', 'sublimado'],
  ['engraving', 'engraved', 'laser', 'grabado'],
  ['printing', 'printed', 'impresion', 'impreso', 'estampado'],
  ['vinyl', 'vinilo'],
]

/**
 * Los sinónimos de una palabra, ella incluida.
 *
 * Mira también por principio de palabra para que el plural entre solo:
 * «hoodies» encuentra el grupo de «hoodie» sin tener que escribir los dos.
 */
function sinonimosDe(palabra: string): string[] {
  const grupo = GRUPOS.find((g) =>
    g.some(
      (termino) =>
        mismaPalabra(palabra, termino) ||
        // Un término puede ser de dos palabras —«t shirt»—, y entonces vale
        // con que la escrita sea una de ellas.
        palabras(termino).some((trozo) => mismaPalabra(palabra, trozo))
    )
  )
  return grupo ? grupo : [palabra]
}

/**
 * Quita el plural, que es la diferencia que más veces separa lo que se escribe
 * de lo que está escrito en el panel: «caps» y «cap», «gorras» y «gorra».
 *
 * No es un analizador de idioma, son dos reglas: fuera la «es» final y, si no,
 * fuera la «s». Los topes de longitud evitan dejar muñones —«vaso» no se
 * convierte en «vas»— que emparejarían palabras que no tienen nada que ver.
 */
function raiz(palabra: string): string {
  if (palabra.length > 4 && palabra.endsWith('es')) return palabra.slice(0, -2)
  if (palabra.length > 3 && palabra.endsWith('s')) return palabra.slice(0, -1)
  return palabra
}

/**
 * Si dos palabras sueltas son la misma para quien busca.
 *
 * Primero se les quita el plural: «caps» y «cap» quedan en «cap» y son
 * iguales. Si aun así no coinciden, vale que una sea el principio de la otra
 * con AL MENOS CUATRO LETRAS: «hoodi(es)» y «hoodie», «bottl(es)» y «bottle».
 *
 * Las cuatro letras son el freno. Con dos, «ca» emparejaría «caps» con
 * «cards» y con «cajas», y la lupa empezaría a contestar cualquier cosa, que
 * se nota más que no contestar nada.
 */
function mismaPalabra(a: string, b: string): boolean {
  const ra = raiz(a)
  const rb = raiz(b)
  if (ra === rb) return true
  const [corta, larga] = ra.length <= rb.length ? [ra, rb] : [rb, ra]
  return corta.length >= 4 && larga.startsWith(corta)
}

/**
 * Si lo escrito y un nombre son «lo mismo» para una persona.
 *
 * Tres intentos, de menos a más listo:
 *
 *   · La cadena entera dentro de la otra, en los dos sentidos: «cap» encuentra
 *     «Caps» y «caps» encuentra «Cap».
 *   · Lo mismo sin espacios, para que «tshirts» encuentre «T-shirts».
 *   · Palabra a palabra. CADA palabra de lo escrito tiene que encontrar su
 *     pareja en el nombre —ella misma, su principio o un sinónimo—, que es lo
 *     que hace que «hoodies» encuentre «Hooded sweatshirts» y «gorras»
 *     encuentre «Caps», y a la vez que «t shirts» NO encuentre las sudaderas.
 *
 * PIDE DOS LETRAS como mínimo. Con una, cualquier cosa contiene a cualquier
 * cosa y buscar «a» filtraría por la primera categoría de la lista.
 */
export function seParecen(
  consulta: string | null | undefined,
  nombre: string | null | undefined
): boolean {
  const q = normalizar(consulta)
  const n = normalizar(nombre)
  if (q.length < 2 || n.length === 0) return false

  if (n.includes(q) || q.includes(n)) return true

  // PEGANDO LAS PALABRAS, PERO SIN ROMPERLAS.
  //
  // Esto es lo que hace que «tshirts» encuentre «T-shirts». La tentación es
  // quitar los espacios de los dos lados y mirar si uno contiene al otro, y
  // eso estaba mal de una forma que no se ve a simple vista: «tshirts» está
  // dentro de «sweatshirts» —swea-TSHIRTS—, así que quien buscaba «t shirts»
  // aterrizaba en las sudaderas, que además no tienen productos. Era
  // exactamente lo que NYX veía.
  //
  // Por eso se pegan solo palabras enteras y seguidas: de «hooded
  // sweatshirts» salen «hooded», «sweatshirts» y «hoodedsweatshirts», y
  // «tshirts» no es ninguna.
  const qPegado = q.replace(/ /g, '')
  const nPegado = n.replace(/ /g, '')
  if (pegados(n).has(qPegado) || pegados(q).has(nPegado)) return true

  const delNombre = palabras(n)
  // Las palabras de una letra —la «t» de «t shirts»— ya las ha mirado el paso
  // de arriba pegando la cadena; aquí solo estorbarían, porque «t» no se
  // parece a nada y tumbaría la comparación entera.
  const buscadas = palabras(q).filter((p) => p.length >= 2)
  if (buscadas.length === 0) return false

  return buscadas.every((p) =>
    sinonimosDe(p).some((s) =>
      // Un sinónimo puede ser de dos palabras —«t shirt»—, así que se compara
      // cada trozo contra cada palabra del nombre.
      palabras(s).some((trozo) => delNombre.some((otra) => mismaPalabra(trozo, otra)))
    )
  )
}

/** Cuántos patrones se mandan a la base como mucho. */
const TOPE_PATRONES = 10

/**
 * TODOS LOS PATRONES CON LOS QUE MERECE LA PENA PREGUNTAR A LA BASE.
 *
 * El primero es lo que se escribió. Detrás van las variantes, porque un
 * producto puede llamarse «Hooded sweatshirt with logo» y la persona haber
 * escrito «hoodies»: sin esto, el `ilike` de «%hoodies%» no lo encuentra
 * jamás.
 *
 *   'hoodies'   → ['%hoodies%', '%hoodie%', '%hooded%', '%sweatshirt%', …]
 *   't shirts'  → ['%t%shirts%', '%tshirts%', '%tshirt%', '%tee%', …]
 *
 * Se corta en diez: cada patrón se pregunta contra cuatro columnas, y una
 * consulta con cien condiciones encima tarda más de lo que vale encontrar un
 * sinónimo del sinónimo.
 */
export function patronesIlike(consulta: string | null | undefined): string[] {
  const trozos = palabras(consulta)
  if (trozos.length === 0) return []

  const patrones = new Set<string>()
  patrones.add(`%${trozos.join('%')}%`)
  // Pegado, por si en la base está escrito junto: «tshirts» para «t shirts».
  if (trozos.length > 1) patrones.add(`%${trozos.join('')}%`)

  for (const palabra of trozos) {
    if (palabra.length < 3) continue
    for (const sinonimo of sinonimosDe(palabra)) {
      if (patrones.size >= TOPE_PATRONES) break
      patrones.add(`%${palabras(sinonimo).join('%')}%`)
    }
  }

  return [...patrones].slice(0, TOPE_PATRONES)
}
