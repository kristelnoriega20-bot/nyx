import type { CategoriaVista, FotoVista } from '@/lib/demo'

/**
 * Un servicio: una de las cosas que NYX sabe hacer.
 *
 * NO ES UNA TABLA NUEVA. Un servicio es una subcategoría vista desde el otro
 * lado: en el panel se escribe "qué técnicas ofrece esta categoría" —
 * sublimación en tazas, bordado en gorras — y aquí se da la vuelta a la lista
 * para contestar "¿qué es la sublimación y en qué me la podéis hacer?".
 *
 * Esto importa porque significa que la sección de servicios de la portada se
 * administra desde donde ya se administraba: /panel/categorias. Escribir la
 * descripción de una subcategoría o subirle una foto cambia también lo que se
 * ve aquí, sin un formulario más que aprender.
 */
export interface ServicioVista {
  /** El nombre tal y como se escribió la primera vez. Es además el filtro. */
  nombre: string
  descripcion: string | null
  /** Cada una con su técnica, si la suya no es la del servicio. */
  fotos: FotoVista[]
  /** En qué categorías se ofrece. Sale como enlaces bajo las fotos. */
  categorias: { slug: string; nombre: string }[]
  /**
   * Si hay algún producto publicado con esta técnica.
   *
   * Cuando no lo hay, la ficha se queda sin el botón de "ver todo lo que
   * hacemos en X" y sin los enlaces a las categorías, porque los dos llevan a
   * un catálogo filtrado que contestaría "no encontramos nada". La técnica se
   * sigue enseñando entera —su nombre, su texto y sus fotos—, que es lo que
   * se vino a ver; lo que no se enseña es una puerta cerrada.
   */
  hayProductos: boolean
}

/** Para comparar "Sublimation", "sublimation " y "SUBLIMATION" como lo mismo. */
function clave(nombre: string): string {
  return nombre.trim().toLowerCase()
}

/**
 * Convierte las categorías en la lista de servicios.
 *
 * FUSIONA POR NOMBRE. "Sublimation" está escrita en tazas, en cobijas y en
 * gorras: son tres filas en la base y un solo servicio para quien lee la
 * página. De las tres descripciones se queda la primera que no esté vacía
 * —repetirlas tres veces no añadiría nada— y las fotos se juntan todas.
 *
 * EL ORDEN ES EL DEL PANEL: según van apareciendo al recorrer las categorías
 * por su orden y, dentro de cada una, sus subcategorías por el suyo. Se
 * podría poner primero el servicio que más categorías abarca, que suena mejor,
 * pero entonces el orden lo decidiría un cálculo y no se podría cambiar desde
 * ningún sitio. Así, mover una categoría en el panel mueve sus servicios.
 */
export function aServicios(
  categorias: CategoriaVista[],
  /**
   * Las técnicas que tienen algún producto, en minúsculas. Sin esto —o con
   * null, que es lo que devuelve la consulta cuando falla— todos los servicios
   * se dan por buenos y se comportan como siempre.
   */
  conProductos?: Set<string> | null
): ServicioVista[] {
  const porClave = new Map<string, ServicioVista>()
  // Las fotos se repiten entre subcategorías con el mismo nombre; el Set evita
  // enseñar dos veces la misma taza.
  const fotosVistas = new Map<string, Set<string>>()

  for (const categoria of categorias) {
    for (const sub of categoria.subcategorias) {
      if (!sub.nombre.trim()) continue

      const k = clave(sub.nombre)
      let servicio = porClave.get(k)

      if (!servicio) {
        servicio = {
          nombre: sub.nombre.trim(),
          descripcion: null,
          fotos: [],
          categorias: [],
          hayProductos: !conProductos || conProductos.has(k),
        }
        porClave.set(k, servicio)
        fotosVistas.set(k, new Set())
      }

      servicio.descripcion ??= sub.descripcion?.trim() || null

      const yaVistas = fotosVistas.get(k)!
      for (const foto of sub.fotos) {
        if (yaVistas.has(foto.url)) continue
        yaVistas.add(foto.url)
        servicio.fotos.push(foto)
      }

      if (!servicio.categorias.some((c) => c.slug === categoria.slug)) {
        servicio.categorias.push({ slug: categoria.slug, nombre: categoria.nombre })
      }
    }
  }

  // DE RESPALDO, LA PORTADA DE LA CATEGORÍA. Casi ninguna subcategoría tiene
  // fotos propias todavía: son las últimas que se suben. Sin esto, pulsar un
  // servicio recién creado no enseñaría nada, y una sección que al tocarla no
  // hace nada se lee como que está rota.
  //
  // La portada de una categoría es la foto de un trabajo real, así que sirve:
  // enseña EN QUÉ se hace ese servicio, que es justo lo que se pregunta.
  for (const servicio of porClave.values()) {
    if (servicio.fotos.length > 0) continue

    const yaVistas = fotosVistas.get(clave(servicio.nombre))!
    for (const { slug } of servicio.categorias) {
      const imagen = categorias.find((c) => c.slug === slug)?.imagen
      if (!imagen || yaVistas.has(imagen)) continue
      yaVistas.add(imagen)
      // La portada de la categoría no es de ninguna técnica en concreto.
      servicio.fotos.push({ url: imagen, tecnica: null })
    }
  }

  return [...porClave.values()]
}

/**
 * Las técnicas que se ven en una categoría, para la línea de su tarjeta.
 *
 * Son los nombres de sus subcategorías y, además, las que lleve escrita
 * alguna de sus fotos. En «Regalos para empresas» hay una sola sección,
 * «Impresión DTF», pero dentro conviven cajas armadas y piezas impresas en
 * 3D: sin esto la tarjeta anuncia una cosa y al entrar hay tres.
 */
export function tecnicasDeCategoria(categoria: CategoriaVista): string[] {
  const salida: string[] = []
  const vistas = new Set<string>()

  const anadir = (nombre: string | null | undefined) => {
    const limpio = (nombre ?? '').trim()
    if (!limpio || vistas.has(clave(limpio))) return
    vistas.add(clave(limpio))
    salida.push(limpio)
  }

  // Primero las secciones, que son las que dan nombre, y luego lo que haya
  // suelto dentro de ellas.
  for (const sub of categoria.subcategorias) anadir(sub.nombre)
  for (const sub of categoria.subcategorias) {
    for (const foto of sub.fotos) anadir(foto.tecnica)
  }

  return salida
}
