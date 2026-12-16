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
  'my-3d-corner': 'Mi Rincón 3D',
}

/** Técnicas, por su nombre en inglés. */
export const TECNICAS: Record<string, string> = {
  'DTF printing': 'Impresión DTF',
  Sublimation: 'Sublimación',
  Embroidery: 'Bordado',
  'Laser engraving': 'Impresión láser',
  '3D printing': 'Impresión 3D',
  // No es una técnica sino un tipo de trabajo, pero en la web vive donde
  // viven las técnicas: es uno de los grupos de «Regalos para empresas», el
  // que recoge las cajas armadas que estaban metidas entre las de DTF.
  'Gift sets & boxes': 'Kits y cajas de regalo',
  Vinyl: 'Vinil',
  NFC: 'NFC',
  'Acrylic signs': 'Letreros en acrílico',
  '3D nail displays': 'Exhibidores de uñas 3D',
  '3D social media signs': 'Letreros 3D de redes sociales',
  '3D clickers': 'Llaveros clicker 3D',
  '3D keychains': 'Llaveros 3D',
  '3D accessories': 'Accesorios 3D',
  '3D Nail Display Holder': 'Soporte exhibidor de uñas 3D',
  'QR keychains': 'Llaveros QR',
  'Bottle opener with logo': 'Destapador con logo',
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
/**
 * TEXTOS VIEJOS QUE YA NO SON EL NOMBRE DE NADA, EN CUALQUIER IDIOMA.
 *
 * No es una traducción, y por eso no vive en las dos tablas de abajo: es la
 * MISMA corrección en inglés y en español. El nombre del negocio se escribe
 * igual en los dos.
 *
 * EL CASO QUE HAY. El rótulo pequeño de la portada decía «NYX sublimation»,
 * de cuando el negocio era solo sublimación. Se corrigió desde el panel, que
 * entonces escribía únicamente en la columna del español; la del inglés se
 * quedó con el nombre viejo, dormida y sin que nadie la leyera. En cuanto la
 * web volvió a leer esa columna, el nombre viejo salió a la portada inglesa.
 *
 * Es exactamente lo que pasó con «Nails», y seguirá apareciendo mientras
 * queden columnas inglesas sin tocar desde antes. Hay un
 * supabase/nyx-creations.sql que lo arregla en la base; lleva semanas sin
 * ejecutarse, así que esto lo arregla al leer y no hace falta ejecutar nada.
 *
 * SI ALGUIEN LO REESCRIBE DESDE EL PANEL, GANA LO SUYO: su texto no está en
 * esta lista, no se encuentra, y se enseña tal cual.
 */
export const RENOMBRADOS: Record<string, { en: string; es: string }> = {
  // El nombre del negocio, que se escribe igual en los dos idiomas.
  'NYX sublimation': { en: 'NYX Creations', es: 'NYX Creations' },
  'NYX Sublimation': { en: 'NYX Creations', es: 'NYX Creations' },
  'NYX SUBLIMATION': { en: 'NYX Creations', es: 'NYX Creations' },

  // La categoría de llaveros dejó de ser solo la de los códigos QR: también
  // hay llaveros 3D, de redes sociales y empresariales. El «QR» del nombre
  // decía que solo se hace una de las cuatro cosas.
  'QR keychains': { en: 'Keychains', es: 'Llaveros' },
  'Llaveros QR': { en: 'Keychains', es: 'Llaveros' },

  // TODO EL LÁSER SE LLAMA IGUAL.
  //
  // Había tres nombres para lo mismo: «Imanes destapadores grabados a láser»
  // en destapadores, «Grabado láser» en termos, y el «Laser engraving» que
  // llevan escrito los productos. En el menú de servicios eso son tres
  // entradas distintas para la misma máquina, y NYX ya había pedido que las
  // técnicas no se repitieran.
  //
  // Ahora los tres caen en «Impresión láser», que es el nombre que NYX
  // eligió. Puesto aquí y no solo en la base, la web los enseña bien aunque
  // el SQL todavía no se haya pegado, y cualquier nombre viejo que quede
  // guardado en un rincón sigue encontrando su sitio.
  'Laser-engraved opener magnets': { en: 'Laser engraving', es: 'Impresión láser' },
  'Imanes destapadores grabados a láser': { en: 'Laser engraving', es: 'Impresión láser' },
  'Grabado láser': { en: 'Laser engraving', es: 'Impresión láser' },

  // El producto se llamaba por el modelo de una botella concreta; se llama
  // por lo que es. En inglés «Tumblers»; en español, «Termos», que es como se
  // llama aquí y como se llama su categoría.
  'Pixel bottle 500 ml': { en: 'Tumblers', es: 'Termos' },
  'Pixel bottle 500ml': { en: 'Tumblers', es: 'Termos' },
  'Botella Pixel 500 ml': { en: 'Tumblers', es: 'Termos' },
  'Botella pixel 500 ml': { en: 'Tumblers', es: 'Termos' },
  // Y el propio «Tumblers», que es lo que hay guardado hoy y lo que se veía
  // en la web española.
  Tumblers: { en: 'Tumblers', es: 'Termos' },

  // Los clickers pasan a decir lo que son. El nombre viejo sigue aquí para
  // que el filtro de técnica encuentre lo que en la base siga llamándose así.
  'Clickers 3D': { en: '3D clickers', es: 'Llaveros clicker 3D' },
}

export const TECNICAS_RENOMBRADAS: Record<string, { en: string; es: string }> = {
  Nails: { en: '3D Nail Display Holder', es: 'Soporte exhibidor de uñas 3D' },
}

/**
 * TODAS LAS FORMAS DE ESCRIBIR LA MISMA TÉCNICA.
 *
 * `productos.tecnica` es UNA sola columna: no tiene versión española y versión
 * inglesa, y guarda lo que se escribió en el panel el día que se creó el
 * producto —unas veces en inglés («Embroidery»), otras en español («Vinilo»)—.
 * La web, en cambio, enseña la técnica traducida al idioma que se esté
 * leyendo, y la usa para tres cosas más: agrupar el catálogo en secciones,
 * filtrar por una técnica y repartir los destacados de la portada.
 *
 * Ahí estaba el fallo: en la web española la gorra bordada se enseñaba bajo
 * «Bordado», pero su columna decía «Embroidery», así que la sección «Bordado»
 * salía vacía y el filtro no devolvía nada. No era solo una palabra mal
 * escrita: eran productos que no aparecían.
 *
 * Esto devuelve las dos o tres formas con las que una técnica puede estar
 * guardada, para poder comparar sin que importe en qué idioma se escribió.
 */
const FORMAS_DE_TECNICA: Map<string, Set<string>> = (() => {
  const mapa = new Map<string, Set<string>>()

  // Cada pareja o trío que nombra la MISMA técnica.
  const grupos: string[][] = [
    ...Object.entries(TECNICAS).map(([en, es]) => [en, es]),
    ...Object.entries(TECNICAS_AL_INGLES).map(([es, en]) => [es, en]),
    // El nombre viejo arrastra los dos nuevos: puede seguir guardado en la
    // base aunque ya no se vea en ninguna pantalla.
    ...Object.entries(TECNICAS_RENOMBRADAS).map(([viejo, par]) => [viejo, par.en, par.es]),

    // Y lo mismo con lo renombrado a secas. Sin esta línea, renombrar una
    // técnica la rompe en silencio: el menú enseña «Keychains» y pide
    // «?tecnica=Keychains», mientras la base sigue diciendo «QR keychains»,
    // así que el filtro no encuentra nada y la página sale vacía.
    ...Object.entries(RENOMBRADOS).map(([viejo, par]) => [viejo, par.en, par.es]),
  ]

  for (const grupo of grupos) {
    const nombres = grupo.map((n) => n.trim()).filter(Boolean)
    const juntos = new Set<string>(nombres)

    // Si alguno de estos nombres ya estaba en otro grupo, los dos grupos son
    // uno: «3D Nail Display Holder» aparece como traducción y como nombre
    // nuevo de «Nails», y los tres tienen que caer juntos.
    for (const nombre of nombres) {
      for (const otro of mapa.get(nombre.toLowerCase()) ?? []) juntos.add(otro)
    }

    // En minúsculas la clave, porque la técnica se teclea a mano en el panel y
    // llega escrita de cualquier manera: «EMBROIDERY», «embroidery ».
    for (const nombre of juntos) mapa.set(nombre.toLowerCase(), juntos)
  }

  return mapa
})()

export function variantesDeTecnica(nombre: string | null | undefined): string[] {
  const limpio = (nombre ?? '').trim()
  if (!limpio) return []

  const grupo = FORMAS_DE_TECNICA.get(limpio.toLowerCase())
  if (!grupo) return [limpio]

  // El nombre pedido primero, tal y como venía escrito.
  const resto = [...grupo].filter((t) => t.toLowerCase() !== limpio.toLowerCase())
  return [limpio, ...resto]
}

/** ¿Son la misma técnica, aunque estén escritas en idiomas distintos? */
export function mismaTecnica(a: string | null | undefined, b: string | null | undefined): boolean {
  const unas = variantesDeTecnica(a).map((t) => t.toLowerCase())
  if (unas.length === 0) return false
  const otras = variantesDeTecnica(b).map((t) => t.toLowerCase())
  return otras.some((t) => unas.includes(t))
}

/** Productos, por el slug de su ficha. */
export const PRODUCTOS: Record<string, string> = {
  'botella-pixel-500': 'Termos',
  'taza-ceramica-con-nombre': 'Taza de cerámica con nombre',
  'gorra-bordada': 'Gorra bordada',
  'pulsera-de-silicona': 'Manilla de silicona',
  'clickers-3d': 'Llaveros clicker 3D',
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

  // --- LAS RESPUESTAS QUE NYX REESCRIBIÓ ------------------------------------
  //
  // De aquí venía que la web española enseñara las preguntas en español y seis
  // de las siete respuestas en inglés.
  //
  // El botón de poner la base en orden traduce una respuesta SOLO si sigue
  // siendo una de las conocidas; si NYX la reescribió, publicar la traducción
  // de la versión vieja diría en español algo que ya no es verdad. Esa regla
  // es correcta y se queda. Lo que pasó es que NYX reescribió las respuestas
  // desde el panel —los pagos ya no son transferencia y efectivo, son Zelle y
  // PayPal— y esta lista se quedó con las de antes: la pregunta sí coincidía y
  // se tradujo, la respuesta no y se quedó en inglés.
  //
  // Y al guardar una pregunta con la casilla española vacía, el panel copia
  // ahí el inglés, así que la columna del español contenía texto inglés: no
  // era un hueco que se notara desde el panel.
  //
  // Están copiadas al carácter de lo que hay guardado hoy —el doble espacio de
  // «PDF,  or SVG» incluido—, porque la comparación es exacta.
  {
    en: 'What is the minimum quantity?',
    respuestaEn:
      'No minimum for individual products. For corporate orders with exclusive artwork the reference minimum is 10 units.',
    es: '¿Cuál es la cantidad mínima?',
    respuestaEs:
      'No hay mínimo para productos individuales. En los pedidos de empresa con diseño exclusivo, el mínimo de referencia es de 10 unidades.',
  },
  {
    en: 'Can I send my own design?',
    respuestaEn:
      'Yes. You can upload your logo as PNG, JPG, PDF,  or SVG. We recommend high resolution or vectors for the best result.',
    es: '¿Puedo enviar mi propio diseño?',
    respuestaEs:
      'Sí. Puedes subir tu logo en PNG, JPG, PDF o SVG. Recomendamos alta resolución o vectores para el mejor resultado.',
  },
  {
    en: 'Do you handle corporate orders?',
    respuestaEn:
      'Yes, we work on corporate kits, uniforms, awards and event items with a dedicated quote.',
    es: '¿Hacen pedidos para empresas?',
    respuestaEs:
      'Sí, trabajamos kits corporativos, uniformes, reconocimientos y artículos para eventos, con una cotización dedicada.',
  },
  {
    en: 'Do you deliver or ship?',
    respuestaEn: 'Nationwide courier shipping. The cost is confirmed in the quote.',
    es: '¿Hacen entregas o envíos?',
    respuestaEs:
      'Envíos por mensajería a todo el país. El costo se confirma en la cotización.',
  },
  {
    en: 'How is the price confirmed?',
    respuestaEn:
      'The price shown is for reference. NYX reviews your request and confirms the final amount by quantity, material and finish.',
    es: '¿Cómo se confirma el precio?',
    respuestaEs:
      'El precio que se muestra es de referencia. NYX revisa tu solicitud y confirma el valor final según cantidad, material y acabado.',
  },
  {
    en: 'Which payment methods do you accept?',
    respuestaEn: 'Zelle and PayPal',
    es: '¿Qué métodos de pago aceptan?',
    respuestaEs: 'Zelle y PayPal',
  },

  // --- Las de relleno, que son otras palabras todavía -----------------------
  //
  // Son las de lib/demo.ts, las que se enseñan cuando no hay base de datos. No
  // coincidían con ninguna de las de arriba, así que la web española sin base
  // enseñaba la lista entera en inglés. Es el mismo fallo que tuvieron los
  // productos de relleno y se arregla igual: estando en la lista.
  {
    en: 'How long does an order take?',
    respuestaEn:
      'Personalized orders are delivered in 3 to 7 business days, depending on quantity and complexity.',
    es: '¿Cuánto tarda un pedido?',
    respuestaEs:
      'Los pedidos personalizados se entregan entre 3 y 7 días hábiles, según la cantidad y la complejidad.',
  },
  {
    en: 'What is the minimum quantity?',
    respuestaEn:
      'There is no minimum for individual items. For corporate orders with an exclusive design, the usual minimum is 10 units.',
    es: '¿Cuál es la cantidad mínima?',
    respuestaEs:
      'No hay mínimo para artículos individuales. En los pedidos de empresa con diseño exclusivo, el mínimo habitual es de 10 unidades.',
  },
  {
    en: 'Can I send my own design?',
    respuestaEn:
      'Yes. You can upload your logo as PNG, JPG, PDF, AI or SVG. High resolution or vectors give the best result.',
    es: '¿Puedo enviar mi propio diseño?',
    respuestaEs:
      'Sí. Puedes subir tu logo en PNG, JPG, PDF, AI o SVG. La alta resolución o los vectores dan el mejor resultado.',
  },
  {
    en: 'Do you take corporate orders?',
    respuestaEn:
      'Yes. We do corporate kits, uniforms, awards and event items, each with its own quote.',
    es: '¿Hacen pedidos para empresas?',
    respuestaEs:
      'Sí. Hacemos kits corporativos, uniformes, reconocimientos y artículos para eventos, cada uno con su propia cotización.',
  },
  {
    en: 'Do you deliver or ship?',
    respuestaEn:
      'We arrange local delivery and ship nationwide by courier. The cost is confirmed in the quote.',
    es: '¿Hacen entregas o envíos?',
    respuestaEs:
      'Coordinamos entregas locales y enviamos a todo el país por mensajería. El costo se confirma en la cotización.',
  },
  {
    en: 'How is the price confirmed?',
    respuestaEn:
      'Every order is quoted. NYX reviews your request and confirms the final amount by quantity, material and finish.',
    es: '¿Cómo se confirma el precio?',
    respuestaEs:
      'Cada pedido se cotiza. NYX revisa tu solicitud y confirma el valor final según cantidad, material y acabado.',
  },
  {
    en: 'What payment methods do you accept?',
    respuestaEn:
      'Bank transfer and cash on pickup. We do not process online payments at this stage.',
    es: '¿Qué métodos de pago aceptan?',
    respuestaEs:
      'Transferencia bancaria y efectivo al retirar. Por ahora no procesamos pagos en línea.',
  },
]

/**
 * LAS DOS TABLAS QUE USA LA WEB AL LEER, armadas a partir de las de arriba.
 *
 * Lo de arriba lo escribe el botón del panel: deja la base en orden y es lo
 * que se quiere a la larga. Esto es lo que arregla la pantalla MIENTRAS TANTO,
 * sin que nadie tenga que pulsar nada.
 *
 * CÓMO DECIDE SI TOCAR O NO. Busca el texto tal cual está guardado:
 *
 *   · En la web inglesa, «Vinilo» encuentra «Vinyl» y se enseña «Vinyl». Si
 *     algún día NYX escribe «Vinyl» en la casilla inglesa, ya no encuentra
 *     nada y se enseña lo suyo.
 *   · En la española, «DTF printing» encuentra «Impresión DTF». Si NYX escribe
 *     el español a mano, lo suyo no está en esta lista y se enseña lo suyo.
 *
 * Es decir: solo actúa sobre lo que NADIE ha traducido todavía, y lo escrito
 * en el panel siempre gana. No hay forma de que pise el trabajo de NYX.
 */
export const AL_INGLES: Record<string, string> = {
  ...TECNICAS_AL_INGLES,
  ...Object.fromEntries(
    Object.entries(TECNICAS_RENOMBRADAS).map(([viejo, par]) => [viejo, par.en])
  ),
  // LA VUELTA DE TECNICAS, que es el agujero que quedaba.
  //
  // Esta tabla tenía cinco entradas y la española cien, así que la web inglesa
  // solo sabía arreglar los cinco casos que se vieron a ojo. Cualquier otro
  // texto guardado en español se quedaba en español delante de un cliente que
  // está leyendo en inglés: apareció un producto llamado «Clickers 3D» en la
  // portada inglesa, y habría ido pasando lo mismo cada vez que se escribiera
  // algo en español desde el panel.
  //
  // Siendo la vuelta exacta de TECNICAS, no hay nada que mantener dos veces:
  // lo que se añada allí queda cubierto en los dos sentidos.
  ...Object.fromEntries(Object.entries(TECNICAS).map(([en, es]) => [es, en])),

  // Lo que solo existe en español y no es una técnica. Si NYX rellena la
  // casilla española y deja la inglesa vacía, la web inglesa enseña el
  // español: esto es lo que lo evita.
  'Mi Rincón 3D': 'My 3D Corner',
  Termos: 'Tumblers',
}

export const AL_ESPANOL: Record<string, string> = {
  ...TECNICAS,
  ...Object.fromEntries(
    Object.entries(TECNICAS_RENOMBRADAS).map(([, par]) => [par.en, par.es])
  ),
  // Las categorías se traducen por su slug, que es más seguro que por el
  // nombre; estas son las que además conviene pillar por el nombre inglés,
  // porque el mismo texto sale en sitios donde no hay slug a mano —la línea
  // «Mugs · Sublimation» bajo la foto de un producto, por ejemplo—.
  'Hooded sweatshirts': 'Sudaderas con capucha',
  'T-shirts': 'Camisetas',
  'Tumblers & bottles': 'Termos y botellas',
  Mugs: 'Tazas',
  'My 3D Corner': 'Mi Rincón 3D',
  Caps: 'Gorras',
  Blankets: 'Cobijas',
  'QR keychains': 'Llaveros QR',
  'Corporate gifts': 'Regalos para empresas',
  Signs: 'Letreros',
  Pillows: 'Almohadas',
  'Bottle openers': 'Destapadores',
  // «Vinilo» y los tres de llaveros 3D ya están escritos en español: en la web
  // española se quedan como están. Solo hacía falta su inglés, que va arriba.

  // --- Los nombres de los productos --------------------------------------
  'Pixel bottle 500 ml': 'Termos',
  'Ceramic mug with name': 'Taza de cerámica con nombre',
  'Embroidered cap': 'Gorra bordada',
  'Silicone wristband': 'Manilla de silicona',
  'NYX oversize tee': 'Camiseta oversize NYX',
  'Hooded sweatshirt': 'Sudadera con capucha',
  'Signature tumbler 750 ml': 'Termo Signature 750 ml',
  'A5 executive notebook': 'Libreta ejecutiva A5',

  // --- Lo que explica cada técnica ---------------------------------------
  'Ink on film pressed into the fabric. Works on any garment color and holds gradients and photographs without losing detail.':
    'Tinta sobre film prensada en la tela. Funciona en prendas de cualquier color y aguanta degradados y fotografías sin perder detalle.',
  'The logo printed and pressed on the front. Cheaper than embroidery on small runs, with no stitch minimum.':
    'El logo impreso y prensado al frente. Sale más barato que el bordado en cantidades pequeñas, y no hay mínimo de puntadas.',
  'Thread stitched into the cap. The classic finish: it survives washing, never peels and you can feel it.':
    'Hilo cosido en la gorra. El acabado de siempre: aguanta los lavados, no se despega y se nota al tacto.',
  'Photos, names and phrases on ceramic, microwave and dishwasher safe. The gift we are asked for most.':
    'Fotos, nombres y frases sobre cerámica, apta para microondas y lavavajillas. Es el regalo que más nos piden.',
  'Blankets and cushions with photos. The whole fabric is printed, so the image runs edge to edge.':
    'Cobijas y cojines con fotos. Se imprime la tela entera, así que la imagen llega de borde a borde.',
  'Complete kits with the same logo on every piece: hoodie, jacket, polo and cap from the same order.':
    'Kits completos con el mismo logo en cada pieza: sudadera, chaqueta, polo y gorra en un mismo pedido.',
  'No ink at all: the laser marks the surface itself, so the design cannot fade or come off. On a steel tumbler it shows the metal underneath; on wood or leather it burns a shade darker.':
    'Sin tinta: el láser marca la superficie misma, así que el diseño no se borra ni se despega. En un termo de acero deja ver el metal de debajo; en madera o cuero quema un tono más oscuro.',
  'The ink becomes part of the material instead of sitting on top of it, so there is nothing to feel with your finger and nothing that can peel. It needs a light-colored polyester or a coated surface, which is why it is the technique for mugs, tumblers and blankets.':
    'La tinta pasa a formar parte del material en vez de quedarse encima, así que no se nota con el dedo y no hay nada que se despegue. Necesita poliéster claro o una superficie tratada, y por eso es la técnica de las tazas, los termos y las cobijas.',
  'Pieces to spin, click and fidget with. Printed in one go, already articulated: they come off the printer ready to use.':
    'Piezas para girar, pulsar y entretener las manos. Se imprimen de una vez y ya articuladas: salen de la impresora listas para usar.',
  'With a name, a figure or whatever shape you come up with. No mold needed, so a single unit works as well as fifty.':
    'Con un nombre, una figura o la forma que se te ocurra. No hace falta molde, así que una sola unidad sale igual de bien que cincuenta.',
  'Stands, organizers and everyday pieces made to measure. The things no shop carries because only you need them.':
    'Soportes, organizadores y piezas de diario hechas a medida. Esas cosas que no vende ninguna tienda porque solo las necesitas tú.',
  'Press-on nail sets printed in 3D, in the shape, length and finish you pick. Reusable, and no two sets have to look alike.':
    'Juegos de uñas postizas impresas en 3D, con la forma, el largo y el acabado que elijas. Reutilizables, y no hay dos juegos que tengan que parecerse.',
  'A keychain with a QR code built in. A phone camera opens whatever you point it at: a menu, a profile, a playlist, your contact details.':
    'Un llavero con un código QR dentro. La cámara del teléfono abre lo que le pongas: un menú, un perfil, una lista de canciones, tus datos de contacto.',
  'A corner full of creativity, original accessories and small details printed in 3D.':
    'Un rincón lleno de creatividad, accesorios originales y detalles pequeños impresos en 3D.',

  // --- Los textos de la portada ------------------------------------------
  'Anything you imagine,': 'Todo lo que imagines,',
  personalized: 'personalizado',
  // Las frases VIEJAS de los pasos siguen aquí, y tienen que seguir: en la
  // base, los detalles de los cuatro pasos están guardados solo en inglés, y
  // es esta lista la que los enseña en español. Si se borran al cambiar el
  // texto, la web española empieza a leerse mitad en inglés hasta que alguien
  // pegue el SQL nuevo. Una línea de más no estorba; una de menos se nota.
  'Browse the catalog by category and pick the item you want to personalize.':
    'Explora el catálogo por categoría y elige el artículo que quieres personalizar.',
  'Set quantity, colors and details': 'Indica cantidad, colores y detalles',
  'Sizes, colors, logo placement and the date you need it.':
    'Tallas, colores, ubicación del logotipo y la fecha en la que lo necesitas.',
  'We reply with the final price and lead time within 24 business hours.':
    'Respondemos con el precio final y el tiempo de entrega en menos de 24 horas hábiles.',

  'Go to the design studio': 'Ve al estudio de diseño',
  'That is where you see your idea on the product before you order it.':
    'Ahí ves tu idea puesta sobre el producto antes de pedirlo.',
  'Everything below happens in there. Nothing left to imagine.':
    'Todo lo de abajo pasa ahí dentro. No hay que imaginarse nada.',
  'Open it from the top menu, or with the gold button in this section.':
    'Se abre desde el menú de arriba o con el botón dorado de esta sección.',
  'Choose the product and its color': 'Elige el producto y su color',
  'Right there in the studio: t-shirt, cap, mug or tumbler, in the color you want.':
    'Allí mismo: camiseta, gorra, taza o termo, en el color que quieras.',
  'Upload your logo and place it': 'Carga tu logotipo y colócalo',
  'Move it over the product until it looks the way you want. PNG, JPG, PDF, AI or SVG.':
    'Lo mueves sobre el producto hasta que quede como lo quieres. PNG, JPG, PDF, AI o SVG.',
  'Quote that same design': 'Cotiza ese mismo diseño',
  'Send it to us from the studio and we reply with the final price within 24 business hours.':
    'Nos lo envías desde el estudio y respondemos con el precio final en menos de 24 horas hábiles.',
  'Choose your product': 'Elige tu producto',
  'T-shirt, cap, mug or tumbler, in the color you want.':
    'Camiseta, gorra, taza o termo, en el color que quieras.',
  'Upload your logo or design': 'Carga tu logotipo o diseño',
  'PNG, JPG, PDF, AI or SVG. We check the resolution before producing.':
    'PNG, JPG, PDF, AI o SVG. Revisamos la resolución antes de producir.',
  'Get NYX confirmation': 'Recibe la confirmación de NYX',
  'Tell us quantity, sizes and the date, and we reply with the final price within 24 business hours.':
    'Nos dices cantidad, tallas y fecha, y respondemos con el precio final en menos de 24 horas hábiles.',
  'We personalize your company identity': 'Personalizamos la identidad de tu empresa',
  'We create personalized corporate products to strengthen your brand, recognize your team or stand out at every event.':
    'Creamos productos corporativos personalizados para fortalecer tu marca, reconocer a tu equipo o destacar en cada evento.',
  'Uniforms, Welcome kits, Events, Awards, Merchandising':
    'Uniformes, Kits de bienvenida, Eventos, Reconocimientos, Merchandising',
  'Detail, craft and rebirth': 'Detalle, oficio y renacimiento',
  'NYX was born from the craft of sublimation: turning an idea into an object that is used, gifted and remembered. We work with selected materials, color control and piece-by-piece review before delivery.':
    'NYX nació del oficio de la sublimación: convertir una idea en un objeto que se usa, se regala y se recuerda. Trabajamos con materiales seleccionados, control de color y revisión pieza por pieza antes de entregar.',
  '6 years': '6 años',
  'of experience': 'de experiencia',
  '1 to 1': '1 a 1',
  'design review': 'revisión de diseño',

  // --- Las preguntas frecuentes ------------------------------------------
  //
  // Salen de PREGUNTAS y no escritas otra vez aquí. Estaban copiadas a mano, y
  // las dos listas se separaron: PREGUNTAS creció y esta se quedó con las
  // respuestas viejas. Siendo la misma lista, lo que se añada allí queda
  // cubierto en los dos sitios —el botón del panel y la lectura de la web— sin
  // tener que acordarse de nada.
  ...Object.fromEntries(
    PREGUNTAS.flatMap((p) => [
      [p.en, p.es],
      [p.respuestaEn, p.respuestaEs],
    ])
  ),
}

/** Textos de la portada, por «bloque/clave», que no cambian nunca. */
export const PORTADA: Record<string, string> = {
  'portada/etiqueta': 'NYX Creations',
  'portada/titular': 'Todo lo que imagines,',
  'portada/titularEnfasis': 'personalizado',

  'como-funciona/paso-01': 'Ve al estudio de diseño',
  'como-funciona/paso-01-detalle':
    'Se abre desde el menú de arriba o con el botón dorado de esta sección.',
  'como-funciona/paso-02': 'Elige el producto y su color',
  'como-funciona/paso-02-detalle':
    'Allí mismo: camiseta, gorra, taza o termo, en el color que quieras.',
  'como-funciona/paso-03': 'Carga tu logotipo y colócalo',
  'como-funciona/paso-03-detalle':
    'Lo mueves sobre el producto hasta que quede como lo quieres. PNG, JPG, PDF, AI o SVG.',
  'como-funciona/paso-04': 'Cotiza ese mismo diseño',
  'como-funciona/paso-04-detalle':
    'Nos lo envías desde el estudio y respondemos con el precio final en menos de 24 horas hábiles.',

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
