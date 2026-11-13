/**
 * Comprobaciones de la lupa.
 *
 *     npm run verificar:busqueda
 *
 * POR QUÉ EXISTE
 *
 * Esta es la parte de la web que falla sin dar ningún error. Quien busca
 * «hoodies» y recibe «no encontramos nada» no escribe para avisar: se va
 * creyendo que NYX no hace sudaderas. No hay pantalla roja, no hay nada en los
 * registros, no se entera nadie.
 *
 * Y es una función pura que compara dos textos, así que comprobarla cuesta
 * esto. Cada caso de aquí abajo es una palabra que alguien escribió de verdad
 * en la lupa, con el nombre que NYX le tiene puesto en el panel al lado.
 */

import { normalizar, seParecen, patronesIlike, mejorCoincidencia } from '../lib/busqueda.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

/** Encuentra: lo escrito tiene que dar con ese nombre. */
function encuentra(consulta: string, nombre: string): void {
  comprobar(`«${consulta}» encuentra «${nombre}»`, seParecen(consulta, nombre))
}

/** No encuentra: y esto importa igual, porque la lupa que contesta cualquier
    cosa se nota más que la que no contesta. */
function noEncuentra(consulta: string, nombre: string): void {
  comprobar(`«${consulta}» NO trae «${nombre}»`, !seParecen(consulta, nombre))
}

// ---------------------------------------------------------------------------
console.log('\nLimpiar el texto')
// ---------------------------------------------------------------------------

comprobar("'T-shirts' queda en 't shirts'", normalizar('T-shirts') === 't shirts')
comprobar(
  "'Tumblers & bottles' queda en 'tumblers bottles'",
  normalizar('Tumblers & bottles') === 'tumblers bottles'
)
comprobar("'Sublimación' pierde la tilde", normalizar('Sublimación') === 'sublimacion')
comprobar('lo vacío queda vacío', normalizar(null) === '')

// ---------------------------------------------------------------------------
console.log('\nLo que NYX tiene escrito en el panel')
// ---------------------------------------------------------------------------

// Las categorías reales, tal como están puestas hoy.
encuentra('t shirts', 'T-shirts')
encuentra('tshirts', 'T-shirts')
encuentra('T-Shirts', 'T-shirts')
encuentra('tshirt', 'T-shirts')
encuentra('shirts', 'T-shirts')

// La categoría se llama «Hooded sweatshirts» y nadie escribe eso.
encuentra('hoodies', 'Hooded sweatshirts')
encuentra('hoodie', 'Hooded sweatshirts')
encuentra('hooded', 'Hooded sweatshirts')
encuentra('sweatshirts', 'Hooded sweatshirts')

encuentra('caps', 'Caps')
encuentra('cap', 'Caps')
encuentra('mugs', 'Mugs')
encuentra('mug', 'Mugs')
encuentra('bottles', 'Tumblers & bottles')
encuentra('tumbler', 'Tumblers & bottles')
encuentra('keychains', 'QR keychains')
encuentra('signs', 'Signs')
encuentra('sign', 'Signs')
encuentra('pillows', 'Pillows')
encuentra('corporate gifts', 'Corporate gifts')
encuentra('blankets', 'Blankets')

// Las técnicas.
encuentra('embroidery', 'Embroidery')
encuentra('embroidered', 'Embroidery')
encuentra('sublimation', 'Sublimation')
encuentra('dtf', 'DTF printing')
encuentra('laser', 'Laser engraving')

// ---------------------------------------------------------------------------
console.log('\nEn español, aunque la web esté en inglés')
// ---------------------------------------------------------------------------

// NYX vende en Estados Unidos y la web está en inglés, pero buena parte de su
// clientela piensa en español y escribe así en la lupa.
encuentra('gorras', 'Caps')
encuentra('gorra', 'Caps')
encuentra('tazas', 'Mugs')
encuentra('camisas', 'T-shirts')
encuentra('camisetas', 'T-shirts')
encuentra('playeras', 'T-shirts')
encuentra('sudaderas', 'Hooded sweatshirts')
encuentra('buzos', 'Hooded sweatshirts')
encuentra('cobijas', 'Blankets')
encuentra('llaveros', 'QR keychains')
encuentra('bordado', 'Embroidery')
encuentra('regalos', 'Corporate gifts')
encuentra('navidad', 'Christmas gifts')

// ---------------------------------------------------------------------------
console.log('\nLo que NO tiene que encontrar')
// ---------------------------------------------------------------------------

// LA TRAMPA DE MEDIA PALABRA, que es la que fallaba en la web publicada:
// «tshirt» está dentro de «swea-TSHIRT», así que las camisetas aterrizaban en
// las sudaderas. Estas cuatro líneas son las que lo impiden.
noEncuentra('t shirts', 'Hooded sweatshirts')
noEncuentra('tshirts', 'Hooded sweatshirts')
noEncuentra('tshirt', 'Hooded sweatshirts')
noEncuentra('shirt', 'Hooded sweatshirts')
noEncuentra('hoodies', 'T-shirts')
noEncuentra('hoodies', 'QR keychains')
noEncuentra('caps', 'Blankets')
noEncuentra('mugs', 'Signs')
noEncuentra('xyzxyz', 'T-shirts')
// Con una sola letra, cualquier cosa contiene a cualquier cosa.
noEncuentra('a', 'Caps')
comprobar('lo vacío no encuentra nada', !seParecen('', 'Caps'))
comprobar('y un nombre vacío tampoco', !seParecen('caps', ''))

// ---------------------------------------------------------------------------
console.log('\nCuando encajan varias, cuál gana')
// ---------------------------------------------------------------------------

{
  // Las categorías de NYX, en el orden que tienen en el panel: con un sí o un
  // no se quedaba la primera que encajara, y eso mandaba los termos a los
  // abridores de botellas.
  const CATEGORIAS = [
    'Hooded sweatshirts',
    '3D nail displays',
    'Signs',
    'Pillows',
    'Bottle openers',
    'T-shirts',
    'Tumblers & bottles',
    'Mugs',
    'Caps',
    'Blankets',
    'QR keychains',
    'Corporate gifts',
    'My 3D Corner',
  ]

  const gana = (consulta: string, esperado: string | null) =>
    comprobar(
      `«${consulta}» abre ${esperado ?? 'nada'}`,
      (mejorCoincidencia(consulta, CATEGORIAS, (n) => n) ?? null) === esperado,
      String(mejorCoincidencia(consulta, CATEGORIAS, (n) => n))
    )

  // Las dos que NYX escribió en la lupa y no funcionaban.
  gana('t shirts', 'T-shirts')
  gana('tshirt', 'T-shirts')
  gana('hoodies', 'Hooded sweatshirts')

  // «Tumblers & bottles» y «Bottle openers» encajan las dos con un termo.
  gana('tumblers', 'Tumblers & bottles')
  gana('termos', 'Tumblers & bottles')
  gana('bottle openers', 'Bottle openers')

  gana('caps', 'Caps')
  gana('gorras', 'Caps')
  gana('sudaderas', 'Hooded sweatshirts')
  gana('cobijas', 'Blankets')
  gana('llaveros', 'QR keychains')
  gana('cojines', 'Pillows')
  gana('letreros', 'Signs')
  gana('xyzxyz', null)
}

// ---------------------------------------------------------------------------
console.log('\nLo que se le pregunta a la base')
// ---------------------------------------------------------------------------

{
  const p = patronesIlike('t shirts')
  comprobar('«t shirts» pregunta primero por lo escrito', p[0] === '%t%shirts%', p[0])
  comprobar('y también por la palabra pegada', p.includes('%tshirts%'), p.join(' '))
}

{
  const p = patronesIlike('hoodies')
  comprobar('«hoodies» pregunta por lo escrito', p[0] === '%hoodies%', p[0])
  comprobar(
    'y además por «hooded», que es como está en la base',
    p.includes('%hooded%'),
    p.join(' ')
  )
  comprobar('y por «sweatshirt»', p.includes('%sweatshirt%'), p.join(' '))
}

{
  const p = patronesIlike('gorras')
  comprobar('«gorras» pregunta también por «cap»', p.includes('%cap%'), p.join(' '))
}

comprobar('una búsqueda vacía no filtra nada', patronesIlike('   ').length === 0)
comprobar('ni una nula', patronesIlike(null).length === 0)

{
  // El tope existe para que la consulta no se vuelva enorme: cada patrón se
  // pregunta contra cuatro columnas.
  const p = patronesIlike('tumbler bottle vaso termo botella')
  comprobar('nunca se mandan más de diez patrones', p.length <= 10, String(p.length))
  comprobar('y ninguno repetido', new Set(p).size === p.length)
}

{
  // La coma y los paréntesis rompen la sintaxis de los filtros de PostgREST.
  const p = patronesIlike('taza, bonita (grande)')
  comprobar(
    'los signos que romperían la consulta desaparecen',
    p.every((x) => !/[,()]/.test(x)),
    p.join(' ')
  )
}

console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} comprobacion(es) fallan.\n`)
process.exit(fallos === 0 ? 0 : 1)
