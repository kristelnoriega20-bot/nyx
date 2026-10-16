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
        <strong>Supabase todavía no está conectado.</strong>
        <br />
        Crea un proyecto en supabase.com, copia la URL y la clave anon a{' '}
        <code>.env.local</code> y aplica el esquema con <code>npm run db:push</code>. El
        panel funcionará en cuanto existan esas variables.
      </div>
    )
  }

  console.error('[nyx] el panel no pudo leer la base de datos', error)

  const detalle = motivo(error)

  return (
    <div className={`${e.aviso} ${e.avisoError}`}>
      <strong>No pudimos leer la base de datos.</strong>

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
        Comprueba que el proyecto de Supabase esté activo y que tu usuario tenga fila en{' '}
        <code>perfiles</code>: sin ella, las políticas RLS no devuelven nada.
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
        Falta una tabla, o la API todavía no la ve. Pega{' '}
        <code>supabase/instalacion-completa.sql</code> en el editor SQL de Supabase —se
        puede repetir y no borra nada— y después esta línea, que es la que le dice a la
        API que vuelva a mirar el esquema:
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
        El esquema de la base está por detrás del código. Pega{' '}
        <code>supabase/instalacion-completa.sql</code> en el editor SQL de Supabase —se
        puede repetir y no borra nada— y vuelve a cargar esta página.
        {esContenido && (
          <>
            {' '}
            Después, <code>supabase/contenido-inicial.sql</code>, que es el que llena esa
            parte.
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
