'use client'

import { useEffect } from 'react'

/**
 * Deja la vista donde estabas antes de guardar.
 *
 * Las acciones del panel terminan redirigiendo, así que cada cambio recarga la
 * pantalla. La dirección lleva un `#ancla` al bloque que se estaba editando y
 * en teoría el navegador salta ahí solo — pero con el enrutador de Next no
 * siempre pasa: una redirección desde una Server Action puede llegar con el
 * scroll puesto arriba, y entonces subir una foto parece haber perdido el
 * sitio aunque el bloque esté abierto más abajo.
 *
 * Esto lo asegura sin depender de ello. Son cuatro líneas y hacen que "guardar
 * no me mueva de aquí" sea cierto siempre en vez de casi siempre.
 *
 * `instant` a propósito: la página se acaba de cargar, así que no hay un
 * recorrido que seguir con la vista. Un desplazamiento suave desde arriba solo
 * añadiría medio segundo de viaje a un sitio en el que ya deberías estar.
 */
export default function SaltarA({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [id])

  return null
}
