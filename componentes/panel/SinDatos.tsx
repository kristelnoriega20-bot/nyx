import e from '@/app/(admin)/panel/Panel.module.css'

/**
 * Lo que ve el panel cuando no puede leer la base de datos.
 *
 * ENSEÑA EL ERROR REAL, no una suposición.
 *
 * Antes daba siempre el mismo consejo —"revisa que tu usuario tenga fila en
 * `perfiles`"— pasara lo que pasara. Cuando el fallo era otro, ese texto
 * mandaba a buscar por donde no era, y con toda la confianza del mundo. Un
 * mensaje de error que adivina cuesta más tiempo que uno que solo dice "no
 * pude".
 *
 * Las causas probables siguen ahí, pero como pistas y después del motivo, no
 * en su lugar.
 */

/** El mensaje que trae el fallo, mirando también dentro de `cause`. */
function motivo(error: unknown): string | null {
  if (!error) return null

  if (error instanceof Error) {
    // SinConexion envuelve el error de PostgREST: lo interesante está dentro.
    const causa = error.cause
    if (causa) {
      if (typeof causa === 'string') return causa
      if (typeof causa === 'object' && 'message' in causa) {
        return String((causa as { message: unknown }).message)
      }
    }
    return error.message
  }

  return typeof error === 'string' ? error : null
}

export default function SinDatos({ error }: { error: unknown }) {
  const faltaConfigurar =
    !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (faltaConfigurar) {
    return (
      <div className={e.aviso}>
        <strong>Supabase is not connected yet.</strong>
        <br />
        Create a project at supabase.com, copy the URL and the anon key into{' '}
        <code>.env.local</code> and apply the schema with <code>npm run db:push</code>. The
        panel works as soon as those variables exist.
      </div>
    )
  }

  console.error('[nyx] el panel no pudo leer la base de datos', error)

  const detalle = motivo(error)

  return (
    <div className={`${e.aviso} ${e.avisoError}`}>
      <strong>We could not read the database.</strong>

      {detalle && (
        <>
          <br />
          <span style={{ font: '400 11.5px/1.6 ui-monospace, Menlo, monospace' }}>
            {detalle}
          </span>
        </>
      )}

      <br />

      <Pista detalle={detalle} />
    </div>
  )
}

/**
 * Qué hacer, según lo que diga el error.
 *
 * El orden importa: se comprueba de lo más concreto a lo más general, y lo
 * genérico —"revisa `perfiles`"— va al final, solo cuando no se reconoce nada.
 * Al revés, un fallo de esquema se llevaría el consejo de permisos y mandaría
 * a buscar donde no hay nada, que es exactamente lo que pasaba antes.
 */
function Pista({ detalle }: { detalle: string | null }) {
  if (!detalle) {
    return (
      <>
        Check that the Supabase project is running and that your user has a row in{' '}
        <code>perfiles</code>: without it, the RLS policies return nothing.
      </>
    )
  }

  // Los mockups son lo ultimo que se anadio y lo mas probable que falte. Se
  // mira ANTES que lo generico para poder nombrar el archivo corto, de
  // ochenta lineas, en vez del completo, de dos mil: quien abre esta pantalla
  // viene a subir una foto, no a reinstalar el esquema.
  if (/mockups/i.test(detalle)) {
    return (
      <>
        La tabla de los mockups todavia no existe. Pega{' '}
        <code>supabase/mockups.sql</code> en el editor SQL de Supabase y dale a RUN: solo
        anade una tabla, se puede repetir y no borra nada. Despues recarga esta pagina.
      </>
    )
  }

  // La API de Supabase no lee el esquema de la base en cada consulta: trabaja
  // con una copia en memoria. Una tabla recién creada todavía no está en esa
  // copia, y el mensaje habla de "relationship" y "schema cache" como si
  // faltara un permiso. Las dos salidas son la misma orden SQL.
  if (/schema cache|could not find (a relationship|the table)/i.test(detalle)) {
    return (
      <>
        A table is missing, or the API cannot see it yet. Paste{' '}
        <code>supabase/instalacion-completa.sql</code> into the Supabase SQL editor —it can
        be repeated and deletes nothing— and then this line, which tells the API to look at
        the schema again:
        <br />
        <code>notify pgrst, &apos;reload schema&apos;;</code>
      </>
    )
  }

  // Falta una columna o una tabla: en los dos casos el esquema está por
  // detrás del código, y se pone al día con el mismo archivo.
  //
  // Antes una columna que faltaba mandaba a contenido-inicial.sql. Venía de un
  // caso real —ese script añadía `clave` a contenido_media— pero como regla
  // general es falsa: `productos.destacado` falta porque hay una migración sin
  // aplicar, y contenido-inicial no la trae. Un consejo equivocado cuesta más
  // que no dar ninguno, así que ahora se mira de qué tabla habla.
  if (/does not exist|no existe (la relación|la columna)/i.test(detalle)) {
    const esContenido = /contenido_/i.test(detalle)

    return (
      <>
        The database schema is behind the code. Paste{' '}
        <code>supabase/instalacion-completa.sql</code> into the Supabase SQL editor —it can
        be repeated and deletes nothing— and reload this page.
        {esContenido && (
          <>
            {' '}
            Then <code>supabase/contenido-inicial.sql</code>, which is what fills that
            part.
          </>
        )}
      </>
    )
  }

  return (
    <>
      Comprueba que el proyecto de Supabase esté activo y que tu usuario tenga fila en{' '}
      <code>perfiles</code>: sin ella, las políticas RLS no devuelven nada.
    </>
  )
}
