/**
 * COMPARAR LO QUE SE ESCRIBE EN LA LUPA CON LO QUE HAY EN LA BASE.
 *
 * Quien busca escribe lo que ve y como le sale: «t shirts» cuando la categoría
 * se llama «T-shirts», «tshirts» del tirón, «Gorras» con mayúscula o «cap» en
 * singular cuando la categoría es «Caps».
 *
 * Comparar esas cadenas tal cual —que es lo que se hacía— falla en todos esos
 * casos menos en el último, y falla en silencio: la web contesta «no
 * encontramos nada» y quien pregunta se queda convencido de que NYX no hace
 * camisetas. El guion de «T-shirts» no es un detalle de escritura, es la
 * diferencia entre vender y no vender.
 */

/**
 * Deja un texto en lo que de verdad importa para compararlo: sin mayúsculas,
 * sin tildes y con cualquier signo —guiones, puntos, comas, el símbolo &—
 * convertido en un espacio.
 *
 *   'T-shirts'      → 't shirts'
 *   'Tumblers & bottles' → 'tumblers bottles'
 *   'Sublimación'   → 'sublimacion'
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

/**
 * Si lo escrito y un nombre son «lo mismo» para una persona.
 *
 * Vale que uno contenga al otro en cualquiera de los dos sentidos: «cap»
 * encuentra «Caps» y «caps» encuentra «Cap». Y se compara dos veces, con
 * espacios y sin ellos, para que «tshirts» encuentre «T-shirts» igual que
 * «t shirts».
 *
 * PIDE DOS LETRAS como mínimo. Con una, cualquier cosa contiene a cualquier
 * cosa y buscar «a» filtraría por la primera categoría de la lista.
 */
export function seParecen(consulta: string | null | undefined, nombre: string | null | undefined): boolean {
  const q = normalizar(consulta)
  const n = normalizar(nombre)
  if (q.length < 2 || n.length === 0) return false

  if (n.includes(q) || q.includes(n)) return true

  const qPegado = q.replace(/ /g, '')
  const nPegado = n.replace(/ /g, '')
  return nPegado.includes(qPegado) || qPegado.includes(nPegado)
}

/**
 * El patrón para un `ilike` de Postgres.
 *
 * Mete un comodín entre cada palabra, que es lo que hace que «t shirts»
 * encuentre «T-shirts» sin tener que saber qué signo hay en medio:
 *
 *   't shirts'  → '%t%shirts%'
 *   'hoodies'   → '%hoodies%'
 *
 * Devuelve cadena vacía si no queda nada que buscar, y entonces quien llama no
 * filtra: una búsqueda vacía tiene que enseñar el catálogo entero, no ninguno.
 *
 * De paso, al normalizar desaparecen los caracteres que rompen la sintaxis de
 * los filtros de PostgREST —la coma, los paréntesis—, así que no hay que
 * limpiarlos a mano después.
 */
export function patronIlike(consulta: string | null | undefined): string {
  const palabras = normalizar(consulta).split(' ').filter(Boolean)
  return palabras.length > 0 ? `%${palabras.join('%')}%` : ''
}
