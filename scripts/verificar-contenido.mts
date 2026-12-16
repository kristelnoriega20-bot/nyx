/**
 * Comprueba que el contenido editable y la web hablan del mismo sitio.
 *
 *     npm run verificar:contenido
 *
 * POR QUÉ EXISTE
 *
 * El seed y la portada se habían desincronizado sin que nadie lo notara, y el
 * fallo es de los peores que hay: el panel enseñaba campos que la web no leía.
 * Se editaban, se guardaban sin error y no cambiaba nada en pantalla. Desde el
 * panel es indistinguible de un fallo al guardar.
 *
 * Esto lee las claves que `app/[idioma]/(sitio)/page.tsx` consume de verdad y las
 * compara con las que `supabase/contenido-inicial.sql` inserta. No necesita
 * base de datos: es texto contra texto.
 */

import { readFileSync } from 'node:fs'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

const portada = readFileSync(new URL('../app/[idioma]/(sitio)/page.tsx', import.meta.url), 'utf8')
const sql = readFileSync(new URL('../supabase/contenido-inicial.sql', import.meta.url), 'utf8')

// ---------------------------------------------------------------------------
// Campos de texto
// ---------------------------------------------------------------------------

console.log('')
console.log('Textos editables')

/**
 * Los campos que la portada lee, escritos a mano.
 *
 * Se listan en vez de deducirlos del .tsx a fuerza de expresiones regulares
 * porque la portada los consulta de varias formas —`portada.titular`,
 * `proceso[clave]`, `${clave}-detalle`— y una regex que las cubriera todas
 * sería más frágil que la lista. Si se añade un campo nuevo a la web, se añade
 * aquí, y la prueba avisa si falta en el SQL.
 */
const CAMPOS: Record<string, string[]> = {
  portada: ['etiqueta', 'titular', 'titularEnfasis'],
  'como-funciona': [
    'paso-01', 'paso-01-detalle',
    'paso-02', 'paso-02-detalle',
    'paso-03', 'paso-03-detalle',
    'paso-04', 'paso-04-detalle',
  ],
  empresas: ['titular', 'parrafo', 'etiquetas'],
  nosotros: ['titular', 'parrafo', 'cifra1', 'cifra1Detalle', 'cifra2', 'cifra2Detalle'],
}

for (const [bloque, claves] of Object.entries(CAMPOS)) {
  for (const clave of claves) {
    comprobar(
      `${bloque}.${clave} se carga en la base`,
      sql.includes(`('${bloque}', '${clave}',`)
    )
  }
}

// El otro lado del desajuste: un campo en el SQL que la web no lee sale en el
// panel, se guarda bien y no cambia nada. Es más difícil de detectar que el
// que falta, porque nada falla.
console.log('')
console.log('Campos que nadie lee')

for (const huerfano of ['apoyo', 'botones', 'cifras']) {
  comprobar(
    `'${huerfano}' ya no se inserta`,
    !new RegExp(`\\('(portada|nosotros)', '${huerfano}',`).test(sql)
  )
}

// ---------------------------------------------------------------------------
// Imágenes
// ---------------------------------------------------------------------------

console.log('')
console.log('Imágenes editables')

const HUECOS: Record<string, string[]> = {
  portada: ['hero-1', 'hero-2', 'hero-3'],
  'trabajos-reales': Array.from(
    { length: 12 },
    (_, i) => `mosaico-${String(i + 1).padStart(2, '0')}`
  ),
  // «Cómo funciona» no sale aquí a propósito: esa sección ya no tiene foto.
  // Eran los cuatro pasos junto a una camiseta de muestra con un recuadro que
  // decía «tu logotipo aquí»; ahora el primer paso manda al estudio de diseño,
  // que es donde eso se hace de verdad y con el logotipo de quien mira.
  empresas: ['empresas-foto', 'empresas-video'],
  nosotros: ['nosotros-logo', 'nosotros-foto'],
}

for (const [bloque, claves] of Object.entries(HUECOS)) {
  for (const clave of claves) {
    comprobar(
      `${bloque}/${clave} se carga en la base`,
      sql.includes(`('${bloque}', '${clave}',`)
    )
  }
}

// Que el bloque exista: sin él, el `join` del SQL descarta sus imágenes en
// silencio y la carga parece correcta aunque no inserte nada.
console.log('')
console.log('Bloques')

for (const bloque of ['como-funciona', ...Object.keys(HUECOS)]) {
  comprobar(`el bloque '${bloque}' se crea`, sql.includes(`('${bloque}',`))
}

// El hueco de foto de «cómo funciona» se quitó de los tres sitios a la vez. Si
// vuelve a uno solo, lo de siempre: o el panel ofrece subir una foto que no
// sale, o la web pide una que nadie puede cambiar.
comprobar(
  'la sección de los pasos no carga ninguna foto',
  !/\('como-funciona', '[^']+', '\/assets/.test(sql)
)

// ---------------------------------------------------------------------------
// La portada no debe volver a tener rutas fijas
// ---------------------------------------------------------------------------

console.log('')
console.log('La portada lee de la base')

comprobar('pide las imágenes editables', portada.includes('obtenerMedia()'))

// Las rutas siguen en el archivo como valor por defecto, pero solo dentro de
// una llamada a media(...) o de FOTOS_PORTADA. Una ruta suelta en un src=""
// sería una imagen que el panel no puede cambiar.
const rutasSueltas = [...portada.matchAll(/src="(\/assets\/[^"]+)"/g)].map((m) => m[1])
comprobar(
  'ninguna imagen queda fuera del panel',
  rutasSueltas.length === 0,
  rutasSueltas.join(', ')
)

// ---------------------------------------------------------------------------
// El banner de temporada
//
// Es el caso que más se presta al desajuste de arriba, porque sus textos no
// vienen del SQL: los crea `prepararTemporada` cuando NYX pulsa el botón del
// panel. Un campo que la web lee y la acción no crea sale en blanco; uno que
// la acción crea y la web no lee sale en el panel, se guarda y no hace nada.
// ---------------------------------------------------------------------------

console.log('')
console.log('Banner de temporada')

const acciones = readFileSync(
  new URL('../app/(admin)/panel/acciones.ts', import.meta.url),
  'utf8'
)
const panelInicio = readFileSync(
  new URL('../app/(admin)/panel/inicio/page.tsx', import.meta.url),
  'utf8'
)

/** Los campos del banner, escritos a mano como los de arriba. */
const TEMPORADA = [
  'activa',
  'etiqueta',
  'titular',
  'titularEnfasis',
  'boton',
  'categoria',
  'dato1',
  'dato2',
]

// Lo que la acción crea de verdad, sacado del propio array de acciones.ts.
const bloqueCampos = /const CAMPOS_TEMPORADA = \[([\s\S]*?)\n\]/.exec(acciones)?.[1] ?? ''
const creados = [...bloqueCampos.matchAll(/clave: '([^']+)'/g)].map((m) => m[1])

comprobar('la acción que prepara el banner existe', bloqueCampos !== '')

for (const clave of TEMPORADA) {
  comprobar(`temporada.${clave} lo crea el panel`, creados.includes(clave))
  comprobar(
    `temporada.${clave} lo lee la portada`,
    new RegExp(`temporada\\??\\.${clave}\\b`).test(portada)
  )
}

for (const clave of creados) {
  comprobar(
    `temporada.${clave} no sobra`,
    TEMPORADA.includes(clave),
    'el panel lo enseña y la web no lo lee'
  )
}

// Los tres huecos de foto tienen que llamarse igual en los tres sitios: la
// acción los crea, el panel los enseña y la portada los pinta.
for (const clave of ['temporada-1', 'temporada-2', 'temporada-3']) {
  comprobar(`${clave} lo crea el panel`, acciones.includes(`'${clave}'`))
  comprobar(`${clave} se enseña en el panel`, panelInicio.includes(`'${clave}'`))
  comprobar(`${clave} lo pinta la portada`, portada.includes(`'${clave}'`))
}

// Y los viejos ya no se ofrecen dentro de la portada: ahí se podían rellenar
// pero no vaciar, que es el fallo que NYX reportó.
for (const viejo of ['navidad-1', 'navidad-2', 'navidad-3']) {
  comprobar(
    `${viejo} ya no es un hueco de la portada`,
    !new RegExp(`clave: '${viejo}', etiqueta`).test(panelInicio)
  )
}

console.log('')
console.log(fallos === 0 ? 'Todo correcto.' : `${fallos} comprobacion(es) fallidas.`)
process.exit(fallos === 0 ? 0 : 1)
