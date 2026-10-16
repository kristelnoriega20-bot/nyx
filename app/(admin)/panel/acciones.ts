'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { crearClienteServidor } from '@/lib/supabase/server'
import { slug as aSlug } from '@/lib/formato'
import { traducirAIngles } from '@/lib/traducir'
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

function conError(ruta: string, error: unknown, contexto: string): string {
  console.error(`[nyx] ${contexto}`, error)
  const mensaje = error instanceof Error ? error.message : 'Error desconocido'
  return conParametro(ruta, 'error', mensaje)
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
    redirect(conError(base, new Error('Estado no válido.'), 'estado de pedido inválido'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    // El historial en pedido_eventos lo escribe un trigger, no hace falta aquí.
    const { error } = await supabase.from('pedidos').update({ estado }).eq('id', id)
    if (error) throw error

    revalidatePath('/panel/pedidos')
    destino = conAviso(base, 'Estado actualizado')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar el estado del pedido')
  }

  redirect(destino)
}

export async function guardarNotasPedido(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/pedidos')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('Falta el pedido.'), 'pedido sin id'))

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
    destino = conAviso(base, 'Pedido guardado')
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar las notas del pedido')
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
    destino = conAviso('/panel/catalogo', visible ? 'Producto visible' : 'Producto oculto')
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
    destino = conAviso(base, destacado ? 'Añadido a destacados' : 'Quitado de destacados')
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

  if (!id) redirect(conError(base, new Error('Falta el producto.'), 'producto sin id'))

  if (!nombre) {
    redirect(conError(base, new Error('El nombre es obligatorio.'), 'producto sin nombre'))
  }

  const descripcion = texto(datos, 'descripcion') || null
  const [nombreEn, descripcionEn] = await traducirAIngles([nombre, descripcion])

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('productos')
      .update({
        nombre_es: nombre,
        nombre_en: nombreEn,
        descripcion_es: descripcion,
        descripcion_en: descripcionEn,
        categoria_id: texto(datos, 'categoria_id') || null,
        tecnica: texto(datos, 'tecnica') || null,
      })
      .eq('id', id)

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Producto actualizado')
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
    redirect(conError(base, new Error('El nombre es obligatorio.'), 'producto sin nombre'))
  }

  const campos = {
    nombre_es: nombre,
    categoria_id: texto(datos, 'categoria_id') || null,
    precio_referencia: numero(datos, 'precio'),
    // Ya no se pregunta: NYX trabaja por encargo y todo es personalizable.
    // La columna se queda en la base con este valor fijo porque quitarla
    // obligaria a una migracion y no estorba.
    tipo: 'personalizable' as const,
    stock: entero(datos, 'stock'),
    bajo_pedido: texto(datos, 'bajo_pedido') === 'on',
    descripcion_es: texto(datos, 'descripcion') || null,
    tecnica: texto(datos, 'tecnica') || null,
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    if (id) {
      const { error } = await supabase.from('productos').update(campos).eq('id', id)
      if (error) throw error
    } else {
      const sku = texto(datos, 'sku') || `NYX-${Date.now().toString().slice(-6)}`
      const { error } = await supabase.from('productos').insert({
        ...campos,
        sku,
        slug: aSlug(nombre) || aSlug(sku),
        visible: true,
      })
      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, id ? 'Producto actualizado' : 'Producto creado')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el producto')
  }

  redirect(destino)
}

export async function eliminarProducto(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/catalogo')
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('Falta el producto.'), 'producto sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('productos').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Producto eliminado')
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
  const nombreEs = texto(datos, 'nombre_es')

  if (!nombreEs) {
    redirect(conError(base, new Error('El nombre en español es obligatorio.'), 'categoría sin nombre'))
  }

  // El inglés se traduce solo. El panel ya no lo pregunta: escribir cada
  // texto dos veces era la mitad del trabajo de mantener la web.
  const descripcionEs = texto(datos, 'descripcion_es') || null
  const [nombreEn, descripcionEn] = await traducirAIngles([nombreEs, descripcionEs])

  const campos = {
    nombre_es: nombreEs,
    nombre_en: nombreEn,
    descripcion_es: descripcionEs,
    descripcion_en: descripcionEn,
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
      destino = conAviso(base, 'Categoría actualizada')
    } else {
      // Igual que las subcategorías: se pide el id de vuelta para caer dentro
      // de la que se acaba de crear, abierta y con la foto y las
      // subcategorías a la vista. Crear una categoría nunca es el final; lo
      // que sigue es llenarla.
      const { data, error } = await supabase
        .from('categorias')
        .insert({ ...campos, slug: aSlug(nombreEs) })
        .select('id')
        .single()

      if (error) throw error

      destino = conAviso(
        `/panel/categorias?abierta=${data.id}#cat-${data.id}`,
        'Categoría creada. Ya puedes subirle la foto y sus subcategorías.'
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

  if (!id) redirect(conError(base, new Error('Falta la categoría.'), 'categoría sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    // Los productos no se borran: la FK los deja con categoria_id en null.
    const { error } = await supabase.from('categorias').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Categoría eliminada')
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
  const nombreEs = texto(datos, 'nombre_es')

  if (!nombreEs) {
    redirect(
      conError(base, new Error('El nombre en español es obligatorio.'), 'subcategoría sin nombre')
    )
  }

  if (!id && !categoriaId) {
    redirect(conError(base, new Error('Falta la categoría.'), 'subcategoría sin categoría'))
  }

  const descripcionEs = texto(datos, 'descripcion_es') || null
  const [nombreEn, descripcionEn] = await traducirAIngles([nombreEs, descripcionEs])

  const campos = {
    nombre_es: nombreEs,
    nombre_en: nombreEn,
    descripcion_es: descripcionEs,
    descripcion_en: descripcionEn,
    orden: entero(datos, 'orden') ?? 0,
    visible: texto(datos, 'visible') !== 'false',
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    if (id) {
      const { error } = await supabase.from('subcategorias').update(campos).eq('id', id)
      if (error) throw error
      destino = conAviso(base, 'Subcategoría actualizada')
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
        'Subcategoría creada. Ya puedes subirle fotos.'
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

  if (!id) redirect(conError(base, new Error('Falta la subcategoría.'), 'subcategoría sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('subcategorias').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Subcategoría eliminada')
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

  if (!subcategoriaId || !url) redirect(conAviso(base, 'No se recibió ninguna imagen'))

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
    destino = conAviso(base, 'Foto añadida')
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
    destino = conAviso(base, 'Portada cambiada')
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
    destino = conAviso(base, 'Foto eliminada')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la foto de la subcategoría')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Preguntas frecuentes
// ---------------------------------------------------------------------------

export async function guardarPregunta(datos: FormData): Promise<void> {
  const base = '/panel/preguntas'
  const id = texto(datos, 'id')
  const preguntaEs = texto(datos, 'pregunta_es')
  const respuestaEs = texto(datos, 'respuesta_es')

  if (!preguntaEs || !respuestaEs) {
    redirect(
      conError(
        base,
        new Error('La pregunta y la respuesta en español son obligatorias.'),
        'faq incompleta'
      )
    )
  }

  const [preguntaEn, respuestaEn] = await traducirAIngles([preguntaEs, respuestaEs])

  const campos = {
    pregunta_es: preguntaEs,
    respuesta_es: respuestaEs,
    pregunta_en: preguntaEn,
    respuesta_en: respuestaEn,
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
    destino = conAviso(base, id ? 'Pregunta actualizada' : 'Pregunta añadida')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la pregunta')
  }

  redirect(destino)
}

export async function eliminarPregunta(datos: FormData): Promise<void> {
  const base = '/panel/preguntas'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('Falta la pregunta.'), 'faq sin id'))

  let destino: string
  try {
    const supabase = await crearClienteServidor()
    const { error } = await supabase.from('faq').delete().eq('id', id)
    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Pregunta eliminada')
  } catch (error) {
    destino = conError(base, error, 'no se pudo eliminar la pregunta')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Contenido del sitio
// ---------------------------------------------------------------------------

export async function guardarBloque(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/inicio')

  // Los campos llegan como campo_<id>_es: así un bloque entero se guarda de
  // una vez, que es como lo edita la persona. El inglés ya no llega del
  // formulario, se traduce aquí.
  const cambios = new Map<string, { valor_es: string | null; valor_en: string | null }>()

  for (const [clave, valor] of datos.entries()) {
    const coincidencia = /^campo_(.+)_es$/.exec(clave)
    if (!coincidencia || typeof valor !== 'string') continue

    cambios.set(coincidencia[1], { valor_es: valor.trim() || null, valor_en: null })
  }

  if (cambios.size === 0) redirect(base)

  // Todo el bloque en una sola petición. Un bloque de portada puede tener seis
  // campos, y mandarlos de uno en uno serían seis viajes a DeepL para guardar
  // una vez.
  const ids = [...cambios.keys()]
  const traducidos = await traducirAIngles(ids.map((id) => cambios.get(id)!.valor_es))
  ids.forEach((id, i) => {
    cambios.get(id)!.valor_en = traducidos[i]
  })

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    for (const [id, campos] of cambios) {
      const { error } = await supabase.from('contenido_campos').update(campos).eq('id', id)
      if (error) throw error
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Contenido publicado')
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
    redirect(conAviso(base, 'No se recibió ninguna imagen'))
  }

  let destino: string
  try {
    const supabase = await crearClienteServidor()

    const { error } = await supabase
      .from('contenido_media')
      .upsert(
        { bloque_id: bloqueId, clave, url, tipo, alt: alt || null },
        { onConflict: 'bloque_id,clave' }
      )

    if (error) throw error

    revalidatePath(soloRuta(base))
    refrescarPublico()
    destino = conAviso(base, 'Imagen actualizada')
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

  if (!productoId || !url) redirect(conAviso(base, 'No se recibió ninguna imagen'))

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
    destino = conAviso(base, 'Foto añadida')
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
    destino = conAviso(base, 'Portada cambiada')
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
    destino = conAviso(base, 'Foto eliminada')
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
    destino = conAviso(base, 'Imagen quitada. La web vuelve a la de por defecto.')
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
    destino = conAviso(base, 'Foto quitada')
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

  if (!id || !url) redirect(conAviso(base, 'No se recibió ninguna imagen'))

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
    destino = conAviso(base, 'Foto de la categoría actualizada')
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar la foto de la categoría')
  }

  redirect(destino)
}

// ---------------------------------------------------------------------------
// Ajustes
// ---------------------------------------------------------------------------

/**
 * Traduce de una vez todo lo que esta guardado sin ingles.
 *
 * Hace falta porque la traduccion al guardar solo alcanza a lo que se guarda
 * DESPUES de ponerla. Todo lo escrito antes -- y todo lo que se creo desde el
 * panel cuando el ingles se dejaba en blanco -- sigue sin traducir, y la web
 * en ingles lo enseña en español. Reguardar registro por registro para
 * arreglarlo seria media tarde de clics.
 *
 * SOLO RELLENA HUECOS. Un texto que ya tiene ingles no se toca, venga de donde
 * venga: si alguien lo escribio a mano, su version gana a la automatica.
 */
export async function traducirPendientes(datos: FormData): Promise<void> {
  const base = volverA(datos, '/panel/ajustes')

  if (!process.env.DEEPL_API_KEY?.trim()) {
    redirect(
      conError(
        base,
        new Error('Falta la clave DEEPL_API_KEY en el servidor.'),
        'traduccion sin clave'
      )
    )
  }

  // Cada tabla con sus columnas: la que lleva el español, la que lleva el
  // ingles, y el resto solo para identificar la fila.
  const TABLAS = [
    { tabla: 'categorias', pares: [['nombre_es', 'nombre_en'], ['descripcion_es', 'descripcion_en']] },
    { tabla: 'subcategorias', pares: [['nombre_es', 'nombre_en'], ['descripcion_es', 'descripcion_en']] },
    { tabla: 'productos', pares: [['nombre_es', 'nombre_en'], ['descripcion_es', 'descripcion_en']] },
    { tabla: 'faq', pares: [['pregunta_es', 'pregunta_en'], ['respuesta_es', 'respuesta_en']] },
    { tabla: 'contenido_campos', pares: [['valor_es', 'valor_en']] },
  ] as const

  let destino: string

  try {
    const supabase = await crearClienteServidor()

    // Se juntan TODOS los huecos de todas las tablas antes de llamar a DeepL.
    // Asi se manda en tandas grandes en vez de una peticion por fila, que con
    // cien textos serian cien viajes.
    const huecos: { tabla: string; id: string; columna: string; texto: string }[] = []

    for (const { tabla, pares } of TABLAS) {
      const columnas = ['id', ...pares.flat()].join(', ')
      const { data, error } = await supabase.from(tabla).select(columnas)
      if (error) throw error

      for (const fila of (data ?? []) as unknown as Record<string, string | null>[]) {
        for (const [es, en] of pares) {
          const origen = (fila[es] ?? '').trim()
          const actual = (fila[en] ?? '').trim()
          if (origen && !actual) {
            huecos.push({ tabla, id: fila.id as string, columna: en, texto: origen })
          }
        }
      }
    }

    if (huecos.length === 0) {
      redirect(conAviso(base, 'No hay nada sin traducir'))
    }

    // DeepL admite hasta 50 textos por peticion.
    const TANDA = 50
    let hechos = 0

    for (let i = 0; i < huecos.length; i += TANDA) {
      const tanda = huecos.slice(i, i + TANDA)
      const traducidos = await traducirAIngles(tanda.map((h) => h.texto))

      for (let j = 0; j < tanda.length; j++) {
        const valor = traducidos[j]
        if (!valor) continue

        const { error } = await supabase
          .from(tanda[j].tabla)
          .update({ [tanda[j].columna]: valor })
          .eq('id', tanda[j].id)

        if (error) throw error
        hechos++
      }
    }

    revalidatePath(soloRuta(base))
    refrescarPublico()

    destino = conAviso(
      base,
      hechos === 0
        ? 'No se pudo traducir nada: revisa la clave de DeepL'
        : hechos === huecos.length
          ? `Listo: ${hechos} textos traducidos`
          : `Traducidos ${hechos} de ${huecos.length}. Vuelve a pulsar para el resto.`
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudo traducir lo pendiente')
  }

  redirect(destino)
}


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
    destino = conAviso(base, 'Contacto guardado')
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
    destino = conAviso(base, 'Notificaciones guardadas')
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
    redirect(conError(base, new Error('Falta el nombre o el archivo.'), 'modelo incompleto'))
  }
  if (mapeo !== 'original' && mapeo !== 'proyeccion') {
    redirect(conError(base, new Error('Mapeo no valido.'), 'mapeo invalido'))
  }

  const escala = numero(datos, 'escala')
  if (!escala || escala <= 0) {
    redirect(conError(base, new Error('La escala medida no es valida.'), 'escala invalida'))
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
    destino = conAviso(base, `Modelo "${nombre}" anadido`)
  } catch (error) {
    destino = conError(base, error, 'no se pudo guardar el modelo 3D')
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
    destino = conAviso(base, visible ? 'Modelo visible' : 'Modelo oculto')
  } catch (error) {
    destino = conError(base, error, 'no se pudo cambiar la visibilidad del modelo')
  }

  redirect(destino)
}

export async function eliminarModelo3D(datos: FormData): Promise<void> {
  const base = '/panel/modelos'
  const id = texto(datos, 'id')

  if (!id) redirect(conError(base, new Error('Falta el modelo.'), 'modelo sin id'))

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
    destino = conAviso(base, 'Modelo eliminado')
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
    redirect(conError(base, new Error('Mapeo no valido.'), 'mapeo invalido'))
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
      mapeo === 'proyeccion' ? 'Ahora se regeneran las UVs' : 'Ahora se respetan las UVs del archivo'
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

  if (!id) redirect(conError(base, new Error('Falta el modelo.'), 'modelo sin id'))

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
        ? 'Ahora se pinta la prenda entera'
        : `${excluidos.length} parte(s) quedan sin pintar`
    )
  } catch (error) {
    destino = conError(base, error, 'no se pudieron guardar los materiales excluidos')
  }

  redirect(destino)
}
