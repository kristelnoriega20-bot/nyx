/**
 * Datos de respaldo, copiados de las maquetas originales.
 *
 * Sirven para que el sitio arranque y se vea completo antes de que exista un
 * proyecto de Supabase. En cuanto haya base de datos con contenido, las
 * consultas de lib/consultas.ts dejan de usarlos.
 *
 * Son los mismos valores que carga supabase/seed.sql, así que la transición de
 * uno a otro no cambia lo que se ve.
 */

import type { TipoProducto } from '@/lib/database.types'

/**
 * Una subcategoría: la técnica con la que se hace lo de esa categoría.
 *
 * Tiene foto y descripción propias porque se enseña como una tarjeta al abrir
 * la categoría, no solo como una etiqueta. El `nombre` es además la clave con
 * la que se filtra: coincide con productos.tecnica.
 */
export interface SubcategoriaVista {
  nombre: string
  descripcion: string | null
  /**
   * Todas sus fotos, con la portada primero.
   *
   * Son varias y no una porque una técnica se enseña con ejemplos: hay media
   * docena de tazas sublimadas que merece la pena ver, no una. La primera sale
   * en la tarjeta de la categoría y el resto al entrar en la subcategoría.
   */
  fotos: string[]
}

export interface CategoriaVista {
  slug: string
  nombre: string
  /**
   * Una frase que explica la categoría, bajo su título en el catálogo.
   *
   * Es para las que no se entienden solas por el nombre. "Tazas" no necesita
   * explicación; "My 3D Corner" sí.
   */
  descripcion: string | null
  imagen: string | null
  cuenta: number
  /**
   * Con qué se fabrica lo de esta categoría: DTF, sublimación, bordado…
   *
   * Va en la categoría y no en el producto porque es lo que hay que saber
   * ANTES de que haya productos. Una camiseta de NYX se hace en DTF y no
   * sublimada, y eso conviene decirlo aunque el catálogo de camisetas esté
   * todavía vacío.
   */
  subcategorias: SubcategoriaVista[]
}

export interface ProductoVista {
  id: string
  sku: string
  slug: string
  nombre: string
  categoria: string
  categoriaSlug: string
  descripcion: string | null
  precio: number | null
  tipo: TipoProducto
  stock: number | null
  bajoPedido: boolean
  imagen: string | null
  fotos: string[]
  /**
   * Con qué se fabricó ESTE producto: DTF, Sublimación, Bordado…
   *
   * La categoría dice qué técnicas ofrece; el producto dice cuál lleva. Sin
   * esto, las técnicas serían solo un cartel: se podrían enseñar pero no
   * filtrar por ellas, que es lo que se espera al pulsarlas.
   */
  tecnica: string | null
}

export interface FaqVista {
  pregunta: string
  respuesta: string
}

/**
 * Las mismas que carga supabase/categorias-nyx.sql, en el mismo orden.
 *
 * Las que no tienen foto la llevan en null a proposito: la web pinta un
 * recuadro con el nombre, y eso avisa de que falta. Poner una foto que no es
 * del producto no avisa de nada.
 */
/**
 * El texto de cada técnica.
 *
 * Es el mismo que escribe supabase/textos-servicios.sql en la base de verdad.
 * Aquí está porque los datos de demostración son lo que se ve cuando no hay
 * conexión con Supabase, y una demo sin el texto de los servicios enseñaría
 * una web peor de la que hay.
 *
 * Una técnica se describe una sola vez aunque esté en cuatro categorías: lo
 * que se cuenta es la técnica, que es la misma se aplique sobre lo que se
 * aplique.
 */
const TECNICA: Record<string, string> = {
  'DTF printing':
    'Your design is printed onto film and pressed into the fabric with heat. Full color and fine detail, on cotton, polyester or a blend — and one piece comes out as well as a hundred.',
  Vinyl:
    'The design is cut out of colored vinyl and heat-pressed onto the garment. Flat, solid color with a clean edge: it is what names, numbers and two-color logos ask for.',
  Sublimation:
    'The ink becomes part of the material instead of sitting on top of it, so there is nothing to feel with your finger and nothing that can peel. It needs a light-colored polyester or a coated surface, which is why it is the technique for mugs, tumblers and blankets.',
  'Laser engraving':
    'No ink at all: the laser marks the surface itself, so the design cannot fade or come off. On a steel tumbler it shows the metal underneath; on wood or leather it burns a shade darker.',
  Embroidery:
    'The design is stitched into the fabric with thread. It is what a cap or a polo asks for when the piece has to look like a uniform and feel like one.',
  '3D printing':
    'We build the piece layer by layer, from a file or from an idea you describe. There is no mold to pay for, so a single unit is as doable as fifty and a shape nobody sells can still exist.',
}

export const CATEGORIAS_DEMO: CategoriaVista[] = [
  { slug: 'camisas', nombre: 'T-shirts', descripcion: null, imagen: '/assets/prod/p015.jpg', cuenta: 0, subcategorias: [{ nombre: 'DTF printing', descripcion: TECNICA['DTF printing'], fotos: ['/assets/prod/p015.jpg', '/assets/prod/p016.jpg', '/assets/prod/p055.jpg', '/assets/prod/p004.jpg'] }] },
  { slug: 'buzos', nombre: 'Hoodies', descripcion: null, imagen: '/assets/prod/p055.jpg', cuenta: 0, subcategorias: [{ nombre: 'DTF printing', descripcion: TECNICA['DTF printing'], fotos: ['/assets/prod/p015.jpg', '/assets/prod/p016.jpg', '/assets/prod/p055.jpg', '/assets/prod/p004.jpg'] }, { nombre: 'Vinyl', descripcion: TECNICA['Vinyl'], fotos: ['/assets/prod/p056.jpg', '/assets/prod/p057.jpg'] }] },
  { slug: 'termos-y-botellas', nombre: 'Tumblers & bottles', descripcion: null, imagen: '/assets/prod/p035.jpg', cuenta: 0, subcategorias: [{ nombre: 'Sublimation', descripcion: TECNICA['Sublimation'], fotos: ['/assets/prod/p035.jpg', '/assets/prod/p043.jpg', '/assets/prod/p036.jpg', '/assets/prod/p044.jpg'] }, { nombre: 'Laser engraving', descripcion: TECNICA['Laser engraving'], fotos: ['/assets/prod/p037.jpg', '/assets/prod/p038.jpg'] }] },
  { slug: 'tazas', nombre: 'Mugs', descripcion: null, imagen: '/assets/prod/p043.jpg', cuenta: 0, subcategorias: [{ nombre: 'Sublimation', descripcion: TECNICA['Sublimation'], fotos: ['/assets/prod/p035.jpg', '/assets/prod/p043.jpg', '/assets/prod/p036.jpg', '/assets/prod/p044.jpg'] }] },
  { slug: 'gorras', nombre: 'Caps', descripcion: null, imagen: '/assets/prod/p023.jpg', cuenta: 0, subcategorias: [{ nombre: 'Sublimation', descripcion: TECNICA['Sublimation'], fotos: ['/assets/prod/p035.jpg', '/assets/prod/p043.jpg', '/assets/prod/p036.jpg', '/assets/prod/p044.jpg'] }, { nombre: 'DTF printing', descripcion: TECNICA['DTF printing'], fotos: ['/assets/prod/p015.jpg', '/assets/prod/p016.jpg', '/assets/prod/p055.jpg', '/assets/prod/p004.jpg'] }, { nombre: 'Embroidery', descripcion: TECNICA['Embroidery'], fotos: ['/assets/prod/p023.jpg', '/assets/prod/p024.jpg', '/assets/prod/p025.jpg'] }] },
  { slug: 'cobijas', nombre: 'Blankets', descripcion: null, imagen: '/assets/prod/p036.jpg', cuenta: 0, subcategorias: [{ nombre: 'Sublimation', descripcion: TECNICA['Sublimation'], fotos: ['/assets/prod/p035.jpg', '/assets/prod/p043.jpg', '/assets/prod/p036.jpg', '/assets/prod/p044.jpg'] }] },
  { slug: 'llaveros', nombre: 'Keychains', descripcion: null, imagen: '/assets/prod/p038.jpg', cuenta: 0, subcategorias: [{ nombre: '3D printing', descripcion: TECNICA['3D printing'], fotos: ['/assets/prod/p038.jpg', '/assets/prod/p039.jpg', '/assets/prod/p040.jpg'] }] },
  { slug: 'libretas-y-kits', nombre: 'Corporate gifts', descripcion: null, imagen: '/assets/prod/p004.jpg', cuenta: 0, subcategorias: [{ nombre: 'DTF printing', descripcion: TECNICA['DTF printing'], fotos: ['/assets/prod/p015.jpg', '/assets/prod/p016.jpg', '/assets/prod/p055.jpg', '/assets/prod/p004.jpg'] }] },
]

export const PRODUCTOS_DEMO: ProductoVista[] = [
  {
    id: 'demo-1', sku: 'NYX-001', slug: 'camisa-oversize-nyx', nombre: 'NYX oversize tee',
    categoria: 'T-shirts', categoriaSlug: 'camisas',
    descripcion: 'Cotton tee with an oversize cut and long-lasting print. Made for uniforms, events and brand merchandising.',
    precio: 13.40, tipo: 'personalizable', stock: 24, bajoPedido: false,
    imagen: '/assets/prod/p015.jpg',
    fotos: ['/assets/prod/p015.jpg', '/assets/prod/p011.jpg', '/assets/prod/p056.jpg'],
    tecnica: 'DTF printing',
  },
  {
    id: 'demo-2', sku: 'NYX-002', slug: 'buzo-con-capucha', nombre: 'Hooded sweatshirt',
    categoria: 'Hoodies', categoriaSlug: 'buzos',
    descripcion: 'Hooded sweatshirt with a kangaroo pocket. Embroidered or printed, depending on the design.',
    precio: 28.00, tipo: 'personalizable', stock: null, bajoPedido: true,
    imagen: '/assets/prod/p055.jpg',
    fotos: ['/assets/prod/p055.jpg', '/assets/prod/p006.jpg', '/assets/prod/p026.jpg'],
    tecnica: 'DTF printing',
  },
  {
    id: 'demo-3', sku: 'NYX-003', slug: 'termo-signature-750', nombre: 'Signature tumbler 750 ml',
    categoria: 'Tumblers & bottles', categoriaSlug: 'termos-y-botellas',
    descripcion: 'Double-walled stainless steel tumbler with a matte finish and long-lasting print. Made for corporate kits, events and personalized gifts.',
    precio: 18.50, tipo: 'personalizable', stock: 18, bajoPedido: false,
    imagen: '/assets/prod/p035.jpg',
    fotos: ['/assets/prod/p035.jpg', '/assets/prod/p038.jpg'],
    tecnica: 'Sublimation',
  },
  {
    id: 'demo-4', sku: 'NYX-004', slug: 'botella-pixel-500', nombre: 'Pixel bottle 500 ml',
    categoria: 'Tumblers & bottles', categoriaSlug: 'termos-y-botellas',
    descripcion: '500 ml sports bottle with laser engraving.',
    precio: 11.20, tipo: 'entrega_inmediata', stock: 32, bajoPedido: false,
    imagen: '/assets/prod/p042.jpg',
    fotos: ['/assets/prod/p042.jpg'],
    tecnica: 'Laser engraving',
  },
  {
    id: 'demo-5', sku: 'NYX-005', slug: 'taza-ceramica-con-nombre', nombre: 'Ceramic mug with name',
    categoria: 'Mugs', categoriaSlug: 'tazas',
    descripcion: 'Ceramic mug with a colored inside and an individual name. Perfect for gifts and event favors.',
    precio: 7.20, tipo: 'personalizable', stock: 40, bajoPedido: false,
    imagen: '/assets/prod/p043.jpg',
    fotos: ['/assets/prod/p043.jpg', '/assets/prod/p045.jpg', '/assets/prod/p039.jpg'],
    tecnica: 'Sublimation',
  },
  {
    id: 'demo-6', sku: 'NYX-006', slug: 'gorra-bordada', nombre: 'Embroidered cap',
    categoria: 'Caps', categoriaSlug: 'gorras',
    descripcion: 'Cap with front embroidery. Available in several colors.',
    precio: 8.40, tipo: 'entrega_inmediata', stock: 14, bajoPedido: false,
    imagen: '/assets/prod/p023.jpg',
    fotos: ['/assets/prod/p023.jpg', '/assets/prod/p024.jpg', '/assets/prod/p010.jpg'],
    tecnica: 'Embroidery',
  },
  {
    id: 'demo-7', sku: 'NYX-007', slug: 'libreta-ejecutiva-a5', nombre: 'A5 executive notebook',
    categoria: 'Corporate gifts', categoriaSlug: 'libretas-y-kits',
    descripcion: 'A5 hardcover notebook, personalized on the cover. Pairs up in kits with a tumbler and a pen.',
    precio: 9.20, tipo: 'personalizable', stock: 26, bajoPedido: false,
    // Sin foto a proposito: este es el hueco de DTF en los destacados y
    // espera una foto de un producto hecho en DTF. Una libreta ahi, con la
    // etiqueta "Impresion DTF" al lado, contaria lo que no es.
    imagen: null,
    fotos: [],
    tecnica: 'DTF printing',
  },
  {
    id: 'demo-8', sku: 'NYX-008', slug: 'pulsera-de-silicona', nombre: 'Silicone wristband',
    categoria: 'Wristbands', categoriaSlug: 'pulseras',
    descripcion: 'Silicone wristband with engraved text. Made for events, concerts and weddings.',
    precio: 1.40, tipo: 'entrega_inmediata', stock: 180, bajoPedido: false,
    imagen: null,
    fotos: [],
    tecnica: '3D printing',
  },
]

export const FAQ_DEMO: FaqVista[] = [
  {
    pregunta: 'How long does an order take?',
    respuesta: 'Personalized orders are delivered in 3 to 7 business days, depending on quantity and complexity.',
  },
  {
    pregunta: 'What is the minimum quantity?',
    respuesta: 'There is no minimum for individual items. For corporate orders with an exclusive design, the usual minimum is 10 units.',
  },
  {
    pregunta: 'Can I send my own design?',
    respuesta: 'Yes. You can upload your logo as PNG, JPG, PDF, AI or SVG. High resolution or vectors give the best result.',
  },
  {
    pregunta: 'Do you take corporate orders?',
    respuesta: 'Yes. We do corporate kits, uniforms, awards and event items, each with its own quote.',
  },
  {
    pregunta: 'Do you deliver or ship?',
    respuesta: 'We arrange local delivery and ship nationwide by courier. The cost is confirmed in the quote.',
  },
  {
    pregunta: 'How is the price confirmed?',
    respuesta: 'Every order is quoted. NYX reviews your request and confirms the final amount by quantity, material and finish.',
  },
  {
    pregunta: 'What payment methods do you accept?',
    respuesta: 'Bank transfer and cash on pickup. We do not process online payments at this stage.',
  },
]

/** Textos de los bloques editables, con los valores por defecto de la maqueta. */
export const CONTENIDO_DEMO: Record<string, Record<string, string>> = {
  portada: {
    etiqueta: 'NYX Creations',
    titular: 'Anything you imagine,',
    titularEnfasis: 'personalized',
    apoyo: 'We personalize every detail to create products that represent your brand, event or idea.',
  },
  'como-funciona': {
    'paso-01': 'Pick your product',
    'paso-01-detalle': 'Browse the catalog by category and choose the item you want to personalize.',
    'paso-02': 'Upload your logo or design',
    'paso-02-detalle': 'PNG, JPG, PDF, AI or SVG. We check the resolution before producing.',
    'paso-03': 'Tell us quantity, colors and details',
    'paso-03-detalle': 'Sizes, colors, where the logo goes and the date you need it.',
    'paso-04': 'Get NYX confirmation',
    'paso-04-detalle': 'We reply with the final price and lead time within 24 business hours.',
  },
  empresas: {
    titular: 'We personalize your company identity',
    parrafo: 'We create personalized corporate products to strengthen your brand, recognize your team or stand out at every event.',
    etiquetas: 'Uniforms, Welcome kits, Events, Awards, Merchandising',
  },
  nosotros: {
    titular: 'Detail, craft and rebirth',
    parrafo: 'NYX was born from the craft of sublimation. Now we also do DTF, laser engraving, embroidery and our new 3D printing.',
    cifra1: '6 years',
    cifra1Detalle: 'of experience',
    cifra2: '1 to 1',
    cifra2Detalle: 'design review',
  },
}

export const AJUSTES_DEMO = {
  contacto: {
    email: 'hola@nyx.ec',
    telefono: '+1 845 972 1825',
    whatsapp: '+1 845 972 1825',
    ciudad: 'United States',
    horario: 'Mon to Fri 9:00–18:00 · Sat 9:00–13:00',
  },
  redes: {
    instagram: '',
    facebook: '',
    tiktok: '',
  },
}

/** Fotos del mosaico "Trabajos reales", tal como las elige la maqueta. */
export const MOSAICO_DEMO = [3, 7, 14, 21, 30, 34, 41, 44, 50, 53, 57, 60].map(
  (n) => `/assets/prod/p${String(n).padStart(3, '0')}.jpg`
)
