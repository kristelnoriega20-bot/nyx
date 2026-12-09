/**
 * Estudio de diseño — catálogo de productos de serie.
 *
 * POR QUÉ SON DIBUJOS Y NO FOTOGRAFÍAS
 *
 * El estudio ya sabía diseñar sobre una foto que NYX sube desde el panel, y
 * eso se queda: una foto del producto real es insustituible para enseñar el
 * acabado. Pero el cliente pidió una galería de productos disponibles desde
 * el primer momento, y una foto no sirve para eso por dos motivos.
 *
 * El primero es que no se puede recolorear. Cambiar el color del producto es
 * de lo que más se pide, y sobre una fotografía no hay forma honesta de
 * hacerlo: teñir los píxeles de una camiseta blanca da un gris sucio, y teñir
 * una negra no da nada. Un dibujo vectorial se pinta del color que se le
 * diga y las sombras siguen en su sitio, porque el volumen va aparte, en
 * capas de negro y blanco translúcidos por encima.
 *
 * El segundo es el peso. Media docena de fotos de producto en resolución
 * buena son varios megabytes que hay que alojar, servir y esperar. Estos
 * dibujos pesan unos pocos kilobytes cada uno, se generan en el navegador y
 * no viajan por la red.
 *
 * QUÉ HACE QUE UN DIBUJO SE VEA FALSO
 *
 * La primera versión de estos productos se veía a pictograma, y merece la
 * pena dejar escrito por qué, porque no era la silueta.
 *
 * Era, en orden de culpa:
 *
 * 1. EL CUELLO. Iba dibujado como una muesca en el contorno de la prenda, y
 *    una camiseta con una muesca arriba se lee como un peto. En una prenda
 *    de verdad vista de frente el cuello es un AGUJERO: un óvalo cerrado,
 *    más oscuro porque se ve el interior, rodeado de una banda de canalé que
 *    es tela de la prenda y va un punto más oscura que el pecho. El hombro
 *    pasa por encima, de lado a lado, sin interrumpirse.
 *
 * 2. LAS SOMBRAS DE CANTO VIVO. Los pliegues iban como polígonos planos con
 *    opacidad, y un pliegue de tela no tiene borde. Ahora todo el sombreado
 *    blando entra por un desenfoque, que es lo que convierte una mancha en
 *    una arruga.
 *
 * 3. EL BORDE PLANO. Un objeto fotografiado se apaga contra su propio
 *    contorno, porque la superficie gira y deja de mirar a la luz. Eso lo
 *    hace aquí un trazo negro ancho y desenfocado por dentro del recorte.
 *
 * 4. LA TELA LISA. Un color plano se lee como plástico. Un grano muy flojo
 *    por encima —tan flojo que no se ve si uno lo busca— es lo que hace que
 *    el ojo diga «algodón».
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
 * Son varios por cara porque imprimir no es colocar: el pecho izquierdo de
 * una camiseta y su frente entero son dos trabajos distintos, con precios
 * distintos, y el cliente los elige antes de colocar nada. Al cambiar de
 * área, el diseño se recoloca solo dentro del área nueva, porque las capas se
 * guardan en % del área y no de la foto.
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
  /** Se pinta ANTES del cuerpo: capuchas, asas, lo que queda detrás. */
  detras?: string
  /** Pliegues y sombras de tela. Entra DESENFOCADO: ver la cabecera. */
  suaves?: string
  /** Costuras y pespuntes, recortados al cuerpo y con el canto vivo. */
  dentro?: string
  /** Se pinta después y sin recortar: cuellos, viseras, tapas. */
  encima?: string
  /** La sombra que el producto proyecta en el suelo. */
  suelo?: { cx: number; cy: number; rx: number; ry: number }
  /** Tela lleva grano; esmalte y acero, no. */
  textura?: 'tela' | 'liso'
  /** Una prenda es casi plana; una taza es un cilindro. */
  volumen?: 'plano' | 'cilindro'
}

const VOLUMEN: Record<'plano' | 'cilindro', string> = {
  // Una prenda extendida apenas gira: solo se apaga un poco hacia los lados.
  plano: [
    '<stop offset="0" stop-color="#000" stop-opacity="0.15"/>',
    '<stop offset="0.2" stop-color="#000" stop-opacity="0.02"/>',
    '<stop offset="0.42" stop-color="#fff" stop-opacity="0.1"/>',
    '<stop offset="0.72" stop-color="#000" stop-opacity="0.02"/>',
    '<stop offset="1" stop-color="#000" stop-opacity="0.17"/>',
  ].join(''),
  // Un cilindro sí: negro en los dos cantos y el brillo algo a la izquierda
  // del centro, que es donde cae la luz en un estudio de fotos.
  cilindro: [
    '<stop offset="0" stop-color="#000" stop-opacity="0.26"/>',
    '<stop offset="0.12" stop-color="#000" stop-opacity="0.07"/>',
    '<stop offset="0.34" stop-color="#fff" stop-opacity="0.16"/>',
    '<stop offset="0.6" stop-color="#fff" stop-opacity="0.02"/>',
    '<stop offset="0.86" stop-color="#000" stop-opacity="0.1"/>',
    '<stop offset="1" stop-color="#000" stop-opacity="0.28"/>',
  ].join(''),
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
  suaves = '',
  dentro = '',
  encima = '',
  suelo,
  textura = 'tela',
  volumen = 'plano',
}: Lamina): string {
  const sombraSuelo = suelo
    ? `<ellipse cx="${suelo.cx}" cy="${suelo.cy}" rx="${suelo.rx}" ry="${suelo.ry}" fill="#000" opacity="0.14" filter="url(#dif-${clave})"/>`
    : ''

  const grano =
    textura === 'tela'
      ? `<rect x="0" y="0" width="${LADO}" height="${LADO}" filter="url(#gra-${clave})" opacity="0.07"/>`
      : ''

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}" width="${LADO}" height="${LADO}">`,
    '<defs>',
    `<linearGradient id="vol-${clave}" x1="0" y1="0" x2="1" y2="0">${VOLUMEN[volumen]}</linearGradient>`,
    `<filter id="dif-${clave}" x="-40%" y="-200%" width="180%" height="500%">`,
    '<feGaussianBlur stdDeviation="15"/>',
    '</filter>',
    // El desenfoque de los pliegues. Es lo que separa una arruga de tela de
    // una mancha de color: una sombra de tela no tiene borde en ningún sitio.
    `<filter id="nub-${clave}" x="-30%" y="-30%" width="160%" height="160%">`,
    '<feGaussianBlur stdDeviation="21"/>',
    '</filter>',
    textura === 'tela'
      ? `<filter id="gra-${clave}" x="0" y="0" width="100%" height="100%">` +
        '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/>' +
        '<feColorMatrix type="saturate" values="0"/>' +
        '</filter>'
      : '',
    `<clipPath id="rec-${clave}"><path d="${cuerpo}"/></clipPath>`,
    '</defs>',
    sombraSuelo,
    detras,
    `<path d="${cuerpo}" fill="${color}"/>`,
    `<g clip-path="url(#rec-${clave})">`,
    `<rect x="0" y="0" width="${LADO}" height="${LADO}" fill="url(#vol-${clave})"/>`,
    `<g filter="url(#nub-${clave})">${suaves}</g>`,
    // La caída de luz del borde: la superficie gira y se apaga contra su
    // propio contorno. Va recortada, así que solo oscurece hacia dentro.
    `<path d="${cuerpo}" fill="none" stroke="#000" stroke-width="46" opacity="0.2" filter="url(#nub-${clave})"/>`,
    dentro,
    grano,
    '</g>',
    // El contorno fino es lo que separa un producto blanco del fondo claro
    // del lienzo. Sin él, una camiseta blanca desaparece.
    `<path d="${cuerpo}" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="2.5" stroke-linejoin="round"/>`,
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
// El cuello de las prendas de punto
// ---------------------------------------------------------------------------

/**
 * El cuello: banda de canalé y agujero.
 *
 * Se pinta ENCIMA del cuerpo y no recortado contra él, porque la banda tiene
 * que tapar el degradado de volumen: el canalé es tela doblada, va más tiesa
 * y más oscura que el pecho, y si recibiera el mismo sombreado que el resto
 * se perdería justo donde más se mira.
 */
function cuello(ext: string, hueco: string, color: string, clave: string): string {
  return [
    // El degradado del hueco se declara aquí mismo. Un `defs` vale en
    // cualquier punto del documento, y así el cuello sigue siendo una pieza
    // que se entiende entera sin bajar a mirar qué hay definido arriba.
    `<defs><linearGradient id="hue-${clave}" x1="0" y1="0" x2="0" y2="1">`,
    '<stop offset="0" stop-color="#000" stop-opacity="0.36"/>',
    '<stop offset="0.55" stop-color="#000" stop-opacity="0.16"/>',
    '<stop offset="1" stop-color="#000" stop-opacity="0.07"/>',
    '</linearGradient></defs>',
    `<path d="${ext}" fill="${color}"/>`,
    sombra(ext, 0.12),
    `<path d="${ext}" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="2.5"/>`,
    // Por el agujero se ve la ESPALDA DE LA MISMA PRENDA, en sombra. No un
    // hueco negro: en una camiseta blanca, un óvalo negro arriba se lee como
    // un botón gigante y es lo primero que delata que el producto no es una
    // foto.
    //
    // Y la sombra no es plana: dentro del hueco la luz entra por abajo y el
    // canto de arriba es el que tapa, así que el óvalo va hondo arriba y casi
    // limpio abajo. Pintado de un tono igualado volvía a leerse como un
    // círculo pegado encima.
    `<path d="${hueco}" fill="${color}"/>`,
    `<path d="${hueco}" fill="url(#hue-${clave})"/>`,
    `<path d="${hueco}" fill="none" stroke="#000" stroke-opacity="0.26" stroke-width="2.5"/>`,
  ].join('')
}

// ---------------------------------------------------------------------------
// Camiseta
// ---------------------------------------------------------------------------

/**
 * LA SILUETA, con proporciones de prenda y no de icono.
 *
 * Largo 568 sobre ancho de cuerpo 408: la misma proporción que una camiseta
 * de talla M extendida sobre una mesa. La primera versión era bastante más
 * estrecha y larga, y eso solo basta para que la prenda se lea a dibujo
 * aunque todo lo demás esté bien.
 *
 * El hombro pasa entero de un lado a otro, con una caída suave desde el
 * centro, y la manga sale montada: sube por encima del hombro y cae. El bajo
 * no es recto, va algo panzudo, que es como cae el punto.
 */
const TEE_CUERPO =
  'M 310 250 C 262 266 230 308 216 376 L 260 452 C 274 428 288 410 300 398 C 294 530 292 668 296 800 C 400 818 600 818 704 800 C 708 668 706 530 700 398 C 712 410 726 428 740 452 L 784 376 C 770 308 738 266 690 250 C 630 232 570 224 500 224 C 430 224 370 232 310 250 Z'

/**
 * EL CANALÉ TIENE QUE VERSE.
 *
 * La primera versión llevaba una banda de dieciocho píxeles, que a tamaño de
 * miniatura son menos de tres: el cuello salía como un óvalo negro y la
 * prenda parecía llevar un botón enorme. La banda de un cuello redondo mide
 * dos centímetros largos, y en este lienzo de mil eso son más de treinta.
 */
const TEE_CUELLO_F =
  'M 402 268 C 402 244 448 236 500 236 C 552 236 598 244 598 268 C 598 306 554 328 500 328 C 446 328 402 306 402 268 Z'
const TEE_HUECO_F =
  'M 436 270 C 436 258 464 252 500 252 C 536 252 564 258 564 270 C 564 294 538 310 500 310 C 462 310 436 294 436 270 Z'

/** De espaldas el escote es mucho más alto: casi una línea. */
const TEE_CUELLO_T =
  'M 402 262 C 402 240 448 232 500 232 C 552 232 598 240 598 262 C 598 292 554 308 500 308 C 446 308 402 292 402 262 Z'
const TEE_HUECO_T =
  'M 436 264 C 436 252 464 246 500 246 C 536 246 564 252 564 264 C 564 282 538 294 500 294 C 462 294 436 282 436 264 Z'

/** Pliegues: entran desenfocados, así que las formas pueden ser bastas. */
const TEE_SUAVES = [
  sombra('M 292 392 L 364 406 L 356 810 L 288 810 Z', 0.17),
  sombra('M 708 392 L 636 406 L 644 810 L 712 810 Z', 0.21),
  sombra('M 212 368 L 268 390 L 292 452 L 252 460 Z', 0.17),
  sombra('M 788 368 L 732 390 L 708 452 L 748 460 Z', 0.19),
  // La sombra que el canalé echa sobre el pecho.
  sombra('M 398 308 C 448 358 552 358 602 308 L 606 368 C 552 410 448 410 394 368 Z', 0.22),
  sombra('M 296 740 C 400 784 600 784 704 740 L 704 808 L 296 808 Z', 0.13),
  sombra('M 300 398 C 342 434 350 474 346 506 L 304 472 Z', 0.15),
  sombra('M 700 398 C 658 434 650 474 654 506 L 696 472 Z', 0.17),
  // El pecho, que es lo que mira a la luz.
  luz('M 416 334 C 458 320 542 320 584 334 L 572 712 C 530 700 470 700 428 712 Z', 0.14),
].join('')

const TEE_DETALLE = [
  // La sisa: la costura por donde la manga se monta en el cuerpo.
  linea('M 300 398 C 302 330 306 284 310 250', 0.15),
  linea('M 700 398 C 698 330 694 284 690 250', 0.15),
  // El bajo va con pespunte doble, que es como se cose una camiseta.
  linea('M 296 778 C 400 796 600 796 704 778', 0.11),
  linea('M 296 766 C 400 784 600 784 704 766', 0.06),
  // El dobladillo de la manga.
  linea('M 232 368 L 276 444', 0.12),
  linea('M 768 368 L 724 444', 0.12),
].join('')

const TEE_SUELO = { cx: 500, cy: 816, rx: 214, ry: 15 }

const CAMISETA: ProductoCatalogo = {
  id: 'camiseta',
  nombre: 'Camiseta',
  recolorable: true,
  colorSugerido: '#FFFFFF',
  frontal: {
    dibujar: (color) =>
      lamina({
        clave: 'tee-f',
        cuerpo: TEE_CUERPO,
        color,
        suaves: TEE_SUAVES,
        dentro: TEE_DETALLE,
        encima: cuello(TEE_CUELLO_F, TEE_HUECO_F, color, 'tee-f'),
        suelo: TEE_SUELO,
      }),
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 35, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 39, y: 35, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 33, y: 34, ancho: 34, alto: 42 } },
    ],
  },
  trasera: {
    dibujar: (color) =>
      lamina({
        clave: 'tee-t',
        cuerpo: TEE_CUERPO,
        color,
        suaves: TEE_SUAVES,
        dentro: TEE_DETALLE,
        encima: cuello(TEE_CUELLO_T, TEE_HUECO_T, color, 'tee-t'),
        suelo: TEE_SUELO,
      }),
    areas: [
      { id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 33, ancho: 34, alto: 43 } },
      { id: 'nuca', nombre: 'Nuca', zona: { x: 44, y: 31, ancho: 12, alto: 7 } },
    ],
  },
}

// ---------------------------------------------------------------------------
// Camiseta de manga larga
// ---------------------------------------------------------------------------

/**
 * El mismo cuerpo que la camiseta, con la manga estirada hasta el puño.
 *
 * La manga baja en diagonal y acaba en una banda de canalé, no en un corte
 * recto: el puño es lo que la distingue de una camiseta a la que se le
 * hubieran alargado las mangas.
 */
const LARGA_CUERPO =
  'M 310 250 C 262 266 230 308 214 364 L 152 640 C 172 662 212 670 240 658 L 302 420 C 294 556 292 676 296 800 C 400 818 600 818 704 800 C 708 676 706 556 698 420 L 760 658 C 788 670 828 662 848 640 L 786 364 C 770 308 738 266 690 250 C 630 232 570 224 500 224 C 430 224 370 232 310 250 Z'

const LARGA_SUAVES = [
  sombra('M 292 414 L 364 426 L 356 810 L 288 810 Z', 0.17),
  sombra('M 708 414 L 636 426 L 644 810 L 712 810 Z', 0.21),
  sombra('M 210 362 L 268 392 L 180 646 L 140 636 Z', 0.16),
  sombra('M 790 362 L 732 392 L 820 646 L 860 636 Z', 0.18),
  sombra('M 398 308 C 448 358 552 358 602 308 L 606 368 C 552 410 448 410 394 368 Z', 0.22),
  sombra('M 296 740 C 400 784 600 784 704 740 L 704 808 L 296 808 Z', 0.13),
  sombra('M 302 420 C 344 452 352 492 348 524 L 306 490 Z', 0.15),
  sombra('M 698 420 C 656 452 648 492 652 524 L 694 490 Z', 0.17),
  luz('M 416 334 C 458 320 542 320 584 334 L 572 712 C 530 700 470 700 428 712 Z', 0.14),
].join('')

const LARGA_DETALLE = [
  linea('M 302 420 C 304 338 308 284 310 250', 0.15),
  linea('M 698 420 C 696 338 692 284 690 250', 0.15),
  linea('M 296 778 C 400 796 600 796 704 778', 0.11),
  linea('M 296 766 C 400 784 600 784 704 766', 0.06),
  // Las bandas de los puños.
  sombra('M 152 640 C 172 662 212 670 240 658 L 252 612 C 220 624 182 616 164 596 Z', 0.16),
  sombra('M 848 640 C 828 662 788 670 760 658 L 748 612 C 780 624 818 616 836 596 Z', 0.16),
  linea('M 164 596 C 182 616 220 624 252 612', 0.14),
  linea('M 836 596 C 818 616 780 624 748 612', 0.14),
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
        cuerpo: LARGA_CUERPO,
        color,
        suaves: LARGA_SUAVES,
        dentro: LARGA_DETALLE,
        encima: cuello(TEE_CUELLO_F, TEE_HUECO_F, color, 'larga-f'),
        suelo: TEE_SUELO,
      }),
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 35, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 39, y: 35, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 33, y: 34, ancho: 34, alto: 42 } },
    ],
  },
  trasera: {
    dibujar: (color) =>
      lamina({
        clave: 'larga-t',
        cuerpo: LARGA_CUERPO,
        color,
        suaves: LARGA_SUAVES,
        dentro: LARGA_DETALLE,
        encima: cuello(TEE_CUELLO_T, TEE_HUECO_T, color, 'larga-t'),
        suelo: TEE_SUELO,
      }),
    areas: [
      { id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 33, ancho: 34, alto: 43 } },
      { id: 'nuca', nombre: 'Nuca', zona: { x: 44, y: 31, ancho: 12, alto: 7 } },
    ],
  },
}

// ---------------------------------------------------------------------------
// Hoodie
// ---------------------------------------------------------------------------

/**
 * El hoodie: cuerpo más ancho, manga larga, cintura de goma y capucha.
 *
 * La capucha se pinta DETRÁS del cuerpo y asomando por encima del hombro,
 * porque es como se ve una sudadera extendida: el paño cae por la espalda y
 * lo que sobresale es su borde. Dibujada delante tapaba el pecho y parecía
 * una bufanda.
 */
const HOODIE_CUERPO =
  'M 314 272 C 262 290 226 334 208 396 L 142 672 C 164 696 208 704 238 690 L 304 442 C 296 580 294 700 298 820 C 402 842 598 842 702 820 C 706 700 704 580 696 442 L 762 690 C 792 704 836 696 858 672 L 792 396 C 774 334 738 290 686 272 C 628 258 566 252 500 252 C 434 252 372 258 314 272 Z'

const HOODIE_CAPUCHA =
  'M 344 306 C 358 204 426 158 500 158 C 574 158 642 204 656 306 C 618 342 560 358 500 358 C 440 358 382 342 344 306 Z'

const HOODIE_SUAVES = [
  sombra('M 296 436 L 368 450 L 360 830 L 292 830 Z', 0.17),
  sombra('M 704 436 L 632 450 L 640 830 L 708 830 Z', 0.21),
  sombra('M 204 394 L 262 424 L 170 678 L 130 668 Z', 0.16),
  sombra('M 796 394 L 738 424 L 830 678 L 870 668 Z', 0.18),
  // La capucha pesa y echa sombra sobre los hombros y el pecho.
  sombra('M 362 282 C 420 348 580 348 638 282 L 646 364 C 580 420 420 420 354 364 Z', 0.3),
  sombra('M 298 760 C 402 804 598 804 702 760 L 702 834 L 298 834 Z', 0.14),
  luz('M 418 380 C 460 366 540 366 582 380 L 574 700 C 532 688 468 688 426 700 Z', 0.12),
].join('')

const HOODIE_DETALLE = [
  linea('M 304 442 C 306 352 310 300 314 272', 0.15),
  linea('M 696 442 C 694 352 690 300 686 272', 0.15),
  // La goma de la cintura: ancha, y con sus canales. Junto a la capucha, es
  // lo que lo distingue a simple vista de una sudadera cualquiera.
  sombra('M 298 788 C 402 810 598 810 702 788 L 702 822 C 598 842 402 842 298 822 Z', 0.16),
  linea('M 298 788 C 402 810 598 810 702 788', 0.16),
  linea('M 348 804 L 348 836', 0.08, 2),
  linea('M 410 812 L 410 842', 0.08, 2),
  linea('M 590 812 L 590 842', 0.08, 2),
  linea('M 652 804 L 652 836', 0.08, 2),
  // Las bandas de los puños.
  sombra('M 142 672 C 164 696 208 704 238 690 L 250 644 C 218 656 180 648 158 626 Z', 0.16),
  sombra('M 858 672 C 836 696 792 704 762 690 L 750 644 C 782 656 820 648 842 626 Z', 0.16),
  // El bolsillo canguro.
  linea('M 356 622 L 644 622 L 620 782 L 380 782 Z', 0.18),
  sombra('M 356 622 L 644 622 L 640 640 L 360 640 Z', 0.09),
].join('')

function hoodie(color: string, frontal: boolean): string {
  const capucha = [
    `<path d="${HOODIE_CAPUCHA}" fill="${color}"/>`,
    sombra(HOODIE_CAPUCHA, 0.07),
    `<path d="${HOODIE_CAPUCHA}" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="2.5"/>`,
  ].join('')

  const abertura = frontal
    ? [
        // El hueco de la capucha: oscuro de verdad, que es lo que hace que la
        // capucha se lea como un volumen y no como una pegatina.
        '<path d="M 406 278 C 436 346 464 376 500 376 C 536 376 564 346 594 278 C 562 306 532 316 500 316 C 468 316 438 306 406 278 Z" fill="#0d0e11" opacity="0.62"/>',
        linea('M 464 330 L 458 452', 0.9, 10, '#efece4'),
        linea('M 536 330 L 542 452', 0.9, 10, '#efece4'),
        '<rect x="446" y="446" width="16" height="26" rx="5" fill="#b4ada0"/>',
        '<rect x="536" y="446" width="16" height="26" rx="5" fill="#b4ada0"/>',
      ].join('')
    : // De espaldas no hay abertura ni cordones: se ve el paño de la capucha.
      linea('M 500 134 L 500 332', 0.1)

  return lamina({
    clave: frontal ? 'hoodie-f' : 'hoodie-t',
    cuerpo: HOODIE_CUERPO,
    color,
    detras: capucha,
    suaves: HOODIE_SUAVES,
    dentro: HOODIE_DETALLE,
    encima: abertura,
    suelo: { cx: 500, cy: 838, rx: 222, ry: 16 },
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
      { id: 'frontal', nombre: 'Frontal', zona: { x: 37, y: 48, ancho: 26, alto: 14 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 38, y: 48, ancho: 11, alto: 11 } },
    ],
  },
  trasera: {
    dibujar: (color) => hoodie(color, false),
    areas: [{ id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 40, ancho: 34, alto: 36 } }],
  },
}

// ---------------------------------------------------------------------------
// Gorra
// ---------------------------------------------------------------------------

/**
 * LA VISERA ES LO QUE DICE «GORRA», y hubo que aprenderlo tres veces.
 *
 * Con la copa alta salía un casco de obra. Al ensancharle la visera salió un
 * sombrero de pescador. Y al dejarla del ancho de la copa y montada por
 * encima de su base salió lo peor de los tres: un cuenco, porque copa y
 * visera eran una sola mancha del mismo color sin nada que las separase.
 *
 * Lo que las separa en una foto de verdad son dos cosas, y las dos van aquí:
 *
 * La visera SOBRESALE. No mucho —no es un ala—, pero sale por fuera de la
 * cabeza a los dos lados, porque está más cerca de la cámara que la copa.
 *
 * Y la visera ESTÁ MÁS OSCURA. Mira al suelo, no a la luz, así que por mucho
 * que sea de la misma tela se ve claramente más apagada que la copa. Sin esa
 * diferencia de tono las dos piezas se funden y ninguna silueta la arregla.
 */
const GORRA_CORONA =
  'M 276 548 C 276 428 300 372 348 338 C 390 308 442 296 500 296 C 558 296 610 308 652 338 C 700 372 724 428 724 548 Z'

/**
 * La visera es una MEDIA LUNA, gruesa en el centro y fina en las puntas.
 *
 * Una visera curva, vista de frente, no se ve como un ala plana: las puntas
 * se van hacia atrás y hacia abajo, así que de ellas apenas se ve el canto,
 * mientras que del centro se ve toda la cara de abajo. Dibujada con grosor
 * constante salía un platillo volante; es esta diferencia entre el centro y
 * las puntas la que la devuelve a su sitio.
 */
const GORRA_VISERA =
  'M 266 544 C 348 528 422 522 500 522 C 578 522 652 528 734 544 C 744 600 738 632 718 648 C 652 690 580 708 500 708 C 420 708 348 690 282 648 C 262 632 256 600 266 544 Z'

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
        volumen: 'cilindro',
        suaves: [
          sombra('M 274 548 C 274 448 308 378 362 340 L 336 548 Z', 0.24),
          sombra('M 726 548 C 726 448 692 378 638 340 L 664 548 Z', 0.18),
          // La copa se apaga al acercarse a la visera: ahí ya no le da la luz.
          sombra('M 274 486 L 726 486 L 726 552 L 274 552 Z', 0.18),
          luz('M 420 358 C 452 328 492 318 520 320 L 500 520 L 424 520 Z', 0.18),
        ].join(''),
        dentro: [
          // Los gajos. Una gorra lisa sin costuras no se reconoce como gorra.
          linea('M 500 314 L 500 548', 0.14),
          linea('M 388 352 C 408 432 414 498 410 548', 0.12),
          linea('M 612 352 C 592 432 586 498 590 548', 0.12),
          // El ojal de ventilación, que no se ve pero se echa de menos.
          '<circle cx="374" cy="470" r="7" fill="#000" opacity="0.2"/>',
          '<circle cx="626" cy="470" r="7" fill="#000" opacity="0.2"/>',
        ].join(''),
        encima: [
          // La visera se pinta después y pisa el borde de la copa: así se ve
          // montada por debajo, que es como va.
          `<path d="${GORRA_VISERA}" fill="${color}"/>`,
          sombra(GORRA_VISERA, 0.38),
          // Su cara de arriba sí recoge algo de luz, y es justo esa franja la
          // que hace que la visera salga hacia delante en vez de quedarse
          // pegada a la copa.
          luz('M 272 544 C 350 530 422 524 500 524 C 578 524 650 530 728 544 C 652 566 578 576 500 576 C 422 576 348 566 272 544 Z', 0.18),
          `<path d="${GORRA_VISERA}" fill="none" stroke="#000" stroke-opacity="0.26" stroke-width="2.5"/>`,
          // El canto delantero, por donde se ve el grosor del cartón.
          linea('M 288 640 C 352 682 424 700 500 700 C 576 700 648 682 712 640', 0.2, 3),
          // La costura de la banda, donde la copa se mete en la visera.
          linea('M 292 538 C 358 528 428 522 500 522 C 572 522 642 528 708 538', 0.16, 2.5),
          `<circle cx="500" cy="320" r="15" fill="${color}" stroke="#000" stroke-opacity="0.25" stroke-width="2.5"/>`,
        ].join(''),
        suelo: { cx: 500, cy: 718, rx: 200, ry: 13 },
      }),
    areas: [
      { id: 'frente', nombre: 'Frente', zona: { x: 39, y: 39, ancho: 22, alto: 13 } },
      { id: 'frente-alto', nombre: 'Frente alto', zona: { x: 43, y: 35, ancho: 14, alto: 8 } },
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
    textura: 'liso',
    volumen: 'cilindro',
    detras: asa,
    suaves: [
      sombra('M 330 326 L 372 326 L 372 812 L 330 812 Z', 0.16),
      sombra('M 594 326 L 630 326 L 630 812 L 594 812 Z', 0.12),
      sombra('M 330 724 C 400 768 560 768 630 724 L 630 814 L 330 814 Z', 0.14),
    ].join(''),
    dentro: [
      // El esmalte refleja la ventana del estudio: una franja clara, estrecha
      // y de canto neto. Es lo único que dice «cerámica» y no «cartulina».
      luz('M 400 350 L 436 350 L 430 790 L 396 790 Z', 0.3),
      luz('M 448 352 L 460 352 L 456 788 L 444 788 Z', 0.16),
      linea('M 338 744 C 400 772 560 772 622 744', 0.08, 3),
    ].join(''),
    encima: [
      // El borde: la elipse de arriba es lo que convierte un rectángulo en un
      // cilindro visto desde delante y un poco arriba.
      `<ellipse cx="480" cy="326" rx="150" ry="36" fill="${color}" stroke="#000" stroke-opacity="0.2" stroke-width="2.5"/>`,
      '<ellipse cx="480" cy="330" rx="128" ry="27" fill="#000" opacity="0.32"/>',
      '<ellipse cx="480" cy="335" rx="110" ry="20" fill="#000" opacity="0.2"/>',
    ].join(''),
    suelo: { cx: 480, cy: 824, rx: 158, ry: 14 },
  })

  // La vista de atrás es la misma taza con el asa al otro lado. Se refleja el
  // dibujo entero en vez de escribir un segundo juego de trazados: dos copias
  // de la misma taza se habrían separado a la primera corrección.
  if (asaDerecha) return cuerpo

  return cuerpo
    .replace(/^(<svg[^>]*>)/, '$1<g transform="translate(1000,0) scale(-1,1)">')
    .replace(/<\/svg>$/, '</g></svg>')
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
    textura: 'liso',
    volumen: 'cilindro',
    suaves: [
      sombra('M 392 302 L 426 302 L 436 846 L 412 846 Z', 0.2),
      sombra('M 576 302 L 608 302 L 588 846 L 564 846 Z', 0.14),
      sombra('M 412 780 C 466 806 534 806 586 780 L 588 848 L 412 848 Z', 0.14),
    ].join(''),
    dentro: [
      // El acero pulido devuelve la ventana más dura que el esmalte: franja
      // estrecha, casi blanca, y una segunda más floja al lado.
      luz('M 442 320 L 472 320 L 462 824 L 436 824 Z', 0.34),
      luz('M 484 322 L 494 322 L 486 822 L 478 822 Z', 0.18),
      linea('M 414 790 C 466 806 534 806 586 790', 0.08, 3),
    ].join(''),
    encima: [
      // La tapa va en gris oscuro pase lo que pase con el color: los termos se
      // fabrican así, y una tapa del color del vaso se lee como un error.
      '<path d="M 384 236 L 616 236 L 612 304 L 388 304 Z" fill="#2b2b2b"/>',
      '<path d="M 396 240 L 410 240 L 408 302 L 394 302 Z" fill="#fff" opacity="0.1"/>',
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
// El catálogo
// ---------------------------------------------------------------------------

/**
 * El orden importa: es el de la galería, y el primero es con el que abre el
 * estudio. La camiseta va delante porque es lo que más se personaliza.
 */
export const CATALOGO: ProductoCatalogo[] = [
  CAMISETA,
  MANGA_LARGA,
  HOODIE,
  GORRA,
  TAZA,
  TERMO,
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
