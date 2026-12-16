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
  PREGUNTAS,
  PRODUCTOS,
  RENOMBRADOS,
  mismaTecnica,
  variantesDeTecnica,
} from '../lib/traduccion-inicial.ts'
import { FAQ_DEMO } from '../lib/demo.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

/** Lo que la web enseñaría con ese texto guardado. El mismo orden que lee. */
const enIngles = (guardado: string) => {
  const corregido = RENOMBRADOS[guardado]?.en ?? guardado
  return AL_INGLES[corregido] ?? corregido
}
const enEspanol = (guardado: string) => {
  const corregido = RENOMBRADOS[guardado]?.es ?? guardado
  return AL_ESPANOL[corregido] ?? corregido
}

/** Lo renombrado se comprueba aparte: ya no se espera su traducción vieja. */
const renombrado = (texto: string) => RENOMBRADOS[texto] !== undefined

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
// El producto se renombró a «Tumblers» en inglés y «Termos» en español, así
// que su traducción vieja ya no es lo que se espera ver.
comprobar('«Pixel bottle 500 ml» se enseña «Termos» y «Tumblers»',
  enEspanol('Pixel bottle 500 ml') === 'Termos' &&
    enIngles('Pixel bottle 500 ml') === 'Tumblers',
  enEspanol('Pixel bottle 500 ml'))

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
    if (español === ingles || renombrado(español)) continue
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

// ---------------------------------------------------------------------------
console.log('\nEl nombre del negocio')
// ---------------------------------------------------------------------------

/*
 * NYX ya no es solo sublimación, y el rótulo de la portada decía «NYX
 * sublimation». Se corrigió desde el panel, que entonces escribía solo en la
 * columna del español; la inglesa se quedó con el nombre viejo y volvió a
 * salir a la portada en cuanto la web empezó a leer esa columna.
 *
 * Esto no es una traducción: el nombre se escribe igual en los dos idiomas,
 * así que la corrección tiene que valer para los dos.
 */
{
  comprobar('«NYX sublimation» se enseña como «NYX Creations» en inglés',
    enIngles('NYX sublimation') === 'NYX Creations', enIngles('NYX sublimation'))
  comprobar('y también en español',
    enEspanol('NYX sublimation') === 'NYX Creations', enEspanol('NYX sublimation'))

  // Ningún nombre viejo sobrevive: cada uno se enseña con el suyo nuevo, y
  // cada idioma con el que le toca.
  for (const [viejo, nuevo] of Object.entries(RENOMBRADOS)) {
    comprobar(`«${viejo}» no sobrevive: sale «${nuevo.en}» / «${nuevo.es}»`,
      enIngles(viejo) === nuevo.en && enEspanol(viejo) === nuevo.es,
      `${enIngles(viejo)} / ${enEspanol(viejo)}`)
  }

  comprobar('el nombre bueno se queda como está',
    enIngles('NYX Creations') === 'NYX Creations' &&
      enEspanol('NYX Creations') === 'NYX Creations')

  // Y no se toca lo que solo se PARECE: «Sublimation» a secas es una técnica
  // de verdad y tiene que seguir siéndolo.
  comprobar('«Sublimation» sigue siendo la técnica',
    enEspanol('Sublimation') === 'Sublimación', enEspanol('Sublimation'))
  comprobar('y no se confunde con el nombre viejo',
    enIngles('Sublimation') === 'Sublimation', enIngles('Sublimation'))

  // Corregir dos veces da lo mismo que corregir una.
  comprobar('corregir dos veces da lo mismo',
    enIngles(enIngles('NYX sublimation')) === 'NYX Creations')
}

// ---------------------------------------------------------------------------
console.log('\nLo que NYX pidió renombrar')
// ---------------------------------------------------------------------------

/*
 * Dos nombres que NYX pidió cambiar y que viven en la base, no en el código:
 *
 *   · La categoría «QR keychains» pasa a ser solo «Keychains» / «Llaveros».
 *     Ya no es la de los códigos QR: también hay llaveros 3D, de redes y
 *     empresariales, y el «QR» decía que se hace una de las cuatro cosas.
 *   · El producto «Pixel bottle 500 ml» pasa a llamarse «Tumblers» en
 *     inglés y «Termos» en español.
 *
 * EL PELIGRO DE RENOMBRAR UNA TÉCNICA AL LEER. «QR keychains» es además una
 * técnica. Si solo se cambiara el nombre que se enseña, el menú pediría
 * «?tecnica=Keychains» mientras la base sigue diciendo «QR keychains»: el
 * filtro no encontraría nada y la página saldría vacía, que es justo el fallo
 * que NYX reportó. Por eso el nombre nuevo tiene que reconocerse como la misma
 * técnica que el viejo, y eso es lo que comprueban las últimas líneas.
 */
{
  comprobar('«QR keychains» se enseña «Keychains» en inglés',
    enIngles('QR keychains') === 'Keychains', enIngles('QR keychains'))
  comprobar('y «Llaveros» en español',
    enEspanol('QR keychains') === 'Llaveros', enEspanol('QR keychains'))
  comprobar('«Llaveros QR» también, en los dos',
    enIngles('Llaveros QR') === 'Keychains' && enEspanol('Llaveros QR') === 'Llaveros')

  comprobar('«Pixel bottle 500 ml» se enseña «Tumblers» en inglés',
    enIngles('Pixel bottle 500 ml') === 'Tumblers', enIngles('Pixel bottle 500 ml'))
  comprobar('y «Termos» en español',
    enEspanol('Pixel bottle 500 ml') === 'Termos', enEspanol('Pixel bottle 500 ml'))
  comprobar('y su nombre español viejo igual',
    enEspanol('Botella Pixel 500 ml') === 'Termos', enEspanol('Botella Pixel 500 ml'))
  comprobar('y «Tumblers» a secas, que es lo que había guardado',
    enEspanol('Tumblers') === 'Termos', enEspanol('Tumblers'))

  // Los otros dos nombres que NYX pidió en español.
  comprobar('«My 3D Corner» se enseña «Mi Rincón 3D» en español',
    enEspanol('My 3D Corner') === 'Mi Rincón 3D', enEspanol('My 3D Corner'))
  comprobar('y sigue siendo «My 3D Corner» en inglés',
    enIngles('My 3D Corner') === 'My 3D Corner' && enIngles('Mi Rincón 3D') === 'My 3D Corner')
  comprobar('«3D clickers» se enseña «Llaveros clicker 3D»',
    enEspanol('3D clickers') === 'Llaveros clicker 3D', enEspanol('3D clickers'))
  comprobar('y el nombre viejo «Clickers 3D» también',
    enEspanol('Clickers 3D') === 'Llaveros clicker 3D', enEspanol('Clickers 3D'))
  comprobar('y en inglés los dos dan «3D clickers»',
    enIngles('Clickers 3D') === '3D clickers' && enIngles('Llaveros clicker 3D') === '3D clickers')

  // Lo que NO se puede llevar por delante.
  comprobar('«3D keychains» sigue siendo lo que era',
    enIngles('3D keychains') === '3D keychains' && enEspanol('3D keychains') === 'Llaveros 3D')
  comprobar('y no se confunde con los llaveros a secas',
    !mismaTecnica('3D keychains', 'QR keychains'))

  // EL FILTRO. El nombre nuevo tiene que encontrar lo guardado con el viejo.
  comprobar('«Keychains» reconoce «QR keychains»', mismaTecnica('Keychains', 'QR keychains'))
  comprobar('«Llaveros» reconoce «Llaveros QR»', mismaTecnica('Llaveros', 'Llaveros QR'))
  comprobar('y «Keychains» reconoce «Llaveros QR»', mismaTecnica('Keychains', 'Llaveros QR'))
  comprobar('los dos nombres nuevos son la misma técnica',
    mismaTecnica('Keychains', 'Llaveros'))
}

// ---------------------------------------------------------------------------
console.log('\nNada en español se queda en la web inglesa')
// ---------------------------------------------------------------------------

/*
 * La tabla del inglés tenía cinco entradas y la del español cien, así que la
 * web inglesa solo sabía arreglar los cinco casos que alguien vio a ojo. Lo
 * demás se quedaba en español delante de un cliente que lee en inglés: así
 * apareció un producto llamado «Clickers 3D» en la portada inglesa.
 */
{
  comprobar('«Clickers 3D» se enseña como «3D clickers»',
    enIngles('Clickers 3D') === '3D clickers', enIngles('Clickers 3D'))

  // Toda traducción española tiene que saber volver al inglés.
  for (const [ingles, español] of Object.entries(TECNICAS)) {
    if (renombrado(español)) continue
    comprobar(`«${español}» vuelve a «${ingles}»`, enIngles(español) === ingles, enIngles(español))
  }

  // Y sin romper lo de antes: lo inglés sigue tal cual en la web inglesa.
  for (const ingles of Object.keys(TECNICAS)) {
    if (renombrado(ingles)) continue
    comprobar(`«${ingles}» no se toca en la web inglesa`, enIngles(ingles) === ingles,
      enIngles(ingles))
  }
}

// ---------------------------------------------------------------------------
console.log('\nLa técnica, reconocida en los dos idiomas')
// ---------------------------------------------------------------------------

/*
 * POR QUÉ ESTO IMPORTA MÁS QUE UNA PALABRA MAL ESCRITA.
 *
 * `productos.tecnica` es UNA columna, y la web la usa para cuatro cosas:
 * pintarla, agrupar el catálogo en secciones, filtrar por ella y decidir si un
 * servicio enseña su botón. Si no se reconoce escrita en el otro idioma, en la
 * web española la gorra bordada se enseñaba bajo «Bordado» mientras su columna
 * decía «Embroidery»: la sección salía vacía teniendo productos dentro, el
 * filtro devolvía cero, y la portada escondía el botón de todos los servicios.
 */
{
  // Renombrar una técnica la rompe en silencio si el nombre nuevo no se
  // reconoce como el viejo: el menú pide «?tecnica=Llaveros clicker 3D» y la
  // base sigue diciendo «3D clickers», así que la página sale vacía.
  comprobar('«Llaveros clicker 3D» reconoce «3D clickers»',
    mismaTecnica('Llaveros clicker 3D', '3D clickers'))
  comprobar('y también el nombre viejo «Clickers 3D»',
    mismaTecnica('Llaveros clicker 3D', 'Clickers 3D'))
  comprobar('«Termos» reconoce «Tumblers»', mismaTecnica('Termos', 'Tumblers'))

  comprobar('«Embroidery» y «Bordado» son la misma', mismaTecnica('Embroidery', 'Bordado'))
  comprobar('«Vinilo» y «Vinyl» son la misma', mismaTecnica('Vinilo', 'Vinyl'))
  comprobar(
    '«Nails» y el nombre nuevo son la misma',
    mismaTecnica('Nails', '3D Nail Display Holder')
  )
  comprobar(
    'y también contra su español',
    mismaTecnica('Nails', 'Soporte exhibidor de uñas 3D')
  )
  comprobar('no importan las mayúsculas', mismaTecnica('EMBROIDERY', 'bordado'))

  // Lo que NO tiene que reconocer, que es la mitad del trabajo: si dos
  // técnicas distintas se dieran por iguales, el catálogo mezclaría productos.
  comprobar('«Embroidery» no es «Sublimation»', !mismaTecnica('Embroidery', 'Sublimation'))
  comprobar('«Bordado» no es «Sublimación»', !mismaTecnica('Bordado', 'Sublimación'))
  comprobar('«3D keychains» no es «3D clickers»', !mismaTecnica('3D keychains', '3D clickers'))
  comprobar('lo vacío no es igual a nada', !mismaTecnica('', 'Bordado'))
  comprobar('ni al revés', !mismaTecnica('Bordado', null))

  // Una técnica que NYX escriba a mano se compara consigo misma y con nadie.
  comprobar('lo escrito a mano se reconoce solo', mismaTecnica('Vinil texturizado', 'Vinil texturizado'))
  comprobar('y no se confunde con otra', !mismaTecnica('Vinil texturizado', 'Vinyl'))

  // Cada técnica de la web tiene que poder reconocerse desde su traducción,
  // en los dos sentidos.
  for (const [ingles, español] of Object.entries(TECNICAS)) {
    comprobar(`«${ingles}» ↔ «${español}»`, mismaTecnica(ingles, español))
  }
  for (const [español, ingles] of Object.entries(TECNICAS_AL_INGLES)) {
    comprobar(`«${español}» ↔ «${ingles}»`, mismaTecnica(español, ingles))
  }

  comprobar('una técnica desconocida devuelve solo ella misma',
    variantesDeTecnica('Algo que nadie ha escrito').length === 1)
  comprobar('y una vacía, ninguna', variantesDeTecnica('   ').length === 0)
}

// ---------------------------------------------------------------------------
// Las preguntas frecuentes
//
// La web española enseñaba las siete preguntas en español y SEIS de las siete
// respuestas en inglés. No era que faltara traducir: las respuestas estaban
// reescritas desde el panel y ya no coincidían con las de la lista, que
// compara el texto exacto. La pregunta sí coincidía, así que se traducía ella
// sola y la respuesta se quedaba debajo en el otro idioma.
//
// Lo que se vigila aquí es que cada pregunta de la lista lleve su respuesta.
// Una pregunta traducida con la respuesta sin traducir es el caso que hay que
// impedir, porque es el que no se nota: la página parece española.
// ---------------------------------------------------------------------------

console.log('\nLas preguntas frecuentes')

{
  let completas = true
  for (const p of PREGUNTAS) {
    if (enEspanol(p.en) !== p.es) completas = false
    if (enEspanol(p.respuestaEn) !== p.respuestaEs) completas = false
  }
  comprobar('cada pregunta conocida se lee en español con su respuesta', completas)

  // Las de relleno son las que se enseñan sin base de datos, y están escritas
  // en inglés. Antes se devolvían tal cual, así que la web española sin base
  // enseñaba la lista entera en inglés.
  for (const f of FAQ_DEMO) {
    comprobar(
      `la de relleno «${f.pregunta}» tiene español`,
      enEspanol(f.pregunta) !== f.pregunta
    )
    comprobar(
      '  y su respuesta también',
      enEspanol(f.respuesta) !== f.respuesta,
      f.respuesta.slice(0, 60)
    )
  }

  // Y el otro lado del remiendo: traducir no puede pisar lo que ya está bien.
  // Una respuesta española que apareciera como clave se reescribiría sola.
  const seMuerdeLaCola = PREGUNTAS.filter(
    (p) => AL_ESPANOL[p.respuestaEs] !== undefined || AL_ESPANOL[p.es] !== undefined
  )
  comprobar(
    'ninguna respuesta española vuelve a traducirse',
    seMuerdeLaCola.length === 0,
    seMuerdeLaCola.map((p) => p.es).join(', ')
  )
}

// ---------------------------------------------------------------------------
console.log('\nTodo el láser es una sola técnica')
// ---------------------------------------------------------------------------
//
// NYX pidió que el menú de servicios no repitiera técnicas, y el láser estaba
// escrito de cuatro maneras: «Imanes destapadores grabados a láser» en
// destapadores, «Grabado láser» en termos, y «Laser engraving» /
// «Laser-engraved opener magnets» en las columnas inglesas.
//
// El menú agrupa por el nombre YA TRADUCIDO, así que basta con que las cuatro
// formas se enseñen igual. Si alguien quita una de estas entradas, el menú
// vuelve a tener dos «láser» y nadie se entera hasta verlo publicado.

const FORMAS_LASER = [
  'Laser engraving',
  'Laser-engraved opener magnets',
  'Grabado láser',
  'Imanes destapadores grabados a láser',
  'Impresión láser',
]

for (const forma of FORMAS_LASER) {
  comprobar(`«${forma}» se enseña como «Impresión láser»`, enEspanol(forma) === 'Impresión láser', enEspanol(forma))
  comprobar('  y en inglés como «Laser engraving»', enIngles(forma) === 'Laser engraving', enIngles(forma))
}

// Y que el catálogo las reconozca entre sí, que es lo que mete cada producto
// en su sección en vez de dejarlo fuera.
for (const forma of FORMAS_LASER) {
  comprobar(
    `  y el catálogo la reconoce`,
    mismaTecnica(forma, 'Impresión láser')
  )
}

// El otro lado: no vaya a tragarse técnicas que no son.
comprobar(
  'y la sublimación sigue siendo otra cosa',
  !mismaTecnica('Impresión láser', 'Sublimación') && enEspanol('Sublimation') === 'Sublimación'
)

console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} comprobacion(es) fallan.\n`)
process.exit(fallos === 0 ? 0 : 1)
