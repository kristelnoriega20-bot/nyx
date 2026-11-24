/**
 * EL ESPAÑOL DE LO QUE YA ESTABA ESCRITO.
 *
 * La web vuelve a servirse en dos idiomas, pero lo que NYX escribe desde el
 * panel —nombres de categorías, técnicas, productos, preguntas frecuentes y
 * los textos de la portada— llevaba años guardado una sola vez, en inglés. La
 * versión española lo enseña en inglés hasta que alguien escriba el español.
 *
 * Esto es ese español, escrito una vez, para que NYX no tenga que teclear
 * cincuenta traducciones antes de ver su web funcionando. Lo aplica un botón
 * del panel (`traducirContenido` en acciones.ts), no un archivo SQL que haya
 * que pegar en Supabase.
 *
 * SE EMPAREJA POR LO QUE NO CAMBIA. Las categorías y los productos por su
 * `slug`, que es parte de su dirección y no se toca; las técnicas y las
 * preguntas por su texto en inglés; los campos de la portada por su clave.
 * Si NYX renombra algo, deja de coincidir y simplemente no se traduce: se
 * queda en inglés, que es lo que había. Nunca escribe encima otra cosa.
 *
 * NO ES LA FUENTE DE LA VERDAD. En cuanto esto se aplica, lo que manda es lo
 * que haya en el panel. Si mañana NYX cambia «Gorras» por «Gorras bordadas»,
 * manda el panel; este archivo no vuelve a mirarse.
 */

/** Categorías, por el slug de su dirección. */
export const CATEGORIAS: Record<string, string> = {
  'sudaderas-con-capucha': 'Sudaderas con capucha',
  camisas: 'Camisetas',
  'termos-y-botellas': 'Termos y botellas',
  tazas: 'Tazas',
  gorras: 'Gorras',
  cobijas: 'Cobijas',
  'llaveros-qr': 'Llaveros QR',
  'libretas-y-kits': 'Regalos para empresas',
  'mostrador-unas': 'Exhibidores de uñas 3D',
  'letreros-3d-redes-sociales': 'Letreros',
  almohadas: 'Almohadas',
  destapadores: 'Destapadores',
  'my-3d-corner': 'My 3D Corner',
}

/** Técnicas, por su nombre en inglés. */
export const TECNICAS: Record<string, string> = {
  'DTF printing': 'Impresión DTF',
  Sublimation: 'Sublimación',
  Embroidery: 'Bordado',
  'Laser engraving': 'Grabado láser',
  '3D printing': 'Impresión 3D',
  Vinyl: 'Vinil',
  NFC: 'NFC',
  'Acrylic signs': 'Letreros en acrílico',
  '3D nail displays': 'Exhibidores de uñas 3D',
  '3D social media signs': 'Letreros 3D de redes sociales',
  '3D clickers': 'Clickers 3D',
  '3D keychains': 'Llaveros 3D',
  '3D accessories': 'Accesorios 3D',
  '3D Nail Display Holder': 'Soporte exhibidor de uñas 3D',
  'QR keychains': 'Llaveros QR',
  'Bottle opener with logo': 'Destapador con logo',
  'Laser-engraved opener magnets': 'Imanes destapadores grabados a láser',
  'Sublimated wine tumblers': 'Copas térmicas sublimadas',
  'Figures & collectibles': 'Figuras y coleccionables',
}

/**
 * Las cuatro técnicas que estaban escritas EN ESPAÑOL y se veían así en la web
 * inglesa. Aquí lo que falta es el inglés, no el español.
 */
export const TECNICAS_AL_INGLES: Record<string, string> = {
  Vinilo: 'Vinyl',
  'Llaveros 3D porta teléfono': '3D phone-stand keychains',
  'Llaveros 3D con redes sociales': '3D social media keychains',
  'Llaveros 3D empresariales': '3D corporate keychains',
}

/**
 * TÉCNICAS QUE SE RENOMBRARON Y SE QUEDARON A MEDIAS.
 *
 * El caso que hay hoy: NYX renombró una técnica a «3D Nail Display Holder»
 * desde el panel, que escribía en la columna del español. La del inglés se
 * quedó con el nombre viejo, «Nails», dormida y sin que nadie la leyera. En
 * cuanto la web volvió a leer esa columna, «Nails» salió a la portada.
 *
 * Normalmente lo arregla el primer paso del botón, que copia el español a la
 * columna del inglés antes de traducir nada. Esto es el cinturón por si ese
 * paso ya se dio en otro momento: entonces «Nails» sería lo que hay en las dos
 * columnas y no habría quien lo pillara.
 */
export const TECNICAS_RENOMBRADAS: Record<string, { en: string; es: string }> = {
  Nails: { en: '3D Nail Display Holder', es: 'Soporte exhibidor de uñas 3D' },
}

/** Productos, por el slug de su ficha. */
export const PRODUCTOS: Record<string, string> = {
  'botella-pixel-500': 'Botella Pixel 500 ml',
  'taza-ceramica-con-nombre': 'Taza de cerámica con nombre',
  'gorra-bordada': 'Gorra bordada',
  'pulsera-de-silicona': 'Manilla de silicona',
  'clickers-3d': 'Clickers 3D',
  'termo-signature-750': 'Termo Signature 750 ml',
  'camisa-oversize-nyx': 'Camiseta oversize NYX',
  'buzo-con-capucha': 'Sudadera con capucha',
  'libreta-ejecutiva-a5': 'Libreta ejecutiva A5',
}

/**
 * Preguntas frecuentes, por la pregunta en inglés.
 *
 * La RESPUESTA solo se traduce si sigue siendo la que se sembró: si NYX la
 * reescribió, traducir la versión vieja sería publicar en español algo que ya
 * no es verdad. Por eso cada entrada trae la respuesta inglesa que espera.
 */
export const PREGUNTAS: {
  en: string
  respuestaEn: string
  es: string
  respuestaEs: string
}[] = [
  {
    en: 'How long does an order take?',
    respuestaEn:
      '3 to 7 business days depending on quantity and complexity. Ready-to-ship items can be picked up the same day.',
    es: '¿Cuánto tarda un pedido?',
    respuestaEs:
      'Entre 3 y 7 días hábiles según la cantidad y la complejidad. Los productos de entrega inmediata se retiran el mismo día.',
  },
  {
    en: 'How long does an order take?',
    respuestaEn:
      'Personalized orders are delivered in 3 to 7 business days depending on quantity and complexity.',
    es: '¿Cuánto tarda un pedido?',
    respuestaEs:
      'Los pedidos personalizados se entregan entre 3 y 7 días hábiles según la cantidad y la complejidad.',
  },
  {
    en: 'What is the minimum quantity?',
    respuestaEn:
      'No minimum for individual products. Corporate orders with exclusive artwork start at 10 units.',
    es: '¿Cuál es la cantidad mínima?',
    respuestaEs:
      'No hay mínimo para productos individuales. Los pedidos de empresa con diseño exclusivo empiezan en 10 unidades.',
  },
  {
    en: 'Can I send my own design?',
    respuestaEn: 'Yes. PNG, JPG, PDF, AI or SVG. High resolution or vectors recommended.',
    es: '¿Puedo enviar mi propio diseño?',
    respuestaEs: 'Sí. PNG, JPG, PDF, AI o SVG. Recomendamos alta resolución o vectores.',
  },
  {
    en: 'Do you handle corporate orders?',
    respuestaEn:
      'Yes — corporate kits, uniforms, awards and event items with a dedicated quote.',
    es: '¿Hacen pedidos para empresas?',
    respuestaEs:
      'Sí: kits corporativos, uniformes, reconocimientos y artículos para eventos, con cotización dedicada.',
  },
  {
    en: 'Do you deliver or ship?',
    respuestaEn:
      'Scheduled local delivery and nationwide courier shipping. The cost is confirmed in the quote.',
    es: '¿Hacen entregas o envíos?',
    respuestaEs:
      'Entregas locales coordinadas y envíos a todo el país por mensajería. El costo se confirma en la cotización.',
  },
  {
    en: 'How is the price confirmed?',
    respuestaEn:
      'Website prices are for reference; NYX confirms the final amount by quantity, material and finish.',
    es: '¿Cómo se confirma el precio?',
    respuestaEs:
      'Los precios de la web son de referencia; NYX confirma el valor final según cantidad, material y acabado.',
  },
  {
    en: 'Which payment methods do you accept?',
    respuestaEn:
      'Bank transfer and cash on pickup. We do not process online payments at this stage.',
    es: '¿Qué métodos de pago aceptan?',
    respuestaEs:
      'Transferencia bancaria y efectivo al retirar. Por ahora no procesamos pagos en línea.',
  },
]

/** Textos de la portada, por «bloque/clave», que no cambian nunca. */
export const PORTADA: Record<string, string> = {
  'portada/etiqueta': 'NYX Creations',
  'portada/titular': 'Todo lo que imagines,',
  'portada/titularEnfasis': 'personalizado',

  'como-funciona/paso-01': 'Elige tu producto',
  'como-funciona/paso-01-detalle':
    'Explora el catálogo por categoría y elige el artículo que quieres personalizar.',
  'como-funciona/paso-02': 'Carga tu logotipo o diseño',
  'como-funciona/paso-02-detalle':
    'PNG, JPG, PDF, AI o SVG. Revisamos la resolución antes de producir.',
  'como-funciona/paso-03': 'Indica cantidad, colores y detalles',
  'como-funciona/paso-03-detalle':
    'Tallas, colores, ubicación del logotipo y la fecha en la que lo necesitas.',
  'como-funciona/paso-04': 'Recibe la confirmación de NYX',
  'como-funciona/paso-04-detalle':
    'Respondemos con el precio final y el tiempo de entrega en menos de 24 horas hábiles.',

  'empresas/titular': 'Personalizamos la identidad de tu empresa',
  'empresas/parrafo':
    'Creamos productos corporativos personalizados para fortalecer tu marca, reconocer a tu equipo o destacar en cada evento.',
  'empresas/etiquetas': 'Uniformes, Kits de bienvenida, Eventos, Reconocimientos, Merchandising',

  'nosotros/titular': 'Detalle, oficio y renacimiento',
  'nosotros/parrafo':
    'NYX nació del oficio de la sublimación: convertir una idea en un objeto que se usa, se regala y se recuerda. Trabajamos con materiales seleccionados, control de color y revisión pieza por pieza antes de entregar.',
  'nosotros/cifra1': '6 años',
  'nosotros/cifra1Detalle': 'de experiencia',
  'nosotros/cifra2': '1 a 1',
  'nosotros/cifra2Detalle': 'revisión de diseño',
}
