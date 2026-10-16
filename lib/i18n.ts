/**
 * El sitio se sirve SOLO EN INGLÉS.
 *
 * Nació bilingüe —español sin prefijo, inglés bajo /en— porque NYX empezó en
 * Ecuador. Al mudarse el negocio a Estados Unidos, la versión en español dejó
 * de tener a quién servir: los clientes son de allí y la web en español era
 * una segunda página que mantener para nadie.
 *
 * LA MAQUINARIA SE QUEDA. Esto sigue siendo una lista de idiomas con uno
 * dentro, y no se ha arrancado el /[idioma] de las rutas ni el diccionario de
 * textos. Volver a tener español es añadir 'es' aquí y devolver el botón de
 * idioma a la cabecera; arrancarlo todo habría sido un día de trabajo y otro
 * día para deshacerlo.
 *
 * El idioma sigue yendo en la DIRECCIÓN y no en una cookie. Hoy solo hay uno,
 * pero es lo que permite que cada idioma tenga su propia página guardada: sin
 * eso, el día que vuelva el español las dos versiones compartirían la caché y
 * la inglesa serviría español a quien llegara después.
 */

export const IDIOMAS = ['en'] as const

export type Idioma = (typeof IDIOMAS)[number]

export const IDIOMA_POR_DEFECTO: Idioma = 'en'

/** El que no lleva prefijo en la dirección. */
export const SIN_PREFIJO: Idioma = 'en'

export function esIdioma(valor: unknown): valor is Idioma {
  return typeof valor === 'string' && (IDIOMAS as readonly string[]).includes(valor)
}

/** Lo que espera el atributo lang del <html>. */
export const ETIQUETA_HTML: Record<Idioma, string> = {
  en: 'en',
}

export const NOMBRE_IDIOMA: Record<Idioma, string> = {
  en: 'English',
}

/**
 * Una ruta interna, con el prefijo de idioma que le toque.
 *
 *     ruta('/catalogo', 'en')  ->  '/catalogo'
 *
 * Hoy el único idioma es el que no lleva prefijo, así que devuelve lo que se
 * le da. Se queda —y se sigue llamando desde todos los enlaces— porque es el
 * único sitio donde habría que tocar el día que vuelva un segundo idioma. Si
 * los enlaces se escribieran a pelo, ese día habría que encontrarlos todos.
 */
export function ruta(destino: string, idioma: Idioma): string {
  if (idioma === SIN_PREFIJO) return destino

  // Las anclas de la portada (/#preguntas) llevan el prefijo delante del #.
  if (destino.startsWith('/#')) return `/${idioma}${destino}`
  if (destino === '/') return `/${idioma}`

  return `/${idioma}${destino}`
}
