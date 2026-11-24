/**
 * EL SITIO SE SIRVE EN INGLÉS Y EN ESPAÑOL.
 *
 * Nació bilingüe —español sin prefijo, inglés bajo /en— porque NYX empezó en
 * Ecuador. Al mudarse el negocio a Estados Unidos se quedó solo en inglés, y
 * ahora vuelve a los dos: los clientes son de allí, pero buena parte de ellos
 * piensa en español, y quien entra buscando «gorras bordadas» no debería tener
 * que leer la web en un idioma que no es el suyo para comprar.
 *
 * QUIÉN MANDA EN LA DIRECCIÓN. El inglés es el principal y no lleva prefijo:
 * la portada es `/` y el catálogo `/catalogo`. El español va bajo `/es`. Así,
 * quien entra sin pedir nada entra en inglés, que es lo que NYX quiere.
 *
 * EL IDIOMA VA EN LA DIRECCIÓN Y NO EN UNA COOKIE. Es lo que permite que cada
 * idioma tenga su propia página guardada, que se pueda mandar un enlace en
 * español por WhatsApp y que Google indexe las dos versiones por separado. Con
 * una cookie, las dos compartirían caché y la inglesa serviría español a quien
 * llegara después.
 */

export const IDIOMAS = ['en', 'es'] as const

export type Idioma = (typeof IDIOMAS)[number]

/** El que se sirve a quien no pide ninguno. */
export const IDIOMA_POR_DEFECTO: Idioma = 'en'

/** El que no lleva prefijo en la dirección. */
export const SIN_PREFIJO: Idioma = 'en'

export function esIdioma(valor: unknown): valor is Idioma {
  return typeof valor === 'string' && (IDIOMAS as readonly string[]).includes(valor)
}

/** Lo que espera el atributo lang del <html>. */
export const ETIQUETA_HTML: Record<Idioma, string> = {
  en: 'en',
  es: 'es',
}

/** Como se llama cada idioma EN SU PROPIO IDIOMA, que es como se busca uno
    mismo en una lista: nadie busca «Spanish», busca «Español». */
export const NOMBRE_IDIOMA: Record<Idioma, string> = {
  en: 'English',
  es: 'Español',
}

/** Las dos letras que caben en un botón pequeño. */
export const SIGLA_IDIOMA: Record<Idioma, string> = {
  en: 'EN',
  es: 'ES',
}

/**
 * Una ruta interna, con el prefijo de idioma que le toque.
 *
 *     ruta('/catalogo', 'en')  ->  '/catalogo'
 *     ruta('/catalogo', 'es')  ->  '/es/catalogo'
 *
 * Es el único sitio donde se decide esto. Si los enlaces se escribieran a
 * pelo, añadir o quitar un idioma obligaría a encontrarlos todos.
 */
export function ruta(destino: string, idioma: Idioma): string {
  if (idioma === SIN_PREFIJO) return destino

  // Las anclas de la portada (/#preguntas) llevan el prefijo delante del #.
  if (destino.startsWith('/#')) return `/${idioma}${destino}`
  if (destino === '/') return `/${idioma}`

  return `/${idioma}${destino}`
}

/**
 * La misma página en otro idioma.
 *
 * Es lo que necesita el botón de idioma de la cabecera: se le da la dirección
 * que se está mirando y devuelve su gemela. Quien está leyendo una ficha de
 * producto en inglés y pulsa «Español» tiene que caer en ESA ficha en
 * español, no en la portada.
 *
 *     mismaRuta('/catalogo/gorra-bordada', 'es')  ->  '/es/catalogo/gorra-bordada'
 *     mismaRuta('/es/catalogo', 'en')             ->  '/catalogo'
 */
export function mismaRuta(rutaActual: string, destino: Idioma): string {
  let limpia = rutaActual

  for (const idioma of IDIOMAS) {
    if (limpia === `/${idioma}`) {
      limpia = '/'
      break
    }
    if (limpia.startsWith(`/${idioma}/`)) {
      limpia = limpia.slice(idioma.length + 1)
      break
    }
  }

  return ruta(limpia, destino)
}

/**
 * El idioma que le toca a una dirección.
 *
 * Para los sitios donde el idioma no llega por props: un componente que monta
 * Next por su cuenta —el rótulo de carga del visor 3D— no recibe nada, pero la
 * dirección siempre está ahí.
 *
 *     idiomaDeLaRuta('/es/estudio')  ->  'es'
 *     idiomaDeLaRuta('/estudio')     ->  'en'
 */
export function idiomaDeLaRuta(rutaActual: string | null | undefined): Idioma {
  const ruta = rutaActual ?? '/'

  for (const idioma of IDIOMAS) {
    if (ruta === `/${idioma}` || ruta.startsWith(`/${idioma}/`)) return idioma
  }

  return SIN_PREFIJO
}
