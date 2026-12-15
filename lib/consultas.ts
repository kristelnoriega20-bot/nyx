import 'server-only'

import { crearClienteServidor } from '@/lib/supabase/server'
import { patronesIlike, seParecen } from '@/lib/busqueda'
import {
  AL_ESPANOL,
  AL_INGLES,
  RENOMBRADOS,
  mismaTecnica,
  variantesDeTecnica,
} from '@/lib/traduccion-inicial'
import {
  AJUSTES_DEMO,
  CATEGORIAS_DEMO,
  CONTENIDO_DEMO,
  FAQ_DEMO,
  PRODUCTOS_DEMO,
  type CategoriaVista,
  type FotoVista,
  type SubcategoriaVista,
  type FaqVista,
  type ProductoVista,
} from '@/lib/demo'
import type { TipoProducto } from '@/lib/database.types'
import { IDIOMA_POR_DEFECTO, type Idioma } from '@/lib/i18n'

/**
 * Capa de lectura del sitio público.
 *
 * Si no hay Supabase configurado, o si la consulta falla, se devuelven los
 * datos de demostración en lugar de romper la página. Así el sitio se puede
 * desarrollar y desplegar antes de que exista la base de datos, y conectarla
 * después es solo poner las variables de entorno.
 *
 * El fallback se avisa siempre por consola del servidor: si ves esos mensajes
 * en producción, es que la web está mostrando datos inventados.
 *
 * UNA TABLA VACÍA NO ES UN FALLO, Y NO CAE AL DEMO.
 *
 * Antes sí lo hacía, y el resultado confundía a quien administra el sitio: la
 * web enseñaba siete preguntas frecuentes y el panel no enseñaba ninguna,
 * porque cada uno miraba un sitio distinto. Peor aún, borrar la última
 * pregunta desde el panel hacía reaparecer las siete de relleno, como si el
 * panel no funcionara.
 *
 * Con la base conectada, lo que hay en la base es lo que se ve — aunque no
 * haya nada. El relleno queda solo para cuando no hay base en absoluto.
 */

export function hayBaseDeDatos(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}

function avisar(que: string, detalle?: unknown) {
  if (detalle) {
    console.error(`[nyx] ${que} — se usan datos de demostración.`, detalle)
  } else {
    console.warn(`[nyx] ${que} — se usan datos de demostración.`)
  }
}

/**
 * EL TEXTO DE UN CAMPO, EN EL IDIOMA QUE TOQUE.
 *
 * La base guarda cada texto dos veces: nombre_es y nombre_en, descripcion_es y
 * descripcion_en, y asi en cinco tablas. Cada idioma lee la suya.
 *
 * Y SI LA SUYA ESTA VACIA, LEE LA OTRA. Esto no es un detalle: es lo que hace
 * que la web nunca ensene un hueco. NYX escribe sus productos desde el panel,
 * que ahora tiene las dos casillas, pero el dia que suba una gorra nueva con
 * prisa y solo rellene el ingles, la version en espanol ensenara esa gorra en
 * ingles en vez de ensenar un nombre en blanco o, peor, no ensenarla. Un
 * nombre en el otro idioma se entiende; un hueco, no.
 *
 * Tambien se mira que el texto no sean solo espacios: una casilla con un
 * espacio dentro no esta rellenada, pero `?? ` la daria por buena.
 */
function enIdioma(es: string | null, en: string | null, idioma: Idioma): string {
  const propio = idioma === 'es' ? es : en
  const otro = idioma === 'es' ? en : es

  return arreglarIdioma(propio?.trim() || otro?.trim() || '', idioma)
}

/**
 * EL REMIENDO QUE ARREGLA LO QUE NADIE HA TRADUCIDO.
 *
 * Hay textos guardados en el idioma que no toca, y se ven. En la web INGLESA
 * salen cinco técnicas con el nombre en español —«Vinilo», los tres de
 * llaveros 3D— y una con un nombre viejo, «Nails», que se quedó dormido en esa
 * columna cuando NYX la renombró. En la ESPAÑOLA sale en inglés casi todo lo
 * que se escribe desde el panel, porque hasta hace nada solo se guardaba una
 * vez.
 *
 * Lo que de verdad arregla esto es escribir las dos casillas, y para eso está
 * el botón de Ajustes, que deja la base en orden de una vez. Pero mientras no
 * se pulse, la web enseña lo que enseña, y lo que enseña está mal. Esto lo
 * corrige al leer, así que no hay que pulsar nada ni esperar a nadie.
 *
 * SOLO TOCA LO QUE NADIE HA TRADUCIDO. Busca el texto exacto en una lista
 * corta y escrita a mano. En cuanto NYX escriba su propia versión desde el
 * panel, esa versión ya no está en la lista, no se encuentra, y gana la suya.
 * No hay forma de que esto pise su trabajo.
 */
function arreglarIdioma(texto: string, idioma: Idioma): string {
  if (!texto) return texto

  // PRIMERO LOS NOMBRES VIEJOS, que no son cuestión de idioma: «NYX
  // sublimation» está mal en inglés y en español igual, porque el negocio ya
  // no se llama así. Va antes porque el nombre corregido es el que luego hay
  // que buscar en la tabla del idioma, si es que está.
  const renombrado = RENOMBRADOS[texto]
  const corregido = renombrado ? renombrado[idioma] : texto

  const tabla = idioma === 'es' ? AL_ESPANOL : AL_INGLES
  return tabla[corregido] ?? corregido
}

/**
 * Los productos de muestra, leídos como se leen los de la base.
 *
 * Sin esto no hay forma de probar la traducción en este ordenador: la muestra
 * trae las técnicas en inglés —«Embroidery», «Sublimation»— igual que la base
 * de verdad, pero se devolvía en crudo, así que aquí todo parecía correcto y
 * el fallo solo se veía en la web publicada. Ya pasó una vez.
 */
function productosDemo(idioma: Idioma): ProductoVista[] {
  return PRODUCTOS_DEMO.map((producto) => ({
    ...producto,
    nombre: arreglarIdioma(producto.nombre, idioma),
    categoria: arreglarIdioma(producto.categoria, idioma),
    descripcion: producto.descripcion ? arreglarIdioma(producto.descripcion, idioma) : null,
    tecnica: arreglarIdioma((producto.tecnica ?? '').trim(), idioma) || null,
  }))
}

/**
 * Un nombre, convertido en patrón para preguntar por él a la base.
 *
 * «Figures & collectibles» pasa a «%figures%collectibles%». Se parte por todo
 * lo que no sea letra o número porque esos signos —la «&», los dos puntos, la
 * coma— son justo los que la base entiende como parte de la consulta y no como
 * parte del texto buscado.
 */
function comoPatronIlike(nombre: string): string {
  const trozos = nombre
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

  return trozos.length === 0 ? '' : `%${trozos.join('%')}%`
}

/** Las rutas del seed vienen sin barra inicial; en Next viven bajo /assets. */
function rutaImagen(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url
  }
  return `/${url}`
}

/**
 * Las fotos de algo, listas para pintar: la portada primero y el resto por su
 * orden. Las que no tengan url se caen.
 *
 * Lo usan los productos y las subcategorías, que guardan sus fotos en tablas
 * distintas con las mismas tres columnas. El criterio tiene que ser el mismo en
 * los dos: la primera de la lista es la que sale en la tarjeta, así que si una
 * ordenara distinto, la miniatura del panel y la de la web dejarían de
 * coincidir.
 */
function ordenarFotos(
  fotos: { url: string; es_portada: boolean; orden: number }[]
): string[] {
  return [...fotos]
    .sort((a, b) => Number(b.es_portada) - Number(a.es_portada) || a.orden - b.orden)
    .map((f) => rutaImagen(f.url))
    .filter((u): u is string => Boolean(u))
}

/**
 * Lo mismo, pero quedándose con la técnica de cada foto.
 *
 * Va aparte de ordenarFotos porque las fotos de un PRODUCTO no tienen técnica
 * propia —la técnica es del producto entero— y no hay por qué darles una
 * columna que siempre valdría null.
 */
function ordenarFotosConTecnica(
  fotos: { url: string; es_portada: boolean; orden: number; tecnica?: string | null }[],
  idioma: Idioma
): FotoVista[] {
  return [...fotos]
    .sort((a, b) => Number(b.es_portada) - Number(a.es_portada) || a.orden - b.orden)
    .map((f) => {
      const url = rutaImagen(f.url)
      if (!url) return null
      const tecnica = (f.tecnica ?? '').trim()
      // La técnica se guarda en UNA columna, como la del producto, así que
      // puede estar escrita en cualquiera de los dos idiomas. Se traduce al
      // leer, igual que se hace con el nombre de la subcategoría.
      return { url, tecnica: tecnica ? arreglarIdioma(tecnica, idioma) : null }
    })
    .filter((f): f is FotoVista => f !== null)
}

// ---------------------------------------------------------------------------
// Categorías
// ---------------------------------------------------------------------------

export async function obtenerCategorias(
  idioma: Idioma = IDIOMA_POR_DEFECTO
): Promise<CategoriaVista[]> {
  if (!hayBaseDeDatos()) {
    avisar('Supabase sin configurar')
    // Los datos de muestra pasan por el mismo arreglo que los de verdad. No es
    // por ellos -están bien escritos-: es para que probar el sitio sin base de
    // datos recorra el mismo camino que recorre publicado, y un fallo aquí se
    // vea aquí y no en la web de NYX.
    return CATEGORIAS_DEMO.map((c) => ({
      ...c,
      nombre: arreglarIdioma(c.nombre, idioma),
      descripcion: c.descripcion ? arreglarIdioma(c.descripcion, idioma) : c.descripcion,
      subcategorias: c.subcategorias.map((s) => ({
        ...s,
        nombre: arreglarIdioma(s.nombre, idioma),
        descripcion: s.descripcion ? arreglarIdioma(s.descripcion, idioma) : s.descripcion,
        fotos: s.fotos.map((f) => ({
          ...f,
          tecnica: f.tecnica ? arreglarIdioma(f.tecnica, idioma) : null,
        })),
      })),
    }))
  }

  try {
    const supabase = await crearClienteServidor()

    // SE PIDE LA TÉCNICA DE CADA FOTO, Y SI NO ESTÁ SE PIDE SIN ELLA.
    //
    // La columna la añade supabase/tecnica-de-cada-foto.sql, que NYX ejecuta a
    // mano. Entre que este código se publica y alguien pega ese archivo pasa
    // un rato, y durante ese rato PostgREST contesta que la columna no existe
    // —el error se lleva la consulta ENTERA, no solo esa columna—. Sin este
    // segundo intento, el catálogo de la web se caería a los datos de
    // muestra: trece categorías de NYX sustituidas por nueve de mentira, sin
    // que nadie lo pidiera y sin aviso.
    const pedir = (conTecnica: boolean) =>
      supabase
        .from('categorias')
        .select(
          `slug, nombre_es, nombre_en, descripcion_es, descripcion_en, imagen_portada, productos(count),
         subcategorias (
           nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible,
           subcategoria_fotos ( url, es_portada, orden${conTecnica ? ', tecnica' : ''} )
         )`
        )
        .eq('visible', true)
        .order('orden')

    let { data, error } = await pedir(true)
    if (error) ({ data, error } = await pedir(false))

    if (error) throw error

    type FilaSubcategoria = {
      nombre_es: string
      nombre_en: string | null
      descripcion_es: string | null
      descripcion_en: string | null
      orden: number
      visible: boolean
      subcategoria_fotos:
        | { url: string; es_portada: boolean; orden: number; tecnica: string | null }[]
        | null
    }

    type FilaCategoria = {
      slug: string
      nombre_es: string
      nombre_en: string | null
      descripcion_es: string | null
      descripcion_en: string | null
      imagen_portada: string | null
      // El embed de conteo llega como [{ count: n }].
      productos: { count: number }[] | null
      subcategorias: FilaSubcategoria[] | null
    }

    return ((data ?? []) as unknown as FilaCategoria[]).map((c) => ({
      slug: c.slug,
      nombre: enIdioma(c.nombre_es, c.nombre_en, idioma),
      descripcion: enIdioma(c.descripcion_es, c.descripcion_en, idioma) || null,
      imagen: rutaImagen(c.imagen_portada),
      cuenta: c.productos?.[0]?.count ?? 0,
      subcategorias: [...(c.subcategorias ?? [])]
        .filter((s) => s.visible)
        .sort((a, b) => a.orden - b.orden)
        .map((s) => ({
          nombre: enIdioma(s.nombre_es, s.nombre_en, idioma),
          descripcion: enIdioma(s.descripcion_es, s.descripcion_en, idioma) || null,
          fotos: ordenarFotosConTecnica(s.subcategoria_fotos ?? [], idioma),
        })),
    }))
  } catch (error) {
    avisar('Error al leer categorías', error)
    return CATEGORIAS_DEMO
  }
}

// ---------------------------------------------------------------------------
// Productos
// ---------------------------------------------------------------------------

/** Columnas y relaciones que necesita ProductoVista. */
/**
 * Las columnas del producto.
 *
 * UN ASTERISCO Y NO LA LISTA. La ficha ensena materiales y opciones de
 * personalizacion cuando el producto los tiene, y esas dos columnas se anaden
 * con supabase/ficha-producto.sql. Nombrandolas aqui, el sitio entero se caeria
 * entre el despliegue del codigo y el momento en que alguien ejecuta ese
 * archivo: PostgREST rechaza la consulta completa si una columna no existe.
 *
 * Con el asterisco llegan si estan y no llegan si no, que es justo lo que hace
 * falta. Se traen tres o cuatro columnas de mas por fila, en tablas de decenas
 * de filas.
 */
const SELECT_PRODUCTO = `
  *,
  categorias ( slug, nombre_es, nombre_en ),
  producto_fotos ( url, orden, es_portada )
`

type FilaProducto = {
  id: string
  sku: string
  slug: string
  nombre_es: string
  nombre_en: string | null
  descripcion_es: string | null
  descripcion_en: string | null
  precio_referencia: number | null
  tipo: TipoProducto
  stock: number | null
  bajo_pedido: boolean
  tecnica: string | null
  /** De supabase/ficha-producto.sql. Pueden no existir todavia. */
  materiales?: string | null
  personalizacion?: string | null
  categorias: { slug: string; nombre_es: string; nombre_en: string | null } | null
  producto_fotos: { url: string; orden: number; es_portada: boolean }[]
}

function aProductoVista(fila: FilaProducto, idioma: Idioma): ProductoVista {
  const fotos = ordenarFotos(fila.producto_fotos ?? [])

  return {
    id: fila.id,
    sku: fila.sku,
    slug: fila.slug,
    nombre: enIdioma(fila.nombre_es, fila.nombre_en, idioma),
    // Cadena vacia y no "Sin categoria": en la web esa etiqueta se pinta tal
    // cual encima de la tarjeta, y decirle al visitante que un producto no
    // esta clasificado no le aporta nada. Vacia, no se pinta.
    categoria: fila.categorias
      ? enIdioma(fila.categorias.nombre_es, fila.categorias.nombre_en, idioma)
      : '',
    categoriaSlug: fila.categorias?.slug ?? '',
    descripcion: enIdioma(fila.descripcion_es, fila.descripcion_en, idioma) || null,
    precio: fila.precio_referencia,
    tipo: fila.tipo,
    stock: fila.stock,
    bajoPedido: fila.bajo_pedido,
    // La técnica vive en UNA columna, escrita a mano en el panel y a veces en
    // el idioma que no toca: «Embroidery» salía igual en la web española. Se
    // traduce al leerla, como todo lo demás. Lo que no esté en la lista se
    // enseña tal cual, así que lo que NYX escriba sigue ganando.
    tecnica: arreglarIdioma((fila.tecnica ?? '').trim(), idioma) || null,
    materiales: limpiar(fila.materiales),
    personalizacion: limpiar(fila.personalizacion),
    imagen: fotos[0] ?? null,
    fotos,
  }
}

/**
 * Las tecnicas que la portada tiene que ensenar, en orden de preferencia.
 *
 * Se comparan con productos.tecnica, que se escribe en espanol desde el panel
 * y no cambia con el idioma de quien navega: es una sola columna.
 */
const TECNICAS_DESTACADAS = [
  'Sublimación',
  'Impresión DTF',
  'Grabado láser',
  'Bordado',
  'Impresión 3D',
]

/**
 * Elige los destacados para que cubran las tecnicas, no para que sean los
 * primeros por orden.
 *
 * Los seis primeros del catalogo podian ser seis camisetas, y entonces la
 * portada contaba que NYX hace camisetas en vez de contar todo lo que hace.
 * Aqui se toma primero un producto de cada tecnica -- sublimacion, DTF,
 * grabado laser, bordado, impresion 3D -- y solo despues se rellena con el
 * resto.
 *
 * Una tecnica sin ningun producto se salta en silencio. No se deja un hueco
 * ni se ensena un cartel: la portada tiene que verse bien tambien mientras el
 * catalogo se esta llenando.
 */
function repartirPorTecnica(lista: ProductoVista[], limite: number): ProductoVista[] {
  const elegidos: ProductoVista[] = []
  const usados = new Set<string>()

  for (const tecnica of TECNICAS_DESTACADAS) {
    if (elegidos.length >= limite) break

    // mismaTecnica y no comparar las cadenas: esta lista está en español y la
    // técnica del producto llega ya traducida al idioma de quien navega, así
    // que en la web inglesa «Sublimación» tiene que reconocer «Sublimation».
    const encontrado = lista.find((p) => !usados.has(p.id) && mismaTecnica(p.tecnica, tecnica))

    if (encontrado) {
      elegidos.push(encontrado)
      usados.add(encontrado.id)
    }
  }

  // Lo que quede libre se rellena por el orden del catalogo.
  for (const producto of lista) {
    if (elegidos.length >= limite) break
    if (usados.has(producto.id)) continue
    elegidos.push(producto)
    usados.add(producto.id)
  }

  return elegidos
}

export async function obtenerDestacados(
  limite = 6,
  idioma: Idioma = IDIOMA_POR_DEFECTO
): Promise<ProductoVista[]> {
  if (!hayBaseDeDatos()) return repartirPorTecnica(productosDemo(idioma), limite)

  try {
    const supabase = await crearClienteServidor()

    // Primero los elegidos a mano desde /panel/inicio. Si hay alguno marcado,
    // manda esa decision y no se reparte nada: quien administra el sitio sabe
    // mejor que el codigo que trabajo quiere ensenar primero.
    const { data: elegidos, error: errorElegidos } = await supabase
      .from('productos')
      .select(SELECT_PRODUCTO)
      .eq('visible', true)
      .eq('destacado', true)
      .order('orden')
      .limit(limite)

    if (errorElegidos) throw errorElegidos

    if (elegidos && elegidos.length > 0) {
      return (elegidos as unknown as FilaProducto[]).map((f) => aProductoVista(f, idioma))
    }

    // Sin nadie marcado, el reparto de siempre. Es lo que evita que la portada
    // se quede vacia por no haber tocado todavia una casilla nueva.
    //
    // Se piden mas de los que caben: para repartir por tecnica hay que poder
    // mirar mas alla de los primeros seis.
    const { data, error } = await supabase
      .from('productos')
      .select(SELECT_PRODUCTO)
      .eq('visible', true)
      .order('orden')
      .limit(60)

    if (error) throw error

    const todos = ((data ?? []) as unknown as FilaProducto[]).map((f) =>
      aProductoVista(f, idioma)
    )

    return repartirPorTecnica(todos, limite)
  } catch (error) {
    avisar('Error al leer productos destacados', error)
    return repartirPorTecnica(productosDemo(idioma), limite)
  }
}

export interface FiltrosCatalogo {
  categoria?: string
  /** La subcategoría: DTF, Sublimación, Bordado… */
  tecnica?: string
  busqueda?: string
  pagina?: number
  porPagina?: number
}

export interface ResultadoCatalogo {
  productos: ProductoVista[]
  total: number
  pagina: number
  paginas: number
}

/**
 * Los que tienen foto delante; los que no, al final.
 *
 * Un producto sin foto se pinta como un recuadro vacío, y en una rejilla de
 * ocho con dos huecos repartidos por el medio el catálogo parece a medio
 * cargar. Al fondo, los huecos quedan donde además son verdad: lo último que
 * se ha dado de alta y todavía no se ha fotografiado.
 *
 * ORDENA LA PÁGINA, NO EL CATÁLOGO ENTERO. Los productos llegan paginados de
 * la base, así que esto no puede subir a la primera página uno con foto que
 * esté en la tercera. Para eso haría falta una columna en la base que dijera
 * si tiene fotos, y no la hay. Con menos de 24 productos —que es una página—
 * da igual; con más, cada página sale ordenada por dentro, que ya es lo que
 * se ve de una vez.
 *
 * Es estable: entre dos con foto o entre dos sin ella, se respeta el orden que
 * traían del panel.
 */
function conFotoPrimero(lista: ProductoVista[]): ProductoVista[] {
  return [...lista].sort((a, b) => Number(Boolean(b.imagen)) - Number(Boolean(a.imagen)))
}

export async function obtenerCatalogo(
  filtros: FiltrosCatalogo = {},
  idioma: Idioma = IDIOMA_POR_DEFECTO
): Promise<ResultadoCatalogo> {
  const porPagina = filtros.porPagina ?? 24
  const pagina = Math.max(1, filtros.pagina ?? 1)

  const filtrarEnMemoria = (lista: ProductoVista[]) => {
    let salida = lista
    if (filtros.categoria) salida = salida.filter((p) => p.categoriaSlug === filtros.categoria)
    if (filtros.tecnica) {
      const pedida = filtros.tecnica
      salida = salida.filter((p) => mismaTecnica(p.tecnica, pedida))
    }
    if (filtros.busqueda) {
      // Lo mismo que mira la base: nombre, referencia, técnica y categoría.
      const q = filtros.busqueda
      salida = salida.filter(
        (p) =>
          seParecen(q, p.nombre) ||
          seParecen(q, p.sku) ||
          seParecen(q, p.tecnica) ||
          seParecen(q, p.categoria)
      )
    }
    const desde = (pagina - 1) * porPagina
    return {
      productos: conFotoPrimero(salida.slice(desde, desde + porPagina)),
      total: salida.length,
      pagina,
      paginas: Math.max(1, Math.ceil(salida.length / porPagina)),
    }
  }

  if (!hayBaseDeDatos()) return filtrarEnMemoria(productosDemo(idioma))

  try {
    const supabase = await crearClienteServidor()
    let consulta = supabase
      .from('productos')
      .select(SELECT_PRODUCTO, { count: 'exact' })
      .eq('visible', true)

    // ilike y no eq: la tecnica se escribe a mano en el panel y "DTF" tiene
    // que encontrar tambien "dtf".
    //
    // Y no una sola, sino todas sus formas: la web pide la técnica por el
    // nombre que acaba de enseñar —«Bordado» en español— y la columna puede
    // tener «Embroidery». Preguntando solo por lo pedido, el filtro devolvía
    // cero productos en toda la web española.
    //
    // Los nombres se vuelven patrón (%bordado%) en vez de ir literales: así no
    // hay que entrecomillar nada y un nombre con «&» o con tilde no rompe la
    // consulta. Es lo mismo que ya se hace con la búsqueda.
    if (filtros.tecnica) {
      const patrones = variantesDeTecnica(filtros.tecnica).map(comoPatronIlike).filter(Boolean)
      if (patrones.length > 0) {
        consulta = consulta.or(patrones.map((patron) => `tecnica.ilike.${patron}`).join(','))
      }
    }
    // LO QUE SE BUSCA, Y DÓNDE.
    //
    // Miraba el nombre en español y la referencia, y nada más. Dos agujeros:
    //
    //   · La web está en inglés. Un producto con su nombre inglés puesto en el
    //     panel se enseña en inglés y se buscaba en español: quien escribía lo
    //     que estaba leyendo en la pantalla no lo encontraba.
    //   · La técnica no se miraba. «Embroidery» está escrita en veinte sitios
    //     de la web y no encontraba ni una gorra bordada.
    //
    // La categoría se resuelve antes, en la página del catálogo, porque ahí ya
    // están cargadas y se puede filtrar por ella de verdad en vez de buscar su
    // nombre dentro del producto.
    if (filtros.busqueda) {
      // VARIOS PATRONES, NO UNO.
      //
      // Con uno solo, «hoodies» preguntaba literalmente por «%hoodies%» y no
      // encontraba un producto llamado «Hooded sweatshirt with logo». Ahora se
      // pregunta también por las variantes de lo escrito —el plural, la
      // palabra pegada, los sinónimos en los dos idiomas— y basta con que
      // cualquiera de ellas aparezca en cualquiera de las cuatro columnas.
      const patrones = patronesIlike(filtros.busqueda)
      if (patrones.length > 0) {
        consulta = consulta.or(
          patrones
            .flatMap((patron) => [
              `nombre_es.ilike.${patron}`,
              `nombre_en.ilike.${patron}`,
              `sku.ilike.${patron}`,
              `tecnica.ilike.${patron}`,
            ])
            .join(',')
        )
      }
    }
    if (filtros.categoria) {
      const { data: cat } = await supabase
        .from('categorias')
        .select('id')
        .eq('slug', filtros.categoria)
        .maybeSingle()
      // Categoría inexistente: catálogo vacío, no catálogo completo.
      consulta = consulta.eq('categoria_id', cat?.id ?? '00000000-0000-0000-0000-000000000000')
    }

    const desde = (pagina - 1) * porPagina
    const { data, error, count } = await consulta
      .order('orden')
      .range(desde, desde + porPagina - 1)

    if (error) throw error

    const total = count ?? 0
    return {
      productos: conFotoPrimero(
        (data as unknown as FilaProducto[]).map((f) => aProductoVista(f, idioma))
      ),
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / porPagina)),
    }
  } catch (error) {
    avisar('Error al leer el catálogo', error)
    return filtrarEnMemoria(productosDemo(idioma))
  }
}

/** Texto de la base que puede venir vacio o con espacios. */
function limpiar(valor: string | null | undefined): string | null {
  const texto = (valor ?? '').trim()
  return texto === '' ? null : texto
}

const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Un producto, buscado POR TRES CAMINOS.
 *
 * Antes era una sola comparacion exacta contra la columna slug, y de ahi salia
 * el fallo de "pulso un producto y no aparece nada": cualquier diferencia
 * —una mayuscula, un espacio de mas al pegar el nombre en el panel, un
 * producto al que nunca se le escribio la direccion— daba cero filas, y cero
 * filas acababa en la pantalla de error del navegador.
 *
 * Ahora se prueba:
 *   1. la direccion, sin distinguir mayusculas;
 *   2. el id, cuando lo que llega tiene forma de id —que es lo que enlaza la
 *      tarjeta de un producto sin direccion;
 *   3. el codigo (SKU), que es lo que escribe a mano quien conoce el catalogo.
 *
 * Devuelve null si no hay nada, y la ficha lo convierte en una pagina de
 * "producto no encontrado" con salida, no en un 404 pelado.
 */
export async function obtenerProducto(
  clave: string,
  idioma: Idioma = IDIOMA_POR_DEFECTO
): Promise<ProductoVista | null> {
  // Llega de la direccion, asi que puede venir codificada y con espacios.
  const buscada = decodeURIComponent(clave ?? '').trim()
  if (!buscada) return null

  const comparable = buscada.toLowerCase()
  const deDemo =
    productosDemo(idioma).find(
      (p) =>
        p.slug.toLowerCase() === comparable ||
        p.id.toLowerCase() === comparable ||
        p.sku.toLowerCase() === comparable
    ) ?? null

  if (!hayBaseDeDatos()) return deDemo

  // Los comodines de PostgREST, fuera: un producto llamado "50%" no puede
  // convertir la busqueda en "cualquier cosa".
  const sinComodines = buscada.replace(/[%*]/g, '')

  try {
    const supabase = await crearClienteServidor()

    const porColumna = async (columna: string, valor: string, exacto = false) => {
      let consulta = supabase.from('productos').select(SELECT_PRODUCTO).eq('visible', true)
      consulta = exacto ? consulta.eq(columna, valor) : consulta.ilike(columna, valor)
      // limit(1) y no maybeSingle(): dos filas que solo se diferencian en una
      // mayuscula harian fallar maybeSingle, y entre dos iguales vale la
      // primera.
      const { data, error } = await consulta.limit(1)
      if (error) throw error
      return data?.[0] ?? null
    }

    let fila = sinComodines ? await porColumna('slug', sinComodines) : null
    if (!fila && ES_UUID.test(buscada)) fila = await porColumna('id', buscada, true)
    if (!fila && sinComodines) fila = await porColumna('sku', sinComodines)

    if (!fila) return deDemo

    return aProductoVista(fila as unknown as FilaProducto, idioma)
  } catch (error) {
    avisar(`Error al leer el producto "${buscada}"`, error)
    return deDemo
  }
}

/** Para generateStaticParams y el mapa del sitio. */
export async function obtenerSlugsDeProductos(): Promise<string[]> {
  if (!hayBaseDeDatos()) return PRODUCTOS_DEMO.map((p) => p.slug)

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('productos')
      .select('slug')
      .eq('visible', true)
    if (error) throw error

    // Sin vacias ni repetidas: una direccion vacia generaria /catalogo/ —que
    // es el catalogo— y una repetida haria fallar el build.
    const limpias = (data ?? []).map((p) => (p.slug ?? '').trim()).filter(Boolean)
    return [...new Set(limpias)]
  } catch {
    return PRODUCTOS_DEMO.map((p) => p.slug)
  }
}

/**
 * LAS TÉCNICAS QUE TIENEN ALGÚN PRODUCTO PUBLICADO.
 *
 * Devuelve los nombres en minúsculas y sin espacios de sobra, que es como hay
 * que compararlos: la técnica se escribe a mano en la ficha de cada producto y
 * en la de cada categoría, y "Sublimation" y "sublimation " son la misma.
 *
 * PARA QUÉ. La sección de servicios de la portada remata cada técnica con un
 * botón de "ver todo lo que hacemos en X". Si no hay ni un producto con esa
 * técnica, ese botón lleva a un catálogo que contesta "no encontramos nada con
 * esos filtros": una puerta que no lleva a ninguna parte, puesta por la propia
 * web. Con esta lista, el botón solo sale donde hay algo detrás.
 *
 * Si la consulta falla se devuelve null, que no es lo mismo que una lista
 * vacía: vacía significa "no hay productos en ninguna técnica" y esconde todos
 * los botones. Null significa "no se pudo saber", y entonces se dejan todos
 * puestos, que es el comportamiento de siempre.
 */
export async function obtenerTecnicasConProductos(): Promise<Set<string> | null> {
  // EN LOS DOS IDIOMAS, CADA UNA.
  //
  // Esta lista se compara contra el nombre de la técnica tal y como se acaba
  // de enseñar en la pantalla, que está traducido. La columna, en cambio,
  // guarda el idioma en que se escribió: en la web española se preguntaba por
  // «bordado» contra una lista que decía «embroidery», ninguna coincidía, y la
  // portada española escondía el botón de TODOS los servicios.
  const conSusFormas = (nombres: (string | null | undefined)[]): Set<string> => {
    const formas = new Set<string>()
    for (const nombre of nombres) {
      for (const forma of variantesDeTecnica(nombre)) formas.add(forma.toLowerCase())
    }
    return formas
  }

  if (!hayBaseDeDatos()) return conSusFormas(PRODUCTOS_DEMO.map((p) => p.tecnica))

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('productos')
      .select('tecnica')
      .eq('visible', true)
    if (error) throw error

    return conSusFormas((data ?? []).map((fila) => fila.tecnica))
  } catch (error) {
    avisar('Error al leer las técnicas que tienen productos', error)
    return null
  }
}

// ---------------------------------------------------------------------------
// Preguntas frecuentes
// ---------------------------------------------------------------------------

/**
 * Las de relleno, traducidas al leerlas.
 *
 * Están escritas en inglés, así que devolverlas tal cual dejaba la web
 * española con la lista entera en inglés cuando no hay base de datos. Es el
 * mismo caso que los productos de relleno, y la misma solución.
 */
function faqDemo(idioma: Idioma): FaqVista[] {
  return FAQ_DEMO.map((f) => ({
    pregunta: arreglarIdioma(f.pregunta, idioma),
    respuesta: arreglarIdioma(f.respuesta, idioma),
  }))
}

export async function obtenerFaq(idioma: Idioma = IDIOMA_POR_DEFECTO): Promise<FaqVista[]> {
  if (!hayBaseDeDatos()) return faqDemo(idioma)

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('faq')
      .select('pregunta_es, respuesta_es, pregunta_en, respuesta_en')
      .eq('visible', true)
      .order('orden')

    if (error) throw error

    // Sin respaldo si la lista viene vacía: es la tabla que el panel edita, y
    // borrar la última pregunta tiene que borrarla también de la web.
    return (data ?? []).map((f) => ({
      pregunta: enIdioma(f.pregunta_es, f.pregunta_en, idioma),
      respuesta: enIdioma(f.respuesta_es, f.respuesta_en, idioma),
    }))
  } catch (error) {
    avisar('Error al leer las preguntas frecuentes', error)
    return faqDemo(idioma)
  }
}

// ---------------------------------------------------------------------------
// Contenido editable
// ---------------------------------------------------------------------------

export type Contenido = Record<string, Record<string, string>>

/**
 * Devuelve los textos indexados por bloque y campo, con respaldo campo a campo:
 * si la base tiene el bloque pero le falta un campo, se usa el de demostración
 * en lugar de dejar un hueco en la página.
 *
 * Aquí el respaldo SÍ se mantiene aunque haya base conectada, al revés que en
 * las listas. La diferencia es qué pasa cuando falta el dato: una lista vacía
 * de preguntas frecuentes es una sección que no se dibuja, y se entiende; un
 * titular vacío es un hueco en mitad de la portada que parece un error del
 * sitio. Un texto que falta casi nunca es una decisión, es un campo que nadie
 * llegó a rellenar.
 */
export async function obtenerContenido(
  idioma: Idioma = IDIOMA_POR_DEFECTO
): Promise<Contenido> {
  if (!hayBaseDeDatos()) return CONTENIDO_DEMO

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('contenido_bloques')
      .select('clave, contenido_campos ( clave, valor_es, valor_en )')
      .order('orden')

    if (error) throw error
    if (!data?.length) return CONTENIDO_DEMO

    const salida: Contenido = {}
    for (const bloque of data) {
      const campos: Record<string, string> = { ...(CONTENIDO_DEMO[bloque.clave] ?? {}) }
      const lista = bloque.contenido_campos as unknown as
        | { clave: string; valor_es: string | null; valor_en: string | null }[]
        | null
      for (const campo of lista ?? []) {
        const valor = enIdioma(campo.valor_es, campo.valor_en, idioma)
        if (valor) campos[campo.clave] = valor
      }
      salida[bloque.clave] = campos
    }

    // Bloques que aún no existan en la base siguen saliendo de la demo.
    return { ...CONTENIDO_DEMO, ...salida }
  } catch (error) {
    avisar('Error al leer el contenido del sitio', error)
    return CONTENIDO_DEMO
  }
}

// ---------------------------------------------------------------------------
// Imágenes editables
// ---------------------------------------------------------------------------

export interface MediaVista {
  url: string
  alt: string
  esVideo: boolean
}

/** Indexado por clave de bloque y luego por clave de hueco: media.portada['hero-1']. */
export type Media = Record<string, Record<string, MediaVista>>

/**
 * Las imágenes que el panel puede reemplazar.
 *
 * Existe porque hasta ahora no la usaba nadie: la tabla `contenido_media`
 * estaba en el esquema, el panel la leía y la enseñaba, pero el sitio público
 * nunca la consultaba. Lo que se subiera ahí no llegaba a ninguna parte, y las
 * doce imágenes de la portada seguían siendo rutas fijas dentro del .tsx.
 *
 * Cada hueco se identifica por `clave` y no por su posición, para que
 * reordenar o borrar una imagen no cambie cuál se muestra en otro sitio.
 */
export async function obtenerMedia(): Promise<Media> {
  if (!hayBaseDeDatos()) return {}

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('contenido_bloques')
      .select('clave, contenido_media ( clave, url, tipo, alt )')

    if (error) throw error

    const salida: Media = {}
    for (const bloque of data ?? []) {
      const huecos: Record<string, MediaVista> = {}
      const lista = bloque.contenido_media as unknown as
        | { clave: string | null; url: string; tipo: string; alt: string | null }[]
        | null

      for (const m of lista ?? []) {
        // Las filas sin clave son del esquema anterior: no hay forma de saber a
        // qué hueco corresponden, así que se ignoran en vez de adivinar.
        if (!m.clave) continue
        const url = rutaImagen(m.url)
        if (!url) continue
        huecos[m.clave] = { url, alt: m.alt ?? '', esVideo: m.tipo === 'video' }
      }

      salida[bloque.clave] = huecos
    }

    return salida
  } catch (error) {
    // Sin respaldo: cada punto de uso ya trae su imagen por defecto, así que la
    // portada se ve igual que siempre aunque esta consulta falle.
    avisar('Error al leer las imágenes del sitio', error)
    return {}
  }
}

// ---------------------------------------------------------------------------
// Ajustes públicos
// ---------------------------------------------------------------------------

export interface Contacto {
  email: string
  telefono: string
  whatsapp: string
  ciudad: string
  horario: string
}

/**
 * Los datos de contacto, con los de por defecto rellenando lo que falte.
 *
 * CAMPO A CAMPO, no con { ...defecto, ...base }. La propagacion no distingue
 * "no hay valor" de "valor vacio": un campo en blanco guardado desde el panel
 * pisaba el de por defecto y dejaba el hueco vacio en la web. El sintoma era
 * un boton de WhatsApp que apuntaba a wa.me/ sin numero -- un enlace que abre
 * WhatsApp y no lleva a ninguna conversacion.
 *
 * Con esto, vaciar un campo en el panel devuelve el valor de por defecto en
 * lugar de dejar la web sin telefono.
 */
function fusionarContacto(base: Partial<Contacto>): Contacto {
  const salida = { ...AJUSTES_DEMO.contacto }

  for (const clave of Object.keys(salida) as (keyof Contacto)[]) {
    const valor = base[clave]
    if (typeof valor === 'string' && valor.trim()) salida[clave] = valor.trim()
  }

  return salida
}

export async function obtenerContacto(): Promise<Contacto> {
  if (!hayBaseDeDatos()) return AJUSTES_DEMO.contacto

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('ajustes')
      .select('valor')
      .eq('clave', 'contacto')
      .maybeSingle()

    if (error) throw error
    if (!data?.valor) return AJUSTES_DEMO.contacto

    return fusionarContacto(data.valor as Partial<Contacto>)
  } catch (error) {
    avisar('Error al leer los datos de contacto', error)
    return AJUSTES_DEMO.contacto
  }
}

/** Número de WhatsApp en el formato que espera wa.me (solo dígitos). */
/**
 * El enlace para escribir por WhatsApp.
 *
 * LOS ENLACES A wa.me NO DEBEN LLEVAR target="_blank". Dentro del navegador de
 * Instagram o Facebook, una pestaña nueva no sabe resolver el esquema de
 * WhatsApp: se abre en blanco y no pasa nada, que es exactamente el sintoma de
 * "no me abre el enlace en el movil". Sin target, la navegacion ocurre en la
 * misma pestaña y el sistema operativo intercepta wa.me y abre la aplicacion.
 *
 * Solo deja los digitos, asi que funciona con el numero de cualquier pais.
 */
export function enlaceWhatsapp(numero: string, mensaje?: string): string {
  const digitos = numero.replace(/\D/g, '')
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''
  return `https://wa.me/${digitos}${texto}`
}
