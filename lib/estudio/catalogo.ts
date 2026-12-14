/**
 * Estudio de diseño — catálogo de productos de serie.
 *
 * SON FOTOGRAFÍAS, Y SE LES CAMBIA EL COLOR.
 *
 * Antes eran dibujos vectoriales, y la razón era que una foto no se puede
 * recolorear: teñir los píxeles de una camiseta blanca da un gris sucio.
 *
 * Eso es verdad si se tiñe sumando color. No lo es si se MULTIPLICA, que es
 * lo que hace `lib/estudio/tenir.ts`. Multiplicar una foto en blanco por un
 * color deja ese color donde la foto era blanca, lo oscurece donde la foto
 * tenía sombra y no toca lo que ya era negro. Es decir: el pliegue sigue
 * siendo pliegue, la costura sigue siendo costura y la tapa negra del termo
 * sigue siendo negra. Por eso todos los mockups del mundo se fotografían en
 * blanco.
 *
 * Lo que sí hace falta es que la foto venga RECORTADA de su fondo, porque si
 * no el fondo se tiñe con ella. El recorte se hace una vez, fuera de la web,
 * y lo que se guarda en `public/estudio` es el producto solo, con
 * transparencia alrededor y el brillo normalizado para que el blanco sea
 * blanco de verdad. El fondo gris del estudio se pinta debajo al teñir, igual
 * para los seis, que es lo que hace que la galería se vea de una pieza.
 *
 * LA ESPALDA
 *
 * Un producto puede traer una segunda foto, la de atrás, con sus propias
 * zonas de impresión. Donde la hay, el estudio enseña las pestañas de cara y
 * el PNG que se descarga sale con las dos, una al lado de la otra. Donde no,
 * todo se comporta como antes: una sola cara y ninguna pestaña.
 *
 * La taza y el termo la tienen y es la MISMA FOTO ESPEJADA, que no es un
 * truco: son cilindros, y el otro lado de un cilindro es literalmente eso
 * —el asa pasa al otro lado—. Una prenda no funciona así: su espalda es otra
 * fotografía, y mientras no la haya ese producto se queda con el frente.
 *
 * CÓMO SE ENCHUFA CON LO QUE YA HABÍA
 *
 * Un producto del catálogo se convierte en un `Mockup` —la misma forma que
 * tiene una foto subida desde el panel— cuya imagen es la foto ya teñida. De
 * ahí para abajo no hay dos caminos: el lienzo, el compositor, el arrastre y
 * la exportación tratan un producto de serie exactamente igual que una foto
 * del panel.
 */

import type { Mockup, ZonaImpresion } from './mockups'

// ---------------------------------------------------------------------------
// Forma del dato
// ---------------------------------------------------------------------------

/**
 * Un sitio del producto donde se puede imprimir.
 *
 * Son varios porque imprimir no es colocar: el pecho izquierdo de una
 * camiseta y su frente entero son dos trabajos distintos, con precios
 * distintos, y el cliente los elige antes de colocar nada. Al cambiar de
 * área, el diseño se recoloca solo dentro del área nueva, porque las capas se
 * guardan en % del área y no de la foto.
 *
 * Las medidas van en % de la foto de 1000×1000, y salen de mirar la foto ya
 * recortada: cada una dice qué trozo de ese cuadrado es imprimible.
 */
export interface AreaImpresion {
  id: string
  /** En español; el que se enseña sale del diccionario. */
  nombre: string
  zona: ZonaImpresion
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
  /** La foto recortada, 1000×1000 con transparencia. */
  foto: string
  /** La misma a 260 px, para la galería: ver `sello`. */
  sello: string
  /** La primera es la que se usa al abrir. */
  areas: AreaImpresion[]
  /**
   * La espalda, si este producto la tiene.
   *
   * `null` es lo normal mientras no haya foto de atrás, y no un hueco a medio
   * hacer: con null el estudio ni siquiera enseña las pestañas de cara, así
   * que nadie pulsa «Espalda» para encontrarse el frente otra vez.
   *
   * Las áreas van aparte de las de delante porque no son las mismas: en una
   * camiseta, «pecho izquierdo» no existe por detrás.
   */
  trasera: { foto: string; areas: AreaImpresion[] } | null
}

/**
 * Los seis productos.
 *
 * El orden importa: es el de la galería, y el primero es con el que abre el
 * estudio. La camiseta va delante porque es lo que más se personaliza.
 */
export const CATALOGO: ProductoCatalogo[] = [
  {
    id: 'camiseta',
    nombre: 'Camiseta',
    recolorable: true,
    colorSugerido: '#FFFFFF',
    foto: '/estudio/camiseta.webp',
    sello: '/estudio/camiseta-mini.webp',
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 34, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 37, y: 33, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 33, y: 31, ancho: 34, alto: 42 } },
    ],
    trasera: {
      foto: '/estudio/camiseta-atras.webp',
      areas: [
        { id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 22, ancho: 34, alto: 42 } },
        { id: 'nuca', nombre: 'Nuca', zona: { x: 43, y: 14, ancho: 14, alto: 8 } },
      ],
    },
  },
  {
    id: 'manga-larga',
    nombre: 'Camiseta de manga larga',
    recolorable: true,
    colorSugerido: '#0B0B0B',
    foto: '/estudio/manga-larga.webp',
    sello: '/estudio/manga-larga-mini.webp',
    areas: [
      { id: 'frontal', nombre: 'Frontal', zona: { x: 38, y: 32, ancho: 24, alto: 30 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 37, y: 31, ancho: 11, alto: 11 } },
      { id: 'frontal-grande', nombre: 'Frontal grande', zona: { x: 33, y: 29, ancho: 34, alto: 42 } },
    ],
    trasera: {
      foto: '/estudio/manga-larga-atras.webp',
      areas: [
        { id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 20, ancho: 34, alto: 42 } },
        { id: 'nuca', nombre: 'Nuca', zona: { x: 43, y: 13, ancho: 14, alto: 8 } },
      ],
    },
  },
  {
    id: 'hoodie',
    nombre: 'Hoodie',
    recolorable: true,
    colorSugerido: '#0B0B0B',
    foto: '/estudio/hoodie.webp',
    sello: '/estudio/hoodie-mini.webp',
    areas: [
      // Entre los cordones y el bolsillo: más abajo la tela se arruga sobre
      // el canguro y lo impreso se dobla.
      { id: 'frontal', nombre: 'Frontal', zona: { x: 37, y: 34, ancho: 26, alto: 22 } },
      { id: 'pecho-izq', nombre: 'Pecho izquierdo', zona: { x: 37, y: 34, ancho: 11, alto: 11 } },
    ],
    // La capucha cae sobre la espalda, así que aquí no hay nuca donde imprimir.
    trasera: {
      foto: '/estudio/hoodie-atras.webp',
      areas: [{ id: 'espalda', nombre: 'Espalda', zona: { x: 33, y: 35, ancho: 34, alto: 38 } }],
    },
  },
  {
    id: 'gorra',
    nombre: 'Gorra',
    recolorable: true,
    colorSugerido: '#0B0B0B',
    foto: '/estudio/gorra.webp',
    sello: '/estudio/gorra-mini.webp',
    areas: [
      { id: 'frente', nombre: 'Frente', zona: { x: 38, y: 30, ancho: 24, alto: 16 } },
      { id: 'frente-alto', nombre: 'Frente alto', zona: { x: 41, y: 22, ancho: 18, alto: 10 } },
    ],
    // Por detrás una gorra no tiene visera sino cierre, y el hueco del cierre
    // es transparente de verdad en la foto. La zona bordable es el paño de
    // arriba, por encima de ese hueco.
    trasera: {
      foto: '/estudio/gorra-atras.webp',
      areas: [{ id: 'reverso', nombre: 'Reverso', zona: { x: 38, y: 36, ancho: 24, alto: 14 } }],
    },
  },
  {
    id: 'taza',
    nombre: 'Taza',
    recolorable: true,
    colorSugerido: '#FFFFFF',
    foto: '/estudio/taza.webp',
    sello: '/estudio/taza-mini.webp',
    areas: [{ id: 'frente', nombre: 'Frente', zona: { x: 15, y: 24, ancho: 40, alto: 50 } }],
    // El otro lado de la taza: la misma foto espejada, con el asa a la
    // izquierda. La zona es la de delante reflejada —100 − (x + ancho)—,
    // porque es el mismo trozo de taza visto desde el otro lado.
    trasera: {
      foto: '/estudio/taza-atras.webp',
      areas: [{ id: 'reverso', nombre: 'Reverso', zona: { x: 45, y: 24, ancho: 40, alto: 50 } }],
    },
  },
  {
    id: 'termo',
    nombre: 'Termo',
    recolorable: true,
    colorSugerido: '#0B0B0B',
    foto: '/estudio/termo.webp',
    sello: '/estudio/termo-mini.webp',
    areas: [{ id: 'frente', nombre: 'Frente', zona: { x: 37, y: 34, ancho: 24, alto: 34 } }],
    trasera: {
      foto: '/estudio/termo-atras.webp',
      areas: [{ id: 'reverso', nombre: 'Reverso', zona: { x: 39, y: 34, ancho: 24, alto: 34 } }],
    },
  },
]

export function buscarProductoCatalogo(id: string | null): ProductoCatalogo | null {
  if (!id) return null
  return CATALOGO.find((p) => p.id === id) ?? null
}

/**
 * El área que toca, con la primera como red de seguridad.
 *
 * Un diseño guardado sobre «Pecho izquierdo» puede abrirse en un producto que
 * no tiene esa área —una taza, por ejemplo—, y entonces habría que decidir
 * entre no pintar nada o pintar en algún sitio. Se pinta en la primera, que
 * es el área principal.
 */
export function areaDe(producto: ProductoCatalogo, areaId: string | null): AreaImpresion {
  return producto.areas.find((a) => a.id === areaId) ?? producto.areas[0]
}

/** Lo mismo para la espalda. `null` si este producto no tiene. */
export function areaTraseraDe(
  producto: ProductoCatalogo,
  areaId: string | null
): AreaImpresion | null {
  const atras = producto.trasera
  if (!atras || atras.areas.length === 0) return null
  return atras.areas.find((a) => a.id === areaId) ?? atras.areas[0]
}

/** Las áreas de la cara que se esté mirando. */
export function areasDeVista(
  producto: ProductoCatalogo,
  vista: 'frontal' | 'trasera'
): AreaImpresion[] {
  return vista === 'trasera' ? (producto.trasera?.areas ?? []) : producto.areas
}

/**
 * Un producto del catálogo, vestido de mockup.
 *
 * Esta es la función que hace que no haya dos estudios: todo lo que viene
 * después —pintar, arrastrar, exportar— solo sabe de mockups.
 *
 * Las imágenes se le pasan desde fuera porque teñir necesita un canvas, y
 * este módulo tiene que poder cargarse sin navegador: lo leen las
 * comprobaciones de `npm run verificar`, que corren en Node y no tienen DOM.
 *
 * La de atrás llega en `null` mientras se está tiñendo, igual que la de
 * delante: entonces se usa la foto en blanco, que ya está en la caché, y lo
 * único que llega tarde es el color.
 */
export function mockupDeCatalogo(
  producto: ProductoCatalogo,
  imagenUrl: string,
  areaId: string | null,
  imagenTraseraUrl: string | null = null,
  areaTraseraId: string | null = null
): Mockup {
  const atras = producto.trasera
  const areaAtras = areaTraseraDe(producto, areaTraseraId)

  return {
    id: 'catalogo:' + producto.id,
    nombre: producto.nombre,
    frontal: { imagenUrl, zona: areaDe(producto, areaId).zona },
    // Sin foto de atrás, `null`: es lo que hace que el estudio no enseñe las
    // pestañas de cara y que el PNG salga de una sola pieza.
    trasera:
      atras && areaAtras
        ? { imagenUrl: imagenTraseraUrl ?? atras.foto, zona: areaAtras.zona }
        : null,
  }
}
