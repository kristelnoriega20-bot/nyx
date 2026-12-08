/**
 * Comprobaciones de los mockups del estudio, sin navegador.
 *
 *     npm run verificar:mockups
 *
 * Cubre lo que decide si el logo cae donde el cliente lo soltó: acotar el
 * recuadro, pasar de la foto al diseño y vuelta, y encajar la foto dentro del
 * lienzo. Lo que toca canvas se comprueba abriendo el estudio.
 */

import {
  caraDe,
  disenoAFoto,
  encajar,
  fotoADiseno,
  mockupDeFila,
  normalizarZona,
  pixelAFoto,
  tieneTrasera,
  ZONA_MINIMA,
  zonaEnPixeles,
  type Mockup,
} from '../lib/estudio/mockups.ts'
import { MOCKUP_DEMO } from '../lib/estudio/mockup-demo.ts'
import { normalizarDiseno, disenoVacio } from '../lib/estudio/tipos.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

/** Dos números iguales hasta la milésima: hay divisiones por medio. */
function casi(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.001
}

console.log('\nEl recuadro imprimible')

comprobar('sin datos sale uno centrado y usable', (() => {
  const z = normalizarZona(undefined)
  return z.ancho >= ZONA_MINIMA && z.alto >= ZONA_MINIMA && z.x + z.ancho <= 100
})())

comprobar(
  'uno que se sale por la derecha se mete dentro',
  (() => {
    const z = normalizarZona({ x: 90, y: 10, ancho: 40, alto: 20 })
    return z.x + z.ancho <= 100 && casi(z.ancho, 40)
  })()
)

comprobar(
  'uno que se sale por abajo se mete dentro',
  (() => {
    const z = normalizarZona({ x: 10, y: 95, ancho: 20, alto: 30 })
    return z.y + z.alto <= 100 && casi(z.alto, 30)
  })()
)

// EL ORDEN IMPORTA, y es el fallo que motiva esta prueba: acotando la posicion
// antes que el tamano, un recuadro que empieza en 90 y mide 40 se queda en 90
// y se sale igual.
comprobar(
  'primero se acota el tamano y luego la posicion',
  (() => {
    const z = normalizarZona({ x: 90, y: 90, ancho: 200, alto: 200 })
    return casi(z.ancho, 100) && casi(z.alto, 100) && casi(z.x, 0) && casi(z.y, 0)
  })()
)

comprobar(
  'uno microscopico sube al minimo para poder volver a cogerlo',
  (() => {
    const z = normalizarZona({ x: 10, y: 10, ancho: 0.2, alto: 0 })
    return z.ancho === ZONA_MINIMA && z.alto === ZONA_MINIMA
  })()
)

comprobar(
  'un ancho que no es numero no envenena la fila',
  (() => {
    const z = normalizarZona({ x: 'diez', y: null, ancho: NaN, alto: Infinity })
    return Number.isFinite(z.x) && Number.isFinite(z.y) && Number.isFinite(z.ancho)
  })()
)

console.log('\nDe la foto al diseno y vuelta')

const zona = { x: 20, y: 30, ancho: 40, alto: 20 }

comprobar(
  'el centro del diseno cae en el centro del recuadro',
  (() => {
    const p = disenoAFoto({ x: 50, y: 50 }, zona)
    return casi(p.x, 40) && casi(p.y, 40)
  })()
)

comprobar(
  'la esquina 0,0 del diseno es la esquina del recuadro',
  (() => {
    const p = disenoAFoto({ x: 0, y: 0 }, zona)
    return casi(p.x, zona.x) && casi(p.y, zona.y)
  })()
)

comprobar(
  'la esquina 100,100 es la otra esquina del recuadro',
  (() => {
    const p = disenoAFoto({ x: 100, y: 100 }, zona)
    return casi(p.x, zona.x + zona.ancho) && casi(p.y, zona.y + zona.alto)
  })()
)

// La ida y la vuelta tienen que cerrar: si no, al soltar el logo salta.
comprobar(
  'ir y volver devuelve el mismo punto',
  [
    { x: 0, y: 0 },
    { x: 12.5, y: 87.25 },
    { x: 50, y: 50 },
    { x: 100, y: 100 },
  ].every((punto) => {
    const vuelta = fotoADiseno(disenoAFoto(punto, zona), zona)
    return casi(vuelta.x, punto.x) && casi(vuelta.y, punto.y)
  })
)

// NO se acota a 0-100 a proposito: el arrastre necesita saber que el dedo se
// ha salido para frenar la capa justo en el borde.
comprobar(
  'un punto fuera del recuadro se nota que esta fuera',
  (() => {
    const p = fotoADiseno({ x: 0, y: 0 }, zona)
    return p.x < 0 && p.y < 0
  })()
)

comprobar(
  'un recuadro sin area devuelve el centro en vez de dividir por cero',
  (() => {
    const p = fotoADiseno({ x: 10, y: 10 }, { x: 0, y: 0, ancho: 0, alto: 0 })
    return p.x === 50 && p.y === 50
  })()
)

console.log('\nComo encaja la foto en el lienzo')

comprobar(
  'una foto mas ancha que el lienzo deja banda arriba y abajo',
  (() => {
    const e = encajar(200, 100, 400, 400)
    return casi(e.ancho, 400) && casi(e.alto, 200) && casi(e.x, 0) && casi(e.y, 100)
  })()
)

comprobar(
  'una foto mas alta deja banda a los lados',
  (() => {
    const e = encajar(100, 200, 400, 400)
    return casi(e.alto, 400) && casi(e.ancho, 200) && casi(e.y, 0) && casi(e.x, 100)
  })()
)

comprobar(
  'la foto nunca se recorta: cabe entera',
  (() => {
    const e = encajar(1080, 1201, 480, 480)
    return e.ancho <= 480.001 && e.alto <= 480.001
  })()
)

comprobar(
  'una foto sin medidas no rompe el encaje',
  (() => {
    const e = encajar(0, 0, 300, 200)
    return casi(e.ancho, 300) && casi(e.alto, 200)
  })()
)

comprobar(
  'el centro de la foto cae en el centro del lienzo',
  (() => {
    const e = encajar(100, 200, 400, 400)
    const p = pixelAFoto(200, 200, e)
    return casi(p.x, 50) && casi(p.y, 50)
  })()
)

comprobar(
  'el recuadro en pixeles cae dentro de la foto encajada',
  (() => {
    const e = encajar(100, 200, 400, 400)
    const z = zonaEnPixeles({ x: 25, y: 10, ancho: 50, alto: 30 }, e)
    return (
      casi(z.x, e.x + 50) &&
      casi(z.y, e.y + 40) &&
      casi(z.ancho, 100) &&
      casi(z.alto, 120)
    )
  })()
)

console.log('\nLas dos caras')

const conTrasera: Mockup = {
  id: 'x',
  nombre: 'Camiseta',
  frontal: { imagenUrl: '/frente.jpg', zona: { x: 10, y: 10, ancho: 20, alto: 20 } },
  trasera: { imagenUrl: '/espalda.jpg', zona: { x: 40, y: 40, ancho: 30, alto: 30 } },
}

comprobar('con reverso, se ofrecen las dos caras', tieneTrasera(conTrasera))
comprobar('sin reverso, no', !tieneTrasera(MOCKUP_DEMO))

comprobar(
  'cada cara devuelve su foto',
  caraDe(conTrasera, 'frontal').imagenUrl === '/frente.jpg' &&
    caraDe(conTrasera, 'trasera').imagenUrl === '/espalda.jpg'
)

// Un diseno guardado con capas en la espalda puede abrirse sobre un mockup al
// que NYX le borro el reverso. Esas capas tienen que pintarse en alguna parte.
comprobar(
  'pedir la espalda de uno que no la tiene devuelve el frente',
  caraDe(MOCKUP_DEMO, 'trasera').imagenUrl === MOCKUP_DEMO.frontal.imagenUrl
)

console.log('\nLo que llega de la base de datos')

comprobar(
  'una fila completa se convierte en mockup',
  (() => {
    const m = mockupDeFila({
      id: 1,
      nombre: 'Taza',
      imagen_url: '/taza.jpg',
      zona_x: 30,
      zona_y: 40,
      zona_ancho: 25,
      zona_alto: 20,
      imagen_trasera_url: null,
    })
    return m !== null && m.id === '1' && m.trasera === null && casi(m.frontal.zona.x, 30)
  })()
)

comprobar(
  'una fila sin foto se descarta en vez de colarse en la lista',
  mockupDeFila({ id: 2, nombre: 'Rota', imagen_url: '' }) === null
)

comprobar(
  'una fila sin nombre no se queda en blanco',
  (() => {
    const m = mockupDeFila({ id: 3, imagen_url: '/x.jpg' })
    return m !== null && m.nombre.length > 0
  })()
)

comprobar(
  'una fila con el recuadro torcido se endereza al leerla',
  (() => {
    const m = mockupDeFila({
      id: 4,
      nombre: 'Torcida',
      imagen_url: '/x.jpg',
      zona_x: 95,
      zona_y: 95,
      zona_ancho: 50,
      zona_alto: 50,
    })
    return (
      m !== null &&
      m.frontal.zona.x + m.frontal.zona.ancho <= 100 &&
      m.frontal.zona.y + m.frontal.zona.alto <= 100
    )
  })()
)

comprobar(
  'el reverso solo existe si tiene foto, no si tiene medidas',
  (() => {
    const m = mockupDeFila({
      id: 5,
      nombre: 'Solo frente',
      imagen_url: '/x.jpg',
      imagen_trasera_url: null,
      zona_trasera_x: 10,
      zona_trasera_y: 10,
      zona_trasera_ancho: 30,
      zona_trasera_alto: 30,
    })
    return m !== null && m.trasera === null
  })()
)

console.log('\nEl mockup dentro del documento del diseno')

comprobar('un diseno nuevo no trae mockup', disenoVacio().mockupId === null)

comprobar(
  'se puede nacer ya sobre un mockup',
  disenoVacio({ mockupId: 'taza-1' }).mockupId === 'taza-1'
)

comprobar(
  'un diseno guardado antes de que existieran los mockups se lee igual',
  normalizarDiseno({ version: 1, modeloId: 'camisa', color: '#FFFFFF', logos: [] }).mockupId ===
    null
)

comprobar(
  'y uno guardado sobre un mockup recuerda cual',
  normalizarDiseno({ version: 1, mockupId: 'taza-1', logos: [] }).mockupId === 'taza-1'
)

comprobar(
  'un mockupId que no es texto no se cuela',
  normalizarDiseno({ version: 1, mockupId: 42, logos: [] }).mockupId === null
)

comprobar(
  'el mockup de prueba es coherente consigo mismo',
  (() => {
    const z = MOCKUP_DEMO.frontal.zona
    return (
      MOCKUP_DEMO.frontal.imagenUrl.startsWith('/') &&
      z.x + z.ancho <= 100 &&
      z.y + z.alto <= 100
    )
  })()
)

console.log(fallos === 0 ? '\nTodo correcto.\n' : `\n${fallos} fallo(s).\n`)
process.exit(fallos === 0 ? 0 : 1)
