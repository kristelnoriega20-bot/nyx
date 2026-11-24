/**
 * Comprobaciones del remiendo que arregla los textos sin traducir.
 *
 *     npm run verificar:idiomas
 *
 * POR QUÉ EXISTE
 *
 * Hay textos guardados en el idioma que no toca, y se ven en la web. En la
 * inglesa salían cinco técnicas con el nombre en español —«Vinilo», los tres
 * de llaveros 3D— y una con un nombre viejo, «Nails». La web los corrige al
 * leerlos, contra una lista escrita a mano.
 *
 * Una lista a mano tiene dos formas de salir mal, y las dos son silenciosas:
 *
 *   - QUE SE QUEDE CORTA. Se añade una técnica nueva al panel y nadie se
 *     acuerda de esta lista, así que esa sale en inglés dentro de la web
 *     española y nadie lo nota hasta que lo ve un cliente.
 *   - QUE SE PASE. Una entrada mal escrita reescribe un texto que ya estaba
 *     bien, y entonces lo que NYX escribió en el panel no se ve nunca. Eso es
 *     peor que no traducir: es pisar su trabajo sin avisar.
 */

import {
  AL_ESPANOL,
  AL_INGLES,
  CATEGORIAS,
  TECNICAS,
  TECNICAS_AL_INGLES,
  TECNICAS_RENOMBRADAS,
  PRODUCTOS,
} from '../lib/traduccion-inicial.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

/** Lo que la web enseñaría con ese texto guardado. */
const enIngles = (guardado: string) => AL_INGLES[guardado] ?? guardado
const enEspanol = (guardado: string) => AL_ESPANOL[guardado] ?? guardado

// ---------------------------------------------------------------------------
console.log('\nLo que NYX vio mal en la web inglesa')
// ---------------------------------------------------------------------------

comprobar('«Vinilo» se enseña como «Vinyl»', enIngles('Vinilo') === 'Vinyl', enIngles('Vinilo'))
comprobar(
  '«Llaveros 3D porta teléfono» pasa a inglés',
  enIngles('Llaveros 3D porta teléfono') === '3D phone-stand keychains'
)
comprobar(
  '«Llaveros 3D con redes sociales» pasa a inglés',
  enIngles('Llaveros 3D con redes sociales') === '3D social media keychains'
)
comprobar(
  '«Llaveros 3D empresariales» pasa a inglés',
  enIngles('Llaveros 3D empresariales') === '3D corporate keychains'
)
comprobar(
  '«Nails» vuelve a ser el nombre que NYX le puso',
  enIngles('Nails') === '3D Nail Display Holder',
  enIngles('Nails')
)

// ---------------------------------------------------------------------------
console.log('\nTodas las técnicas de la web tienen español')
// ---------------------------------------------------------------------------

{
  // Las dieciséis que el sitio publicado enseña hoy, copiadas de la web.
  const EN_LA_WEB = [
    'DTF printing',
    '3D nail displays',
    '3D social media signs',
    'Sublimation',
    'Bottle opener with logo',
    'Laser-engraved opener magnets',
    'Vinilo',
    'Sublimated wine tumblers',
    'Embroidery',
    'Llaveros 3D porta teléfono',
    'Llaveros 3D con redes sociales',
    'Llaveros 3D empresariales',
    '3D clickers',
    '3D keychains',
    '3D accessories',
    'Nails',
  ]

  for (const nombre of EN_LA_WEB) {
    // O tiene español propio, o ya estaba escrito en español.
    const español = enEspanol(enIngles(nombre))
    const yaEstaba = Object.keys(TECNICAS_AL_INGLES).includes(nombre)
    comprobar(
      `«${nombre}» se lee en español`,
      yaEstaba || español !== enIngles(nombre),
      español
    )
  }
}

// ---------------------------------------------------------------------------
console.log('\nLas categorías y los productos')
// ---------------------------------------------------------------------------

comprobar('«Hooded sweatshirts» → «Sudaderas con capucha»',
  enEspanol('Hooded sweatshirts') === 'Sudaderas con capucha')
comprobar('«T-shirts» → «Camisetas»', enEspanol('T-shirts') === 'Camisetas')
comprobar('«Mugs» → «Tazas»', enEspanol('Mugs') === 'Tazas')
comprobar('«Caps» → «Gorras»', enEspanol('Caps') === 'Gorras')
comprobar('«Embroidered cap» → «Gorra bordada»',
  enEspanol('Embroidered cap') === 'Gorra bordada')
comprobar('«Pixel bottle 500 ml» → «Botella Pixel 500 ml»',
  enEspanol('Pixel bottle 500 ml') === 'Botella Pixel 500 ml')

comprobar('hay una categoría por cada slug publicado', Object.keys(CATEGORIAS).length === 13,
  String(Object.keys(CATEGORIAS).length))
comprobar('y traducción para los productos que hay', Object.keys(PRODUCTOS).length >= 5,
  String(Object.keys(PRODUCTOS).length))

// ---------------------------------------------------------------------------
console.log('\nLo que NO tiene que tocar')
// ---------------------------------------------------------------------------

{
  // Lo que NYX escriba en el panel gana siempre: su texto no está en la lista,
  // no se encuentra, y se enseña tal cual.
  comprobar('un nombre que NYX escriba a mano se respeta',
    enEspanol('Gorras bordadas premium') === 'Gorras bordadas premium')
  comprobar('y en inglés igual',
    enIngles('Embroidered premium caps') === 'Embroidered premium caps')

  // Una traducción que ya está en español no se vuelve a traducir.
  for (const [ingles, español] of Object.entries(TECNICAS)) {
    if (español === ingles) continue
    comprobar(`«${español}» ya está en español y se queda`, enEspanol(español) === español,
      enEspanol(español))
  }

  // Y lo que está escrito en español se queda en español en la web española.
  for (const español of Object.keys(TECNICAS_AL_INGLES)) {
    comprobar(`«${español}» no se toca en la web española`, enEspanol(español) === español,
      enEspanol(español))
  }

  comprobar('lo vacío se queda vacío', enEspanol('') === '' && enIngles('') === '')
}

// ---------------------------------------------------------------------------
console.log('\nQue las dos tablas no se peleen')
// ---------------------------------------------------------------------------

{
  const enLasDos = Object.keys(AL_INGLES).filter(
    (clave) => AL_ESPANOL[clave] !== undefined && AL_ESPANOL[clave] !== clave
  )
  comprobar(
    'ningún texto se traduce a los dos idiomas a la vez',
    enLasDos.length === 0,
    enLasDos.join(', ')
  )

  // Traducir dos veces tiene que dar lo mismo que traducir una: si no, un
  // texto podría ir saltando de un idioma a otro en cada lectura.
  const inestables = Object.values(AL_ESPANOL).filter(
    (español) => AL_ESPANOL[español] !== undefined && AL_ESPANOL[español] !== español
  )
  comprobar('traducir dos veces da lo mismo', inestables.length === 0, inestables.join(', '))

  comprobar(
    'cada técnica renombrada trae sus dos nombres',
    Object.values(TECNICAS_RENOMBRADAS).every((p) => p.en.length > 0 && p.es.length > 0)
  )
}

console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} comprobacion(es) fallan.\n`)
process.exit(fallos === 0 ? 0 : 1)
