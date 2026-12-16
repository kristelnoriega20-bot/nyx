import type { Idioma } from './i18n'

/**
 * Los textos que NO viven en la base de datos.
 *
 * La diferencia importa: lo que escribe NYX desde el panel —titulares,
 * descripciones, preguntas frecuentes— va en la base, con su columna en cada
 * idioma. Lo de aquí son las piezas fijas de la interfaz: botones, etiquetas
 * de formulario, avisos. Nadie las va a editar desde el panel, y tenerlas en
 * la base obligaría a una consulta para pintar la palabra "Buscar".
 *
 * Están todos juntos en un archivo, y no repartidos por los componentes, por
 * un motivo práctico: así se ve de un vistazo qué falta por traducir.
 * Repartidos, un texto sin traducir se descubre cuando un cliente se encuentra
 * un botón en español.
 */

interface Textos {
  nav: {
    inicio: string
    catalogo: string
    estudio: string
    /** Nombre propio: no se traduce. */
    rincon3d: string
    /** El desplegable con las tecnicas del taller. */
    servicios: string
    nosotros: string
    preguntas: string
    contacto: string
    cotizar: string
    abrirMenu: string
    cerrarMenu: string
    irAlInicio: string
  }
  pie: {
    lema: string
    navegacion: string
    categorias: string
    contacto: string
    whatsapp: string
    correo: string
    derechos: string
    acceso: string
  }
  portada: {
    categoriasAntetitulo: string
    categoriasTitulo: string
    verTodo: string
    productos: string
    seleccionAntetitulo: string
    destacadosTitulo: string
    destacadosNota: string
    precioNota: string
    trabajosAntetitulo: string
    trabajosTitulo: string
    trabajoAlt: string
    procesoAntetitulo: string
    procesoTitulo: string
    procesoEstudio: string
    procesoIrAlEstudio: string
    comenzar: string
    empresasAntetitulo: string
    procesoNyx: string
    cotizarEmpresarial: string
    nosotrosAntetitulo: string
    preguntasAntetitulo: string
    preguntasTitulo: string
    cierreTitulo: string
    cierreTexto: string
    hablarWhatsapp: string
    mensajeWhatsapp: string
    pedidosEntregados: string
    respuesta24: string
    arteRevisado: string
    /* --- La segunda portada, la de temporada ----------------------------
       Navidad, el Día de la Madre, Black Friday… Lo que se escribe aquí es
       solo el PUNTO DE PARTIDA: en cuanto NYX prepara el banner desde
       /panel/inicio, los textos salen de la base y esto deja de usarse. Se
       queda para que la portada se vea entera mientras tanto y si la base
       no responde. */
    temporadaEtiqueta: string
    temporadaTitular: string
    temporadaTitularEnfasis: string
    temporadaBoton: string
    temporadaDato1: string
    temporadaDato2: string
    /** El carrusel, para quien navega con lector de pantalla o teclado. */
    carruselTitulo: string
    carruselIr: (n: number) => string
  }
  /**
   * La sección «Lo que hacemos» de la portada.
   *
   * Los NOMBRES de los servicios no están aquí: salen de las subcategorías que
   * se escriben en el panel. Aquí solo está lo que rodea a la lista.
   */
  servicios: {
    antetitulo: string
    titulo: string
    nota: string
    disponibleEn: string
    ver: (servicio: string) => string
  }
  catalogo: {
    titulo: string
    descripcion: string
    migas: string
    mostrando: (desde: number, hasta: number, total: number) => string
    buscar: string
    buscarPlaceholder: string
    limpiar: string
    buscandoEn: (consulta: string, donde: string) => string
    todos: string
    categorias: string
    todas: string
    vacioTitulo: string
    vacioTexto: string
    fotoPendiente: string
    verProducto: string
    solicitar: string
    tecnicas: string
    /** Para la insignia "6 fotos" de la tarjeta de subcategoría. */
    fotos: string
    /** El bloque de una técnica dentro de su categoría. */
    trabajos: string
    /** Cuando en esa seccion hay fotos de varias tecnicas. */
    trabajosVarias: string
    /** El bloque de los productos de la categoría que no llevan técnica. */
    masDeCategoria: (categoria: string) => string
    /** Las categorías, con su foto, al final del catálogo. */
    explorarTodo: string
    explorarMas: string
    cotizarTecnica: (tecnica: string) => string
    mensajeTecnica: (tecnica: string, categoria: string, enlace: string) => string
    /** El visor que abre una foto a pantalla completa. */
    ampliar: string
    cerrarFoto: string
    fotoAnterior: string
    fotoSiguiente: string
    contadorFoto: (n: number, total: number) => string
  }
  /** La sección propia de My 3D Corner. */
  rincon: {
    antetitulo: string
    titulo: string
    intro: string
    explorar: string
    /** El botón de la banda de la portada. */
    verMas: string
    coleccionAntetitulo: string
    coleccionTitulo: string
    piezasAntetitulo: string
    piezasTitulo: string
    piezasNota: string
    sinPiezasTitulo: string
    sinPiezasTexto: string
    mensajeWhatsapp: (enlace: string) => string
  }
  /** Las pantallas de "aquí no hay nada": no encontrado, error, cargando. */
  estados: {
    antetitulo: string
    productoTitulo: string
    productoTexto: string
    paginaTitulo: string
    paginaTexto: string
    errorTitulo: string
    errorTexto: string
    reintentar: string
    verCatalogo: string
    irAlInicio: string
    cargando: string
  }
  producto: {
    referencia: string
    precioNota: string
    categoria: string
    materiales: string
    personalizacion: string
    tiempoEstimado: string
    diasHabiles: string
    cotizar: string
    cotizarWhatsapp: string
    preguntarWhatsapp: string
    mensajeWhatsapp: (nombre: string, sku: string, enlace: string) => string
    avisoArchivo: string
    masDe: (categoria: string) => string
  }
  cotizar: {
    titulo: string
    intro: string
    migas: string
    comoFunciona: string
    puntos: string[]
    prefieresEscribir: string
    grupoDatos: string
    grupoProducto: string
    grupoLogo: string
    grupoEntrega: string
    nombre: string
    nombrePlaceholder: string
    empresa: string
    empresaPlaceholder: string
    correo: string
    correoPlaceholder: string
    telefono: string
    telefonoPlaceholder: string
    producto: string
    productoOtro: string
    cantidad: string
    fecha: string
    detalles: string
    detallesPlaceholder: string
    metodo: string
    metodoSinDefinir: string
    metodoEnvio: string
    metodoRetiro: string
    metodoLocal: string
    indicaciones: string
    indicacionesPlaceholder: string
    elegirArchivo: string
    subiendo: string
    formatosArchivo: string
    archivoGrande: string
    archivoFallo: string
    archivoSinBase: string
    avisoArte: string
    avisoSinPagos: string
    enviar: string
    enviando: string
    disenoAdjunto: string
    seguirEditando: string
    exitoAntetitulo: string
    exitoTitulo: string
    exitoTexto: string
    exitoVolver: string
    errorNombre: string
    errorCorreo: string
    errorProducto: string
    errorSinBase: string
  }
  comun: {
    stockBajoPedido: string
    stockConsultar: string
    stockAgotado: string
    stockUnidades: (n: number) => string
    precioACotizar: string
    cambiarIdioma: string
  }
  /**
   * EL ESTUDIO DE DISEÑO.
   *
   * Estaba escrito a pelo dentro del componente, y además mezclado: la web
   * inglesa enseñaba «Deshacer», «Frontal» y «Escribe aquí», y la española
   * enseñaba «Save», «Garment color» y «Loading the model…». Son cuarenta
   * cadenas en una pantalla que se usa con el ratón y sin leer mucho, así que
   * el desorden pasaba desapercibido hasta que se mira de cerca.
   */
  estudio: {
    antetitulo: string
    titulo: string
    intro: string

    // --- Barra superior ---
    deshacer: string
    rehacer: string
    reiniciar: string
    /** Lo que se pregunta antes de borrar el diseño entero. */
    confirmarReinicio: string
    exportar: string
    exportarMockup: string
    guardando: string
    guardar: string
    cotizar: string

    // --- Galería de productos ---
    pasoProducto: string
    /** La tarjeta con la que el cliente sube su propia foto de producto. */
    tuMockup: string
    subiendoImagen: string

    // --- Rail de herramientas ---
    herramientasTitulo: string
    herramientas: { producto: string; logos: string; texto: string; capas: string }

    // --- Barra del escenario ---
    alejar: string
    acercar: string
    encuadrar: string
    pantallaCompleta: string
    lado: string

    // --- Producto ---
    colorPrenda: string
    color: string
    /** El campo donde se escribe un color exacto de marca. */
    hex: string
    areaImpresion: string
    notaArea: string
    notaMockupPropio: string
    ajustarArea: string
    terminarArea: string
    quitarMockup: string

    // --- Logos ---
    logos: string
    notaLogos: string
    subirLogo: string
    anadirOtroLogo: string
    sinLogos: string

    // --- Texto ---
    texto: string
    anadirTexto: string
    anadirOtroTexto: string
    escribeAqui: string
    /** Lo que dice un texto recien anadido, antes de escribir nada. */
    textoPorDefecto: string
    saltoDeLinea: string
    tipografia: string
    alineacion: string
    alineaciones: { izquierda: string; centro: string; derecha: string }
    colorTexto: string
    sinTextos: string

    // --- Capas ---
    capas: string
    notaCapas: string
    sinCapas: string
    subirCapa: string
    bajarCapa: string
    eliminar: string
    duplicar: string
    centrarH: string
    centrarV: string

    // --- Elemento seleccionado ---
    elemento: string
    sinSeleccion: string
    colocarEn: string
    tamano: string
    rotacion: string
    horizontal: string
    vertical: string
    opacidad: string

    // --- Pie del lienzo: cambia segun lo que se pueda hacer ahora mismo ---
    notaTiradores: string
    notaMockup: string
    notaAjustarArea: string
    notaGirar: string
    /** Cuando parte del diseno se sale del area y no se va a imprimir. */
    avisoFuera: string
    soltarLogo: string

    // --- Guardado y errores ---
    guardadoA: string
    guardadoNota: string
    errorGuardar: string
    errorGuardarCotizar: string
    sinAlmacenamiento: string
    imagenTemporal: string
    errorImagen: string
    abreEl3D: string

    // --- Visor 3D ---
    /** Cuando el panel todavia no ha subido ningun .glb. */
    sinModelo: string
    cargandoVisor: string
    cargandoModelo: string
    /**
     * La tira de diagnostico del visor.
     *
     * Esta en pantalla a proposito —«no se ve nada en el 3D» tiene varias
     * causas y cada una se arregla en otro sitio—, asi que tambien la lee un
     * cliente: estaba mitad en espanol y mitad en ingles.
     */
    diagNoCarga: string
    diagMallas: string
    diagPintadas: string

    // --- Diccionarios por id de preajuste ---
    /** Los dos lados del producto. */
    vistas: { frontal: string; trasera: string }
    /** Los colores de prenda, por su hex. Se ensenan al pasar por encima. */
    colores: Record<string, string>
    /** Las tipografias del estudio, por su id de preajuste. */
    fuentes: Record<string, string>
    /** Los sitios habituales donde va un logo, por su id de preajuste. */
    posiciones: Record<string, string>
    /** Los productos de serie, por su id en el catalogo. */
    productos: Record<string, string>
    /** Las areas de impresion, por su id. */
    areas: Record<string, string>
  }
}

const ES: Textos = {
  estudio: {
    antetitulo: 'NYX · Estudio de diseño',
    titulo: 'Personaliza tu producto',
    intro:
      'Elige un producto, ponle color y coloca tu logo. Lo que ves aquí es lo que se imprime.',

    deshacer: 'Deshacer',
    rehacer: 'Rehacer',
    reiniciar: 'Empezar de nuevo',
    confirmarReinicio:
      '¿Quitamos todos los logos y textos y empezamos de nuevo? El producto y el color se quedan como están.',
    exportar: 'Descargar 4 vistas',
    exportarMockup: 'Descargar diseño',
    guardando: 'Guardando…',
    guardar: 'Guardar',
    cotizar: 'Solicitar cotización',

    pasoProducto: 'Elige tu producto',
    tuMockup: 'Tu mockup',
    subiendoImagen: 'Subiendo…',

    herramientasTitulo: 'Herramientas',
    herramientas: {
      producto: 'Producto',
      logos: 'Logos',
      texto: 'Texto',
      capas: 'Capas',
    },

    alejar: 'Alejar',
    acercar: 'Acercar',
    encuadrar: 'Ver entero',
    pantallaCompleta: 'Pantalla completa',
    lado: 'Lado',

    colorPrenda: 'Color del producto',
    color: 'Color',
    hex: 'Color exacto en HEX',
    areaImpresion: 'Área de impresión',
    notaArea:
      'Dónde se imprime en este producto. Al cambiarla, tu diseño se recoloca dentro del área nueva.',
    notaMockupPropio:
      'Esta foto es tuya, así que nadie sabe aún dónde se imprime en ella. Marca el recuadro una vez y se queda guardado con tu diseño.',
    ajustarArea: 'Marcar el área de impresión',
    terminarArea: 'Listo, ya está marcada',
    quitarMockup: 'Quitar mi mockup',

    logos: 'Logos e imágenes',
    notaLogos: 'PNG con fondo transparente, JPG, WEBP o SVG. Hasta 8 MB.',
    subirLogo: 'Subir mi logo',
    anadirOtroLogo: 'Añadir otro logo',
    sinLogos: 'Todavía no has subido ningún logo.',

    texto: 'Texto',
    anadirTexto: 'Añadir texto',
    anadirOtroTexto: 'Añadir otro texto',
    escribeAqui: 'Escribe aquí…',
    textoPorDefecto: 'TU TEXTO',
    saltoDeLinea: 'Pulsa Intro para escribir en dos líneas.',
    tipografia: 'Tipografía',
    alineacion: 'Alineación',
    alineaciones: {
      izquierda: 'Alinear a la izquierda',
      centro: 'Centrar',
      derecha: 'Alinear a la derecha',
    },
    colorTexto: 'Color del texto',
    sinTextos: 'Todavía no has añadido ningún texto.',

    capas: 'Capas',
    notaCapas: 'La de arriba se imprime encima de las demás.',
    sinCapas: 'Aún no hay nada sobre el producto.',
    subirCapa: 'Subir una capa',
    bajarCapa: 'Bajar una capa',
    eliminar: 'Eliminar',
    duplicar: 'Duplicar',
    centrarH: 'Centrar a lo ancho',
    centrarV: 'Centrar a lo alto',

    elemento: 'Elemento seleccionado',
    sinSeleccion: 'Toca un logo o un texto sobre el producto para ajustarlo aquí.',
    colocarEn: 'Colocar en',
    tamano: 'Tamaño',
    rotacion: 'Rotación',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    opacidad: 'Opacidad',

    notaTiradores:
      'Arrástralo para moverlo, tira de una esquina para cambiar el tamaño y del punto de arriba para girarlo.',
    notaMockup:
      'Arrastra tu logo donde quieras del producto. El recuadro es solo la zona que se imprime de serie.',
    notaAjustarArea:
      'Mueve y estira el recuadro hasta cubrir la zona donde se va a imprimir en tu foto.',
    notaGirar: 'Arrastra tu logo sobre la prenda y gírala para verlo desde cualquier lado.',
    avisoFuera:
      'Lo has puesto fuera del recuadro. Se ve y se puede imprimir, pero confírmalo al pedir la cotización.',
    soltarLogo: 'Suelta la imagen para añadirla como logo',

    guardadoA: 'Guardado a las',
    guardadoNota: 'El enlace de esta página retoma tu diseño cuando vuelvas.',
    errorGuardar: 'No se pudo guardar el diseño. Inténtalo de nuevo.',
    errorGuardarCotizar:
      'No se pudo guardar el diseño, así que la cotización llegaría sin él. Inténtalo de nuevo.',
    sinAlmacenamiento:
      'El guardado no está configurado en este sitio, así que tu diseño vive solo en esta pestaña. Descárgalo antes de cerrarla.',
    imagenTemporal:
      'La imagen se ve, pero no se ha podido subir: vive solo en esta pestaña y desaparecerá al recargar.',
    errorImagen: 'No se pudo usar esa imagen. Prueba con otra.',
    abreEl3D: 'Espera a que termine de cargarse el producto y vuelve a intentarlo.',

    sinModelo: 'Todavía no hay ninguna prenda 3D cargada. Elige un producto de la galería.',
    cargandoVisor: 'Cargando el visor 3D…',
    cargandoModelo: 'Cargando el modelo…',
    diagNoCarga: 'El modelo no se pudo cargar:',
    diagMallas: 'mallas',
    diagPintadas: 'pintadas',

    // «Detrás» y no «Espalda»: una taza no tiene espalda, y estas dos
    // pestañas son las mismas para una camiseta y para una taza.
    vistas: { frontal: 'Delante', trasera: 'Detrás' },
    colores: {
      '#FFFFFF': 'Blanco',
      '#F3EFE7': 'Hueso',
      '#D9D4CC': 'Arena',
      '#C9C9C9': 'Gris claro',
      '#8A8A8A': 'Gris',
      '#4A4A4A': 'Gris oscuro',
      '#3A3733': 'Grafito',
      '#0B0B0B': 'Negro',
      '#F2C9D4': 'Rosa',
      '#E8927C': 'Coral',
      '#C2452D': 'Rojo',
      '#8C2F2F': 'Vino',
      '#E9C877': 'Mostaza',
      '#C99A2E': 'Oro NYX',
      '#A8622A': 'Terracota',
      '#6B4A2F': 'Chocolate',
      '#CFE1F2': 'Celeste',
      '#5B8FC7': 'Azul claro',
      '#3A5A8C': 'Azul',
      '#1E2A4A': 'Azul marino',
      '#2438C9': 'Azul eléctrico',
      '#7FB89A': 'Menta',
      '#2F7A57': 'Verde',
      '#1F3D2E': 'Verde bosque',
    },
    fuentes: {
      sans: 'Moderna',
      serif: 'Elegante',
      condensada: 'Condensada',
      manuscrita: 'Manuscrita',
      impacto: 'Impacto',
    },
    posiciones: {
      'pecho-izq': 'Pecho izquierdo',
      'pecho-der': 'Pecho derecho',
      'pecho-centro': 'Centro del pecho',
      'frontal-grande': 'Frontal grande',
      nuca: 'Nuca',
      espalda: 'Espalda completa',
    },
    productos: {
      camiseta: 'Camiseta',
      'manga-larga': 'Manga larga',
      hoodie: 'Hoodie',
      gorra: 'Gorra',
      taza: 'Taza',
      termo: 'Termo',
    },
    areas: {
      frontal: 'Frontal',
      'pecho-izq': 'Pecho izquierdo',
      'frontal-grande': 'Frontal grande',
      espalda: 'Espalda',
      nuca: 'Nuca',
      frente: 'Frente',
      'frente-alto': 'Frente alto',
      reverso: 'Reverso',
    },
  },
  nav: {
    inicio: 'Inicio',
    catalogo: 'Catálogo',
    // En el menú sí se traduce: la página se titula «Estudio de diseño», y
    // tener el menú en inglés y el título en español dentro de la misma web
    // en español es justo lo que NYX vino a decir que no quería.
    estudio: 'Estudio de diseño',
    rincon3d: 'Mi Rincón 3D',
    servicios: 'Servicios',
    nosotros: 'Nosotros',
    preguntas: 'Preguntas frecuentes',
    contacto: 'Contacto',
    cotizar: 'Solicitar cotización',
    abrirMenu: 'Abrir menú',
    cerrarMenu: 'Cerrar menú',
    irAlInicio: 'NYX, ir al inicio',
  },
  pie: {
    lema: 'Productos personalizados. Camisetas, tazas, termos, gorras y regalos corporativos.',
    navegacion: 'Navegación',
    categorias: 'Categorías',
    contacto: 'Contacto',
    whatsapp: 'WhatsApp',
    correo: 'Correo',
    derechos: 'Todos los derechos reservados.',
    acceso: 'Acceso administrador',
  },
  portada: {
    categoriasAntetitulo: 'Categorías',
    categoriasTitulo: 'Encuentra lo que deseas personalizar',
    verTodo: 'Ver todo el catálogo',
    productos: 'productos',
    seleccionAntetitulo: 'Selección',
    destacadosTitulo: 'Productos destacados',
    destacadosNota:
      'Uno de cada técnica: sublimación, impresión DTF, grabado láser, bordado e impresión 3D.',
    precioNota: 'Cotizamos cada pedido según cantidad, material y acabado.',
    trabajosAntetitulo: 'Trabajos reales',
    trabajosTitulo: 'Lo que hemos producido',
    trabajoAlt: 'Trabajo NYX',
    procesoAntetitulo: 'Cómo funciona',
    procesoTitulo: 'Personalizar con NYX es simple',
    procesoEstudio:
      'Todo empieza en el estudio de diseño: pones tu logotipo sobre el producto y lo ves puesto, sin tener que imaginártelo. Cuando te guste, nos envías ese diseño y te cotizamos.',
    procesoIrAlEstudio: 'Ir al estudio de diseño',
    comenzar: 'Comenzar mi pedido',
    empresasAntetitulo: 'Empresas',
    procesoNyx: 'PROCESO NYX',
    cotizarEmpresarial: 'Solicitar cotización empresarial',
    nosotrosAntetitulo: 'Sobre nosotros',
    preguntasAntetitulo: 'Preguntas frecuentes',
    preguntasTitulo: 'Antes de tu pedido',
    cierreTitulo: 'Haz realidad tu próxima idea con NYX',
    cierreTexto:
      'Cuéntanos qué deseas personalizar y recibe una cotización con precio final y tiempo de entrega.',
    hablarWhatsapp: 'Hablar por WhatsApp',
    mensajeWhatsapp: 'Hola NYX, quisiera personalizar un producto.',
    pedidosEntregados: '+850 pedidos entregados',
    respuesta24: 'Respuesta en 24 horas hábiles',
    arteRevisado: 'Arte revisado antes de producir',
    temporadaEtiqueta: 'Regalos de Navidad para empresas',
    temporadaTitular: 'Un regalo que tu equipo',
    temporadaTitularEnfasis: 'va a recordar',
    temporadaBoton: 'Ver regalos para empresas',
    temporadaDato1: 'Con el nombre de cada persona',
    temporadaDato2: 'Pedidos por volumen para toda la oficina',
    carruselTitulo: 'Portada',
    carruselIr: (n) => `Ver la portada ${n}`,
  },
  servicios: {
    antetitulo: 'Lo que hacemos',
    titulo: 'Nuestros servicios',
    nota: 'Estas son las técnicas con las que trabajamos. Toca una para leer qué es, ver trabajos hechos con ella y en qué productos se puede aplicar.',
    disponibleEn: 'Se puede en',
    ver: (servicio) => `Ver todo en ${servicio}`,
  },
  catalogo: {
    titulo: 'Catálogo',
    descripcion:
      'Camisas, buzos, gorras, tazas, termos, pulseras, llaveros y kits corporativos personalizados.',
    migas: 'Catálogo',
    mostrando: (desde, hasta, total) =>
      `Mostrando ${desde}–${hasta} de ${total} productos`,
    buscar: 'Buscar',
    buscarPlaceholder: 'Buscar producto, categoría o código',
    limpiar: 'Limpiar',
    buscandoEn: (consulta, donde) =>
      `«${consulta}» es una sección: te estamos enseñando ${donde}.`,
    todos: 'Todos',
    categorias: 'Categorías',
    todas: 'Todas',
    vacioTitulo: 'No encontramos nada con esos filtros',
    vacioTexto: 'Prueba con otra categoría, o cuéntanos qué necesitas y lo cotizamos.',
    fotoPendiente: 'foto pendiente',
    verProducto: 'Ver producto',
    solicitar: 'Solicitar',
    tecnicas: 'Lo hacemos en',
    fotos: 'fotos',
    trabajos: 'Trabajos hechos con esta técnica',
    trabajosVarias: 'Trabajos hechos en esta sección',
    masDeCategoria: (categoria) => `Más en ${categoria}`,
    explorarTodo: 'Todo lo que hacemos',
    explorarMas: 'Y también hacemos',
    cotizarTecnica: (tecnica) => `Cotizar algo en ${tecnica}`,
    mensajeTecnica: (tecnica, categoria, enlace) =>
      `Hola NYX, quiero cotizar algo en ${tecnica} (${categoria}).
${enlace}`,
    ampliar: 'Ver la foto más grande',
    cerrarFoto: 'Cerrar',
    fotoAnterior: 'Foto anterior',
    fotoSiguiente: 'Foto siguiente',
    contadorFoto: (n, total) => `${n} de ${total}`,
  },
  rincon: {
    antetitulo: 'Mi Rincón 3D',
    titulo: 'Impreso capa a capa',
    intro:
      'Un rincón lleno de creatividad, accesorios originales y detalles pequeños impresos en 3D.',
    explorar: 'Ver la colección',
    verMas: 'Ver más',
    coleccionAntetitulo: 'La colección',
    coleccionTitulo: 'Qué sale de la impresora',
    piezasAntetitulo: 'Todas las piezas',
    piezasTitulo: 'El rincón, en orden',
    piezasNota:
      'Lo mismo de arriba, puesto en cuadrícula. Pulsa cualquiera para ver su ficha, sus fotos y pedir precio.',
    sinPiezasTitulo: 'Las piezas se cotizan una a una',
    sinPiezasTexto:
      'Cuéntanos qué pieza quieres —una figura, un llavero, un soporte— y te decimos si podemos imprimirla y cuánto cuesta.',
    mensajeWhatsapp: (enlace) =>
      `Hola NYX, me interesa Mi Rincón 3D.\n${enlace}`,
  },
  estados: {
    antetitulo: 'Vaya',
    productoTitulo: 'Este producto ya no está aquí',
    productoTexto:
      'Puede que lo hayamos quitado del catálogo o que el enlace venga incompleto. Lo que hacemos sigue estando: míralo en el catálogo o escríbenos y te decimos si podemos hacerlo.',
    paginaTitulo: 'Esta página no existe',
    paginaTexto:
      'El enlace lleva a un sitio que no está. Desde el catálogo se llega a todo lo que hacemos.',
    errorTitulo: 'Algo se ha roto por aquí',
    errorTexto:
      'No hemos podido cargar esta parte. Vuelve a intentarlo; si sigue igual, escríbenos por WhatsApp y lo resolvemos.',
    reintentar: 'Volver a intentarlo',
    verCatalogo: 'Ver el catálogo',
    irAlInicio: 'Ir al inicio',
    cargando: 'Cargando…',
  },
  producto: {
    referencia: 'Referencia',
    precioNota:
      'Cada pedido se cotiza: el precio depende de la cantidad, el material y el acabado. Escríbenos y te lo confirmamos.',
    categoria: 'Categoría',
    materiales: 'Hecho con',
    personalizacion: 'Se personaliza',
    tiempoEstimado: 'Tiempo estimado',
    diasHabiles: '3 a 7 días hábiles',
    cotizar: 'Cotizar con tu diseño',
    cotizarWhatsapp: 'Cotizar por WhatsApp',
    preguntarWhatsapp: 'Preguntar por WhatsApp',
    mensajeWhatsapp: (nombre, sku, enlace) =>
      `Hola NYX, me interesa este producto: ${nombre} (${sku}).
${enlace}`,
    avisoArchivo:
      'Podrás adjuntar tu logotipo o diseño en el formulario. Aceptamos PNG, JPG, PDF, AI o SVG. Revisamos el arte antes de producir.',
    masDe: (categoria) => `Más de ${categoria}`,
  },
  cotizar: {
    titulo: 'Solicitar cotización',
    intro:
      'Cuéntanos qué deseas personalizar. Recibirás la confirmación de NYX con el precio final y el tiempo de entrega.',
    migas: 'Cotización',
    comoFunciona: 'Cómo funciona',
    puntos: [
      'Respondemos en un máximo de 24 horas hábiles.',
      'El precio depende de la cantidad, el material y el acabado: te lo confirmamos aquí.',
      'Revisamos tu arte antes de producir y te avisamos si la resolución no alcanza.',
      'Sin mínimo para productos individuales. Corporativo desde 10 unidades.',
    ],
    prefieresEscribir: '¿Prefieres escribirnos?',
    grupoDatos: 'Tus datos',
    grupoProducto: 'Qué quieres personalizar',
    grupoLogo: 'Tu logotipo o diseño',
    grupoEntrega: 'Entrega y observaciones',
    nombre: 'Nombre completo',
    nombrePlaceholder: 'Ana Martínez',
    empresa: 'Empresa (opcional)',
    empresaPlaceholder: 'NYX Studio S.A.',
    correo: 'Correo electrónico',
    correoPlaceholder: 'ana@empresa.com',
    telefono: 'Teléfono / WhatsApp',
    telefonoPlaceholder: '+593 99 000 0000',
    producto: 'Producto',
    productoOtro: 'Otro / no está en la lista',
    cantidad: 'Cantidad',
    fecha: 'Fecha requerida',
    detalles: 'Colores, tallas y detalles',
    detallesPlaceholder: 'Negro · tallas S a XL · logo frontal centrado',
    metodo: 'Método de entrega',
    metodoSinDefinir: 'Aún no lo sé',
    metodoEnvio: 'Envío nacional',
    metodoRetiro: 'Retiro en taller',
    metodoLocal: 'Entrega local coordinada',
    indicaciones: 'Indicaciones adicionales',
    indicacionesPlaceholder:
      'Ubicación del logotipo, colores de referencia, empaque, texto adicional…',
    elegirArchivo: 'Selecciona tu archivo',
    subiendo: 'Subiendo…',
    formatosArchivo: 'PNG, JPG, PDF, AI o SVG · hasta 20 MB',
    archivoGrande: 'El archivo supera los 20 MB. Envíalo por WhatsApp o correo.',
    archivoFallo: 'No pudimos subir el archivo. Inténtalo de nuevo.',
    archivoSinBase:
      'La carga de archivos se activa cuando el sitio esté conectado a Supabase. Mientras tanto, envíanos el diseño por WhatsApp o correo tras enviar la solicitud.',
    avisoArte:
      'Revisamos el arte antes de producir. Si la resolución no alcanza, te avisamos.',
    avisoSinPagos:
      'Sin pagos en línea. Tu solicitud es revisada y confirmada por NYX antes de producción.',
    enviar: 'Enviar solicitud',
    enviando: 'Enviando…',
    disenoAdjunto: 'Tu diseño va adjunto.',
    seguirEditando: 'Seguir editándolo',
    exitoAntetitulo: 'Solicitud recibida',
    exitoTitulo: 'Gracias, ya la tenemos',
    exitoTexto:
      'Guarda esta referencia. NYX revisa tu solicitud y responde con el precio final y el tiempo de entrega.',
    exitoVolver: 'Seguir viendo el catálogo',
    errorNombre: 'Escribe tu nombre para poder responderte.',
    errorCorreo: 'Revisa el correo electrónico: no parece válido.',
    errorProducto: 'Indica qué producto quieres personalizar.',
    errorSinBase:
      'El formulario todavía no está conectado a la base de datos. Escríbenos por WhatsApp o correo y lo gestionamos igual.',
  },
  comun: {
    stockBajoPedido: 'Bajo pedido',
    stockConsultar: 'Consultar',
    stockAgotado: 'Agotado',
    stockUnidades: (n) => `${n} en stock`,
    precioACotizar: 'A cotizar',
    cambiarIdioma: 'Cambiar idioma',
  },
}

const EN: Textos = {
  estudio: {
    antetitulo: 'NYX · Design Studio',
    titulo: 'Customize your product',
    intro:
      'Pick a product, choose a color and place your logo. What you see here is what gets printed.',

    deshacer: 'Undo',
    rehacer: 'Redo',
    reiniciar: 'Start over',
    confirmarReinicio:
      'Remove every logo and text and start over? The product and its color stay as they are.',
    exportar: 'Download 4 views',
    exportarMockup: 'Download design',
    guardando: 'Saving…',
    guardar: 'Save',
    cotizar: 'Request a quote',

    pasoProducto: 'Choose your product',
    tuMockup: 'Your mockup',
    subiendoImagen: 'Uploading…',

    herramientasTitulo: 'Tools',
    herramientas: {
      producto: 'Product',
      logos: 'Logos',
      texto: 'Text',
      capas: 'Layers',
    },

    alejar: 'Zoom out',
    acercar: 'Zoom in',
    encuadrar: 'Fit to view',
    pantallaCompleta: 'Full screen',
    lado: 'Side',

    colorPrenda: 'Product color',
    color: 'Color',
    hex: 'Exact HEX color',
    areaImpresion: 'Print area',
    notaArea:
      'Where this product gets printed. Switching it moves your design into the new area.',
    notaMockupPropio:
      'This photo is yours, so nobody knows yet where it gets printed. Mark the frame once and it stays saved with your design.',
    ajustarArea: 'Mark the print area',
    terminarArea: 'Done, it is marked',
    quitarMockup: 'Remove my mockup',

    logos: 'Logos and images',
    notaLogos: 'PNG with a transparent background, JPG, WEBP or SVG. Up to 8 MB.',
    subirLogo: 'Upload my logo',
    anadirOtroLogo: 'Add another logo',
    sinLogos: 'You have not uploaded a logo yet.',

    texto: 'Text',
    anadirTexto: 'Add text',
    anadirOtroTexto: 'Add more text',
    escribeAqui: 'Type here…',
    textoPorDefecto: 'YOUR TEXT',
    saltoDeLinea: 'Press Enter to write on two lines.',
    tipografia: 'Typeface',
    alineacion: 'Alignment',
    alineaciones: {
      izquierda: 'Align left',
      centro: 'Center',
      derecha: 'Align right',
    },
    colorTexto: 'Text color',
    sinTextos: 'You have not added any text yet.',

    capas: 'Layers',
    notaCapas: 'The top one prints over the rest.',
    sinCapas: 'Nothing on the product yet.',
    subirCapa: 'Move up one layer',
    bajarCapa: 'Move down one layer',
    eliminar: 'Delete',
    duplicar: 'Duplicate',
    centrarH: 'Center horizontally',
    centrarV: 'Center vertically',

    elemento: 'Selected element',
    sinSeleccion: 'Tap a logo or a text on the product to adjust it here.',
    colocarEn: 'Place at',
    tamano: 'Size',
    rotacion: 'Rotation',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    opacidad: 'Opacity',

    notaTiradores:
      'Drag it to move, pull a corner to resize and the top dot to rotate.',
    notaMockup:
      'Drag your logo anywhere on the product. The frame is just the area we print by default.',
    notaAjustarArea:
      'Move and stretch the frame until it covers the area that gets printed on your photo.',
    notaGirar: 'Drag your logo onto the garment and spin it to see it from any side.',
    avisoFuera:
      'You placed it outside the frame. It shows and it can be printed, but confirm it when you request your quote.',
    soltarLogo: 'Drop the image to add it as a logo',

    guardadoA: 'Saved at',
    guardadoNota: 'This page link picks your design up again when you come back.',
    errorGuardar: 'The design could not be saved. Please try again.',
    errorGuardarCotizar:
      'The design could not be saved, so the quote would arrive without it. Please try again.',
    sinAlmacenamiento:
      'Saving is not set up on this site, so your design lives only in this tab. Download it before closing.',
    imagenTemporal:
      'The image shows up, but it could not be uploaded: it lives only in this tab and will be gone on reload.',
    errorImagen: 'That image could not be used. Try another one.',
    abreEl3D: 'Wait for the product to finish loading and try again.',

    sinModelo: 'No 3D garment has been uploaded yet. Pick a product from the gallery.',
    cargandoVisor: 'Loading the 3D viewer…',
    cargandoModelo: 'Loading the model…',
    diagNoCarga: 'The model could not load:',
    diagMallas: 'meshes',
    diagPintadas: 'textured',

    vistas: { frontal: 'Front', trasera: 'Back' },
    colores: {
      '#FFFFFF': 'White',
      '#F3EFE7': 'Bone',
      '#D9D4CC': 'Sand',
      '#C9C9C9': 'Light gray',
      '#8A8A8A': 'Gray',
      '#4A4A4A': 'Dark gray',
      '#3A3733': 'Graphite',
      '#0B0B0B': 'Black',
      '#F2C9D4': 'Pink',
      '#E8927C': 'Coral',
      '#C2452D': 'Red',
      '#8C2F2F': 'Wine',
      '#E9C877': 'Mustard',
      '#C99A2E': 'NYX gold',
      '#A8622A': 'Terracotta',
      '#6B4A2F': 'Chocolate',
      '#CFE1F2': 'Sky',
      '#5B8FC7': 'Light blue',
      '#3A5A8C': 'Blue',
      '#1E2A4A': 'Navy',
      '#2438C9': 'Electric blue',
      '#7FB89A': 'Mint',
      '#2F7A57': 'Green',
      '#1F3D2E': 'Forest green',
    },
    fuentes: {
      sans: 'Modern',
      serif: 'Elegant',
      condensada: 'Condensed',
      manuscrita: 'Handwritten',
      impacto: 'Impact',
    },
    posiciones: {
      'pecho-izq': 'Left chest',
      'pecho-der': 'Right chest',
      'pecho-centro': 'Center chest',
      'frontal-grande': 'Large front',
      nuca: 'Back of the neck',
      espalda: 'Full back',
    },
    productos: {
      camiseta: 'T-shirt',
      'manga-larga': 'Long sleeve',
      hoodie: 'Hoodie',
      gorra: 'Cap',
      taza: 'Mug',
      termo: 'Tumbler',
    },
    areas: {
      frontal: 'Front',
      'pecho-izq': 'Left chest',
      'frontal-grande': 'Large front',
      espalda: 'Back',
      nuca: 'Back of the neck',
      frente: 'Front',
      'frente-alto': 'Upper front',
      reverso: 'Reverse',
    },
  },
  nav: {
    inicio: 'Home',
    catalogo: 'Catalog',
    estudio: 'Design Studio',
    rincon3d: 'My 3D Corner',
    servicios: 'Services',
    nosotros: 'About us',
    preguntas: 'FAQ',
    contacto: 'Contact',
    cotizar: 'Request a quote',
    abrirMenu: 'Open menu',
    cerrarMenu: 'Close menu',
    irAlInicio: 'NYX, go to home',
  },
  pie: {
    lema: 'Personalized products. T-shirts, mugs, tumblers, caps and corporate gifts.',
    navegacion: 'Navigation',
    categorias: 'Categories',
    contacto: 'Contact',
    whatsapp: 'WhatsApp',
    correo: 'Email',
    derechos: 'All rights reserved.',
    acceso: 'Admin access',
  },
  portada: {
    categoriasAntetitulo: 'Categories',
    categoriasTitulo: 'Find what you want to personalize',
    verTodo: 'See the full catalog',
    productos: 'products',
    seleccionAntetitulo: 'Selection',
    destacadosTitulo: 'Featured products',
    destacadosNota:
      'One of each technique: sublimation, DTF printing, laser engraving, embroidery and 3D printing.',
    precioNota: 'We quote every order by quantity, material and finish.',
    trabajosAntetitulo: 'Real work',
    trabajosTitulo: 'What we have produced',
    trabajoAlt: 'NYX work',
    procesoAntetitulo: 'How it works',
    procesoTitulo: 'Personalizing with NYX is simple',
    procesoEstudio:
      'It all starts in the design studio: you put your logo on the product and see it there, instead of imagining it. When you like it, send us that design and we quote it.',
    procesoIrAlEstudio: 'Go to the design studio',
    comenzar: 'Start my order',
    empresasAntetitulo: 'Companies',
    procesoNyx: 'NYX PROCESS',
    cotizarEmpresarial: 'Request a corporate quote',
    nosotrosAntetitulo: 'About us',
    preguntasAntetitulo: 'Frequently asked questions',
    preguntasTitulo: 'Before you order',
    cierreTitulo: 'Bring your next idea to life with NYX',
    cierreTexto:
      'Tell us what you want to personalize and get a quote with the final price and lead time.',
    hablarWhatsapp: 'Chat on WhatsApp',
    mensajeWhatsapp: 'Hi NYX, I would like to personalize a product.',
    pedidosEntregados: '+850 orders delivered',
    respuesta24: 'Reply within 24 business hours',
    arteRevisado: 'Artwork reviewed before producing',
    temporadaEtiqueta: 'Corporate Christmas gifts',
    temporadaTitular: 'Gifts your team',
    temporadaTitularEnfasis: 'will keep all year',
    temporadaBoton: 'See corporate gifts',
    temporadaDato1: 'Personalized with each name',
    temporadaDato2: 'Bulk orders for the whole office',
    carruselTitulo: 'Cover',
    carruselIr: (n) => `Show cover ${n}`,
  },
  servicios: {
    antetitulo: 'What we do',
    titulo: 'Our services',
    nota: 'These are the techniques we work with. Pick one to read what it is, see work made with it and find which products it goes on.',
    disponibleEn: 'Available on',
    ver: (servicio) => `See everything in ${servicio}`,
  },
  catalogo: {
    titulo: 'Catalog',
    descripcion:
      'Personalized shirts, hoodies, caps, mugs, tumblers, wristbands, keychains and corporate kits.',
    migas: 'Catalog',
    mostrando: (desde, hasta, total) =>
      `Showing ${desde}–${hasta} of ${total} products`,
    buscar: 'Search',
    buscarPlaceholder: 'Search product, category or code',
    limpiar: 'Clear',
    buscandoEn: (consulta, donde) =>
      `"${consulta}" is a section, so we are showing you ${donde}.`,
    todos: 'All',
    categorias: 'Categories',
    todas: 'All',
    vacioTitulo: 'We found nothing with those filters',
    vacioTexto: 'Try another category, or tell us what you need and we will quote it.',
    fotoPendiente: 'photo pending',
    verProducto: 'View product',
    solicitar: 'Request',
    tecnicas: 'We make it with',
    fotos: 'photos',
    trabajos: 'Work made with this technique',
    trabajosVarias: 'Work made in this section',
    masDeCategoria: (categoria) => `More in ${categoria}`,
    explorarTodo: 'Everything we make',
    explorarMas: 'We also make',
    cotizarTecnica: (tecnica) => `Request a quote in ${tecnica}`,
    mensajeTecnica: (tecnica, categoria, enlace) =>
      `Hi NYX, I would like a quote for something in ${tecnica} (${categoria}).
${enlace}`,
    ampliar: 'See this photo bigger',
    cerrarFoto: 'Close',
    fotoAnterior: 'Previous photo',
    fotoSiguiente: 'Next photo',
    contadorFoto: (n, total) => `${n} of ${total}`,
  },
  rincon: {
    antetitulo: 'My 3D Corner',
    titulo: 'Printed one layer at a time',
    intro:
      'A corner full of creativity, original accessories and small details printed in 3D.',
    explorar: 'See the collection',
    verMas: 'See more',
    coleccionAntetitulo: 'The collection',
    coleccionTitulo: 'What comes off the printer',
    piezasAntetitulo: 'Every piece',
    piezasTitulo: 'The corner, in order',
    piezasNota:
      'The same things above, laid out in a grid. Open any of them for its page, its photos and a price.',
    sinPiezasTitulo: 'Every piece is quoted on its own',
    sinPiezasTexto:
      'Tell us which piece you want — a figure, a keychain, a stand — and we will tell you if we can print it and what it costs.',
    mensajeWhatsapp: (enlace) =>
      `Hi NYX, I am interested in My 3D Corner.\n${enlace}`,
  },
  estados: {
    antetitulo: 'Oops',
    productoTitulo: 'This product is not here anymore',
    productoTexto:
      'We may have taken it off the catalog, or the link may be incomplete. What we make is still here: have a look at the catalog, or write to us and we will tell you if we can make it.',
    paginaTitulo: 'This page does not exist',
    paginaTexto:
      'That link points to something that is not here. The catalog takes you to everything we make.',
    errorTitulo: 'Something broke on our side',
    errorTexto:
      'We could not load this part. Try again, and if it keeps happening write to us on WhatsApp and we will sort it out.',
    reintentar: 'Try again',
    verCatalogo: 'See the catalog',
    irAlInicio: 'Go to the home page',
    cargando: 'Loading…',
  },
  producto: {
    referencia: 'Reference',
    precioNota:
      'Every order is quoted: the price depends on quantity, material and finish. Write to us and we will confirm it.',
    categoria: 'Category',
    materiales: 'Made with',
    personalizacion: 'You can change',
    tiempoEstimado: 'Estimated time',
    diasHabiles: '3 to 7 business days',
    cotizar: 'Quote with your design',
    cotizarWhatsapp: 'Quote on WhatsApp',
    preguntarWhatsapp: 'Ask on WhatsApp',
    mensajeWhatsapp: (nombre, sku, enlace) =>
      `Hi NYX, I am interested in this product: ${nombre} (${sku}).
${enlace}`,
    avisoArchivo:
      'You can attach your logo or design in the form. We accept PNG, JPG, PDF, AI or SVG. We review the artwork before producing.',
    masDe: (categoria) => `More from ${categoria}`,
  },
  cotizar: {
    titulo: 'Request a quote',
    intro:
      'Tell us what you want to personalize. You will get NYX confirmation with the final price and lead time.',
    migas: 'Quote',
    comoFunciona: 'How it works',
    puntos: [
      'We reply within 24 business hours.',
      'The price depends on quantity, material and finish: we confirm it here.',
      'We review your artwork before producing and tell you if the resolution falls short.',
      'No minimum for individual products. Corporate orders from 10 units.',
    ],
    prefieresEscribir: 'Prefer to write to us?',
    grupoDatos: 'Your details',
    grupoProducto: 'What you want to personalize',
    grupoLogo: 'Your logo or design',
    grupoEntrega: 'Delivery and notes',
    nombre: 'Full name',
    nombrePlaceholder: 'Ana Martinez',
    empresa: 'Company (optional)',
    empresaPlaceholder: 'NYX Studio Inc.',
    correo: 'Email address',
    correoPlaceholder: 'ana@company.com',
    telefono: 'Phone / WhatsApp',
    telefonoPlaceholder: '+593 99 000 0000',
    producto: 'Product',
    productoOtro: 'Other / not on the list',
    cantidad: 'Quantity',
    fecha: 'Date needed',
    detalles: 'Colors, sizes and details',
    detallesPlaceholder: 'Black · sizes S to XL · centered front logo',
    metodo: 'Delivery method',
    metodoSinDefinir: 'Not sure yet',
    metodoEnvio: 'Nationwide shipping',
    metodoRetiro: 'Pickup at the workshop',
    metodoLocal: 'Scheduled local delivery',
    indicaciones: 'Additional notes',
    indicacionesPlaceholder: 'Logo placement, reference colors, packaging, extra text…',
    elegirArchivo: 'Choose your file',
    subiendo: 'Uploading…',
    formatosArchivo: 'PNG, JPG, PDF, AI or SVG · up to 20 MB',
    archivoGrande: 'The file is over 20 MB. Send it on WhatsApp or by email.',
    archivoFallo: 'We could not upload the file. Try again.',
    archivoSinBase:
      'File upload turns on once the site is connected to Supabase. In the meantime, send us the design on WhatsApp or by email after submitting.',
    avisoArte:
      'We review the artwork before producing. If the resolution falls short, we let you know.',
    avisoSinPagos:
      'No online payments. Your request is reviewed and confirmed by NYX before production.',
    enviar: 'Send request',
    enviando: 'Sending…',
    disenoAdjunto: 'Your design is attached.',
    seguirEditando: 'Keep editing it',
    exitoAntetitulo: 'Request received',
    exitoTitulo: 'Thanks, we have it',
    exitoTexto:
      'Keep this reference. NYX reviews your request and replies with the final price and lead time.',
    exitoVolver: 'Keep browsing the catalog',
    errorNombre: 'Write your name so we can reply.',
    errorCorreo: 'Check the email address: it does not look valid.',
    errorProducto: 'Tell us which product you want to personalize.',
    errorSinBase:
      'The form is not connected to the database yet. Write to us on WhatsApp or by email and we will handle it.',
  },
  comun: {
    stockBajoPedido: 'Made to order',
    stockConsultar: 'Ask us',
    stockAgotado: 'Sold out',
    stockUnidades: (n) => `${n} in stock`,
    precioACotizar: 'Quote on request',
    cambiarIdioma: 'Change language',
  },
}

// Los dos idiomas que se sirven. El español estuvo aquí escrito y sin servir
// durante meses, mientras la web era solo inglesa; haberlo mantenido al día
// es lo que ha permitido que volver cueste esta línea y no quinientas cadenas.
const DICCIONARIOS: Record<Idioma, Textos> = { en: EN, es: ES }

export function textos(idioma: Idioma): Textos {
  return DICCIONARIOS[idioma] ?? ES
}

export type { Textos }
