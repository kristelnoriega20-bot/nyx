/**
 * Estudio de diseño — catálogo de productos de serie.
 *
 * POR QUÉ SON DIBUJOS Y NO FOTOGRAFÍAS
 *
 * El estudio ya sabía diseñar sobre una foto que NYX sube desde el panel, y
 * eso se queda: una foto del producto real es insustituible para enseñar el
 * acabado. Pero el cliente pidió una galería de ocho productos disponibles
 * desde el primer momento, y una foto no sirve para eso por dos motivos.
 *
 * El primero es que no se puede recolorear. Cambiar el color del producto es
 * de lo que más se pide, y sobre una fotografía no hay forma honesta de
 * hacerlo: teñir los píxeles de una camiseta blanca da un gris sucio, y teñir
 * una negra no da nada. Un dibujo vectorial se pinta del color que se le
 * diga y las sombras siguen en su sitio, porque el volumen va aparte, en
 * capas de negro y blanco translúcidos por encima.
 *
 * El segundo es el peso. Ocho fotos de producto en buena resolución son
 * varios megabytes que hay que alojar, servir y esperar. Estos dibujos pesan
 * unos pocos kilobytes cada uno, se generan en el navegador y no viajan por
 * la red.
 *
 * CÓMO SE ENCHUFA CON LO QUE YA HABÍA
 *
 * Un producto del catálogo se convierte en un `Mockup` —la misma forma que
 * tiene una foto subida desde el panel— cuya imagen es el SVG metido en una
 * URL de datos. De ahí para abajo no hay dos caminos: el lienzo, el
 * compositor, el arrastre y la exportación tratan un producto de serie
 * exactamente igual que una foto. Esa es la razón de hacerlo así y no con un
 * componente aparte que dibuje vectores: un segundo camino se habría quedado
 * atrás a la primera mejora del primero.
 */

import type { Mockup, ZonaImpresion } from './mockups'
import type { Vista } from './tipos'

// ---------------------------------------------------------------------------
// Forma del dato
// ---------------------------------------------------------------------------

/**
 * Un sitio del producto donde se puede imprimir.
 *
 * Son varios por cara porque imprimir no es colocar: el pecho izquierdo de un
 * polo y su frente entero son dos trabajos distintos, con precios distintos,
 * y el cliente los elige antes de colocar nada. Al cambiar de área, el diseño
 * se recoloca solo dentro del área nueva, porque las capas se guardan en % del
 * área y no de la foto.
 */
export interface AreaImpresion {
  id: string
  /** En español; el que se enseña sale del diccionario. */
  nombre: string
  zona: ZonaImpresion
}

export interface CaraCatalogo {
  /** Devuelve el SVG del producto de este color. */
  dibujar: (color: string) => string
  /** La primera es la que se usa al abrir. */
  areas: AreaImpresion[]
}

export interface ProductoCatalogo {
  id: string
  /** En español; el que se enseña sale del diccionario. */
  nombre: string
  /**
   * Si tiene sentido cambiarle el color.
   *
   * Una taza esmaltada y un termo se venden en blanco y en negro, y una
   * camiseta en veinte colores. Enseñar la paleta entera para un producto que
   * no se fabrica así promete algo que luego no se puede servir.
   */
  recolorable: boolean
  /** El color con el que se abre. */
  colorSugerido: string
  frontal: CaraCatalogo
  /** Falta cuando el producto no tiene reverso que enseñar. */
  trasera: CaraCatalogo | null
}

// ---------------------------------------------------------------------------
// Herramientas de dibujo
//
// Todo se dibuja sobre un lienzo cuadrado de 1000. Cuadrado a propósito: así
// las zonas de impresión se escriben en el mismo % para todos los productos y
// se pueden comparar de un vistazo, en vez de tener que recordar la proporción
// de cada uno.
// ---------------------------------------------------------------------------

const LADO = 1000

/** Negro translúcido: hace sombra sobre cualquier color de producto. */
function sombra(d: string, opacidad = 0.1): string {
  return `<path d="${d}" fill="#000" opacity="${opacidad}"/>`
}

/** Blanco translúcido: hace brillo sobre cualquier color de producto. */
function luz(d: string, opacidad = 0.12): string {
  return `<path d="${d}" fill="#fff" opacity="${opacidad}"/>`
}

/** Una costura o un pliegue: una línea que no rellena. */
function linea(d: string, opacidad = 0.12, grosor = 3, color = '#000'): string {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacidad}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round"/>`
}

interface Lamina {
  /** Sufijo de los identificadores internos; ver `lamina`. */
  clave: string
  /** El contorno del producto: lo que se pinta del color elegido. */
  cuerpo: string
  color: string
  /** Se pinta ANTES del cuerpo: asas, capuchas, lo que queda detrás. */
  detras?: string
  /** Se pinta recortado al cuerpo: sombras y pliegues que no deben salirse. */
  dentro?: string
  /** Se pinta después y sin recortar: cuellos, viseras, tapas. */
  encima?: string
  /** La sombra que el producto proyecta en el suelo. */
  suelo?: { cx: number; cy: number; rx: number; ry: number }
}

/**
 * Arma el SVG de un producto.
 *
 * El degradado de volumen se aplica RECORTADO al cuerpo y no como un
 * rectángulo encima: sin recortar, el oscurecido de los bordes se salía del
 * producto y se veía como una mancha rectangular sobre el fondo.
 *
 * Lleva `width` y `height` además del `viewBox` porque un SVG sin tamaño
 * propio, metido en una URL de datos y dibujado en un canvas, sale con
 * dimensiones cero en Firefox: la imagen carga, no da error y no se ve nada.
 *
 * CADA LÁMINA LLEVA SUS PROPIOS IDENTIFICADORES, y no un «recorte» a secas.
 *
 * En el estudio cada producto viaja en su propia URL de datos, que es un
 * documento aparte, así que ahí no se pisarían. Pero en cuanto dos de estos
 * dibujos conviven en la misma página —una galería de miniaturas incrustadas,
 * que es justo lo que se quiere poder hacer— el navegador resuelve TODOS los
 * `url(#recorte)` contra el primero que encontró: la gorra salía recortada
 * contra la silueta de la camiseta, con dos alas blancas a los lados. El
 * sufijo sale de la clave del producto y no de un contador, para que el mismo
 * producto genere siempre el mismo texto: la URL de datos es la clave con la
 * que el lienzo guarda la imagen ya cargada, y una URL que cambia en cada
 * repintado llenaría esa caché de copias.
 */
function lamina({
  clave,
  cuerpo,
  color,
  detras = '',
  dentro = '',
  encima = '',
  suelo,
}: Lamina): string {
  const sombraSuelo = suelo
    ? `<ellipse cx="${suelo.cx}" cy="${suelo.cy}" rx="${suelo.rx}" ry="${suelo.ry}" fill="#000" opacity="0.13" filter="url(#dif-${clave})"/>`
    : ''

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}" width="${LADO}" height="${LADO}">`,
    '<defs>',
    // El degradado de cilindro: oscuro en los dos bordes y claro algo a la
    // izquierda del centro, que es donde cae la luz en un estudio de fotos.
    `<linearGradient id="vol-${clave}" x1="0" y1="0" x2="1" y2="0">`,
    '<stop offset="0" stop-color="#000" stop-opacity="0.22"/>',
    '<stop offset="0.14" stop-color="#000" stop-opacity="0.06"/>',
    '<stop offset="0.36" stop-color="#fff" stop-opacity="0.14"/>',
    '<stop offset="0.62" stop-color="#fff" stop-opacity="0.02"/>',
    '<stop offset="0.86" stop-color="#000" stop-opacity="0.08"/>',
    '<stop offset="1" stop-color="#000" stop-opacity="0.24"/>',
    '</linearGradient>',
    `<filter id="dif-${clave}" x="-40%" y="-200%" width="180%" height="500%">`,
    '<feGaussianBlur stdDeviation="14"/>',
    '</filter>',
    `<clipPath id="rec-${clave}"><path d="${cuerpo}"/></clipPath>`,
    '</defs>',
    sombraSuelo,
    detras,
    // El contorno fino es lo que separa un producto blanco del fondo blanco
    // del lienzo. Sin él, una camiseta blanca desaparece.
    `<path d="${cuerpo}" fill="${color}" stroke="#000" stroke-opacity="0.2" stroke-width="2.5"/>`,
    `<g clip-path="url(#rec-${clave})">`,
    `<rect x="0" y="0" width="${LADO}" height="${LADO}" fill="url(#vol-${clave})"/>`,
    dentro,
    '</g>',
    encima,
    '</svg>',
  ].join('')
}

/**
 * El SVG, listo para usarse como `src` de una imagen.
 *
 * Va en texto escapado y no en base64 porque así se lee al depurar y porque
 * base64 engorda un tercio lo que ya es texto. El `#` de cada color TIENE que
 * escaparse: sin escapar corta la URL y la imagen sale vacía, que es
 * exactamente el fallo que parece un problema de dibujo y no lo es.
 */
export function svgADataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

// ---------------------------------------------------------------------------
// Camiseta
// ---------------------------------------------------------------------------

/**
 * EL HOMBRO VA REDONDEADO, no en ángulo.
 *
 * La primera versión iba del hombro a la punta de la manga en línea recta, y
 * la sisa salía en escuadra. Es un detalle de nada y sin embargo es lo que
 * hacía que la prenda se viera dibujada y no fotografiada: una manga montada
 * sube por encima del hombro y cae, y esa curva es lo primero que el ojo
 * reconoce como «camiseta» y no como «pictograma de camiseta».
 */
const TEE_FRENTE =
  'M 352 212 C 395 240 440 254 500 254 C 560 254 605 240 648 212 C 700 220 770 256 800 320 L 752 440 L 688 414 L 688 830 Q 688 852 666 852 L 334 852 Q 312 852 312 830 L 312 414 L 248 440 L 200 320 C 230 256 300 220 352 212 Z'

const TEE_ESPALDA =
  'M 352 212 C 395 230 440 238 500 238 C 560 238 605 230 648 212 C 700 220 770 256 800 320 L 752 440 L 688 414 L 688 830 Q 688 852 666 852 L 334 852 Q 312 852 312 830 L 312 414 L 248 440 L 200 320 C 230 256 300 220 352 212 Z'

/** Costuras de manga, bajo y pliegues: lo que comparten todas las camisetas. */
const TEE_DETALLE = [
  linea('M 688 412 C 674 344 664 272 650 216', 0.13),
  linea('M 312 412 C 326 344 336 272 350 216', 0.13),
  linea('M 312 812 L 688 812', 0.09),
  linea('M 254 424 C 290 436 316 440 316 440', 0.09),
  linea('M 746 424 C 710 436 684 440 684 440', 0.09),
  sombra('M 312 414 L 356 428 L 342 852 L 312 852 Z', 0.05),
  sombra('M 688 414 L 644 428 L 658 852 L 688 852 Z', 0.06),
  luz('M 430 300 C 470 290 530 290 570 300 L 560 700 L 440 700 Z', 0.05),
].join('')

function cuelloTee(d: string, color: string): string {
  return [
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="22" stroke-linecap="round"/>`,
    `<path d="${d}" fill="none" stroke="#000" stroke-opacity="0.16" stroke-width="22" stroke-linecap="round"/>`,
    `<path d="${d}" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="2.5" stroke-linecap="round"/>`,
  ].join('')
}

const CAMISETA: ProductoCatalogo = {
  id: 'camiseta',
  nombre: 'Camiseta',
  recolorable: true,
  colorSugerido: '#FFFFFF',
  frontal: {
    dibujar: (color) =>
      lamina({
        clave: 'tee-f',
        cuerpo: TEE_FRENTE,
        color,
        dentro: TEE_DETALLE,
        encima: cuelloTee(
          'M 352 212 C 395 240 440 254 500 254 C 560 254 605 240 648 212',
          color
        ),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 31, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 39, y: 31, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 34, y: 29, ancho: 32, alto: 42 } },
    ],
  },
  trasera: {
    dibujar: (color) =>
      lamina({
        clave: 'tee-t',
        cuerpo: TEE_ESPALDA,
        color,
        dentro: TEE_DETALLE,
        encima: cuelloTee(
          'M 352 212 C 395 230 440 238 500 238 C 560 238 605 230 648 212',
          color
        ),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      { id: 'espalda', nombre: 'Espalda', zona: { x: 34, y: 30, ancho: 32, alto: 42 } },
      { id: 'nuca', nombre: 'Nuca', zona: { x: 44, y: 26, ancho: 12, alto: 7 } },
    ],
  },
}

// ---------------------------------------------------------------------------
// Camiseta polo
// ---------------------------------------------------------------------------

const POLO_FRENTE =
  'M 352 212 C 395 236 440 248 500 248 C 560 248 605 236 648 212 C 700 220 770 256 800 320 L 752 440 L 688 414 L 688 830 Q 688 852 666 852 L 334 852 Q 312 852 312 830 L 312 414 L 248 440 L 200 320 C 230 256 300 220 352 212 Z'

const POLO: ProductoCatalogo = {
  id: 'polo',
  nombre: 'Camiseta polo',
  recolorable: true,
  colorSugerido: '#1E2A4A',
  frontal: {
    dibujar: (color) =>
      lamina({
        clave: 'polo-f',
        cuerpo: POLO_FRENTE,
        color,
        dentro: [
          TEE_DETALLE,
          // La tapeta: dos pespuntes y el canto de la tela montada.
          sombra('M 476 300 L 476 404 L 492 404 L 492 300 Z', 0.12),
          linea('M 508 300 L 508 404', 0.12, 2.5),
        ].join(''),
        encima: [
          // El cuello de un polo no es una tira: son dos puntas que caen.
          `<path d="M 404 214 L 500 310 L 500 236 C 456 236 426 226 404 214 Z" fill="${color}" stroke="#000" stroke-opacity="0.22" stroke-width="2.5" stroke-linejoin="round"/>`,
          `<path d="M 596 214 L 500 310 L 500 236 C 544 236 574 226 596 214 Z" fill="${color}" stroke="#000" stroke-opacity="0.22" stroke-width="2.5" stroke-linejoin="round"/>`,
          sombra('M 404 214 L 500 310 L 500 236 C 456 236 426 226 404 214 Z', 0.07),
          `<circle cx="500" cy="332" r="9" fill="#fff" fill-opacity="0.85" stroke="#000" stroke-opacity="0.25" stroke-width="2"/>`,
          `<circle cx="500" cy="384" r="9" fill="#fff" fill-opacity="0.85" stroke="#000" stroke-opacity="0.25" stroke-width="2"/>`,
        ].join(''),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      // El pecho izquierdo va primero: en un polo es lo que se borda casi
      // siempre, y la tapeta estorba justo en el centro.
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 38, y: 33, ancho: 11, alto: 11 } },
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 44, ancho: 24, alto: 26 } },
    ],
  },
  trasera: {
    dibujar: (color) =>
      lamina({
        clave: 'polo-t',
        cuerpo: TEE_ESPALDA,
        color,
        dentro: TEE_DETALLE,
        encima: cuelloTee(
          'M 352 212 C 395 230 440 238 500 238 C 560 238 605 230 648 212',
          color
        ),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      { id: 'espalda', nombre: 'Espalda', zona: { x: 34, y: 30, ancho: 32, alto: 42 } },
      { id: 'nuca', nombre: 'Nuca', zona: { x: 44, y: 26, ancho: 12, alto: 7 } },
    ],
  },
}

// ---------------------------------------------------------------------------
// Camiseta de manga larga
// ---------------------------------------------------------------------------

const LARGA_FRENTE =
  'M 352 212 C 395 240 440 254 500 254 C 560 254 605 240 648 212 C 700 220 770 256 800 320 L 870 640 L 786 668 L 688 420 L 688 830 Q 688 852 666 852 L 334 852 Q 312 852 312 830 L 312 420 L 214 668 L 130 640 L 200 320 C 230 256 300 220 352 212 Z'

const LARGA_DETALLE = [
  linea('M 688 418 C 676 344 664 272 650 216', 0.13),
  linea('M 312 418 C 324 344 336 272 350 216', 0.13),
  linea('M 312 812 L 688 812', 0.09),
  linea('M 790 616 L 846 598', 0.1),
  linea('M 210 616 L 154 598', 0.1),
  sombra('M 312 410 L 356 424 L 342 852 L 312 852 Z', 0.05),
  sombra('M 688 410 L 644 424 L 658 852 L 688 852 Z', 0.06),
].join('')

const MANGA_LARGA: ProductoCatalogo = {
  id: 'manga-larga',
  nombre: 'Camiseta de manga larga',
  recolorable: true,
  colorSugerido: '#0B0B0B',
  frontal: {
    dibujar: (color) =>
      lamina({
        clave: 'larga-f',
        cuerpo: LARGA_FRENTE,
        color,
        dentro: LARGA_DETALLE,
        encima: cuelloTee(
          'M 352 212 C 395 240 440 254 500 254 C 560 254 605 240 648 212',
          color
        ),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 31, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 39, y: 31, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 34, y: 29, ancho: 32, alto: 42 } },
    ],
  },
  trasera: {
    dibujar: (color) =>
      lamina({
        clave: 'larga-t',
        cuerpo:
          'M 352 212 C 395 230 440 238 500 238 C 560 238 605 230 648 212 C 700 220 770 256 800 320 L 870 640 L 786 668 L 688 420 L 688 830 Q 688 852 666 852 L 334 852 Q 312 852 312 830 L 312 420 L 214 668 L 130 640 L 200 320 C 230 256 300 220 352 212 Z',
        color,
        dentro: LARGA_DETALLE,
        encima: cuelloTee(
          'M 352 212 C 395 230 440 238 500 238 C 560 238 605 230 648 212',
          color
        ),
        suelo: { cx: 500, cy: 866, rx: 210, ry: 16 },
      }),
    areas: [
      { id: 'espalda', nombre: 'Espalda', zona: { x: 34, y: 30, ancho: 32, alto: 42 } },
      { id: 'nuca', nombre: 'Nuca', zona: { x: 44, y: 26, ancho: 12, alto: 7 } },
    ],
  },
}

// ---------------------------------------------------------------------------
// Hoodie
// ---------------------------------------------------------------------------

/**
 * El hoodie, CON LAS MANGAS LARGAS.
 *
 * Nacieron cortas por reaprovechar el contorno de la camiseta, y un hoodie de
 * manga corta se lee como una camiseta con capucha: el cliente elige «Hoodie»
 * en la galería y lo que ve no es lo que pidió.
 */
const HOODIE_CUERPO =
  'M 348 236 C 376 214 430 202 500 202 C 570 202 624 214 652 236 C 712 246 792 288 818 356 L 884 652 L 792 682 L 694 446 L 694 836 Q 694 858 672 858 L 328 858 Q 306 858 306 836 L 306 446 L 208 682 L 116 652 L 182 356 C 208 288 288 246 348 236 Z'

const HOODIE_DETALLE = [
  linea('M 694 444 C 680 366 666 302 652 240', 0.13),
  linea('M 306 444 C 320 366 334 302 348 240', 0.13),
  // Puños y bajo: la goma del hoodie es ancha y se ve. Es, junto a la
  // capucha, lo que lo distingue a simple vista de una sudadera cualquiera.
  sombra('M 306 806 L 694 806 L 694 858 L 306 858 Z', 0.1),
  linea('M 306 806 L 694 806', 0.12),
  linea('M 340 820 L 340 854', 0.07, 2),
  linea('M 400 820 L 400 854', 0.07, 2),
  linea('M 600 820 L 600 854', 0.07, 2),
  linea('M 660 820 L 660 854', 0.07, 2),
  sombra('M 786 626 L 876 596 L 876 650 L 790 678 Z', 0.1),
  sombra('M 214 626 L 124 596 L 124 650 L 210 678 Z', 0.1),
  // El bolsillo canguro.
  linea('M 360 630 L 640 630 L 616 790 L 384 790 Z', 0.16),
  sombra('M 360 630 L 640 630 L 636 646 L 364 646 Z', 0.08),
].join('')

function hoodie(color: string, frontal: boolean): string {
  const capucha =
    `<path d="M 384 250 C 398 142 456 104 500 104 C 544 104 602 142 616 250 C 584 282 544 296 500 296 C 456 296 416 282 384 250 Z" fill="${color}" stroke="#000" stroke-opacity="0.2" stroke-width="2.5"/>` +
    sombra(
      'M 384 250 C 398 142 456 104 500 104 C 544 104 602 142 616 250 C 584 282 544 296 500 296 C 456 296 416 282 384 250 Z',
      0.12
    )

  const abertura = frontal
    ? [
        // El hueco de la capucha: oscuro de verdad, que es lo que hace que la
        // capucha se lea como un volumen y no como una pegatina.
        '<path d="M 416 238 C 444 300 468 326 500 326 C 532 326 556 300 584 238 C 556 262 530 270 500 270 C 470 270 444 262 416 238 Z" fill="#000" opacity="0.42"/>',
        linea('M 466 276 L 462 396', 0.9, 9, '#f2efe8'),
        linea('M 534 276 L 538 396', 0.9, 9, '#f2efe8'),
        '<rect x="455" y="392" width="15" height="24" rx="4" fill="#b9b2a4"/>',
        '<rect x="531" y="392" width="15" height="24" rx="4" fill="#b9b2a4"/>',
      ].join('')
    : // De espaldas no hay abertura ni cordones: se ve el paño de la capucha.
      linea('M 500 112 L 500 290', 0.1)

  return lamina({
    clave: frontal ? 'hoodie-f' : 'hoodie-t',
    cuerpo: HOODIE_CUERPO,
    color,
    detras: capucha,
    dentro: HOODIE_DETALLE,
    encima: abertura,
    suelo: { cx: 500, cy: 872, rx: 220, ry: 16 },
  })
}

const HOODIE: ProductoCatalogo = {
  id: 'hoodie',
  nombre: 'Hoodie',
  recolorable: true,
  colorSugerido: '#0B0B0B',
  frontal: {
    dibujar: (color) => hoodie(color, true),
    areas: [
      // El área frontal cabe entre los cordones y el bolsillo: más abajo la
      // tela se arruga sobre el canguro y lo impreso se dobla.
      { id: 'frontal', nombre: 'Frontal', zona: { x: 37, y: 44, ancho: 26, alto: 17 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 38, y: 44, ancho: 11, alto: 11 } },
    ],
  },
  trasera: {
    dibujar: (color) => hoodie(color, false),
    areas: [{ id: 'espalda', nombre: 'Espalda', zona: { x: 34, y: 36, ancho: 32, alto: 38 } }],
  },
}

// ---------------------------------------------------------------------------
// Gorra
// ---------------------------------------------------------------------------

/**
 * La copa, MÁS BAJA Y MÁS ANCHA de lo que parecía que tocaba.
 *
 * Con la copa alta y la visera corta salía un casco de obra. Lo que dice
 * «gorra» de un vistazo no es la cúpula: es que la visera sea notablemente
 * más ancha que la cabeza y salga por delante. Así que la copa baja y la
 * visera se come treinta píxeles de su borde, que es como va montada.
 */
const GORRA_CORONA =
  'M 268 556 C 268 398 366 300 500 300 C 634 300 732 398 732 556 Z'

/**
 * La visera, apenas más ancha que la copa.
 *
 * Al pasarse de ancho dejó de ser una gorra y se convirtió en un sombrero de
 * pescador: el ala salía por los dos lados de la cabeza. Una visera de béisbol
 * vista de frente mide casi lo mismo que la copa y lo que hace es BAJAR,
 * tapando la frente. Ahí está la diferencia, no en la anchura.
 */
const GORRA_VISERA =
  'M 252 552 C 330 534 414 526 500 526 C 586 526 670 534 748 552 C 752 626 652 670 500 670 C 348 670 248 626 252 552 Z'

const GORRA: ProductoCatalogo = {
  id: 'gorra',
  nombre: 'Gorra',
  recolorable: true,
  colorSugerido: '#0B0B0B',
  frontal: {
    dibujar: (color) =>
      lamina({
        clave: 'gorra-f',
        cuerpo: GORRA_CORONA,
        color,
        dentro: [
          // Los gajos. Una gorra lisa sin costuras no se reconoce como gorra.
          linea('M 500 300 L 500 556', 0.14),
          linea('M 382 342 C 404 426 410 500 406 556', 0.12),
          linea('M 618 342 C 596 426 590 500 594 556', 0.12),
          sombra('M 268 556 C 268 456 298 378 352 334 L 326 556 Z', 0.07),
          luz('M 428 348 C 456 322 488 312 512 312 L 492 556 L 428 556 Z', 0.07),
          // El ojal de ventilación, que no se ve pero se echa de menos.
          '<circle cx="368" cy="470" r="7" fill="#000" opacity="0.18"/>',
          '<circle cx="632" cy="470" r="7" fill="#000" opacity="0.18"/>',
        ].join(''),
        encima: [
          // La visera se pinta después y pisa el borde de la copa: así se ve
          // montada por debajo, que es como va.
          `<path d="${GORRA_VISERA}" fill="${color}" stroke="#000" stroke-opacity="0.22" stroke-width="2.5"/>`,
          sombra(GORRA_VISERA, 0.2),
          // El canto de la visera: una visera plana se ve como un babero.
          linea(
            'M 278 582 C 346 634 420 658 500 658 C 580 658 654 634 722 582',
            0.16,
            2.5
          ),
          // La costura de la banda, donde la copa se mete en la visera.
          linea('M 292 544 C 356 532 426 526 500 526 C 574 526 644 532 708 544', 0.12, 2.5),
          `<circle cx="500" cy="306" r="15" fill="${color}" stroke="#000" stroke-opacity="0.25" stroke-width="2.5"/>`,
        ].join(''),
        suelo: { cx: 500, cy: 682, rx: 196, ry: 13 },
      }),
    areas: [
      { id: 'frente', nombre: 'Frente', zona: { x: 39, y: 39, ancho: 22, alto: 13 } },
      { id: 'frente-alto', nombre: 'Frente alto', zona: { x: 41, y: 33, ancho: 18, alto: 9 } },
    ],
  },
  // Una gorra de frente no tiene reverso que enseñar: el cierre trasero no es
  // una superficie sobre la que se imprima nada.
  trasera: null,
}

// ---------------------------------------------------------------------------
// Taza
// ---------------------------------------------------------------------------

const TAZA_CUERPO =
  'M 330 326 L 630 326 L 630 752 C 630 788 602 812 562 812 L 398 812 C 358 812 330 788 330 752 Z'

function taza(color: string, asaDerecha: boolean): string {
  const asa = [
    `<path d="M 628 418 C 744 418 788 470 788 540 C 788 610 744 662 628 662" fill="none" stroke="${color}" stroke-width="46" stroke-linecap="round"/>`,
    `<path d="M 628 418 C 744 418 788 470 788 540 C 788 610 744 662 628 662" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="50" stroke-linecap="round" opacity="0.35"/>`,
    `<path d="M 628 418 C 744 418 788 470 788 540 C 788 610 744 662 628 662" fill="none" stroke="${color}" stroke-width="40" stroke-linecap="round"/>`,
  ].join('')

  const cuerpo = lamina({
    clave: asaDerecha ? 'taza-f' : 'taza-t',
    cuerpo: TAZA_CUERPO,
    color,
    detras: asa,
    dentro: [
      sombra('M 330 326 L 368 326 L 368 812 L 346 812 C 336 806 330 790 330 776 Z', 0.07),
      sombra('M 598 326 L 630 326 L 630 780 C 622 798 610 808 598 812 Z', 0.07),
      // La curva donde la pared se dobla hacia la base.
      linea('M 338 744 C 400 772 560 772 622 744', 0.07, 3),
    ].join(''),
    encima: [
      // El borde: la elipse de arriba es lo que convierte un rectángulo en un
      // cilindro visto desde delante y un poco arriba.
      `<ellipse cx="480" cy="326" rx="150" ry="36" fill="${color}" stroke="#000" stroke-opacity="0.2" stroke-width="2.5"/>`,
      '<ellipse cx="480" cy="330" rx="128" ry="27" fill="#000" opacity="0.3"/>',
      '<ellipse cx="480" cy="334" rx="112" ry="21" fill="#000" opacity="0.18"/>',
    ].join(''),
    suelo: { cx: 480, cy: 824, rx: 158, ry: 14 },
  })

  // La vista de atrás es la misma taza con el asa al otro lado. Se refleja el
  // dibujo entero en vez de escribir un segundo juego de trazados: dos copias
  // de la misma taza se habrían separado a la primera corrección.
  if (asaDerecha) return cuerpo

  return cuerpo.replace(
    /^(<svg[^>]*>)/,
    '$1<g transform="translate(1000,0) scale(-1,1)">'
  ).replace(/<\/svg>$/, '</g></svg>')
}

const TAZA: ProductoCatalogo = {
  id: 'taza',
  nombre: 'Taza',
  recolorable: true,
  colorSugerido: '#FFFFFF',
  frontal: {
    dibujar: (color) => taza(color, true),
    areas: [{ id: 'frente', nombre: 'Frente', zona: { x: 35, y: 40, ancho: 25, alto: 28 } }],
  },
  trasera: {
    dibujar: (color) => taza(color, false),
    areas: [{ id: 'reverso', nombre: 'Reverso', zona: { x: 40, y: 40, ancho: 25, alto: 28 } }],
  },
}

// ---------------------------------------------------------------------------
// Termo
// ---------------------------------------------------------------------------

const TERMO_CUERPO =
  'M 392 302 L 608 302 L 588 802 C 586 830 566 846 540 846 L 460 846 C 434 846 414 830 412 802 Z'

function termo(color: string): string {
  return lamina({
    clave: 'termo-f',
    cuerpo: TERMO_CUERPO,
    color,
    dentro: [
      sombra('M 392 302 L 424 302 L 430 846 L 460 846 C 434 846 414 830 412 802 Z', 0.06),
      luz('M 452 320 L 492 320 L 480 820 L 444 820 Z', 0.08),
      linea('M 414 790 C 466 806 534 806 586 790', 0.07, 3),
    ].join(''),
    encima: [
      // La tapa va en gris oscuro pase lo que pase con el color: los termos se
      // fabrican así, y una tapa del color del vaso se lee como un error.
      '<path d="M 384 236 L 616 236 L 612 304 L 388 304 Z" fill="#2b2b2b"/>',
      '<ellipse cx="500" cy="236" rx="116" ry="22" fill="#3a3a3a"/>',
      '<ellipse cx="500" cy="232" rx="96" ry="16" fill="#242424"/>',
      '<rect x="556" y="246" width="44" height="18" rx="9" fill="#4a4a4a"/>',
      linea('M 388 286 L 612 286', 0.5, 2.5, '#000'),
    ].join(''),
    suelo: { cx: 500, cy: 858, rx: 112, ry: 12 },
  })
}

const TERMO: ProductoCatalogo = {
  id: 'termo',
  nombre: 'Termo',
  recolorable: true,
  colorSugerido: '#0B0B0B',
  frontal: {
    dibujar: termo,
    areas: [{ id: 'frente', nombre: 'Frente', zona: { x: 42, y: 42, ancho: 16, alto: 24 } }],
  },
  trasera: null,
}

// ---------------------------------------------------------------------------
// Tote bag
// ---------------------------------------------------------------------------

const TOTE_CUERPO = 'M 306 356 L 694 356 L 712 852 L 288 852 Z'

/**
 * La bolsa se dibuja igual por delante y por detras —una tote no tiene
 * reverso que se distinga— pero cada cara lleva SU clave.
 *
 * Si compartieran clave, los dos dibujos compartirian identificadores, y
 * puestos en la misma pagina el segundo se recortaria contra el primero.
 * Hoy daria igual porque son identicos; el dia que el reverso cambie, el
 * fallo aparece lejos de aqui y no se parece a su causa.
 */
function tote(color: string, clave: string): string {
  const asaD = 'M 398 372 C 398 250 444 210 500 210 C 556 210 602 250 602 372'

  return lamina({
    clave,
    cuerpo: TOTE_CUERPO,
    color,
    detras: [
      // El asa de atrás, más oscura y un pelo desplazada: es lo que da a
      // entender que la bolsa tiene dos caras y no es un cartón.
      `<path d="M 386 366 C 386 238 436 198 500 198 C 564 198 614 238 614 366" fill="none" stroke="${color}" stroke-width="24" stroke-linecap="round"/>`,
      `<path d="M 386 366 C 386 238 436 198 500 198 C 564 198 614 238 614 366" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="24" stroke-linecap="round"/>`,
    ].join(''),
    dentro: [
      sombra('M 306 356 L 694 356 L 696 400 L 304 400 Z', 0.09),
      linea('M 304 400 L 696 400', 0.1),
      sombra('M 306 356 L 340 356 L 322 852 L 288 852 Z', 0.05),
      sombra('M 660 356 L 694 356 L 712 852 L 678 852 Z', 0.07),
      // La tela de algodón: una trama muy floja, apenas perceptible, que es lo
      // que distingue una bolsa de tela de una caja de color.
      linea('M 330 470 C 440 486 560 486 670 470', 0.04, 2),
      linea('M 330 620 C 440 636 560 636 670 620', 0.04, 2),
      linea('M 330 760 C 440 776 560 776 670 760', 0.04, 2),
    ].join(''),
    encima: [
      `<path d="${asaD}" fill="none" stroke="${color}" stroke-width="26" stroke-linecap="round"/>`,
      `<path d="${asaD}" fill="none" stroke="#000" stroke-opacity="0.12" stroke-width="26" stroke-linecap="round"/>`,
      `<path d="${asaD}" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="2.5" stroke-linecap="round"/>`,
      linea('M 398 372 L 398 404', 0.18, 26),
      linea('M 602 372 L 602 404', 0.18, 26),
    ].join(''),
    suelo: { cx: 500, cy: 864, rx: 206, ry: 14 },
  })
}

const TOTE: ProductoCatalogo = {
  id: 'tote',
  nombre: 'Tote bag',
  recolorable: true,
  colorSugerido: '#D9D4CC',
  frontal: {
    dibujar: (color) => tote(color, 'tote-f'),
    areas: [
      { id: 'frente', nombre: 'Frente', zona: { x: 36, y: 46, ancho: 28, alto: 28 } },
      { id: 'frente-grande', nombre: 'Frente grande', zona: { x: 33, y: 42, ancho: 34, alto: 36 } },
    ],
  },
  trasera: {
    dibujar: (color) => tote(color, 'tote-t'),
    areas: [{ id: 'reverso', nombre: 'Reverso', zona: { x: 36, y: 46, ancho: 28, alto: 28 } }],
  },
}

// ---------------------------------------------------------------------------
// El catálogo
// ---------------------------------------------------------------------------

/**
 * El orden importa: es el de la galería, y el primero es con el que abre el
 * estudio. La camiseta va delante porque es lo que más se personaliza.
 */
export const CATALOGO: ProductoCatalogo[] = [
  CAMISETA,
  POLO,
  MANGA_LARGA,
  HOODIE,
  GORRA,
  TAZA,
  TERMO,
  TOTE,
]

export function buscarProductoCatalogo(id: string | null): ProductoCatalogo | null {
  if (!id) return null
  return CATALOGO.find((p) => p.id === id) ?? null
}

export function caraCatalogo(producto: ProductoCatalogo, vista: Vista): CaraCatalogo {
  return vista === 'trasera' ? (producto.trasera ?? producto.frontal) : producto.frontal
}

/**
 * El área que toca, con la primera de la cara como red de seguridad.
 *
 * Un diseño guardado sobre «Pecho izquierdo» puede abrirse en una cara que no
 * tiene esa área —la espalda de una camiseta, por ejemplo—, y entonces habría
 * que decidir entre no pintar nada o pintar en algún sitio. Se pinta en el
 * primero, que es el área principal de esa cara.
 */
export function areaDe(cara: CaraCatalogo, areaId: string | null): AreaImpresion {
  return cara.areas.find((a) => a.id === areaId) ?? cara.areas[0]
}

/**
 * Un producto del catálogo, vestido de mockup.
 *
 * Esta es la función que hace que no haya dos estudios. Todo lo que viene
 * después —pintar, arrastrar, exportar— solo sabe de mockups.
 */
export function mockupDeCatalogo(
  producto: ProductoCatalogo,
  color: string,
  areaId: string | null
): Mockup {
  const tinte = producto.recolorable ? color : producto.colorSugerido

  const cara = (c: CaraCatalogo) => ({
    imagenUrl: svgADataUrl(c.dibujar(tinte)),
    zona: areaDe(c, areaId).zona,
  })

  return {
    id: 'catalogo:' + producto.id,
    nombre: producto.nombre,
    frontal: cara(producto.frontal),
    trasera: producto.trasera ? cara(producto.trasera) : null,
  }
}

/**
 * La miniatura de la galería.
 *
 * Es el mismo dibujo del frente, sin más: un SVG se ve igual de nítido a 72
 * píxeles que a mil, así que no hace falta una segunda versión reducida ni
 * generar imágenes aparte.
 */
export function miniaturaCatalogo(producto: ProductoCatalogo, color: string): string {
  const tinte = producto.recolorable ? color : producto.colorSugerido
  return svgADataUrl(producto.frontal.dibujar(tinte))
}
