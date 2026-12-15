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
console.log('\nPlegar los nombres que son un solo servicio')
// ---------------------------------------------------------------------------

{
  // Lo que había de verdad en «Llaveros» y «Mi Rincón 3D»: siete entradas de
  // menú para una sola cosa, y el exhibidor de uñas dos veces con dos nombres.
  const servicios = aServicios([
    categoria('llaveros', 'Llaveros', '/ll.jpg', [
      sub('Llaveros 3D porta teléfono', 'Con soporte', ['/a.jpg']),
      sub('Llaveros 3D con redes sociales', null, ['/b.jpg']),
      sub('Llaveros 3D empresariales', null, ['/c.jpg']),
    ]),
    categoria('rincon', 'Mi Rincón 3D', '/r.jpg', [
      sub('Llaveros clicker 3D', null, ['/d.jpg']),
      sub('Llaveros 3D', null, ['/e.jpg']),
      sub('Accesorios 3D', null, ['/f.jpg']),
      sub('Soporte exhibidor de uñas 3D', null, ['/g.jpg']),
      sub('Llaveros', null, ['/h.jpg']),
    ]),
    categoria('unas', 'Exhibidores de uñas 3D', '/u.jpg', [
      sub('Exhibidores de uñas 3D', 'El de siempre', ['/i.jpg']),
    ]),
  ])

  const nombres = servicios.map((s) => s.nombre)

  comprobar(
    'las siete del 3D salen como una sola',
    nombres.filter((n) => n === 'Impresión 3D').length === 1,
    nombres.join(' | ')
  )

  comprobar(
    'y de las dieciséis quedan dos',
    nombres.length === 2,
    nombres.join(' | ')
  )

  comprobar(
    'el exhibidor de uñas ya no está dos veces',
    nombres.filter((n) => n.includes('uñas')).length === 1,
    nombres.join(' | ')
  )

  const tresD = servicios.find((s) => s.nombre === 'Impresión 3D')

  comprobar(
    'el grupo se queda con las fotos de todos',
    tresD?.fotos.length === 7,
    String(tresD?.fotos.length)
  )

  comprobar(
    'y dice las dos categorías donde se hace',
    tresD?.categorias.map((c) => c.slug).join(',') === 'llaveros,rincon',
    tresD?.categorias.map((c) => c.slug).join(',')
  )

  comprobar(
    'el grupo NO hereda el texto de uno de sus miembros',
    tresD?.descripcion === null,
    String(tresD?.descripcion)
  )

  comprobar(
    'el que sí se llama como el grupo conserva su texto',
    servicios.find((s) => s.nombre === 'Exhibidores de uñas 3D')?.descripcion ===
      'El de siempre'
  )
}

{
  // En inglés los nombres llegan traducidos, y tienen que plegar igual.
  const servicios = aServicios([
    categoria('llaveros', 'Keychains', '/ll.jpg', [
      sub('3D phone-stand keychains'),
      sub('3D keychains'),
      sub('Keychains'),
      sub('3D accessories'),
    ]),
  ])

  comprobar(
    'en inglés también se pliegan, y en su idioma',
    servicios.length === 1 && servicios[0]?.nombre === '3D printing',
    servicios.map((s) => s.nombre).join(' | ')
  )
}

{
  // Plegar no puede dejar sin enlaces a un grupo donde sí hay productos.
  const servicios = aServicios(
    [
      categoria('rincon', 'Mi Rincón 3D', '/r.jpg', [
        sub('Accesorios 3D'),
        sub('Llaveros 3D'),
      ]),
    ],
    new Set(['llaveros 3d'])
  )

  comprobar(
    'basta con que uno de los plegados tenga productos',
    servicios[0]?.hayProductos === true
  )
}

{
  // Y una técnica de verdad no se toca.
  const servicios = aServicios([
    categoria('tazas', 'Tazas', '/t.jpg', [sub('Sublimación'), sub('Vinilo')]),
  ])

  comprobar(
    'las técnicas de siempre siguen cada una por su lado',
    servicios.map((s) => s.nombre).join(' | ') === 'Sublimación | Vinilo'
  )
}


console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} comprobacion(es) fallan.\n`)
process.exit(fallos === 0 ? 0 : 1)
