/**
 * Estudio de diseño — la caja de selección y sus tiradores.
 *
 * Lo pidió el cliente así: «al seleccionar un logo, mostrar un cuadro
 * delimitador con controles visuales para modificarlo directamente sobre el
 * mockup, sin depender únicamente de controles numéricos». Es la diferencia
 * entre un formulario con deslizadores y algo que se siente como Canva.
 *
 * POR QUÉ LAS CUENTAS VAN EN PÍXELES Y NO EN PORCENTAJE
 *
 * El documento de capas vive en % del área imprimible, y ahí una rotación
 * miente: cuando el área es apaisada —el frente de una taza— el % de ancho y
 * el % de alto no miden lo mismo, así que un rectángulo girado 30° en
 * porcentaje sale sesgado, no girado. El compositor no pinta así: pinta
 * trasladando y girando en PÍXELES del área. De modo que la caja exacta,
 * la que coincide píxel a píxel con lo que se ve, es la de píxeles.
 *
 * Aquí no se toca el DOM ni se mide texto: entran capas ya medidas y un
 * rectángulo, y salen números. Así se comprueba con `npm run verificar`.
 */

import type { CapaAgarrable } from './arrastre'

/** El rectángulo del área imprimible dentro del lienzo, en píxeles. */
export interface Rect {
  x: number
  y: number
  ancho: number
  alto: number
}

/** Una capa dibujada: su centro, lo que ocupa y cuánto está girada. */
export interface Caja {
  cx: number
  cy: number
  ancho: number
  alto: number
  /** Grados. */
  rotacion: number
}

export type TipoTirador = 'escalar' | 'rotar'

export interface Tirador {
  tipo: TipoTirador
  /** Cuál de las cuatro esquinas, para poder dibujar el cursor que toca. */
  esquina: 'ne' | 'nw' | 'se' | 'sw' | null
  x: number
  y: number
}

/**
 * Cuánto se separa el tirador de girar del borde de arriba, en píxeles.
 *
 * Separado y no encima de la esquina porque si no, girar y escalar caen en el
 * mismo sitio y el dedo acierta el que no era la mitad de las veces.
 */
export const BRAZO_ROTAR = 34

/**
 * El radio con el que un tirador responde al puntero, en píxeles.
 *
 * Generoso a propósito: el cuadradito se dibuja de 10 px porque uno de 22
 * taparía el diseño, pero el dedo no acierta un objetivo de 10 px. Lo que se
 * ve y lo que responde no tienen por qué medir lo mismo.
 */
export const RADIO_TIRADOR = 22

/**
 * El lado mínimo que responde al puntero, en píxeles.
 *
 * Antes este mínimo estaba en % del área —un 10%—, y eso daba un objetivo
 * distinto en cada producto: el 10% del frente de un termo son cuatro
 * milímetros en un móvil. En píxeles es siempre el mismo, que es lo que
 * decide si el dedo acierta.
 */
export const AGARRE_MINIMO_PX = 40

function radianes(grados: number): number {
  return (grados * Math.PI) / 180
}

/**
 * La caja de una capa, en píxeles del lienzo.
 *
 * `capa` llega medida en % del área: el ancho en % del ancho y el alto en %
 * del alto, que es como las devuelve `capasAgarrablesEnZona`.
 */
export function cajaEnPixeles(capa: CapaAgarrable, area: Rect): Caja {
  return {
    cx: area.x + (capa.x / 100) * area.ancho,
    cy: area.y + (capa.y / 100) * area.alto,
    ancho: (capa.ancho / 100) * area.ancho,
    alto: (capa.alto / 100) * area.alto,
    rotacion: capa.rotacion,
  }
}

/** Lleva un punto del lienzo al sistema de la caja: sin girar y centrado. */
export function aLocal(caja: Caja, px: number, py: number): { x: number; y: number } {
  const dx = px - caja.cx
  const dy = py - caja.cy
  const rad = radianes(caja.rotacion)
  const cos = Math.cos(rad)
  const sen = Math.sin(rad)

  return { x: dx * cos + dy * sen, y: -dx * sen + dy * cos }
}

/** Y la vuelta: de un punto de la caja a un punto del lienzo. */
export function aLienzo(caja: Caja, x: number, y: number): { x: number; y: number } {
  const rad = radianes(caja.rotacion)
  const cos = Math.cos(rad)
  const sen = Math.sin(rad)

  return {
    x: caja.cx + x * cos - y * sen,
    y: caja.cy + x * sen + y * cos,
  }
}

/**
 * Los cinco tiradores: cuatro esquinas para el tamaño y uno arriba para girar.
 *
 * Solo las esquinas, sin los puntos medios de los lados. Los lados estiran en
 * un eje y deforman, y un logo deformado es lo primero que nota un cliente;
 * el propio cliente lo pidió: «mantener sus proporciones originales».
 */
export function tiradoresDe(caja: Caja): Tirador[] {
  const sx = caja.ancho / 2
  const sy = caja.alto / 2

  const esquinas: { esquina: Tirador['esquina']; x: number; y: number }[] = [
    { esquina: 'nw', x: -sx, y: -sy },
    { esquina: 'ne', x: sx, y: -sy },
    { esquina: 'se', x: sx, y: sy },
    { esquina: 'sw', x: -sx, y: sy },
  ]

  const tiradores: Tirador[] = esquinas.map((e) => ({
    tipo: 'escalar' as const,
    esquina: e.esquina,
    ...aLienzo(caja, e.x, e.y),
  }))

  tiradores.push({
    tipo: 'rotar',
    esquina: null,
    ...aLienzo(caja, 0, -sy - BRAZO_ROTAR),
  })

  return tiradores
}

/**
 * El tirador que hay bajo el punto, si hay alguno.
 *
 * El de girar se mira ANTES que las esquinas: con una capa muy pequeña los
 * cinco se amontonan, y si ganara una esquina no habría forma de girarla.
 */
export function tiradorBajoElPunto(
  tiradores: Tirador[],
  px: number,
  py: number,
  radio = RADIO_TIRADOR
): Tirador | null {
  const cerca = (t: Tirador) => Math.hypot(t.x - px, t.y - py) <= radio

  return tiradores.find((t) => t.tipo === 'rotar' && cerca(t)) ?? tiradores.find(cerca) ?? null
}

/**
 * Cuánto hay que multiplicar el tamaño de la capa al arrastrar una esquina.
 *
 * Se toma el eje que MÁS se ha estirado y no la diagonal: arrastrar en
 * horizontal sobre una capa apaisada apenas movería la diagonal, y la capa
 * parecería atascada.
 *
 * El mínimo no es cero sino una décima: con factor cero la capa desaparece y
 * ya no hay nada que volver a agarrar para deshacerlo.
 */
export function factorAlEscalar(caja: Caja, px: number, py: number): number {
  const semiAncho = caja.ancho / 2
  const semiAlto = caja.alto / 2
  if (semiAncho <= 0 || semiAlto <= 0) return 1

  const local = aLocal(caja, px, py)

  return Math.max(0.1, Math.max(Math.abs(local.x) / semiAncho, Math.abs(local.y) / semiAlto))
}

/**
 * El ángulo al que queda la capa mientras se arrastra el tirador de girar.
 *
 * Se suma 90 porque el tirador cuelga ARRIBA de la caja: con el puntero justo
 * encima del centro, el ángulo del vector es -90° y la capa tiene que quedarse
 * a 0.
 */
export function anguloAlRotar(caja: Caja, px: number, py: number): number {
  const grados = (Math.atan2(py - caja.cy, px - caja.cx) * 180) / Math.PI + 90

  // A -180..180, que es el rango del deslizador del panel: sin esto el valor
  // salta a 270 y el deslizador se va al tope sin que la capa se mueva.
  return ((grados + 540) % 360) - 180
}

/**
 * Redondea el ángulo a múltiplos de 15° cuando está muy cerca de uno.
 *
 * Nadie coloca un logo a 44°: quien gira a ojo quiere 45, o 90, o volver a 0.
 * El margen es estrecho —tres grados— para que a propósito se pueda poner 44
 * y no se note que el imán existe salvo cuando ayuda.
 */
export function imantarAngulo(grados: number, margen = 3): number {
  const cerca = Math.round(grados / 15) * 15
  return Math.abs(grados - cerca) <= margen ? cerca : grados
}

/**
 * La capa que hay bajo el punto, medida en píxeles.
 *
 * Es la hermana de `capaBajoElPunto` para el lienzo 2D, y existe por lo que
 * explica la cabecera: en píxeles la caja coincide con lo que se ve aunque la
 * capa esté girada y el área no sea cuadrada.
 *
 * Devolver null es parte del trabajo: es lo que deja que un clic en la tela
 * quite la selección en vez de mover algo sin querer.
 */
export function capaBajoElPuntoPx(
  capas: CapaAgarrable[],
  area: Rect,
  px: number,
  py: number,
  vista: string
): CapaAgarrable | null {
  let elegida: CapaAgarrable | null = null

  for (const capa of capas) {
    if (capa.vista !== vista) continue

    const caja = cajaEnPixeles(capa, area)
    const local = aLocal(caja, px, py)

    const semiAncho = Math.max(caja.ancho, AGARRE_MINIMO_PX) / 2
    const semiAlto = Math.max(caja.alto, AGARRE_MINIMO_PX) / 2

    if (Math.abs(local.x) > semiAncho || Math.abs(local.y) > semiAlto) continue

    // >= y no >: con dos capas al mismo nivel gana la última, que es la que
    // se pinta encima.
    if (!elegida || capa.z >= elegida.z) elegida = capa
  }

  return elegida
}

// ---------------------------------------------------------------------------
// El recuadro imprimible, cuando es el cliente quien lo mueve
// ---------------------------------------------------------------------------

/** Los ocho tiradores de un rectángulo recto, más el de moverlo entero. */
export type LadoRecuadro = 'n' | 's' | 'e' | 'o' | 'ne' | 'no' | 'se' | 'so'

/**
 * Estira un rectángulo por uno de sus lados o esquinas.
 *
 * Todo en % de la foto. Las dos reglas que parecen detalles y no lo son:
 *
 * 1. El borde que NO se arrastra se queda clavado. Si se recalculara desde el
 *    centro, estirar por la derecha movería también la izquierda y el
 *    recuadro «huiría» del dedo.
 * 2. El tamaño se acota antes que la posición. Acotando al revés, un
 *    rectángulo que empieza en 90 y mide 40 se quedaría en 90 y se saldría
 *    igual; es el mismo orden que sigue `normalizarZona`.
 */
export function estirarRecuadro(
  zona: Rect,
  lado: LadoRecuadro,
  x: number,
  y: number,
  minimo = 4
): Rect {
  let { x: zx, y: zy, ancho, alto } = zona

  const derecha = zx + ancho
  const abajo = zy + alto

  if (lado.includes('o')) {
    const nuevo = Math.min(Math.max(x, 0), derecha - minimo)
    ancho = derecha - nuevo
    zx = nuevo
  }

  if (lado.includes('e')) {
    ancho = Math.min(Math.max(x, zx + minimo), 100) - zx
  }

  if (lado.includes('n')) {
    const nuevo = Math.min(Math.max(y, 0), abajo - minimo)
    alto = abajo - nuevo
    zy = nuevo
  }

  if (lado.includes('s')) {
    alto = Math.min(Math.max(y, zy + minimo), 100) - zy
  }

  return { x: zx, y: zy, ancho, alto }
}
