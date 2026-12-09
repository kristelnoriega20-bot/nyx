/**
 * Comprobaciones del catálogo de productos y de la caja de selección.
 *
 *     npm run verificar:catalogo
 *
 * Cubre las dos partes nuevas del estudio que se pueden comprobar sin
 * navegador: que cada producto del catálogo esté bien formado —su dibujo, sus
 * áreas de impresión y el que el recuadro caiga dentro de la imagen— y la
 * trigonometría de los tiradores, que es de donde salen los números cuando el
 * cliente arrastra una esquina.
 *
 * Lo que toca canvas —medir un texto, componer— se comprueba abriendo el
 * estudio; aquí solo entra lo que es aritmética.
 */

import {
  areaDe,
  buscarProductoCatalogo,
  caraCatalogo,
  CATALOGO,
  miniaturaCatalogo,
  mockupDeCatalogo,
  svgADataUrl,
} from '../lib/estudio/catalogo.ts'
import {
  aLienzo,
  aLocal,
  anguloAlRotar,
  AGARRE_MINIMO_PX,
  cajaEnPixeles,
  capaBajoElPuntoPx,
  estirarRecuadro,
  factorAlEscalar,
  imantarAngulo,
  tiradorBajoElPunto,
  tiradoresDe,
  type Caja,
} from '../lib/estudio/seleccion.ts'
import type { CapaAgarrable } from '../lib/estudio/arrastre.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

function casi(a: number, b: number, margen = 0.01): boolean {
  return Math.abs(a - b) <= margen
}

// ---------------------------------------------------------------------------

console.log('\nEl catálogo')

comprobar('están los seis productos del catálogo', CATALOGO.length === 6)

comprobar(
  'ningún id se repite',
  new Set(CATALOGO.map((p) => p.id)).size === CATALOGO.length
)

for (const p of CATALOGO) {
  const caras = [p.frontal, ...(p.trasera ? [p.trasera] : [])]

  comprobar(`«${p.id}» tiene al menos un área por cara`, caras.every((c) => c.areas.length > 0))

  comprobar(
    `«${p.id}» no repite ids de área dentro de una cara`,
    caras.every((c) => new Set(c.areas.map((a) => a.id)).size === c.areas.length)
  )

  // Esta es la que importa: un área que se sale de la imagen deja al cliente
  // colocando el logo sobre el fondo, fuera del producto.
  comprobar(
    `«${p.id}» tiene todas las áreas dentro de la imagen`,
    caras.every((c) =>
      c.areas.every(
        (a) =>
          a.zona.x >= 0 &&
          a.zona.y >= 0 &&
          a.zona.ancho >= 4 &&
          a.zona.alto >= 4 &&
          a.zona.x + a.zona.ancho <= 100 &&
          a.zona.y + a.zona.alto <= 100
      )
    )
  )

  const svg = p.frontal.dibujar('#123456')
  comprobar(
    `«${p.id}» dibuja un SVG con tamaño propio`,
    svg.startsWith('<svg') && svg.includes('width="1000"') && svg.includes('height="1000"'),
    svg.slice(0, 60)
  )

  comprobar(`«${p.id}» usa el color que se le pide`, svg.includes('#123456'))
}

// El fallo que costó encontrar: con identificadores iguales, dos dibujos en la
// misma página se recortan contra el primero y salen trozos de otro producto.
const identificadores = CATALOGO.flatMap((p) =>
  [p.frontal, p.trasera]
    .filter((c) => c !== null)
    .flatMap((c) => [...c!.dibujar('#000000').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
)

comprobar(
  'ningún identificador interno se repite entre productos',
  new Set(identificadores).size === identificadores.length,
  identificadores.filter((x, i) => identificadores.indexOf(x) !== i).join(', ')
)

console.log('\nEl mismo dibujo, vestido de mockup')

const camiseta = CATALOGO[0]
const mockup = mockupDeCatalogo(camiseta, '#FF0000', null)

comprobar('el id lleva delante de dónde sale', mockup.id === 'catalogo:' + camiseta.id)
comprobar('la imagen viaja en una URL de datos', mockup.frontal.imagenUrl.startsWith('data:image/svg+xml'))
comprobar('el almohadilla del color va escapado', mockup.frontal.imagenUrl.includes('%23FF0000'))
comprobar('una camiseta tiene reverso', mockup.trasera !== null)
comprobar(
  'un termo no',
  mockupDeCatalogo(buscarProductoCatalogo('termo')!, '#FFFFFF', null).trasera === null
)

comprobar(
  'sin área elegida se usa la primera de la cara',
  mockup.frontal.zona.x === camiseta.frontal.areas[0].zona.x
)

comprobar(
  'y con una elegida, la suya',
  mockupDeCatalogo(camiseta, '#FFFFFF', 'pecho-izq').frontal.zona.ancho ===
    camiseta.frontal.areas.find((a) => a.id === 'pecho-izq')!.zona.ancho
)

comprobar(
  'un área que no existe en esta cara cae en la principal',
  areaDe(caraCatalogo(camiseta, 'trasera'), 'pecho-izq').id === 'espalda'
)

comprobar(
  'el mismo producto y color dan siempre la misma URL',
  miniaturaCatalogo(camiseta, '#0B0B0B') === miniaturaCatalogo(camiseta, '#0B0B0B')
)

comprobar(
  'y dos colores distintos, URLs distintas',
  miniaturaCatalogo(camiseta, '#0B0B0B') !== miniaturaCatalogo(camiseta, '#FFFFFF')
)

comprobar('escapar un SVG no deja comillas sueltas', !svgADataUrl('<svg a="b"/>').includes('"'))

// ---------------------------------------------------------------------------

console.log('\nLa caja de selección')

const AREA = { x: 100, y: 50, ancho: 200, alto: 400 }

const capa = (extra: Partial<CapaAgarrable> = {}): CapaAgarrable => ({
  id: 'c1',
  vista: 'frontal',
  x: 50,
  y: 50,
  ancho: 40,
  alto: 20,
  rotacion: 0,
  z: 0,
  ...extra,
})

const caja = cajaEnPixeles(capa(), AREA)

comprobar('el centro cae donde dice el porcentaje', caja.cx === 200 && caja.cy === 250)
comprobar('el ancho se mide contra el ancho del área', caja.ancho === 80)
comprobar('y el alto contra el alto, que no es el mismo número', caja.alto === 80)

comprobar(
  'ir al sistema de la capa y volver deja el punto donde estaba',
  (() => {
    const girada: Caja = { ...caja, rotacion: 37 }
    const local = aLocal(girada, 123, 456)
    const vuelta = aLienzo(girada, local.x, local.y)
    return casi(vuelta.x, 123, 0.0001) && casi(vuelta.y, 456, 0.0001)
  })()
)

const tiradores = tiradoresDe(caja)

comprobar('hay cuatro esquinas y un tirador de girar', tiradores.length === 5)
comprobar(
  'el de girar cuelga por encima del borde de arriba',
  tiradores[4].tipo === 'rotar' && tiradores[4].y < caja.cy - caja.alto / 2
)

comprobar(
  'las esquinas están en las esquinas',
  tiradores.some((t) => casi(t.x, 160) && casi(t.y, 210)) &&
    tiradores.some((t) => casi(t.x, 240) && casi(t.y, 290))
)

comprobar(
  'girando la caja, los tiradores giran con ella',
  (() => {
    const t = tiradoresDe({ ...caja, rotacion: 90 })
    // A 90° el tirador de girar deja de estar arriba y pasa a estar a la
    // derecha; si no lo hiciera, se agarraría el aire.
    return casi(t[4].x, caja.cx + caja.alto / 2 + 34) && casi(t[4].y, caja.cy)
  })()
)

comprobar(
  'el de girar gana cuando se amontonan',
  (() => {
    const chica = cajaEnPixeles(capa({ ancho: 1, alto: 1 }), AREA)
    const t = tiradoresDe(chica)
    return tiradorBajoElPunto(t, chica.cx, chica.cy - 34)?.tipo === 'rotar'
  })()
)

comprobar('lejos de todo no hay tirador', tiradorBajoElPunto(tiradores, 0, 0) === null)

console.log('\nEscalar y girar')

comprobar(
  'arrastrar la esquina al doble de distancia duplica el tamaño',
  casi(factorAlEscalar(caja, caja.cx + caja.ancho, caja.cy), 2)
)

comprobar(
  'manda el eje que más se ha estirado',
  casi(factorAlEscalar(caja, caja.cx + caja.ancho, caja.cy + caja.alto * 1.5), 3)
)

comprobar('el factor nunca llega a cero', factorAlEscalar(caja, caja.cx, caja.cy) > 0)

comprobar(
  'con el puntero justo encima del centro, la capa queda recta',
  casi(anguloAlRotar(caja, caja.cx, caja.cy - 100), 0)
)

comprobar(
  'a la derecha del centro son noventa grados',
  casi(anguloAlRotar(caja, caja.cx + 100, caja.cy), 90)
)

comprobar(
  'el ángulo se queda entre -180 y 180',
  (() => {
    const a = anguloAlRotar(caja, caja.cx - 1, caja.cy + 100)
    return a >= -180 && a <= 180
  })()
)

comprobar('44 grados se imantan a 45', imantarAngulo(44) === 45)
comprobar('pero 38 se quedan en 38', imantarAngulo(38) === 38)
comprobar('y el cero sigue siendo cero', imantarAngulo(0.5) === 0)

console.log('\nQué hay bajo el dedo')

comprobar(
  'en el centro de la capa, la capa',
  capaBajoElPuntoPx([capa()], AREA, 200, 250, 'frontal')?.id === 'c1'
)

comprobar(
  'fuera de ella, nada',
  capaBajoElPuntoPx([capa()], AREA, 100, 60, 'frontal') === null
)

comprobar(
  'en la otra cara, nada',
  capaBajoElPuntoPx([capa()], AREA, 200, 250, 'trasera') === null
)

comprobar(
  'una capa diminuta responde igual, porque el dedo no afina',
  (() => {
    const chica = capa({ ancho: 0.5, alto: 0.5 })
    // Justo al borde del mínimo: dentro responde y un poco más allá ya no.
    const dentro = capaBajoElPuntoPx([chica], AREA, 200 + AGARRE_MINIMO_PX / 2 - 1, 250, 'frontal')
    const fuera = capaBajoElPuntoPx([chica], AREA, 200 + AGARRE_MINIMO_PX / 2 + 1, 250, 'frontal')
    return dentro?.id === 'c1' && fuera === null
  })()
)

comprobar(
  'con dos encima, se agarra la de arriba',
  capaBajoElPuntoPx(
    [capa({ id: 'abajo', z: 0 }), capa({ id: 'arriba', z: 5 })],
    AREA,
    200,
    250,
    'frontal'
  )?.id === 'arriba'
)

comprobar(
  'una capa girada responde donde se ve, no donde estaría sin girar',
  (() => {
    const girada = capa({ ancho: 60, alto: 5, rotacion: 90 })
    // Alta y estrecha tras girarla: responde arriba y abajo del centro, no a
    // los lados. Sin deshacer la rotación daría justo lo contrario.
    const arriba = capaBajoElPuntoPx([girada], AREA, 200, 250 - 50, 'frontal')
    return arriba?.id === 'c1'
  })()
)

console.log('\nEstirar el recuadro de una foto propia')

const ZONA = { x: 20, y: 20, ancho: 40, alto: 40 }

comprobar(
  'tirando del lado derecho solo cambia el ancho',
  (() => {
    const r = estirarRecuadro(ZONA, 'e', 80, 0)
    return r.x === 20 && r.y === 20 && r.ancho === 60 && r.alto === 40
  })()
)

comprobar(
  'tirando del izquierdo, el borde derecho se queda clavado',
  (() => {
    const r = estirarRecuadro(ZONA, 'o', 10, 0)
    return r.x === 10 && r.ancho === 50 && r.x + r.ancho === ZONA.x + ZONA.ancho
  })()
)

comprobar(
  'no se puede sacar el recuadro de la foto',
  (() => {
    const r = estirarRecuadro(ZONA, 'se', 500, 500)
    return r.x + r.ancho <= 100 && r.y + r.alto <= 100
  })()
)

comprobar(
  'ni cruzarlo sobre sí mismo',
  (() => {
    const r = estirarRecuadro(ZONA, 'o', 95, 0)
    return r.ancho >= 4 && r.x <= ZONA.x + ZONA.ancho
  })()
)

comprobar(
  'una esquina mueve los dos lados a la vez',
  (() => {
    const r = estirarRecuadro(ZONA, 'no', 10, 12)
    return r.x === 10 && r.y === 12 && r.ancho === 50 && r.alto === 48
  })()
)

// ---------------------------------------------------------------------------

if (fallos > 0) {
  console.log(`\n${fallos} comprobacion(es) fallan.\n`)
  process.exit(1)
}

console.log('\nTodo correcto.\n')
