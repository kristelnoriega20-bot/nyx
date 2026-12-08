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
    comenzar: string
    vistaPrevia: string
    tuLogotipo: string
    aqui: string
    avisoVistaPrevia: string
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
    /* --- La segunda portada, la de regalos de Navidad para empresas ------
       Va en código y no en el panel porque es de temporada: se escribe una
       vez y se enciende y se apaga desde un sitio, no se reescribe cada
       diciembre. */
    navidadEtiqueta: string
    navidadTitular: string
    navidadTitularEnfasis: string
    navidadRegalos: string
    navidadNombres: string
    navidadEntrega: string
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
    deshacer: string
    rehacer: string
    exportar: string
    guardando: string
    guardar: string
    cotizar: string
    paso1: string
    paso2: string
    paso3: string
    lado: string
    colorPrenda: string
    modelo: string
    producto: string
    notaProducto: string
    elegirProducto: string
    notaMockup: string
    introMockup: string
    paso1Mockup: string
    paso3Mockup: string
    exportarMockup: string
    color: string
    logos: string
    subirLogo: string
    sinLogos: string
    texto: string
    anadirTexto: string
    anadirOtroTexto: string
    editarTexto: string
    escribeAqui: string
    /** Lo que dice un texto recien anadido, antes de escribir nada. */
    textoPorDefecto: string
    saltoDeLinea: string
    tipografia: string
    /** Como se coloca una capa: arrastrandola sobre la prenda. */
    arrastrarCapa: string
    colocarEn: string
    giraParaVer: string
    colorTexto: string
    tamano: string
    rotacion: string
    horizontal: string
    vertical: string
    eliminarTexto: string
    ajusteFino: string
    opacidad: string
    quitarLogo: string
    /** Titulo del bloque de ajustes de una capa: «Ajustar «mi-logo.png»». */
    ajustar: string
    /** Mientras sube una imagen, y el rotulo para subir la segunda. */
    subiendoImagen: string
    anadirOtroLogo: string
    /** Las dos mitades del aviso de guardado, con la hora en medio. */
    guardadoA: string
    guardadoNota: string
    errorGuardar: string
    errorGuardarCotizar: string
    /** Cuando el panel todavia no ha subido ningun .glb. */
    sinModelo: string
    /**
     * La tira de diagnostico del visor.
     *
     * Esta en pantalla a proposito —«no se ve nada en el 3D» tiene cuatro
     * causas y cada una se arregla en otro sitio—, asi que tambien la lee un
     * cliente: estaba mitad en espanol y mitad en ingles.
     */
    diagNoCarga: string
    diagMallas: string
    diagPintadas: string
    diagMapeo: string
    diagMapeoMal: string
    cargandoModelo: string
    cargandoVisor: string
    notaColor: string
    sinAlmacenamiento: string
    imagenTemporal: string
    errorImagen: string
    abreEl3D: string
    /** Los dos lados de la prenda. */
    vistas: { frontal: string; trasera: string }
    /** Los colores de prenda, por su hex. Se ensenan al pasar por encima. */
    colores: Record<string, string>
    /** Las tipografias del estudio, por su id de preajuste. */
    fuentes: Record<string, string>
    /** Los sitios habituales donde va un logo, por su id de preajuste. */
    posiciones: Record<string, string>
  }
}

const ES: Textos = {
  estudio: {
    antetitulo: 'Estudio de diseño',
    titulo: 'Diseña tu prenda',
    intro:
      'Elige el color de la prenda, coloca tu logo y añade texto. Gírala en 3D para verla antes de pedirla.',
    deshacer: 'Deshacer',
    rehacer: 'Rehacer',
    exportar: 'Exportar 4 vistas',
    guardando: 'Guardando…',
    guardar: 'Guardar',
    cotizar: 'Solicitar cotización',
    paso1: 'Elige el color de la prenda',
    paso2: 'Sube un logo o añade texto',
    paso3: 'Arrástralo sobre la prenda y gírala para verlo',
    lado: 'Lado',
    colorPrenda: 'Color de la prenda',
    modelo: 'Modelo',
    producto: 'Producto',
    notaProducto:
      'Elige sobre qué quieres ver tu diseño. Las prendas en 3D se giran; las fotos enseñan el producto tal cual sale.',
    elegirProducto: 'Personalizar',
    notaMockup:
      'Arrastra tu logo dentro del recuadro: es la zona que se imprime en este producto.',
    // Los mismos tres pasos, sin hablar de color ni de girar: sobre una
    // foto no hay ninguna de las dos cosas.
    introMockup:
      'Coloca tu logo sobre el producto y añade texto. Así es como se va a ver impreso.',
    paso1Mockup: 'Elige el producto',
    paso3Mockup: 'Arrástralo dentro del recuadro para colocarlo',
    exportarMockup: 'Descargar imagen',
    color: 'Color',
    logos: 'Logos',
    subirLogo: 'Subir un logo',
    sinLogos:
      'Todavía ninguno. Un PNG con fondo transparente o un SVG dan el mejor resultado.',
    texto: 'Texto',
    anadirTexto: 'Añadir texto',
    anadirOtroTexto: 'Añadir otro texto',
    editarTexto: 'Editar el texto',
    escribeAqui: 'Escribe aquí',
    textoPorDefecto: 'TU TEXTO',
    saltoDeLinea: 'Salta de línea para poner más de uno.',
    tipografia: 'Tipografía',
    arrastrarCapa:
      'Arrástralo sobre la prenda para colocarlo: con el ratón en el ordenador, con el dedo en el móvil.',
    colocarEn: 'O colócalo de un toque en',
    giraParaVer: 'Gira la prenda para ver cómo queda por cada lado.',
    colorTexto: 'Color del texto',
    tamano: 'Tamaño',
    rotacion: 'Rotación',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    eliminarTexto: 'Eliminar el texto',
    ajusteFino: 'O ajústalo al milímetro aquí abajo.',
    opacidad: 'Opacidad',
    quitarLogo: 'Quitar el logo',
    ajustar: 'Ajustar',
    subiendoImagen: 'Subiendo…',
    anadirOtroLogo: 'Añadir otro logo',
    guardadoA: 'Diseño guardado a las',
    guardadoNota:
      'Este enlace lo devuelve tal como está, y tu navegador lo recordará la próxima vez.',
    errorGuardar: 'No pudimos guardar el diseño.',
    errorGuardarCotizar:
      'No pudimos guardar el diseño, así que la cotización no lo incluiría. Vuelve a intentarlo.',
    sinModelo:
      'Todavía no hay ningún modelo 3D cargado. Sube un archivo .glb desde el panel de administración para ver la prenda.',
    diagNoCarga: 'El modelo no se pudo cargar:',
    diagMallas: 'malla(s)',
    diagPintadas: 'con el diseño aplicado',
    diagMapeo: 'mapeo',
    diagMapeoMal: '(suele dar problemas)',
    cargandoModelo: 'Cargando el modelo…',
    cargandoVisor: 'Cargando el visor 3D…',
    notaColor:
      'El color es el mismo por delante y por detrás: la prenda se compra hecha y se imprime encima.',
    sinAlmacenamiento:
      'No hay conexión con el almacén de imágenes. Puedes diseñar y exportar la imagen, pero los logos que subas no se guardan y se pierden al recargar.',
    imagenTemporal:
      'No hay conexión con el almacén de imágenes: el logo se ve, pero solo vive en esta pestaña y no se puede guardar.',
    errorImagen: 'No pudimos procesar la imagen.',
    abreEl3D: 'Abre la vista 3D antes de exportar: las cuatro vistas salen de ahí.',
    vistas: { frontal: 'Frontal', trasera: 'Trasera' },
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
  },
  nav: {
    inicio: 'Inicio',
    catalogo: 'Catálogo',
    // En el menú sí se traduce: la página se titula «Estudio de diseño», y
    // tener el menú en inglés y el título en español dentro de la misma web
    // en español es justo lo que NYX vino a decir que no quería.
    estudio: 'Estudio de diseño',
    rincon3d: 'My 3D Corner',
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
    comenzar: 'Comenzar mi pedido',
    vistaPrevia: 'VISTA PREVIA',
    tuLogotipo: 'tu logotipo',
    aqui: 'aquí',
    avisoVistaPrevia:
      'La vista previa es únicamente referencial. NYX revisa el arte antes de producir.',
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
    navidadEtiqueta: 'Regalos de Navidad para empresas',
    navidadTitular: 'Un regalo que tu equipo',
    navidadTitularEnfasis: 'va a recordar',
    navidadRegalos: 'Ver regalos para empresas',
    navidadNombres: 'Con el nombre de cada persona',
    navidadEntrega: 'Pedidos por volumen para toda la oficina',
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
    antetitulo: 'My 3D Corner',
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
      `Hola NYX, me interesa My 3D Corner.\n${enlace}`,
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
    antetitulo: 'Design Studio',
    titulo: 'Design your garment',
    intro:
      'Pick the garment color, place your logo and add text. Spin it in 3D to see it before you order.',
    deshacer: 'Undo',
    rehacer: 'Redo',
    exportar: 'Export 4 views',
    guardando: 'Saving…',
    guardar: 'Save',
    cotizar: 'Request a quote',
    paso1: 'Pick the garment color',
    paso2: 'Upload a logo or add text',
    paso3: 'Drag it on the garment and spin it to see',
    lado: 'Side',
    colorPrenda: 'Garment color',
    modelo: 'Model',
    producto: 'Product',
    notaProducto:
      'Pick what you want to see your design on. 3D garments spin; photos show the product as it comes.',
    elegirProducto: 'Personalize',
    notaMockup:
      'Drag your logo inside the frame: that is the area printed on this product.',
    introMockup:
      'Place your logo on the product and add text. This is how it will look printed.',
    paso1Mockup: 'Pick the product',
    paso3Mockup: 'Drag it inside the frame to place it',
    exportarMockup: 'Download image',
    color: 'Color',
    logos: 'Logos',
    subirLogo: 'Upload a logo',
    sinLogos: 'None yet. PNG with a transparent background or SVG give the best result.',
    texto: 'Text',
    anadirTexto: 'Add text',
    anadirOtroTexto: 'Add another text',
    editarTexto: 'Edit text',
    escribeAqui: 'Type here',
    textoPorDefecto: 'YOUR TEXT',
    saltoDeLinea: 'Break the line to add more than one.',
    tipografia: 'Typeface',
    arrastrarCapa:
      'Drag it on the garment to place it: with the mouse on a computer, with your finger on a phone.',
    colocarEn: 'Or drop it in one tap on',
    giraParaVer: 'Spin the garment to check how it looks on each side.',
    colorTexto: 'Text color',
    tamano: 'Size',
    rotacion: 'Rotation',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    eliminarTexto: 'Remove the text',
    ajusteFino: 'Or fine-tune it below.',
    opacidad: 'Opacity',
    quitarLogo: 'Remove the logo',
    ajustar: 'Adjust',
    subiendoImagen: 'Uploading…',
    anadirOtroLogo: 'Add another logo',
    guardadoA: 'Design saved at',
    guardadoNota:
      'This link brings it back exactly as it is, and your browser will remember it next time.',
    errorGuardar: 'We could not save the design.',
    errorGuardarCotizar:
      'We could not save the design, so the quote would not include it. Please try again.',
    sinModelo:
      'No 3D model has been loaded yet. Upload a .glb file from the admin panel to see the garment.',
    diagNoCarga: 'The model could not be loaded:',
    diagMallas: 'mesh(es)',
    diagPintadas: 'with the design applied',
    diagMapeo: 'mapping',
    diagMapeoMal: '(usually gives trouble)',
    cargandoModelo: 'Loading the model…',
    cargandoVisor: 'Loading the 3D viewer…',
    notaColor:
      'The color is the same front and back: the garment is bought ready-made and printed on top.',
    sinAlmacenamiento:
      'There is no connection to the image store. You can design and export the image, but the logos you upload are not saved and are lost on reload.',
    imagenTemporal:
      'There is no connection to the image store: the logo shows, but it only lives in this tab and cannot be saved.',
    errorImagen: 'We could not process the image.',
    abreEl3D: 'Open the 3D view before exporting: all four views come from it.',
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
      '#CFE1F2': 'Sky blue',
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
    comenzar: 'Start my order',
    vistaPrevia: 'PREVIEW',
    tuLogotipo: 'your logo',
    aqui: 'here',
    avisoVistaPrevia:
      'The preview is for reference only. NYX reviews the artwork before producing.',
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
    navidadEtiqueta: 'Corporate Christmas gifts',
    navidadTitular: 'Gifts your team',
    navidadTitularEnfasis: 'will keep all year',
    navidadRegalos: 'See corporate gifts',
    navidadNombres: 'Personalized with each name',
    navidadEntrega: 'Bulk orders for the whole office',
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
