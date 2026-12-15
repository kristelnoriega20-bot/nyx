'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import * as TRADUCCION from '@/lib/traduccion-inicial'
import { crearClienteServidor } from '@/lib/supabase/server'
import { slug as aSlug } from '@/lib/formato'
import type { EstadoPedido, TipoProducto } from '@/lib/database.types'

/**
 * Mutaciones del panel.
 *
 * Ninguna comprueba permisos por su cuenta: todas escriben con la sesión del
 * usuario, así que la política RLS "el staff gestiona" es la que decide. Si
 * alguien llegara aquí sin ser staff, la escritura falla en la base de datos y
 * no en una comprobación de este archivo que se pueda olvidar.
 *
 * Todas terminan redirigiendo con ?aviso= o ?error= en vez de devolver un
 * valor. Los <form> del panel son formularios normales, sin JavaScript: así el
 * panel sigue funcionando aunque el JS no cargue, y el mensaje se ve igual.
 *
 * Tras cada cambio se revalida el panel y también el sitio público, porque
 * catálogo, contenido y FAQ se sirven con revalidate de 5 minutos y de otro
 * modo el cambio tardaría en verse.
 */

const ESTADOS: EstadoPedido[] = [
  'nuevo',
  'en_revision',
  'en_produccion',
  'entregado',
  'cancelado',
]


function texto(datos: FormData, campo: string): string {
  const valor = datos.get(campo)
  return typeof valor === 'string' ? valor.trim() : ''
}

function numero(datos: FormData, campo: string): number | null {
  const crudo = texto(datos, campo)
  if (!crudo) return null
  const valor = Number(crudo.replace(',', '.'))
  return Number.isFinite(valor) ? valor : null
}

function entero(datos: FormData, campo: string): number | null {
  const valor = numero(datos, campo)
  return valor === null ? null : Math.trunc(valor)
}

/**
 * Añade un parámetro a una ruta respetando el `#ancla` del final.
 *
 * El ancla tiene que quedar siempre al final: `/panel/x?a=1#b` funciona y
 * `/panel/x#b?a=1` no, porque todo lo que va después del `#` es fragmento y el
 * servidor no lo recibe. Pegar el parámetro al final a pelo convertía el aviso
 * en parte del ancla, y ni se veía el mensaje ni se saltaba al sitio.
 *
 * Importa porque varias pantallas vuelven a donde estabas con un ancla: subir
 * una foto y aparecer arriba de la página, con la categoría cerrada, obliga a
 * rehacer tres clics por cada imagen.
 */
function conParametro(ruta: string, clave: string, valor: string): string {
  const corte = ruta.indexOf('#')
  const base = corte === -1 ? ruta : ruta.slice(0, corte)
  const ancla = corte === -1 ? '' : ruta.slice(corte)
  const separador = base.includes('?') ? '&' : '?'

  return `${base}${separador}${clave}=${encodeURIComponent(valor)}${ancla}`
}

function conAviso(ruta: string, aviso: string): string {
  return conParametro(ruta, 'aviso', aviso)
}

/**
 * El mensaje de un fallo, en legible.
 *
 * NO BASTA CON `instanceof Error`. Lo que devuelve Supabase cuando la base
 * rechaza algo no es un Error: es un objeto suelto con `message`, `code`,
 * `details` y `hint`. Así que todo lo que fallaba en la base salía en el panel
 * como «No se pudo guardar: Unknown error», que no dice absolutamente nada —ni
 * a quien lo ve ni a quien tiene que arreglarlo— y obliga a adivinar.
 *
 * El código (`42P10`, `23505`, `PGRST…`) se añade al final porque es lo que
 * identifica el fallo sin ambigüedad cuando hay que buscarlo.
 */
function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message

  if (error && typeof error === 'object') {
    const e = error as { message?: unknown; code?: unknown; hint?: unknown; details?: unknown }
    const partes = [e.message, e.details, e.hint].filter(
      (p): p is string => typeof p === 'string' && p.trim() !== ''
    )
    if (partes.length > 0) {
      const codigo = typeof e.code === 'string' && e.code ? ` (${e.code})` : ''
      return `${partes.join(' · ')}${codigo}`
    }
  }

  if (typeof error === 'string' && error.trim()) return error

  return 'Unknown error'
}

function conError(ruta: string, error: unknown, contexto: string): string {
  console.error(`[nyx] ${contexto}`, error)
  return conParametro(ruta, 'error', mensajeDeError(error))
}

/**
 * Tira la copia guardada del sitio publico para que el cambio se vea.
 *
 * Va contra el LAYOUT de [idioma], no contra cada pagina. Dos razones:
 *
 * 1. Un cambio casi nunca afecta a una sola pagina. Cambiar el nombre de una
 *    categoria toca la portada, el catalogo, el filtro lateral, el pie y la
 *    ficha de cada producto de esa categoria. Enumerarlas es como se olvida
 *    una.
 * 2. Hay dos idiomas, y cada uno tiene su propia copia. Pasando el patron de
 *    la ruta dinamica se refrescan los dos de una vez.
 *
 * Antes aqui decia revalidatePath('/'), '/catalogo', '/cotizar'. Dejo de
 * funcionar el dia que el sitio se movio a /[idioma]/...: esas rutas ya no
 * existen, asi que no coincidian con nada y el panel guardaba sin que la web
 * cambiara. Y no da ningun error -- revalidatePath no se queja de una ruta
 * que no existe.
 */
function refrescarPublico() {
  revalidatePath('/[idioma]', 'layout')
}

/**
 * El camino de una dirección, sin ?parámetros ni #ancla.
 *
 * revalidatePath necesita una RUTA. Pasarle
 * '/panel/categorias?abierta=x#sub-y' no coincide con ninguna y no invalida
 * nada — y no se queja, que es lo que hace que se note tarde: el panel guarda
 * y la pantalla sigue enseñando lo de antes.
 *
 * Hace falta desde que las acciones vuelven a donde estabas, porque `base`
 * dejó de ser una ruta pelada y pasó a ser una dirección completa.
 */
function soloRuta(url: string): string {
  return url.split(/[?#]/)[0]
}

/** Solo rutas internas del panel: un destino externo sería un redirect abierto. */
function volverA(datos: FormData, porDefecto: string): string {
  const destino = texto(datos, 'volver')
  return destino.startsWith('/panel') ? destino : porDefecto
}

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------

export async function cambiarEstadoPedido(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/pedidos')
  const id = texto(datos, 'id')
  const estado = texto(datos, 'estado') as EstadoPedido

  if (!id || !ESTADOS.includes(estado)) {
    redirect(conError(base, new Error('Not a valid status.'), 'estado de pedido inválido'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    // El historial en pedido_eventos lo escribe un trigger, no hace falta aquí.
    const { error } = await supabase.from('pedidos').update({ estado }).eq('id', id)
    if (error) throw error

    revalidatePath('/panel/pedidos')
    destino = conAviso(base, 'Status updated')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar el estado del pedido')
  }

  redirect(destino)
}

export async function guardarNotasPedido(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/pedidos')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The order is missing.'), 'pedido sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase
      .from('pedidos')
      .update({
        observaciones: texto(datos, 'observaciones') || null,
        precio_referencia: numero(datos, 'precio_referencia'),
      })
      .eq('id', id)

    if (error) throw error

    revalidatePath('/panel/pedidos')
    destino = conAviso(base, 'Order saved')
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar las notas del pedido')
  }

  redirect(destino)
}

/**
 * Borra un pedido para siempre.
 *
 * CANCELAR SUELE SER MEJOR, y la pantalla lo dice: un pedido cancelado se
 * queda en la bandeja con su historial, y de ahi se puede aprender que se
 * pidio y por que no salio. Esto es para lo otro: la prueba que se hizo uno
 * mismo, el formulario de spam, el duplicado.
 *
 * Se lleva por delante, en cascada desde la base, las lineas del pedido, sus
 * archivos y su historial de estados.
 *
 * EL DISEÑO DEL ESTUDIO NO SE BORRA. disenos.pedido_id es ON DELETE SET NULL
 * a proposito: el diseño es del cliente, vive bajo su propio token y el
 * enlace que tenga guardado tiene que seguir abriendo. Lo unico que pierde es
 * la referencia a un pedido que ya no existe.
 *
 * LOS ARCHIVOS SE BORRAN DEL BUCKET A MANO. Postgres no sabe nada de Storage,
 * asi que al borrar la fila el archivo se quedaria ahi para siempre: ocupando
 * sitio y, peor, guardando el logotipo de un cliente que pidio que se borrara
 * su pedido.
 */
export async function eliminarPedido(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/pedidos')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The order is missing.'), 'pedido sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Primero las rutas, que despues de borrar la fila ya no se pueden leer.
    const { data: archivos, error: errorArchivos } = await supabase
      .from('pedido_archivos')
      .select('ruta_storage')
      .eq('pedido_id', id)

    if (errorArchivos) throw errorArchivos

    const rutas = (archivos ?? []).map((a) => a.ruta_storage).filter(Boolean)

    if (rutas.length > 0) {
      const { error: errorBorrado } = await supabase.storage.from('pedidos').remove(rutas)

      // Que falle el borrado de un archivo no impide borrar el pedido: queda
      // un archivo huerfano, que es molesto, pero dejar el pedido a medias
      // -- con sus archivos fuera y su fila dentro -- seria peor.
      if (errorBorrado) {
        console.error('[nyx] no se pudieron borrar los archivos del pedido', errorBorrado)
      }
    }

    const { error } = await supabase.from('pedidos').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    destino = conAviso('/panel/pedidos', 'Order deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar el pedido')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------

export async function alternarVisibilidad(datos: FormData): Promise<void> {
  const id = texto(datos, 'id')
  const visible = texto(datos, 'visible') === 'true'

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('productos').update({ visible }).eq('id', id)
    if (error) throw error

    revalidatePath('/panel/catalogo')
    refrescarPublico()
    destino = conAviso('/panel/catalogo', visible ? 'Product visible' : 'Product hidden')
  } catch (error) {
    destino = conError('/panel/catalogo', error, 'no se pudo cambiar la visibilidad')
  }

  redirect(destino)
}

/**
 * Pone o quita un producto de los destacados de la portada.
 *
 * Mientras no haya ninguno marcado, la portada reparte sola uno por tecnica
 * para que se vea todo lo que NYX sabe hacer. En cuanto se marca el primero,
 * manda la eleccion a mano y el reparto deja de usarse: media portada elegida
 * y media automatica seria imposible de entender desde el panel.
 */
export async function alternarDestacado(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')
  const id = texto(datos, 'id')
  const destacado = texto(datos, 'destacado') === 'true'

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('productos').update({ destacado }).eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, destacado ? 'Added to featured' : 'Removed from featured')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar el destacado')
  }

  redirect(destino)
}

/**
 * Cambia lo que se VE de un producto: nombre, descripcion, categoria y
 * tecnica. Nada mas.
 *
 * Existe aparte de guardarProducto porque ese escribe TODOS los campos de la
 * ficha de una vez, asi que este formulario corto le llegaria sin precio y sin
 * stock y los dejaria en null: se perderia media ficha por cambiar un titulo.
 *
 * La categoria y la tecnica estan aqui porque son lo que se PINTA en la
 * tarjeta del producto, en la portada y en el catalogo. Un producto con la
 * categoria equivocada enseña esa etiqueta a todo el que entre, y hasta ahora
 * solo se podia corregir desde Catalogo, que esta fuera del menu.
 *
 * Las dos admiten vacio a proposito: es la forma de que una etiqueta que no
 * cuadra desaparezca de la tarjeta sin tener que inventarse una categoria.
 */
export async function guardarTextoProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')
  const id = texto(datos, 'id')
  const nombre = texto(datos, 'nombre')

  if (!id) redirect(conError(base, new Error('The product is missing.'), 'producto sin id'))

  if (!nombre) {
    redirect(conError(base, new Error('The name is required.'), 'producto sin nombre'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('productos')
      .update({
        nombre_en: nombre,
        // EL ESPAÑOL PUEDE IR VACÍO Y EL INGLÉS NO. Es la regla en todo el
        // panel: el inglés es el idioma principal del sitio y el que se
        // enseña cuando falta el otro, así que es el que no puede faltar.
        // Y como la columna del español no admite vacío en la base, lo que
        // se guarda ahí es el inglés: la web acaba enseñando lo mismo que
        // enseñaría por el camino del respaldo.
        nombre_es: texto(datos, 'nombre_es') || nombre,
        descripcion_en: texto(datos, 'descripcion') || null,
        descripcion_es: texto(datos, 'descripcion_es') || null,
        categoria_id: texto(datos, 'categoria_id') || null,
        tecnica: texto(datos, 'tecnica') || null,
      })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Product updated')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el producto')
  }

  redirect(destino)
}

export async function guardarProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')
  const id = texto(datos, 'id')
  const nombre = texto(datos, 'nombre')
  if (!nombre) {
    redirect(conError(base, new Error('The name is required.'), 'producto sin nombre'))
  }

  // PRECIO, STOCK Y "BAJO PEDIDO" NO SE ESCRIBEN.
  //
  // La web no ensena ninguno de los tres: NYX cotiza cada pedido por cantidad,
  // material y acabado. El panel dejo de preguntarlos, y por eso tampoco se
  // guardan: si siguieran en esta lista, cada vez que se guardara un producto
  // se escribiria null encima de lo que hubiera, y lo que ya esta anotado en la
  // base se perderia sin que nadie lo pidiera.
  //
  // Las columnas se quedan como estan. Quitarlas seria una migracion que no se
  // puede deshacer, y esto si.
  const campos = {
    nombre_en: nombre,
    nombre_es: texto(datos, 'nombre_es') || nombre,
    categoria_id: texto(datos, 'categoria_id') || null,
    // Ya no se pregunta: NYX trabaja por encargo y todo es personalizable.
    tipo: 'personalizable' as const,
    descripcion_en: texto(datos, 'descripcion') || null,
    descripcion_es: texto(datos, 'descripcion_es') || null,
    tecnica: texto(datos, 'tecnica') || null,
    // De supabase/ficha-producto.sql. Si no se ha ejecutado, estas dos
    // columnas no existen y Supabase rechaza el guardado entero; por eso se
    // reintenta sin ellas mas abajo en vez de perder lo demas.
    materiales: texto(datos, 'materiales') || null,
    personalizacion: texto(datos, 'personalizacion') || null,
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Guardar, y si falla PORQUE FALTAN LAS COLUMNAS NUEVAS, guardar lo demas.
    //
    // materiales y personalizacion las anade supabase/ficha-producto.sql. Entre
    // el despliegue de este codigo y el momento en que alguien ejecuta ese
    // archivo, Supabase rechaza el guardado entero con "column does not
    // exist". Sin este reintento, NYX se quedaria sin poder tocar un solo
    // producto por dos campos opcionales.
    const sinColumnasNuevas = (error: unknown) => {
      const mensaje = String((error as { message?: string })?.message ?? error)
      return /column .*(materiales|personalizacion)|does not exist/i.test(mensaje)
    }

    const { materiales, personalizacion, ...camposViejos } = campos

    const guardar = async (valores: Record<string, unknown>) => {
      if (id) {
        const { error } = await supabase.from('productos').update(valores).eq('id', id)
        if (error) throw error
      } else {
        const sku = texto(datos, 'sku') || `NYX-${Date.now().toString().slice(-6)}`
        const { error } = await supabase.from('productos').insert({
          ...valores,
          sku,
          slug: aSlug(nombre) || aSlug(sku),
          visible: true,
        })
        if (error) throw error
      }
    }

    try {
      await guardar(campos)
    } catch (error) {
      if (!sinColumnasNuevas(error)) throw error
      await guardar(camposViejos)
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, id ? 'Product updated' : 'Product created')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el producto')
  }

  redirect(destino)
}

export async function eliminarProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The product is missing.'), 'producto sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('productos').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Product deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar el producto')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Categorías
// ---------------------------------------------------------------------------

export async function guardarCategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')
  const id = texto(datos, 'id')
  const nombreEn = texto(datos, 'nombre_en')

  if (!nombreEn) {
    redirect(conError(base, new Error('The name is required.'), 'categoría sin nombre'))
  }

  const campos = {
    nombre_en: nombreEn,
    nombre_es: texto(datos, 'nombre_es') || nombreEn,
    descripcion_en: texto(datos, 'descripcion_en') || null,
    descripcion_es: texto(datos, 'descripcion_es') || null,
    imagen_portada: texto(datos, 'imagen') || null,
    orden: entero(datos, 'orden') ?? 0,
    visible: texto(datos, 'visible') !== 'false',
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    if (id) {
      const { error } = await supabase.from('categorias').update(campos).eq('id', id)
      if (error) throw error
      destino = conAviso(base, 'Category updated')
    } else {
      // Igual que las subcategorías: se pide el id de vuelta para caer dentro
      // de la que se acaba de crear, abierta y con la foto y las
      // subcategorías a la vista. Crear una categoría nunca es el final; lo
      // que sigue es llenarla.
      const { data, error } = await supabase
        .from('categorias')
        .insert({ ...campos, slug: aSlug(nombreEn) })
        .select('id')
        .single()

      if (error) throw error

      destino = conAviso(
        `/panel/categorias?abierta=${data.id}#cat-${data.id}`,
        'Category created. You can now upload its photo and its subcategories.'
      )
    }

    revalidatePath('/panel/categorias')
    refrescarPublico()
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la categoría')
  }

  redirect(destino)
}

export async function eliminarCategoria(datos: FormData): Promise<void> {
  const base = '/panel/categorias'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The category is missing.'), 'categoría sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    // Los productos no se borran: la FK los deja con categoria_id en null.
    const { error } = await supabase.from('categorias').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Category deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la categoría')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Subcategorías
//
// Con qué se hace lo de cada categoría: sublimación, DTF, bordado, láser. Van
// en su propia tabla y no como una lista con comas dentro de la categoría
// porque cada una lleva su foto y su descripción, y una lista separada por
// comas no puede tener una imagen por elemento.
// ---------------------------------------------------------------------------

export async function guardarSubcategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')
  const id = texto(datos, 'id')
  const categoriaId = texto(datos, 'categoria_id')
  const nombreEn = texto(datos, 'nombre_en')

  if (!nombreEn) {
    redirect(
      conError(base, new Error('The name is required.'), 'subcategoría sin nombre')
    )
  }

  if (!id && !categoriaId) {
    redirect(conError(base, new Error('The category is missing.'), 'subcategoría sin categoría'))
  }

  const campos = {
    nombre_en: nombreEn,
    nombre_es: texto(datos, 'nombre_es') || nombreEn,
    descripcion_en: texto(datos, 'descripcion_en') || null,
    descripcion_es: texto(datos, 'descripcion_es') || null,
    orden: entero(datos, 'orden') ?? 0,
    visible: texto(datos, 'visible') !== 'false',
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    if (id) {
      const { error } = await supabase.from('subcategorias').update(campos).eq('id', id)
      if (error) throw error
      destino = conAviso(base, 'Subcategory updated')
    } else {
      // Se pide el id de vuelta para caer DENTRO de la que se acaba de crear,
      // abierta y con su bloque de fotos a la vista.
      //
      // Las fotos no se pueden subir mientras se crea: cada foto es una fila
      // que apunta a la subcategoría, y hasta que exista no hay a dónde
      // apuntar. Así que lo siguiente que se ve es justo el sitio donde
      // subirlas, que es lo más cerca que se puede estar de hacerlo a la vez.
      const { data, error } = await supabase
        .from('subcategorias')
        .insert({ ...campos, categoria_id: categoriaId })
        .select('id')
        .single()

      if (error) throw error

      destino = conAviso(
        `/panel/categorias?abierta=${categoriaId}&sub=${data.id}#sub-${data.id}`,
        'Subcategory created. You can now upload its photos.'
      )
    }

    revalidatePath('/panel/categorias')
    refrescarPublico()
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la subcategoría')
  }

  redirect(destino)
}

/**
 * Borra una subcategoría.
 *
 * Los productos que tuvieran esa técnica NO se tocan: siguen con su texto en
 * productos.tecnica, solo que ya no hay un filtro que los agrupe. Es preferible
 * a vaciarles el campo, porque borrar una subcategoría por error no debería
 * hacer olvidar de qué está hecho cada producto.
 */
export async function eliminarSubcategoria(datos: FormData): Promise<void> {
  // Al borrarla ya no hay subcategoria a la que volver, pero si categoria: el
  // formulario manda un destino sin el &sub=.
  const base = volverA(datos, '/panel/categorias')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The subcategory is missing.'), 'subcategoría sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('subcategorias').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Subcategory deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la subcategoría')
  }

  redirect(destino)
}

/**
 * Añade una foto a una subcategoría.
 *
 * Son varias y no una porque una técnica se enseña con ejemplos: de la
 * sublimación en tazas hay media docena que merece la pena ver. La primera que
 * se sube es la portada, porque una subcategoría con fotos pero ninguna
 * marcada saldría igualmente sin imagen en la web.
 */
export async function anadirFotoSubcategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const subcategoriaId = texto(datos, 'subcategoria_id')
  const url = texto(datos, 'url')

  if (!subcategoriaId || !url) redirect(conAviso(base, 'No image came through'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { data: existentes, error: errorLectura } = await supabase
      .from('subcategoria_fotos')
      .select('orden')
      .eq('subcategoria_id', subcategoriaId)

    if (errorLectura) throw errorLectura

    const cuantas = existentes?.length ?? 0
    const siguiente = cuantas === 0 ? 1 : Math.max(...existentes.map((f) => f.orden)) + 1

    const { error } = await supabase.from('subcategoria_fotos').insert({
      subcategoria_id: subcategoriaId,
      url,
      orden: siguiente,
      es_portada: cuantas === 0,
    })

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Photo added')
  } catch (error) {
    destino = conError(base, error, 'no se pudo añadir la foto de la subcategoría')
  }

  redirect(destino)
}

/** Marca cuál de las fotos sale en la tarjeta de la categoría. */
export async function marcarPortadaSubcategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const subcategoriaId = texto(datos, 'subcategoria_id')
  const fotoId = texto(datos, 'foto_id')

  if (!subcategoriaId || !fotoId) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Primero se apagan TODAS y después se enciende la elegida. Al revés, el
    // índice único rechazaría el update por tener dos portadas a la vez.
    const { error: errorApagar } = await supabase
      .from('subcategoria_fotos')
      .update({ es_portada: false })
      .eq('subcategoria_id', subcategoriaId)

    if (errorApagar) throw errorApagar

    const { error } = await supabase
      .from('subcategoria_fotos')
      .update({ es_portada: true })
      .eq('id', fotoId)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Cover changed')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar la portada de la subcategoría')
  }

  redirect(destino)
}

/** Quita una foto. Si era la portada, asciende la siguiente. */
export async function eliminarFotoSubcategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const subcategoriaId = texto(datos, 'subcategoria_id')
  const fotoId = texto(datos, 'foto_id')

  if (!subcategoriaId || !fotoId) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase.from('subcategoria_fotos').delete().eq('id', fotoId)
    if (error) throw error

    // Borrar la portada dejaría la subcategoría con fotos pero sin ninguna
    // principal, y la tarjeta de la web saldría vacía.
    const { data: quedan, error: errorLectura } = await supabase
      .from('subcategoria_fotos')
      .select('id, es_portada, orden')
      .eq('subcategoria_id', subcategoriaId)
      .order('orden')

    if (errorLectura) throw errorLectura

    if (quedan?.length && !quedan.some((f) => f.es_portada)) {
      const { error: errorAscenso } = await supabase
        .from('subcategoria_fotos')
        .update({ es_portada: true })
        .eq('id', quedan[0].id)

      if (errorAscenso) throw errorAscenso
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Photo deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la foto de la subcategoría')
  }

  redirect(destino)
}

/**
 * Pasa fotos de una subcategoría a otra de la misma categoría.
 *
 * Hace falta porque una foto se sube a la técnica equivocada —o deja de serlo
 * cuando el trabajo se rehace de otra manera— y hasta ahora la única salida
 * era volver a subirla en la buena y borrarla de la mala. Quien ya no tiene el
 * archivo original no podía, y la galería quedaba mintiendo sobre con qué
 * está hecho cada trabajo.
 *
 * Varias de una vez porque el caso real nunca es una: seis fotos de cajas de
 * regalo metidas entre las de impresión DTF se mueven juntas.
 */
export async function moverFotosSubcategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const origenId = texto(datos, 'subcategoria_id')
  const destinoId = texto(datos, 'destino_id')
  const fotos = datos.getAll('foto_id').map(String).filter(Boolean)

  if (!origenId || !destinoId) redirect(conAviso(base, 'Pick the group to move them to'))
  if (fotos.length === 0) redirect(conAviso(base, 'Tick the photos you want to move first'))
  if (origenId === destinoId) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Las dos subcategorías tienen que ser de la misma categoría. Moverla a
    // otra la sacaría de la página donde se la ve, sin avisar.
    const { data: grupos, error: errorGrupos } = await supabase
      .from('subcategorias')
      .select('id, categoria_id')
      .in('id', [origenId, destinoId])

    if (errorGrupos) throw errorGrupos

    const origen = grupos?.find((g) => g.id === origenId)
    const llegada = grupos?.find((g) => g.id === destinoId)
    if (!origen || !llegada || origen.categoria_id !== llegada.categoria_id) {
      throw new Error('las dos subcategorías tienen que ser de la misma categoría')
    }

    const { data: enDestino, error: errorDestino } = await supabase
      .from('subcategoria_fotos')
      .select('orden')
      .eq('subcategoria_id', destinoId)

    if (errorDestino) throw errorDestino

    // Van al final de la de llegada, en el orden en que estaban.
    const vacia = (enDestino?.length ?? 0) === 0
    let siguiente = vacia ? 1 : Math.max(...enDestino!.map((f) => f.orden)) + 1

    for (const fotoId of fotos) {
      const { error } = await supabase
        .from('subcategoria_fotos')
        .update({
          subcategoria_id: destinoId,
          orden: siguiente,
          // Solo la primera, y solo si la de llegada no tenía ninguna: dos
          // portadas a la vez las rechaza el índice único.
          es_portada: vacia && siguiente === 1,
        })
        .eq('id', fotoId)

      if (error) throw error
      siguiente++
    }

    // Si se llevaron la portada, la de origen se queda con fotos y sin
    // ninguna principal, y su tarjeta en la web saldría vacía.
    const { data: quedan, error: errorQuedan } = await supabase
      .from('subcategoria_fotos')
      .select('id, es_portada')
      .eq('subcategoria_id', origenId)
      .order('orden')

    if (errorQuedan) throw errorQuedan

    if (quedan?.length && !quedan.some((f) => f.es_portada)) {
      const { error: errorAscenso } = await supabase
        .from('subcategoria_fotos')
        .update({ es_portada: true })
        .eq('id', quedan[0].id)

      if (errorAscenso) throw errorAscenso
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(
      base,
      fotos.length === 1 ? 'Photo moved' : `${fotos.length} photos moved`
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudieron mover las fotos')
  }

  redirect(destino)
}

/**
 * Escribe con qué está hecha cada foto de una subcategoría.
 *
 * POR QUÉ UNA FOTO TIENE TÉCNICA SI LA SECCIÓN YA SE LLAMA COMO UNA. Porque
 * dejó de ser verdad: bajo «Impresión DTF» de Regalos para empresas había
 * cajas armadas y piezas impresas en 3D, y la galería afirmaba que todo era
 * DTF. Separarlas en secciones distintas repartía el trabajo de un mismo
 * cliente en tres sitios, así que la sección sigue entera, cada foto dice lo
 * suyo y el título de la web las nombra todas.
 *
 * VACÍO ES LO NORMAL y quiere decir «la de la sección». Casi todas las fotos
 * son de la técnica que da nombre a su subcategoría, y obligar a repetirla en
 * cada una sería llenar la base de lo mismo —y dejar el rótulo puesto en las
 * nueve fotos de una sección que ya se titula así, que es ruido.
 *
 * Llegan todas de una vez: se repasan nueve fotos seguidas, no una.
 */
export async function guardarTecnicasFotos(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const subcategoriaId = texto(datos, 'subcategoria_id')
  if (!subcategoriaId) redirect(base)

  // Las casillas vienen como tecnica_<id de la foto>.
  const cambios = new Map<string, string | null>()
  for (const [clave, valor] of datos.entries()) {
    const coincidencia = /^tecnica_(.+)$/.exec(clave)
    if (!coincidencia) continue
    const limpio = String(valor).trim()
    cambios.set(coincidencia[1], limpio || null)
  }

  if (cambios.size === 0) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Solo las fotos de ESTA subcategoría: el id de la foto viaja en el
    // formulario y no se puede dar por bueno sin comprobarlo.
    const { data: suyas, error: errorLectura } = await supabase
      .from('subcategoria_fotos')
      .select('id, tecnica')
      .eq('subcategoria_id', subcategoriaId)

    if (errorLectura) throw errorLectura

    let tocadas = 0
    for (const foto of suyas ?? []) {
      if (!cambios.has(foto.id)) continue
      const nueva = cambios.get(foto.id) ?? null
      // Lo que no cambia no se escribe: así el aviso dice cuántas de verdad
      // se han tocado y no «9 fotos» cada vez que se pulsa guardar.
      if ((foto.tecnica ?? null) === nueva) continue

      const { error } = await supabase
        .from('subcategoria_fotos')
        .update({ tecnica: nueva })
        .eq('id', foto.id)

      if (error) throw error
      tocadas++
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(
      base,
      tocadas === 0
        ? 'Nothing changed'
        : tocadas === 1
          ? 'Technique saved on 1 photo'
          : `Technique saved on ${tocadas} photos`
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar las técnicas de las fotos')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Preguntas frecuentes
// ---------------------------------------------------------------------------

export async function guardarPregunta(datos: FormData): Promise<void> {
  const base = '/panel/preguntas'
  const id = texto(datos, 'id')
  const preguntaEn = texto(datos, 'pregunta_en')
  const respuestaEn = texto(datos, 'respuesta_en')

  if (!preguntaEn || !respuestaEn) {
    redirect(
      conError(
        base,
        new Error('The question and the answer are required.'),
        'faq incompleta'
      )
    )
  }

  const campos = {
    pregunta_en: preguntaEn,
    respuesta_en: respuestaEn,
    pregunta_es: texto(datos, 'pregunta_es') || preguntaEn,
    respuesta_es: texto(datos, 'respuesta_es') || respuestaEn,
    orden: entero(datos, 'orden') ?? 0,
    visible: texto(datos, 'visible') !== 'false',
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    if (id) {
      const { error } = await supabase.from('faq').update(campos).eq('id', id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('faq').insert(campos)
      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, id ? 'Question updated' : 'Pregunta añadida')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la pregunta')
  }

  redirect(destino)
}

export async function eliminarPregunta(datos: FormData): Promise<void> {
  const base = '/panel/preguntas'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The question is missing.'), 'faq sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('faq').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Question deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la pregunta')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Contenido del sitio
// ---------------------------------------------------------------------------

/**
 * EL BANNER DE TEMPORADA, TAL Y COMO NACE.
 *
 * Son los textos de la Navidad de 2026, que es lo que la web está enseñando
 * hoy escrito en código. Se copian a la base para que a partir de ahí se
 * puedan reescribir: en mayo el mismo banner dice otra cosa, lleva otras fotos
 * y apunta a otra categoría, y eso no puede pedir un programador.
 *
 * `activa` no es un texto que se escriba: lo pone y lo quita el botón de
 * encender y apagar, y el sitio solo mira si dice «no».
 *
 * `categoria` es el slug al que lleva el segundo botón. Se elige de una lista
 * en el panel, no se teclea.
 */
const CAMPOS_TEMPORADA = [
  { clave: 'activa', etiqueta: 'Shown on the site', es: 'si', en: 'si', orden: 1 },
  {
    clave: 'etiqueta',
    etiqueta: 'Small label',
    es: 'Regalos de Navidad para empresas',
    en: 'Corporate Christmas gifts',
    orden: 2,
  },
  {
    clave: 'titular',
    etiqueta: 'Headline · first line',
    es: 'Un regalo que tu equipo',
    en: 'Gifts your team',
    orden: 3,
  },
  {
    clave: 'titularEnfasis',
    etiqueta: 'Headline · second line, in gold italics',
    es: 'va a recordar',
    en: 'will keep all year',
    orden: 4,
  },
  {
    clave: 'boton',
    etiqueta: 'Second button',
    es: 'Ver regalos para empresas',
    en: 'See corporate gifts',
    orden: 5,
  },
  {
    clave: 'categoria',
    etiqueta: 'The second button goes to',
    es: 'libretas-y-kits',
    en: 'libretas-y-kits',
    orden: 6,
  },
  {
    clave: 'dato1',
    etiqueta: 'Phrase under the buttons · 1',
    es: 'Con el nombre de cada persona',
    en: 'Personalized with each name',
    orden: 7,
  },
  {
    clave: 'dato2',
    etiqueta: 'Phrase under the buttons · 2',
    es: 'Pedidos por volumen para toda la oficina',
    en: 'Bulk orders for the whole office',
    orden: 8,
  },
]

/**
 * Los tres huecos de foto del banner, y de dónde sale cada uno la primera vez.
 *
 * `vieja` es la clave que ese mismo hueco tenía dentro del bloque `portada`,
 * cuando el banner de Navidad vivía en código. Si NYX ya había subido ahí una
 * foto, se trae tal cual: preparar el banner no puede hacerle perder una foto
 * que ya tenía puesta.
 */
const MEDIA_TEMPORADA = [
  {
    clave: 'temporada-1',
    vieja: 'navidad-1',
    url: '/assets/navidad-caja.jpg',
    alt: 'NYX Christmas gift box with a personalized mug and bauble',
  },
  {
    clave: 'temporada-2',
    vieja: 'navidad-2',
    url: '/assets/navidad-empresas.jpg',
    alt: 'Corporate Christmas boxes with tumblers engraved with each employee name',
  },
  {
    clave: 'temporada-3',
    vieja: 'navidad-3',
    url: '/assets/mug-gift.jpeg',
    alt: 'Personalized mugs with each name, boxed and ready to hand out',
  },
]

/**
 * Pasa el banner de temporada del código a la base, para poder editarlo.
 *
 * Hasta ahora el segundo banner de la portada —el de Navidad— estaba escrito
 * en el código: sus fotos eran rutas fijas, sus textos también, y encenderlo o
 * apagarlo era cambiar una línea. En el panel se veían tres huecos de foto que
 * se podían rellenar pero no vaciar, porque al quitarlos volvía a salir la foto
 * del código.
 *
 * Esto crea el bloque de verdad: a partir de aquí el banner es contenido como
 * cualquier otro, con sus fotos quitables, sus textos en los dos idiomas y su
 * interruptor.
 *
 * SE PUEDE PULSAR DOS VECES SIN MIEDO. Ni los textos ni las fotos se
 * sobrescriben si ya están: lo que falta se crea y lo que hay se respeta.
 */
export async function prepararTemporada(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // 1. El bloque. Si ya está, se usa el que hay en vez de reescribirlo.
    const { data: existente, error: errorBuscar } = await supabase
      .from('contenido_bloques')
      .select('id')
      .eq('clave', 'temporada')
      .maybeSingle()

    if (errorBuscar) throw errorBuscar

    let bloqueId = existente?.id as string | undefined

    if (!bloqueId) {
      const { data: creado, error: errorCrear } = await supabase
        .from('contenido_bloques')
        .insert({
          clave: 'temporada',
          seccion: 'Portada',
          titulo: 'Banner de temporada',
          nota: 'La segunda portada: Navidad, Día de la Madre, Black Friday… Se enciende y se apaga desde aquí.',
          orden: 2,
          bloqueado: false,
        })
        .select('id')
        .single()

      if (errorCrear) throw errorCrear
      bloqueId = creado.id as string
    }

    // 2. Los textos. Se mira primero cuáles hay y SOLO SE INSERTA LO QUE
    //    FALTA, en lugar de un upsert: así volver a pulsar el botón no le
    //    pisa a NYX lo que ya haya escrito.
    const { data: campos, error: errorLeerCampos } = await supabase
      .from('contenido_campos')
      .select('clave')
      .eq('bloque_id', bloqueId)

    if (errorLeerCampos) throw errorLeerCampos

    const yaEstan = new Set((campos ?? []).map((c) => (c as { clave: string }).clave))
    const faltan = CAMPOS_TEMPORADA.filter((c) => !yaEstan.has(c.clave))

    if (faltan.length > 0) {
      const { error: errorCampos } = await supabase.from('contenido_campos').insert(
        faltan.map((c) => ({
          bloque_id: bloqueId,
          clave: c.clave,
          etiqueta: c.etiqueta,
          valor_es: c.es,
          valor_en: c.en,
          multilinea: false,
          orden: c.orden,
        }))
      )

      if (errorCampos) throw errorCampos
    }

    // 3. Las fotos que el banner tenía en el bloque `portada`, si las había.
    const { data: bloquePortada } = await supabase
      .from('contenido_bloques')
      .select('id')
      .eq('clave', 'portada')
      .maybeSingle()

    const viejas = new Map<string, { url: string; alt: string | null }>()

    if (bloquePortada?.id) {
      const { data: fotos } = await supabase
        .from('contenido_media')
        .select('clave, url, alt')
        .eq('bloque_id', bloquePortada.id)

      for (const foto of (fotos ?? []) as { clave: string | null; url: string; alt: string | null }[]) {
        if (foto.clave) viejas.set(foto.clave, { url: foto.url, alt: foto.alt })
      }
    }

    // Igual que con los textos: solo los huecos que no estén ya. Una foto que
    // NYX haya subido o quitado después manda sobre esto.
    const { data: nuevas, error: errorLeerMedia } = await supabase
      .from('contenido_media')
      .select('clave')
      .eq('bloque_id', bloqueId)

    if (errorLeerMedia) throw errorLeerMedia

    const huecosPuestos = new Set(
      (nuevas ?? []).map((m) => (m as { clave: string | null }).clave)
    )
    const huecosQueFaltan = MEDIA_TEMPORADA.filter((m) => !huecosPuestos.has(m.clave))

    if (huecosQueFaltan.length > 0) {
      const { error: errorMedia } = await supabase.from('contenido_media').insert(
        huecosQueFaltan.map((m) => ({
          bloque_id: bloqueId,
          clave: m.clave,
          // La foto que el banner ya tenía puesta en `portada` manda sobre la
          // del código. Y si estaba vaciada, se respeta vacía: era lo que se
          // había intentado hacer.
          url: viejas.get(m.vieja)?.url ?? m.url,
          tipo: 'imagen' as const,
          alt: viejas.get(m.vieja)?.alt || m.alt,
          orden: MEDIA_TEMPORADA.indexOf(m) + 1,
        }))
      )

      if (errorMedia) throw errorMedia
    }

    // 4. Los huecos viejos, fuera. Se borran AL FINAL y solo si todo lo de
    //    arriba salió bien: si se borraran antes y fallara algo, la foto que
    //    NYX tenía puesta se habría perdido por el camino.
    if (bloquePortada?.id) {
      await supabase
        .from('contenido_media')
        .delete()
        .eq('bloque_id', bloquePortada.id)
        .in(
          'clave',
          MEDIA_TEMPORADA.map((m) => m.vieja)
        )
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Seasonal banner ready to edit')
  } catch (error) {
    destino = conError(base, error, 'no se pudo preparar el banner de temporada')
  }

  redirect(destino)
}

export async function guardarBloque(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')

  // Los campos llegan como campo_<id>_en y campo_<id>_es: así un bloque
  // entero, en los dos idiomas, se guarda de una vez, que es como lo edita la
  // persona.
  //
  // `_ambos` escribe el mismo valor en las dos columnas. Es para lo que NO es
  // un texto que se traduzca —a qué categoría lleva un botón, si un banner se
  // ve o no—: ahí hay un solo valor, y guardarlo solo en inglés haría que la
  // web en español leyera el anterior.
  const cambios = new Map<string, { valor_en?: string | null; valor_es?: string | null }>()

  for (const [clave, valor] of datos.entries()) {
    const coincidencia = /^campo_(.+)_(en|es|ambos)$/.exec(clave)
    if (!coincidencia || typeof valor !== 'string') continue

    const [, id, idioma] = coincidencia
    const anterior = cambios.get(id) ?? {}
    const limpio = valor.trim() || null

    cambios.set(
      id,
      idioma === 'ambos'
        ? { ...anterior, valor_en: limpio, valor_es: limpio }
        : { ...anterior, [`valor_${idioma}`]: limpio }
    )
  }

  if (cambios.size === 0) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    for (const [id, campos] of cambios) {
      const { error } = await supabase.from('contenido_campos').update(campos).eq('id', id)
      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Content published')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el bloque de contenido')
  }

  redirect(destino)
}

/**
 * Reemplaza la imagen de un hueco del sitio.
 *
 * La URL ya viene subida al bucket por SubirImagen.tsx: aquí solo llega texto.
 *
 * Es un `upsert` por (bloque_id, clave) y no un `update` porque un hueco puede
 * no existir todavía: si alguien añade una sección nueva a la web, su imagen se
 * crea la primera vez que se sube una, sin tener que tocar la base a mano.
 */
export async function guardarMedia(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')

  const bloqueId = texto(datos, 'bloque_id')
  const clave = texto(datos, 'clave')
  const url = texto(datos, 'url')
  const tipo = texto(datos, 'tipo') === 'video' ? 'video' : 'imagen'
  const alt = texto(datos, 'alt')

  if (!bloqueId || !clave || !url) {
    redirect(conAviso(base, 'No image came through'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // BUSCAR Y LUEGO ACTUALIZAR O INSERTAR, Y NO UN UPSERT.
    //
    // Aquí había un `upsert` con `onConflict: 'bloque_id,clave'` y no
    // funcionaba NUNCA: el índice único de contenido_media es parcial —solo
    // vale `where clave is not null`, porque las filas viejas no tenían
    // clave— y Postgres no acepta apoyar un ON CONFLICT en un índice parcial
    // si no se repite su condición. Devolvía el error 42P10 y el panel lo
    // enseñaba como «Unknown error», así que subir una imagen del sitio
    // fallaba siempre sin decir por qué.
    const { data: filas, error: errorBuscar } = await supabase
      .from('contenido_media')
      .select('id')
      .eq('bloque_id', bloqueId)
      .eq('clave', clave)
      .limit(1)

    if (errorBuscar) throw errorBuscar

    const fila = filas?.[0]

    if (fila?.id) {
      const { error } = await supabase
        .from('contenido_media')
        .update({ url, tipo, alt: alt || null })
        .eq('id', fila.id)

      if (error) throw error
    } else {
      const { error } = await supabase
        .from('contenido_media')
        .insert({ bloque_id: bloqueId, clave, url, tipo, alt: alt || null })

      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Image updated')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la imagen del sitio')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Fotos de los productos
//
// Sin fotos, un producto sale en la web con el texto "foto pendiente", y la
// sección de entrega inmediata queda con huecos grises. Es lo primero que se
// nota al abrir el catálogo.
//
// `producto_fotos` tiene un índice único que solo permite UNA portada por
// producto. No es un detalle: cualquier escritura que deje dos marcadas falla
// entera, así que siempre hay que apagar la anterior antes de encender la
// nueva, nunca al revés.
// ---------------------------------------------------------------------------

/** Añade una foto. La primera de un producto se queda de portada sola. */
export async function anadirFotoProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')

  const productoId = texto(datos, 'producto_id')
  const url = texto(datos, 'url')

  if (!productoId || !url) redirect(conAviso(base, 'No image came through'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { data: existentes, error: errorLectura } = await supabase
      .from('producto_fotos')
      .select('orden')
      .eq('producto_id', productoId)

    if (errorLectura) throw errorLectura

    const cuantas = existentes?.length ?? 0
    const siguiente = cuantas === 0 ? 1 : Math.max(...existentes.map((f) => f.orden)) + 1

    const { error } = await supabase.from('producto_fotos').insert({
      producto_id: productoId,
      url,
      orden: siguiente,
      // Si es la primera, tiene que ser la portada: un producto con fotos pero
      // ninguna marcada saldría igualmente sin imagen en la web.
      es_portada: cuantas === 0,
    })

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Photo added')
  } catch (error) {
    destino = conError(base, error, 'no se pudo añadir la foto del producto')
  }

  redirect(destino)
}

/** Marca una foto como la principal. */
export async function marcarPortadaProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')

  const productoId = texto(datos, 'producto_id')
  const fotoId = texto(datos, 'foto_id')

  if (!productoId || !fotoId) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Primero se apagan TODAS y después se enciende la elegida. Al revés, el
    // índice único rechazaría el update por tener dos portadas a la vez.
    const { error: errorApagar } = await supabase
      .from('producto_fotos')
      .update({ es_portada: false })
      .eq('producto_id', productoId)

    if (errorApagar) throw errorApagar

    const { error } = await supabase
      .from('producto_fotos')
      .update({ es_portada: true })
      .eq('id', fotoId)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Cover changed')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar la portada del producto')
  }

  redirect(destino)
}

/** Quita una foto. Si era la portada, asciende la siguiente. */
export async function eliminarFotoProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')

  const productoId = texto(datos, 'producto_id')
  const fotoId = texto(datos, 'foto_id')

  if (!productoId || !fotoId) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase.from('producto_fotos').delete().eq('id', fotoId)
    if (error) throw error

    // Borrar la portada dejaría al producto con fotos pero sin ninguna
    // principal, y la web lo enseñaría como si no tuviera imagen.
    const { data: quedan, error: errorLectura } = await supabase
      .from('producto_fotos')
      .select('id, es_portada, orden')
      .eq('producto_id', productoId)
      .order('orden')

    if (errorLectura) throw errorLectura

    if (quedan?.length && !quedan.some((f) => f.es_portada)) {
      const { error: errorAscenso } = await supabase
        .from('producto_fotos')
        .update({ es_portada: true })
        .eq('id', quedan[0].id)

      if (errorAscenso) throw errorAscenso
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Photo deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la foto del producto')
  }

  redirect(destino)
}

/**
 * Quita una imagen del sitio y la deja vacía.
 *
 * El hueco NO se borra: la fila se queda con la url en blanco. Si se borrara,
 * el panel dejaría de enseñar ese hueco y no habría forma de volver a poner
 * una imagen ahí sin tocar la base de datos.
 *
 * La web enseña su imagen por defecto mientras esté vacío, que es lo mismo que
 * hace cuando el hueco no existe.
 */
export async function eliminarMedia(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')

  const bloqueId = texto(datos, 'bloque_id')
  const clave = texto(datos, 'clave')

  if (!bloqueId || !clave) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('contenido_media')
      .update({ url: '' })
      .eq('bloque_id', bloqueId)
      .eq('clave', clave)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Image removed')
  } catch (error) {
    destino = conError(base, error, 'no se pudo quitar la imagen del sitio')
  }

  redirect(destino)
}

/**
 * Quita la foto de una categoría.
 *
 * La categoría se queda sin foto y en la web aparece su hueco vacío. Se
 * distingue de eliminar la categoría entera, que es lo que hace el botón rojo
 * de abajo y además deja sus productos sin categoría.
 */
export async function quitarFotoCategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const id = texto(datos, 'id')
  if (!id) redirect(base)

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('categorias')
      .update({ imagen_portada: null })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Photo removed')
  } catch (error) {
    destino = conError(base, error, 'no se pudo quitar la foto de la categoría')
  }

  redirect(destino)
}

/**
 * Cambia la foto de portada de una categoría.
 *
 * Va aparte de `guardarCategoria` porque la subida ocurre en el navegador y
 * necesita su propio formulario, y un formulario no puede anidarse dentro de
 * otro. Quien edita solo ve dos botones distintos, que es lo razonable: cambiar
 * la foto y cambiar el nombre son dos gestos separados.
 */
export async function guardarFotoCategoria(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/categorias')

  const id = texto(datos, 'id')
  const url = texto(datos, 'url')

  if (!id || !url) redirect(conAviso(base, 'No image came through'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('categorias')
      .update({ imagen_portada: url })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Category photo updated')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la foto de la categoría')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Ajustes
// ---------------------------------------------------------------------------

export async function guardarContacto(datos: FormData): Promise<void> {
  const base = '/panel/ajustes'
  const valor = {
    email: texto(datos, 'email'),
    telefono: texto(datos, 'telefono'),
    whatsapp: texto(datos, 'whatsapp'),
    ciudad: texto(datos, 'ciudad'),
    horario: texto(datos, 'horario'),
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase
      .from('ajustes')
      .upsert({ clave: 'contacto', valor, publico: true }, { onConflict: 'clave' })

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Contact saved')
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar los datos de contacto')
  }

  redirect(destino)
}

export async function guardarNotificaciones(datos: FormData): Promise<void> {
  const base = '/panel/ajustes'
  const destinatarios = texto(datos, 'destinatarios')
    .split(/[,\n;]/)
    .map((d) => d.trim())
    .filter((d) => d.includes('@'))

  const valor = {
    destinatarios,
    avisar_pedido_nuevo: texto(datos, 'avisar_pedido_nuevo') === 'on',
    avisar_resumen_diario: texto(datos, 'avisar_resumen_diario') === 'on',
    avisar_stock_bajo: texto(datos, 'avisar_stock_bajo') === 'on',
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase
      .from('ajustes')
      // publico: false — esta lista de correos no debe salir en la web.
      .upsert({ clave: 'notificaciones', valor, publico: false }, { onConflict: 'clave' })

    if (error) throw error

    revalidatePath(soloRuta(base))
    destino = conAviso(base, 'Notifications saved')
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar las notificaciones')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Modelos 3D
//
// El archivo lo sube el navegador directo al bucket `modelos`, y ahi mismo lo
// analiza para medir mapeo, escala y centro. Aqui solo llega el resultado: son
// numeros, no el .glb, que puede pesar decenas de megas.
//
// Medir una vez al subir y guardarlo es a proposito. Hacerlo en cada carga del
// visor obliga a esperar a que la malla este lista y repite trabajo; y, sobre
// todo, asi el usuario sabe EN EL MOMENTO si su archivo sirve, en vez de
// descubrirlo cuando ve la prenda tenida de un color plano.
// ---------------------------------------------------------------------------

export async function guardarModelo3D(datos: FormData): Promise<void> {
  const base = '/panel/modelos'

  const nombre = texto(datos, 'nombre')
  const archivoUrl = texto(datos, 'archivo_url')
  const mapeo = texto(datos, 'mapeo')

  if (!nombre || !archivoUrl) {
    redirect(conError(base, new Error('The name or the file is missing.'), 'modelo incompleto'))
  }
  if (mapeo !== 'original' && mapeo !== 'proyeccion') {
    redirect(conError(base, new Error('Not a valid mapping.'), 'mapeo invalido'))
  }

  const escala = numero(datos, 'escala')
  if (!escala || escala <= 0) {
    redirect(conError(base, new Error('The measured scale is not valid.'), 'escala invalida'))
  }

  const excluidos = texto(datos, 'materiales_excluidos')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('modelos_3d').insert({
      nombre,
      slug: aSlug(nombre) || `modelo-${Date.now().toString().slice(-6)}`,
      archivo_url: archivoUrl,
      mapeo,
      escala,
      centro_x: numero(datos, 'centro_x') ?? 0,
      centro_y: numero(datos, 'centro_y') ?? 0,
      centro_z: numero(datos, 'centro_z') ?? 0,
      materiales_excluidos: excluidos,
      uv_proporcion_dentro: numero(datos, 'uv_proporcion'),
      uv_vertices: entero(datos, 'uv_vertices'),
      visible: true,
    })

    if (error) throw error

    revalidatePath(soloRuta(base))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(base, `Model "${nombre}" added`)
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el modelo 3D')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Mockups del estudio
//
// Un mockup es una foto de producto mas el recuadro donde se imprime. La foto
// sube del navegador al bucket igual que las de catalogo; aqui solo llega su
// URL y los cuatro numeros del recuadro.
// ---------------------------------------------------------------------------

const BASE_MOCKUPS = '/panel/mockups'

/**
 * El recuadro que viene del formulario, dejado dentro de la foto.
 *
 * Se repite la cuenta que ya hace normalizarZona en el cliente, y no por
 * desconfianza del editor visual: un FormData se puede mandar a mano, y la
 * tabla tiene un CHECK que rechazaria la fila con un error de Postgres en
 * crudo. Vale mas acotar aqui y guardar algo sensato.
 */
function zonaDe(datos: FormData, prefijo: string) {
  const leer = (campo: string, porDefecto: number) => {
    const valor = numero(datos, prefijo + campo)
    return valor === null ? porDefecto : valor
  }

  const acotar = (valor: number, min: number, max: number) =>
    Math.min(max, Math.max(min, valor))

  // Primero el tamano y luego la posicion, nunca al reves: acotando la
  // posicion primero, un recuadro que empieza en 90 y mide 40 se quedaria en
  // 90 y se saldria igual.
  const ancho = acotar(leer('ancho', 40), 4, 100)
  const alto = acotar(leer('alto', 40), 4, 100)

  return {
    ancho,
    alto,
    x: acotar(leer('x', 30), 0, 100 - ancho),
    y: acotar(leer('y', 28), 0, 100 - alto),
  }
}

export async function crearMockup(datos: FormData): Promise<void> {
  const nombre = texto(datos, 'nombre')
  const imagenUrl = texto(datos, 'imagen_url')

  if (!nombre || !imagenUrl) {
    redirect(
      conError(
        BASE_MOCKUPS,
        new Error('A name and a photo are both needed.'),
        'mockup sin nombre o sin foto'
      )
    )
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // EL SITIO EN LA LISTA SE CALCULA, no se deja en 0.
    //
    // Con todos a 0 el orden lo decidia Postgres, que no promete ninguno:
    // la lista del panel podia salir distinta cada vez y, peor, el estudio
    // abre con el PRIMERO, asi que a cada cliente le tocaba un producto al
    // azar. Asi cada uno entra detras del ultimo y el orden es el de
    // creacion, que al menos es el que NYX recuerda.
    const { data: ultimo } = await supabase
      .from('mockups')
      .select('orden')
      .order('orden', { ascending: false })
      .limit(1)
      .maybeSingle()

    const orden = (Number(ultimo?.orden) || 0) + 1

    const { error } = await supabase
      .from('mockups')
      .insert({ nombre, imagen_url: imagenUrl, orden })
    if (error) throw error

    revalidatePath(soloRuta(BASE_MOCKUPS))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(BASE_MOCKUPS, 'Mockup added. Now mark where it prints.')
  } catch (error) {
    destino = conError(BASE_MOCKUPS, error, 'no se pudo crear el mockup')
  }

  redirect(destino)
}

export async function guardarMockup(datos: FormData): Promise<void> {
  const id = texto(datos, 'id')
  if (!id) redirect(conError(BASE_MOCKUPS, new Error('The mockup is missing.'), 'mockup sin id'))

  const nombre = texto(datos, 'nombre')
  const frontal = zonaDe(datos, 'zona_')
  const trasera = zonaDe(datos, 'zona_trasera_')

  // Vacio quiere decir «sin reverso», y hay que guardarlo como null y no como
  // cadena vacia: el estudio decide si enseña las pestañas de cara mirando si
  // este campo es null, y una cadena vacia pasaria por una foto.
  const traseraUrl = texto(datos, 'imagen_trasera_url') || null

  // La foto de delante solo se toca si viene una nueva. Un campo vacio es
  // «no la cambies», nunca «borrala»: un mockup sin foto de frente no se
  // puede ensenar, y dejarlo asi lo sacaria del estudio sin avisar.
  const frontalUrl = texto(datos, 'imagen_url')

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase
      .from('mockups')
      .update({
        ...(nombre ? { nombre } : {}),
        ...(frontalUrl ? { imagen_url: frontalUrl } : {}),
        zona_x: frontal.x,
        zona_y: frontal.y,
        zona_ancho: frontal.ancho,
        zona_alto: frontal.alto,
        imagen_trasera_url: traseraUrl,
        zona_trasera_x: trasera.x,
        zona_trasera_y: trasera.y,
        zona_trasera_ancho: trasera.ancho,
        zona_trasera_alto: trasera.alto,
      })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(BASE_MOCKUPS))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(BASE_MOCKUPS, 'Mockup saved')
  } catch (error) {
    destino = conError(BASE_MOCKUPS, error, 'no se pudo guardar el mockup')
  }

  redirect(destino)
}

/**
 * Intercambia el sitio de dos mockups en la lista.
 *
 * Se INTERCAMBIAN los dos valores en vez de renumerar la lista entera: son dos
 * escrituras en vez de todas, y si la pantalla llevaba un rato abierta y la
 * lista cambio por detras, lo peor que pasa es que se muevan dos filas que no
 * eran. Renumerar desde una lista vieja las barajaria todas.
 *
 * El vecino lo manda la pagina, que es quien conoce el orden que se esta
 * viendo. Calcularlo aqui obligaria a leer la lista otra vez para acabar
 * sabiendo lo mismo.
 */
export async function moverMockup(datos: FormData): Promise<void> {
  const id = texto(datos, 'id')
  const otroId = texto(datos, 'otro_id')
  const orden = entero(datos, 'orden')
  const otroOrden = entero(datos, 'otro_orden')

  if (!id || !otroId || orden === null || otroOrden === null) {
    redirect(
      conError(BASE_MOCKUPS, new Error('Nothing to swap with.'), 'mover mockup sin vecino')
    )
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // Si los dos tuvieran el mismo numero, el orden entre ellos quedaria sin
    // definir, que es justo lo que se esta arreglando. Por eso se escriben los
    // dos valores cruzados aunque coincidan.
    const primero = await supabase.from('mockups').update({ orden: otroOrden }).eq('id', id)
    if (primero.error) throw primero.error

    const segundo = await supabase.from('mockups').update({ orden }).eq('id', otroId)
    if (segundo.error) throw segundo.error

    revalidatePath(soloRuta(BASE_MOCKUPS))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(BASE_MOCKUPS, 'Order changed')
  } catch (error) {
    destino = conError(BASE_MOCKUPS, error, 'no se pudo cambiar el orden')
  }

  redirect(destino)
}

export async function alternarVisibilidadMockup(datos: FormData): Promise<void> {
  const id = texto(datos, 'id')
  const visible = texto(datos, 'visible') === 'true'

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('mockups').update({ visible }).eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(BASE_MOCKUPS))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(BASE_MOCKUPS, visible ? 'Mockup visible' : 'Mockup hidden')
  } catch (error) {
    destino = conError(BASE_MOCKUPS, error, 'no se pudo cambiar la visibilidad del mockup')
  }

  redirect(destino)
}

export async function eliminarMockup(datos: FormData): Promise<void> {
  const id = texto(datos, 'id')
  if (!id) redirect(conError(BASE_MOCKUPS, new Error('The mockup is missing.'), 'mockup sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // La foto del bucket se queda, igual que con los .glb: un diseno ya
    // guardado puede seguir apuntando a ella, y dejar huerfana una imagen
    // cuesta menos que romper un pedido.
    const { error } = await supabase.from('mockups').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(BASE_MOCKUPS))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(BASE_MOCKUPS, 'Mockup deleted')
  } catch (error) {
    destino = conError(BASE_MOCKUPS, error, 'no se pudo eliminar el mockup')
  }

  redirect(destino)
}

export async function alternarVisibilidadModelo(datos: FormData): Promise<void> {
  const base = '/panel/modelos'
  const id = texto(datos, 'id')
  const visible = texto(datos, 'visible') === 'true'

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('modelos_3d').update({ visible }).eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(base, visible ? 'Model visible' : 'Model hidden')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar la visibilidad del modelo')
  }

  redirect(destino)
}

export async function eliminarModelo3D(datos: FormData): Promise<void> {
  const base = '/panel/modelos'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The model is missing.'), 'modelo sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // El archivo del bucket no se borra aqui: un diseno ya guardado puede
    // seguir apuntando a el, y dejar huerfano un .glb cuesta menos que romper
    // un pedido. Se limpian aparte.
    const { error } = await supabase.from('modelos_3d').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(base, 'Model deleted')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar el modelo')
  }

  redirect(destino)
}

export async function cambiarMapeoModelo(datos: FormData): Promise<void> {
  const base = '/panel/modelos'
  const id = texto(datos, 'id')
  const mapeo = texto(datos, 'mapeo')

  if (!id || (mapeo !== 'original' && mapeo !== 'proyeccion')) {
    redirect(conError(base, new Error('Not a valid mapping.'), 'mapeo invalido'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('modelos_3d').update({ mapeo }).eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(
      base,
      mapeo === 'proyeccion' ? 'UVs are now regenerated' : 'The file UVs are now respected'
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar el mapeo')
  }

  redirect(destino)
}

/**
 * Cambiar que partes del modelo NO se pintan.
 *
 * Hacia falta poder corregirlo sin volver a subir el archivo: marcar todos los
 * materiales al subir deja el modelo mudo -- carga, se mapea y no recibe el
 * diseno en ninguna malla -- y hasta ahora no habia forma de deshacerlo.
 */
export async function guardarMaterialesExcluidos(datos: FormData): Promise<void> {
  const base = '/panel/modelos'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('The model is missing.'), 'modelo sin id'))

  const excluidos = texto(datos, 'materiales_excluidos')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase
      .from('modelos_3d')
      .update({ materiales_excluidos: excluidos })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(base))
    revalidatePath('/[idioma]/estudio', 'page')
    destino = conAviso(
      base,
      excluidos.length === 0
        ? 'The whole garment is now painted'
        : `${excluidos.length} part(s) left unpainted`
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar los materiales excluidos')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Poner en español lo que ya estaba escrito
// ---------------------------------------------------------------------------

/**
 * ESCRIBE DE UNA VEZ EL ESPAÑOL DE TODO LO QUE YA EXISTE.
 *
 * La web se sirve en dos idiomas, pero lo que se escribe desde el panel
 * —categorías, técnicas, productos, preguntas y los textos de la portada—
 * llevaba años guardado una sola vez, en inglés. Sin esto, la versión española
 * enseña media página en inglés hasta que alguien teclee cincuenta
 * traducciones a mano.
 *
 * POR QUÉ UN BOTÓN Y NO UN ARCHIVO SQL. Había uno —supabase/dos-idiomas.sql— y
 * sigue ahí por si algún día hace falta repetir esto desde la base. Pero pedir
 * que se abra Supabase, se pegue un archivo y se le dé a Run es pedir algo que
 * no se hace: lleva once días sin ejecutarse y la web en español sigue en
 * inglés. Un botón en la pantalla donde ya se está trabajando, sí.
 *
 * HACE DOS COSAS, EN ESTE ORDEN:
 *
 *   1. COPIA A LA COLUMNA DEL INGLÉS lo que hoy está en la del español, que es
 *      el inglés que NYX mantiene desde el panel. Esto arregla de paso un
 *      fallo visible: una técnica que NYX había renombrado a «3D Nail Display
 *      Holder» salía en la web inglesa como «Nails», que era lo viejo que se
 *      quedó dormido en esa columna.
 *   2. ESCRIBE EL ESPAÑOL de lo que reconoce, emparejando por lo que no
 *      cambia: el slug de la dirección, el texto inglés o la clave del campo.
 *      Lo que no reconozca se queda en inglés, que es lo que había.
 *
 * SE PUEDE PULSAR DOS VECES. El paso 1 solo corre la primera vez —después
 * copiaría el español encima del inglés y se perdería—, y para eso se guarda
 * una marca en `ajustes`. El paso 2 vuelve a escribir las mismas traducciones,
 * que es inofensivo.
 */
export async function traducirContenido(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/ajustes')

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    // ¿Es la primera vez? La marca vive en `ajustes`, que ya existe y ya se
    // lee desde el panel: no hace falta una tabla nueva para una fila.
    const { data: marca } = await supabase
      .from('ajustes')
      .select('clave')
      .eq('clave', 'idiomas_separados')
      .maybeSingle()

    const primeraVez = !marca

    if (primeraVez) await copiarInglesASuColumna(supabase)

    const cuantas = await escribirEspanol(supabase)

    if (primeraVez) {
      // Upsert y no insert: es lo que hace el resto de esta pantalla, y si la
      // fila ya existiera -por haber ejecutado el SQL antes- un insert fallaria
      // y tiraria el aviso de error encima de un trabajo que si se hizo.
      const { error } = await supabase.from('ajustes').upsert(
        {
          clave: 'idiomas_separados',
          valor: { hecho: new Date().toISOString() },
          descripcion: 'El inglés ya está en su columna; el español se escribe aparte.',
          publico: false,
        },
        { onConflict: 'clave' }
      )
      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, `Spanish written for ${cuantas} texts`)
  } catch (error) {
    destino = conError(base, error, 'no se pudo traducir el contenido')
  }

  redirect(destino)
}

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * El inglés, a la columna del inglés.
 *
 * Hasta ahora el panel escribía en las columnas _es y la web leía de ahí,
 * fuera cual fuera el idioma. Las _en guardaban lo que quedó de cuando la web
 * era bilingüe: viejo y sin leer. Ahora cada columna vuelve a significar lo
 * que dice su nombre, así que el inglés de verdad —el que NYX mantiene— se
 * copia a la suya.
 */
async function copiarInglesASuColumna(supabase: any): Promise<void> {
  const TABLAS: { tabla: string; campos: string[] }[] = [
    { tabla: 'categorias', campos: ['nombre', 'descripcion'] },
    { tabla: 'subcategorias', campos: ['nombre', 'descripcion'] },
    { tabla: 'productos', campos: ['nombre', 'descripcion'] },
    { tabla: 'faq', campos: ['pregunta', 'respuesta'] },
    { tabla: 'contenido_campos', campos: ['valor'] },
  ]

  for (const { tabla, campos } of TABLAS) {
    const columnas = ['id', ...campos.map((c) => `${c}_es`)].join(', ')
    const { data, error } = await supabase.from(tabla).select(columnas)
    if (error) throw error

    for (const fila of (data ?? []) as any[]) {
      const cambio: Record<string, unknown> = {}
      for (const campo of campos) cambio[`${campo}_en`] = fila[`${campo}_es`]

      const { error: errorFila } = await supabase.from(tabla).update(cambio).eq('id', fila.id)
      if (errorFila) throw errorFila
    }
  }
}

/** Escribe el español que se reconoce. Devuelve cuántos textos se tocaron. */
async function escribirEspanol(supabase: any): Promise<number> {
  let tocados = 0

  const actualizar = async (
    tabla: string,
    id: string,
    cambio: Record<string, unknown>
  ): Promise<void> => {
    const { error } = await supabase.from(tabla).update(cambio).eq('id', id)
    if (error) throw error
    tocados++
  }

  // --- Categorías y productos, por su slug --------------------------------
  for (const [tabla, diccionario] of [
    ['categorias', TRADUCCION.CATEGORIAS],
    ['productos', TRADUCCION.PRODUCTOS],
  ] as const) {
    const { data, error } = await supabase.from(tabla).select('id, slug')
    if (error) throw error

    for (const fila of (data ?? []) as any[]) {
      const es = diccionario[fila.slug]
      if (es) await actualizar(tabla, fila.id, { nombre_es: es })
    }
  }

  // --- Técnicas, por su nombre en inglés ----------------------------------
  {
    const { data, error } = await supabase.from('subcategorias').select('id, nombre_en')
    if (error) throw error

    for (const fila of (data ?? []) as any[]) {
      const ingles = (fila.nombre_en ?? '').trim()

      // Las que se renombraron y dejaron el nombre viejo en la columna del
      // inglés: se arreglan las dos columnas de una vez.
      const renombrada = TRADUCCION.TECNICAS_RENOMBRADAS[ingles]
      if (renombrada) {
        await actualizar('subcategorias', fila.id, {
          nombre_en: renombrada.en,
          nombre_es: renombrada.es,
        })
        continue
      }

      const es = TRADUCCION.TECNICAS[ingles]
      if (es) {
        await actualizar('subcategorias', fila.id, { nombre_es: es })
        continue
      }

      // Las cuatro que estaban escritas en español: aquí lo que falta es el
      // inglés, y el español ya es el que hay.
      const alIngles = TRADUCCION.TECNICAS_AL_INGLES[ingles]
      if (alIngles) {
        await actualizar('subcategorias', fila.id, { nombre_en: alIngles, nombre_es: ingles })
      }
    }
  }

  // --- Preguntas frecuentes -----------------------------------------------
  {
    const { data, error } = await supabase.from('faq').select('id, pregunta_en, respuesta_en')
    if (error) throw error

    for (const fila of (data ?? []) as any[]) {
      const pregunta = (fila.pregunta_en ?? '').trim()
      const respuesta = (fila.respuesta_en ?? '').trim()

      // La respuesta solo se traduce si sigue siendo una de las conocidas: si
      // NYX la reescribió, traducir la versión vieja publicaría en español
      // algo que ya no es verdad.
      const exacta = TRADUCCION.PREGUNTAS.find(
        (p) => p.en === pregunta && p.respuestaEn === respuesta
      )
      if (exacta) {
        await actualizar('faq', fila.id, {
          pregunta_es: exacta.es,
          respuesta_es: exacta.respuestaEs,
        })
        continue
      }

      // Si solo coincide la pregunta, se traduce la pregunta y la respuesta se
      // queda en inglés hasta que se escriba a mano.
      const soloPregunta = TRADUCCION.PREGUNTAS.find((p) => p.en === pregunta)
      if (soloPregunta) await actualizar('faq', fila.id, { pregunta_es: soloPregunta.es })
    }
  }

  // --- Los textos de la portada, por bloque y clave -----------------------
  {
    const { data, error } = await supabase
      .from('contenido_bloques')
      .select('clave, contenido_campos ( id, clave )')
    if (error) throw error

    for (const bloque of (data ?? []) as any[]) {
      for (const campo of bloque.contenido_campos ?? []) {
        const es = TRADUCCION.PORTADA[`${bloque.clave}/${campo.clave}`]
        if (es) await actualizar('contenido_campos', campo.id, { valor_es: es })
      }
    }
  }

  return tocados
}
