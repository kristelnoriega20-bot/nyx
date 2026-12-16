/**
 * Comprobaciones de la lista de servicios de la portada.
 *
 *     npm run verificar:servicios
 *
 * POR QUÉ EXISTE
 *
 * La sección «Lo que hacemos» no tiene tabla propia: se calcula dando la
 * vuelta a las subcategorías. En el panel se escribe "en tazas hacemos
 * sublimación" y aquí se contesta "la sublimación se puede en tazas, cobijas y
 * gorras".
 *
 * Esa vuelta tiene tres sitios por donde se rompe en silencio, y los tres se
 * ven en la página pero no dan ningún error:
 *
 *   - Fusionar. "Sublimation" está escrita en seis categorías. Si no se
 *     fusionan, la portada enseña seis veces el mismo servicio.
 *   - Repetir fotos. Dos subcategorías con el mismo nombre pueden tener la
 *     misma foto, y entonces se vería dos veces la misma taza.
 *   - El respaldo. Casi ninguna subcategoría tiene fotos propias todavía; sin
 *     el respaldo de la portada de la categoría, pulsar un servicio no enseña
 *     nada y parece que la sección está rota.
 *
 * Es una función pura, así que comprobarla cuesta esto y no hace falta abrir
 * el navegador.
 */

import { aServicios } from '../lib/servicios.ts'
import type { CategoriaVista } from '../lib/demo.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

/** Una categoría con lo mínimo: el resto de campos no los mira aServicios. */
function categoria(
  slug: string,
  nombre: string,
  imagen: string | null,
  subcategorias: CategoriaVista['subcategorias']
): CategoriaVista {
  return { slug, nombre, descripcion: null, imagen, cuenta: 0, subcategorias }
}

function sub(
  nombre: string,
  descripcion: string | null = null,
  fotos: string[] = []
): CategoriaVista['subcategorias'][number] {
  // Las fotos de la prueba no traen técnica propia, que es el caso normal.
  return { nombre, descripcion, fotos: fotos.map((url) => ({ url, tecnica: null })) }
}

// ---------------------------------------------------------------------------
console.log('\nFusionar por nombre')
// ---------------------------------------------------------------------------

{
  const servicios = aServicios([
    categoria('tazas', 'Mugs', '/tazas.jpg', [sub('Sublimation'), sub('Laser engraving')]),
    categoria('gorras', 'Caps', '/gorras.jpg', [sub('Sublimation'), sub('Embroidery')]),
  ])

  comprobar('tres servicios de cuatro subcategorías', servicios.length === 3,
    servicios.map((s) => s.nombre).join(', '))

  const sublimacion = servicios.find((s) => s.nombre === 'Sublimation')
  comprobar('la sublimación aparece una sola vez', Boolean(sublimacion))
  comprobar('y recoge las dos categorías', sublimacion?.categorias.length === 2)

  comprobar(
    'el orden es el del panel',
    servicios.map((s) => s.nombre).join('|') === 'Sublimation|Laser engraving|Embroidery'
  )
}

{
  const servicios = aServicios([
    categoria('a', 'A', null, [sub('Sublimation')]),
    categoria('b', 'B', null, [sub('  sublimation ')]),
    categoria('c', 'C', null, [sub('SUBLIMATION')]),
  ])

  comprobar('mayúsculas y espacios no crean servicios nuevos', servicios.length === 1)
  comprobar(
    'se queda el nombre tal como se escribió la primera vez',
    servicios[0]?.nombre === 'Sublimation',
    servicios[0]?.nombre
  )
}

{
  const servicios = aServicios([
    categoria('a', 'A', null, [sub('   '), sub('Vinyl')]),
  ])

  comprobar('una subcategoría sin nombre no es un servicio', servicios.length === 1)
}

{
  const servicios = aServicios([
    categoria('a', 'A', null, [sub('Vinyl'), sub('Vinyl')]),
  ])

  comprobar(
    'la misma categoría no se cuenta dos veces',
    servicios[0]?.categorias.length === 1
  )
}

// ---------------------------------------------------------------------------
console.log('\nLa descripción')
// ---------------------------------------------------------------------------

{
  const servicios = aServicios([
    categoria('a', 'A', null, [sub('Vinyl', null)]),
    categoria('b', 'B', null, [sub('Vinyl', 'Cut vinyl, applied with heat.')]),
    categoria('c', 'C', null, [sub('Vinyl', 'Otra cosa.')]),
  ])

  comprobar(
    'se queda la primera que no está vacía',
    servicios[0]?.descripcion === 'Cut vinyl, applied with heat.',
    String(servicios[0]?.descripcion)
  )
}

{
  const servicios = aServicios([categoria('a', 'A', null, [sub('Vinyl', '   ')])])

  comprobar(
    'solo espacios cuenta como vacía',
    servicios[0]?.descripcion === null,
    String(servicios[0]?.descripcion)
  )
}

// ---------------------------------------------------------------------------
console.log('\nLas fotos')
// ---------------------------------------------------------------------------

{
  const servicios = aServicios([
    categoria('a', 'A', '/portada-a.jpg', [sub('Vinyl', null, ['/1.jpg', '/2.jpg'])]),
    categoria('b', 'B', '/portada-b.jpg', [sub('Vinyl', null, ['/2.jpg', '/3.jpg'])]),
  ])

  comprobar(
    'se juntan las de todas, sin repetir',
    servicios[0]?.fotos.map((f) => f.url).join('|') === '/1.jpg|/2.jpg|/3.jpg',
    servicios[0]?.fotos.map((f) => f.url).join('|')
  )

  comprobar(
    'teniendo fotos propias, no se añade la portada de la categoría',
    !servicios[0]?.fotos.some((f) => f.url === '/portada-a.jpg')
  )
}

{
  const servicios = aServicios([
    categoria('tazas', 'Mugs', '/tazas.jpg', [sub('Sublimation')]),
    categoria('gorras', 'Caps', '/gorras.jpg', [sub('Sublimation')]),
  ])

  comprobar(
    'sin fotos propias, se usan las portadas de sus categorías',
    servicios[0]?.fotos.map((f) => f.url).join('|') === '/tazas.jpg|/gorras.jpg',
    servicios[0]?.fotos.map((f) => f.url).join('|')
  )
}

{
  const servicios = aServicios([categoria('a', 'A', null, [sub('NFC')])])

  comprobar(
    'sin fotos y sin portada, la lista queda vacía y no con un hueco',
    servicios[0]?.fotos.length === 0
  )
}

{
  const servicios = aServicios([
    categoria('a', 'A', '/misma.jpg', [sub('NFC')]),
    categoria('b', 'B', '/misma.jpg', [sub('NFC')]),
  ])

  comprobar(
    'dos categorías con la misma portada no la repiten',
    servicios[0]?.fotos.length === 1
  )
}

// ---------------------------------------------------------------------------
console.log('\nSin categorías')
// ---------------------------------------------------------------------------

comprobar('una base vacía no da servicios', aServicios([]).length === 0)
comprobar(
  'una categoría sin subcategorías tampoco',
  aServicios([categoria('a', 'A', '/a.jpg', [])]).length === 0
)

// ---------------------------------------------------------------------------
console.log('\nQué técnicas tienen productos')
// ---------------------------------------------------------------------------

{
  const cats = [categoria('a', 'A', '/a.jpg', [sub('DTF printing'), sub('NFC')])]

  comprobar(
    'sin la lista, todos los servicios se dan por buenos',
    aServicios(cats).every((s) => s.hayProductos)
  )

  comprobar(
    'con la consulta caída (null), también',
    aServicios(cats, null).every((s) => s.hayProductos)
  )

  const unaSola = aServicios(cats, new Set(['dtf printing']))

  comprobar(
    'la técnica que tiene productos lo dice',
    unaSola.find((s) => s.nombre === 'DTF printing')?.hayProductos === true
  )

  comprobar(
    'la que no los tiene, también lo dice',
    unaSola.find((s) => s.nombre === 'NFC')?.hayProductos === false
  )

  comprobar(
    'se compara sin mayúsculas ni espacios de sobra',
    aServicios(
      [categoria('a', 'A', '/a.jpg', [sub('  Sublimation ')])],
      new Set(['sublimation'])
    )[0]?.hayProductos === true
  )

  comprobar(
    'una lista vacía deja a todos sin productos',
    aServicios(cats, new Set()).every((s) => !s.hayProductos)
  )
}

// ---------------------------------------------------------------------------
console.log('\nNi repetidas ni desperdigadas')
// ---------------------------------------------------------------------------

{
  // Lo que había de verdad: el exhibidor de uñas con dos nombres en dos
  // categorías, los llaveros 3D también con dos, y todo el 3D desperdigado
  // entre las técnicas.
  const servicios = aServicios([
    categoria('unas', 'Exhibidores de uñas 3D', '/u.jpg', [
      sub('Exhibidores de uñas 3D', 'El de siempre', ['/i.jpg']),
    ]),
    categoria('tazas', 'Tazas', '/t.jpg', [sub('Sublimación', null, ['/s.jpg'])]),
    categoria('camisas', 'Camisetas', '/c.jpg', [sub('Vinilo', null, ['/v.jpg'])]),
    categoria('rincon', 'Mi Rincón 3D', '/r.jpg', [
      sub('Llaveros 3D', 'Los llaveros', ['/e.jpg']),
      sub('Accesorios 3D', null, ['/f.jpg']),
      sub('Soporte exhibidor de uñas 3D', null, ['/g.jpg']),
      sub('Llaveros', null, ['/h.jpg']),
    ]),
  ])

  const nombres = servicios.map((x) => x.nombre)

  comprobar(
    'cada técnica sigue teniendo su entrada, no se funden en una',
    nombres.length === 5,
    nombres.join(' | ')
  )

  comprobar(
    'el exhibidor de uñas no sale dos veces',
    nombres.filter((n) => n.includes('uñas')).length === 1,
    nombres.join(' | ')
  )

  comprobar(
    'ni los llaveros',
    nombres.filter((n) => n.toLowerCase().includes('llaveros')).length === 1,
    nombres.join(' | ')
  )

  comprobar(
    'las de 3D van juntas y al final',
    nombres.join(' | ') ===
      'Sublimación | Vinilo | Exhibidores de uñas 3D | Llaveros 3D | Accesorios 3D',
    nombres.join(' | ')
  )

  comprobar(
    'la repetida le deja su foto a la que se queda',
    servicios.find((x) => x.nombre === 'Exhibidores de uñas 3D')?.fotos.length === 2
  )

  comprobar(
    'y el texto es el de la que da nombre',
    servicios.find((x) => x.nombre === 'Llaveros 3D')?.descripcion === 'Los llaveros'
  )
}

{
  // En inglés los nombres llegan traducidos, y tienen que plegar igual.
  const servicios = aServicios([
    categoria('rincon', 'My 3D Corner', '/r.jpg', [
      sub('3D keychains'),
      sub('Keychains'),
      sub('3D Nail Display Holder'),
      sub('3D nail displays'),
    ]),
  ])

  comprobar(
    'en inglés también, y con el nombre inglés',
    servicios.map((x) => x.nombre).join(' | ') === '3D keychains | 3D nail displays',
    servicios.map((x) => x.nombre).join(' | ')
  )
}

{
  // Plegar no puede dejar sin enlaces a una entrada donde sí hay productos.
  const servicios = aServicios(
    [categoria('rincon', 'Mi Rincón 3D', '/r.jpg', [sub('Llaveros 3D'), sub('Llaveros')])],
    new Set(['llaveros'])
  )

  comprobar(
    'basta con que una de las dos repetidas tenga productos',
    servicios[0]?.hayProductos === true
  )
}


{
  // ---------------------------------------------------------------------
  // CADA SERVICIO, SOLO SUS FOTOS
  //
  // «Regalos para empresas» tiene UNA sección, «Impresión DTF», y dentro
  // conviven cajas armadas y piezas impresas en 3D: es el mismo pedido del
  // mismo cliente y partirlo en tres lo contaría peor. En la página de esa
  // categoría está bien, y cada foto lleva su rótulo.
  //
  // En «Servicios» no: ahí se ha pulsado «Impresión DTF» para ver DTF, y una
  // caja de regalo contesta otra cosa.
  // ---------------------------------------------------------------------
  const mezcla: CategoriaVista['subcategorias'][number] = {
    nombre: 'Impresión DTF',
    descripcion: 'Las camisetas',
    fotos: [
      { url: '/dtf-1.jpg', tecnica: null },
      { url: '/dtf-2.jpg', tecnica: 'Impresión DTF' },
      { url: '/caja.jpg', tecnica: 'Kits y cajas de regalo' },
      { url: '/pieza-3d.jpg', tecnica: 'Impresión 3D' },
    ],
  }

  const servicios = aServicios([categoria('empresas', 'Regalos para empresas', '/e.jpg', [mezcla])])
  const dtf = servicios.find((x) => x.nombre === 'Impresión DTF')

  comprobar(
    'el servicio de DTF se queda solo con las de DTF',
    dtf?.fotos.map((f) => f.url).join(' | ') === '/dtf-1.jpg | /dtf-2.jpg',
    dtf?.fotos.map((f) => f.url).join(' | ')
  )

  comprobar(
    'y la caja de regalo y la pieza 3D no salen ahí',
    !dtf?.fotos.some((f) => f.url === '/caja.jpg' || f.url === '/pieza-3d.jpg')
  )

  // El inglés de la columna tiene que valer igual: la técnica se teclea a mano
  // y hay fotos guardadas con el nombre inglés dentro de la web española.
  const enIngles = aServicios([
    categoria('empresas', 'Regalos para empresas', '/e.jpg', [
      {
        nombre: 'Impresión DTF',
        descripcion: null,
        fotos: [
          { url: '/a.jpg', tecnica: 'DTF printing' },
          { url: '/b.jpg', tecnica: 'Gift sets & boxes' },
        ],
      },
    ]),
  ])

  comprobar(
    'la misma técnica escrita en inglés sigue siendo suya',
    enIngles[0]?.fotos.map((f) => f.url).join(' | ') === '/a.jpg',
    enIngles[0]?.fotos.map((f) => f.url).join(' | ')
  )

  // Y lo que se pliega: las fotos de «Llaveros» se enseñan bajo «Llaveros 3D»,
  // así que las suyas pueden decir cualquiera de los dos nombres.
  const plegado = aServicios([
    categoria('rincon', 'Mi Rincón 3D', '/r.jpg', [
      {
        nombre: 'Llaveros',
        descripcion: null,
        fotos: [
          { url: '/ll-1.jpg', tecnica: 'Llaveros' },
          { url: '/ll-2.jpg', tecnica: 'Llaveros 3D' },
          { url: '/otra.jpg', tecnica: 'Sublimación' },
        ],
      },
    ]),
  ])

  comprobar(
    'plegar no deja fuera las fotos que dicen el nombre de su sección',
    plegado[0]?.fotos.map((f) => f.url).join(' | ') === '/ll-1.jpg | /ll-2.jpg',
    plegado[0]?.fotos.map((f) => f.url).join(' | ')
  )

  // Un servicio que se quede sin ninguna cae al respaldo de siempre, que es la
  // portada de su categoría. Sin esto, filtrar podría dejar una ficha en blanco.
  const soloAjenas = aServicios([
    categoria('empresas', 'Regalos para empresas', '/portada.jpg', [
      {
        nombre: 'Impresión DTF',
        descripcion: null,
        fotos: [{ url: '/caja.jpg', tecnica: 'Kits y cajas de regalo' }],
      },
    ]),
  ])

  comprobar(
    'y si no le queda ninguna, cae a la portada de su categoría',
    soloAjenas[0]?.fotos.map((f) => f.url).join(' | ') === '/portada.jpg',
    soloAjenas[0]?.fotos.map((f) => f.url).join(' | ')
  )
}


console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} comprobacion(es) fallan.\n`)
process.exit(fallos === 0 ? 0 : 1)
