/**
 * COMPARAR LO QUE SE ESCRIBE EN LA LUPA CON LO QUE HAY EN LA BASE.
 *
 * Quien busca escribe lo que ve y como le sale: «t shirts» cuando la categoría
 * se llama «T-shirts», «tshirts» del tirón, «hoodies» cuando en el panel está
 * escrito «Hooded sweatshirts», «gorras» en español aunque la web esté en
 * inglés, o «cap» en singular cuando la categoría es «Caps».
 *
 * Comparar esas cadenas tal cual falla en casi todos esos casos, y falla en
 * silencio: la web contesta «no encontramos nada» y quien pregunta se queda
 * convencido de que NYX no hace camisetas ni sudaderas. El guion de «T-shirts»
 * y la diferencia entre «hoodies» y «Hooded sweatshirts» no son detalles de
 * escritura: son la diferencia entre vender y no vender.
 *
 * Aquí hay tres capas, de la más barata a la más lista:
 *
 *   1. NORMALIZAR. Fuera mayúsculas, tildes y signos.
 *   2. PALABRA A PALABRA. «hoodie» y «hooded» son la misma cosa para quien
 *      busca, y comparten las cuatro primeras letras.
 *   3. SINÓNIMOS. «gorra» y «cap» no se parecen en nada escritas; es una lista
 *      corta, escrita a mano, con las palabras del negocio de NYX.
 */

/**
 * Deja un texto en lo que de verdad importa para compararlo: sin mayúsculas,
 * sin tildes y con cualquier signo —guiones, puntos, comas, el símbolo &—
 * convertido en un espacio.
 *
 *   'T-shirts'            → 't shirts'
 *   'Tumblers & bottles'  → 'tumblers bottles'
 *   'Sublimación'         → 'sublimacion'
 */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    // Los acentos salen aparte al descomponer: se tiran.
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Las palabras de un texto, ya normalizadas. */
function palabras(texto: string | null | undefined): string[] {
  const limpio = normalizar(texto)
  return limpio ? limpio.split(' ') : []
}

/**
 * Si las palabras de `corto` aparecen ENTERAS Y SEGUIDAS dentro de `largo`.
 *
 *   ('t shirts', 'shirts')            → sí
 *   ('hooded sweatshirts', 'tshirt')  → no, aunque la cadena lo contenga
 *
 * Es lo mismo que un `includes` de toda la vida, pero respetando dónde
 * empieza y dónde acaba cada palabra, que es justo lo que no hacía antes.
 */
function contienePalabras(largo: string, corto: string): boolean {
  const l = palabras(largo)
  const c = palabras(corto)
  if (c.length === 0 || c.length > l.length) return false
  for (let i = 0; i + c.length <= l.length; i++) {
    if (c.every((palabra, k) => palabra === l[i + k])) return true
  }
  return false
}

/**
 * Todas las formas de pegar palabras ENTERAS Y SEGUIDAS de un texto.
 *
 *   'Hooded sweatshirts' → 'hooded', 'hoodedsweatshirts', 'sweatshirts'
 *   'T-shirts'           → 't', 'tshirts', 'shirts'
 *
 * Son nombres de tres o cuatro palabras, así que esto es una lista corta.
 */
function pegados(texto: string): Set<string> {
  const trozos = palabras(texto)
  const salida = new Set<string>()
  for (let i = 0; i < trozos.length; i++) {
    let junto = ''
    for (let j = i; j < trozos.length; j++) {
      junto += trozos[j]
      salida.add(junto)
    }
  }
  return salida
}

/**
 * LO QUE SE LLAMA IGUAL AUNQUE NO SE ESCRIBA IGUAL.
 *
 * Cada fila es un grupo: cualquier palabra del grupo encuentra a las demás.
 * Están los dos idiomas a propósito. La web está en inglés porque NYX vende en
 * Estados Unidos, pero mucha de su clientela piensa en español y escribe
 * «gorras» en la lupa; si eso no encuentra «Caps», esa persona se va.
 *
 * ES UNA LISTA CORTA Y ESCRITA A MANO, no un diccionario. Solo lleva las
 * palabras con las que NYX nombra lo que hace. Una lista larga empieza a
 * encontrar cosas que nadie pidió, que se nota más que no encontrar nada.
 *
 * Los plurales normales —«caps» para «cap»— NO hacen falta aquí: de eso se
 * encarga la comparación por principio de palabra de más abajo.
 */
const GRUPOS: string[][] = [
  // La categoría se llama «Hooded sweatshirts». Nadie escribe eso.
  ['hoodie', 'hooded', 'sweatshirt', 'sudadera', 'buzo', 'chaqueta'],
  ['t shirt', 'tshirt', 'tee', 'camiseta', 'camisa', 'playera', 'polo'],
  ['cap', 'gorra', 'hat', 'sombrero'],
  ['mug', 'taza', 'jarro'],
  ['tumbler', 'bottle', 'termo', 'vaso', 'botella', 'cilindro'],
  ['blanket', 'cobija', 'manta', 'frazada'],
  ['keychain', 'llavero'],
  ['pillow', 'cojin', 'almohada'],
  ['sign', 'letrero', 'rotulo', 'cartel'],
  ['wristband', 'manilla', 'pulsera', 'brazalete'],
  ['opener', 'abridor', 'destapador'],
  ['notebook', 'libreta', 'cuaderno', 'agenda'],
  ['corporate', 'empresa', 'corporativo', 'oficina', 'company'],
  ['gift', 'regalo', 'obsequio'],
  ['christmas', 'navidad', 'navideno'],
  // Las técnicas, que también se escriben en la lupa.
  ['embroidery', 'embroidered', 'bordado'],
  ['sublimation', 'sublimated', 'sublimacion', 'sublimado'],
  ['engraving', 'engraved', 'laser', 'grabado'],
  ['printing', 'printed', 'impresion', 'impreso', 'estampado'],
  ['vinyl', 'vinilo'],
]

/**
 * Los sinónimos de una palabra, ella incluida.
 *
 * Mira también por principio de palabra para que el plural entre solo:
 * «hoodies» encuentra el grupo de «hoodie» sin tener que escribir los dos.
 */
function sinonimosDe(palabra: string): string[] {
  const grupo = GRUPOS.find((g) =>
    g.some(
      (termino) =>
        mismaPalabra(palabra, termino) ||
        // Un término puede ser de dos palabras —«t shirt»—, y entonces vale
        // con que la escrita sea una de ellas.
        palabras(termino).some((trozo) => mismaPalabra(palabra, trozo))
    )
  )
  return grupo ? grupo : [palabra]
}

/**
 * Quita el plural, que es la diferencia que más veces separa lo que se escribe
 * de lo que está escrito en el panel: «caps» y «cap», «gorras» y «gorra».
 *
 * No es un analizador de idioma, son dos reglas: fuera la «es» final y, si no,
 * fuera la «s». Los topes de longitud evitan dejar muñones —«vaso» no se
 * convierte en «vas»— que emparejarían palabras que no tienen nada que ver.
 */
function raiz(palabra: string): string {
  if (palabra.length > 4 && palabra.endsWith('es')) return palabra.slice(0, -2)
  if (palabra.length > 3 && palabra.endsWith('s')) return palabra.slice(0, -1)
  return palabra
}

/**
 * Si dos palabras sueltas son la misma para quien busca.
 *
 * Primero se les quita el plural: «caps» y «cap» quedan en «cap» y son
 * iguales. Si aun así no coinciden, vale que una sea el principio de la otra
 * con AL MENOS CUATRO LETRAS: «hoodi(es)» y «hoodie», «bottl(es)» y «bottle».
 *
 * Las cuatro letras son el freno. Con dos, «ca» emparejaría «caps» con
 * «cards» y con «cajas», y la lupa empezaría a contestar cualquier cosa, que
 * se nota más que no contestar nada.
 */
function mismaPalabra(a: string, b: string): boolean {
  const ra = raiz(a)
  const rb = raiz(b)
  if (ra === rb) return true
  const [corta, larga] = ra.length <= rb.length ? [ra, rb] : [rb, ra]
  return corta.length >= 4 && larga.startsWith(corta)
}

/**
 * Si lo escrito y un nombre son «lo mismo» para una persona.
 *
 * Tres intentos, de menos a más listo:
 *
 *   · La cadena entera dentro de la otra, en los dos sentidos: «cap» encuentra
 *     «Caps» y «caps» encuentra «Cap».
 *   · Lo mismo sin espacios, para que «tshirts» encuentre «T-shirts».
 *   · Palabra a palabra. CADA palabra de lo escrito tiene que encontrar su
 *     pareja en el nombre —ella misma, su principio o un sinónimo—, que es lo
 *     que hace que «hoodies» encuentre «Hooded sweatshirts» y «gorras»
 *     encuentre «Caps», y a la vez que «t shirts» NO encuentre las sudaderas.
 *
 * PIDE DOS LETRAS como mínimo. Con una, cualquier cosa contiene a cualquier
 * cosa y buscar «a» filtraría por la primera categoría de la lista.
 */
export function seParecen(
  consulta: string | null | undefined,
  nombre: string | null | undefined
): boolean {
  return puntuar(consulta, nombre) > 0
}

/**
 * CUÁNTO SE PARECEN, DE 0 A 4.
 *
 * No basta con contestar sí o no. Varios nombres pueden encajar con lo mismo
 * y hay que quedarse con UNO: «tumblers» encaja con «Tumblers & bottles», que
 * es lo que se pedía, pero también con «Bottle openers», porque un abridor de
 * botellas comparte la palabra con un termo en la lista de sinónimos. Con un
 * sí o un no se elegía el primero de la lista del panel, y quien buscaba
 * termos acababa mirando abridores.
 *
 * Los peldaños, de más seguro a más tirado por los pelos:
 *
 *   4 · Es exactamente el mismo nombre.
 *   3 · Lo escrito está dentro del nombre en palabras enteras —«shirts» en
 *       «T-shirts»— o pegando sus palabras: «tshirts».
 *   2 · Palabra a palabra, con las palabras que se escribieron: «caps» y
 *       «Cap», «hoodies» y «Hooded sweatshirts».
 *   1 · Palabra a palabra, pero pasando por la lista de sinónimos: «gorras» y
 *       «Caps». Encaja, y aun así cede ante cualquiera de los de arriba.
 *   0 · No se parecen.
 */
export function puntuar(
  consulta: string | null | undefined,
  nombre: string | null | undefined
): number {
  const q = normalizar(consulta)
  const n = normalizar(nombre)
  if (q.length < 2 || n.length === 0) return 0

  if (q === n) return 4

  // NUNCA A MEDIA PALABRA. Este es el fallo que mandaba a quien buscaba
  // «t shirts» a las sudaderas, y cuesta de ver: «tshirt» está DENTRO de
  // «sweatshirt» —swea-TSHIRT—, así que mirar si una cadena contiene a la
  // otra emparejaba las camisetas con «Hooded sweatshirts», que encima no
  // tiene productos. Por eso aquí se comparan palabras enteras y seguidas.
  if (contienePalabras(n, q) || contienePalabras(q, n)) return 3

  // PEGANDO LAS PALABRAS, PERO SIN ROMPERLAS. Esto es lo que hace que
  // «tshirts» encuentre «T-shirts»: de «T-shirts» salen «t», «shirts» y
  // «tshirts». Y por la misma razón de arriba se pegan solo palabras enteras
  // y seguidas: de «hooded sweatshirts» salen «hooded», «sweatshirts» y
  // «hoodedsweatshirts», y «tshirts» no es ninguna.
  if (pegados(n).has(q.replace(/ /g, '')) || pegados(q).has(n.replace(/ /g, ''))) return 3

  const delNombre = palabras(n)
  // Las palabras de una letra —la «t» de «t shirts»— ya las han mirado los
  // pasos de arriba; aquí solo estorbarían, porque «t» no se parece a nada y
  // tumbaría la comparación entera.
  const buscadas = palabras(q).filter((p) => p.length >= 2)
  if (buscadas.length === 0) return 0

  /** Si una palabra está en el nombre. Un término puede ser de dos palabras
      —«t shirt»—, así que se compara cada trozo con cada palabra del nombre. */
  const estaEnElNombre = (termino: string) =>
    palabras(termino).some((trozo) => delNombre.some((otra) => mismaPalabra(trozo, otra)))

  if (buscadas.every(estaEnElNombre)) return 2

  // EL PELDAÑO DE LOS SINÓNIMOS, CON SU PROPIO DESEMPATE.
  //
  // Dentro de un grupo, el primer término es el que da nombre a la cosa:
  // «tumbler» antes que «bottle». Importa porque «Tumblers & bottles» y
  // «Bottle openers» encajan las dos con «termos» —un abridor de botellas
  // comparte palabra con un termo— y hay que quedarse con una. Cuanto más
  // cerca del principio de su grupo esté el término que coincidió, mejor
  // puntúa, así que los termos van a los termos y no a los abridores.
  let peor = 0
  for (const p of buscadas) {
    const grupo = sinonimosDe(p)
    const donde = grupo.findIndex(estaEnElNombre)
    if (donde < 0) return 0
    peor = Math.max(peor, donde / grupo.length)
  }
  return 1 + 0.5 * (1 - peor)
}

/**
 * De una lista, el que mejor encaja con lo escrito, o nada.
 *
 * Empate a puntos: gana el primero, que es el orden que NYX le ha dado a sus
 * categorías en el panel.
 */
export function mejorCoincidencia<T>(
  consulta: string | null | undefined,
  lista: readonly T[],
  nombreDe: (elemento: T) => string
): T | undefined {
  let elegido: T | undefined
  let mejor = 0
  for (const elemento of lista) {
    const punto = puntuar(consulta, nombreDe(elemento))
    if (punto > mejor) {
      mejor = punto
      elegido = elemento
    }
  }
  return elegido
}

/** Cuántos patrones se mandan a la base como mucho. */
const TOPE_PATRONES = 10

/**
 * TODOS LOS PATRONES CON LOS QUE MERECE LA PENA PREGUNTAR A LA BASE.
 *
 * El primero es lo que se escribió. Detrás van las variantes, porque un
 * producto puede llamarse «Hooded sweatshirt with logo» y la persona haber
 * escrito «hoodies»: sin esto, el `ilike` de «%hoodies%» no lo encuentra
 * jamás.
 *
 *   'hoodies'   → ['%hoodies%', '%hoodie%', '%hooded%', '%sweatshirt%', …]
 *   't shirts'  → ['%t%shirts%', '%tshirts%', '%tshirt%', '%tee%', …]
 *
 * Se corta en diez: cada patrón se pregunta contra cuatro columnas, y una
 * consulta con cien condiciones encima tarda más de lo que vale encontrar un
 * sinónimo del sinónimo.
 */
export function patronesIlike(consulta: string | null | undefined): string[] {
  const trozos = palabras(consulta)
  if (trozos.length === 0) return []

  const patrones = new Set<string>()
  patrones.add(`%${trozos.join('%')}%`)
  // Pegado, por si en la base está escrito junto: «tshirts» para «t shirts».
  if (trozos.length > 1) patrones.add(`%${trozos.join('')}%`)

  for (const palabra of trozos) {
    if (palabra.length < 3) continue
    for (const sinonimo of sinonimosDe(palabra)) {
      if (patrones.size >= TOPE_PATRONES) break
      patrones.add(`%${palabras(sinonimo).join('%')}%`)
    }
  }

  return [...patrones].slice(0, TOPE_PATRONES)
}
