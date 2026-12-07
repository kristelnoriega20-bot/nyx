/**
 * Estudio de diseño — arrastrar una capa sobre la prenda.
 *
 * NYX lo pidió así: «que se pueda mover manual, en la computadora con el ratón
 * y en el celular con el dedo, en vez de tocar esos botones». Los preajustes de
 * posición siguen estando, pero ya no son la única forma de colocar un logo.
 *
 * Aquí vive la parte que no necesita ni three ni el navegador: pasar del punto
 * de la malla que el dedo ha tocado al punto del diseño, y decidir qué capa hay
 * debajo. Separado a propósito, porque es justo la parte que se puede
 * comprobar sin abrir una página (ver scripts/verificar-estudio.mts).
 */

import type { Mapeo, Vista } from './tipos'

/** Un sitio del diseño: en qué cara y en qué % de la textura. */
export interface PuntoDiseno {
  vista: Vista
  /** % del ancho de la cara. */
  x: number
  /** % del alto de la cara. */
  y: number
}

/**
 * Del punto de la malla (su UV) al punto del diseño.
 *
 * Es la inversa exacta de lo que hacen `aplicarMapeo` y `componerAtlas`, y hay
 * que leer las dos para que cuadre:
 *
 * - Con `proyeccion`, la textura es un atlas 2:1 con frente|espalda. La U de
 *   [0, 0.5) cae en el frente y la de [0.5, 1] en la espalda, y cada mitad es
 *   la cara completa, así que dentro de su mitad la U se estira por 200. La
 *   espalda sale ya reflejada porque `aplicarMapeo` la reflejó al generar las
 *   UVs: no hay que volver a invertirla aquí.
 * - La V se invierte porque la textura va con `flipY = true`: la V crece hacia
 *   arriba, como la Y del modelo, y el canvas crece hacia abajo.
 * - Con `original` no hay atlas ni espalda —`componerCara` pinta el frente en
 *   todo el mapa— y la textura va sin voltear, así que la V y el canvas crecen
 *   en el mismo sentido.
 */
export function uvAPuntoDeDiseno(u: number, v: number, mapeo: Mapeo): PuntoDiseno {
  if (mapeo === 'original') {
    return { vista: 'frontal', x: u * 100, y: v * 100 }
  }

  const alFrente = u < 0.5

  return {
    vista: alFrente ? 'frontal' : 'trasera',
    x: (alFrente ? u : u - 0.5) * 200,
    y: (1 - v) * 100,
  }
}

/**
 * Una capa vista desde el visor: solo lo que hace falta para poder agarrarla.
 *
 * Un logo y un texto se pintan de forma muy distinta, pero para el dedo son lo
 * mismo: un rectángulo en un sitio. Esto los iguala para no escribir dos veces
 * la misma búsqueda.
 */
export interface CapaAgarrable {
  id: string
  vista: Vista
  /** Centro, en % de la cara. */
  x: number
  y: number
  /** Lo que ocupa, en % de la cara. */
  ancho: number
  alto: number
  /** Grados; hay que deshacerlos para saber si el punto cae dentro. */
  rotacion: number
  /** Mayor va encima: decide cuál se agarra cuando dos se solapan. */
  z: number
}

/**
 * Lado mínimo de la zona que responde al dedo, en % de la cara.
 *
 * Un logo de pecho mide un 14% y uno de manga menos: sobre un móvil de 360 px
 * eso es medio centímetro, y acertarle con el dedo es imposible. Se agranda la
 * zona sensible sin tocar el logo, que se sigue viendo del tamaño que es.
 */
export const AGARRE_MINIMO = 10

/** ¿Cae el punto dentro de la capa? */
function dentroDeLaCapa(capa: CapaAgarrable, punto: PuntoDiseno): boolean {
  const dx = punto.x - capa.x
  const dy = punto.y - capa.y

  // Se deshace la rotación de la capa para comparar contra un rectángulo
  // recto. Sin esto, un texto girado 45° responde en una zona que no es la que
  // se ve, y es de las cosas que más desconciertan.
  const rad = (capa.rotacion * Math.PI) / 180
  const cos = Math.cos(rad)
  const sen = Math.sin(rad)
  const px = dx * cos + dy * sen
  const py = -dx * sen + dy * cos

  const semiAncho = Math.max(capa.ancho, AGARRE_MINIMO) / 2
  const semiAlto = Math.max(capa.alto, AGARRE_MINIMO) / 2

  return Math.abs(px) <= semiAncho && Math.abs(py) <= semiAlto
}

/**
 * La capa que hay bajo el punto, o null si ahí no hay nada.
 *
 * Que devuelva null es tan importante como que acierte: es lo que deja que el
 * mismo gesto sirva para dos cosas. Si el dedo baja sobre un logo, lo mueve; si
 * baja sobre la tela, gira la prenda. Sin esa distinción habría que elegir
 * entre colocar o girar con un botón de modo, que es exactamente el tipo de
 * paso que NYX pidió quitar.
 */
export function capaBajoElPunto(
  capas: CapaAgarrable[],
  punto: PuntoDiseno
): CapaAgarrable | null {
  let elegida: CapaAgarrable | null = null

  for (const capa of capas) {
    if (capa.vista !== punto.vista) continue
    if (!dentroDeLaCapa(capa, punto)) continue
    // >= y no >: con dos capas al mismo nivel se agarra la última, que es la
    // que se pinta encima.
    if (!elegida || capa.z >= elegida.z) elegida = capa
  }

  return elegida
}

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

/**
 * Dónde queda el centro de la capa al arrastrarla.
 *
 * Se guarda la diferencia entre el centro y el punto que se agarró, para que la
 * capa no salte al centrarse en el dedo en cuanto se la toca.
 */
export function centroAlArrastrar(
  punto: PuntoDiseno,
  agarre: { dx: number; dy: number }
): { x: number; y: number } {
  return {
    x: acotar(punto.x + agarre.dx, 0, 100),
    y: acotar(punto.y + agarre.dy, 0, 100),
  }
}
