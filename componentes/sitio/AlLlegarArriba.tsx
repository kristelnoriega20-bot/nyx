'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

/**
 * CADA PÁGINA SE ABRE POR ARRIBA.
 *
 * EL PROBLEMA. Quien iba bajando por el catálogo y pulsaba un producto no
 * aterrizaba en el principio de la ficha: aterrizaba a la altura a la que
 * estaba leyendo, en mitad de la página, con el nombre y la foto del producto
 * por encima del borde de la pantalla. Parecía que la web se había quedado a
 * medias. Lo mismo al entrar al catálogo desde una tarjeta de la portada.
 *
 * LA CAUSA. Next lleva esto solo y lo hace bien casi siempre —probado: entrar
 * a My 3D Corner, o cambiar de categoría dentro del catálogo, sí van arriba—,
 * pero se le escapa en las dos rutas que tienen un `loading.tsx`: el catálogo
 * y la ficha de producto. Son justo las dos que enseñan un esqueleto mientras
 * cargan, y con ese esqueleto por medio Next da por bueno el sitio donde ya
 * estaba y no mueve nada. Son también las dos de las que se quejó NYX.
 *
 * El esqueleto no se quita: es lo que contesta al dedo mientras llega la
 * página de verdad, y en un teléfono con mala cobertura eso es la diferencia
 * entre «ya va» y «no ha pasado nada». Se queda, y el sitio se corrige aquí.
 *
 * LO QUE NO HACE, que es tan importante como lo que hace:
 *
 *   · AL VOLVER ATRÁS NO TOCA NADA. Quien mira un producto y le da a la
 *     flecha de atrás quiere volver a donde estaba en la lista, no al
 *     principio del catálogo. Esa vuelta la devuelve el navegador a su sitio,
 *     y aquí lo único que hace falta es no estorbar: se avisa con `popstate`,
 *     que es lo que dispara una vuelta atrás y no un enlace normal.
 *   · NO TOCA LOS ENLACES A UN TROZO CONCRETO. El de las preguntas del pie
 *     lleva a `/#preguntas` y tiene que caer en las preguntas.
 *   · NO TOCA LA PRIMERA CARGA. Entrar escribiendo la dirección ya empieza
 *     arriba, y si la dirección traía un `#`, en su trozo.
 */
export default function AlLlegarArriba() {
  const ruta = usePathname()
  const primera = useRef(true)
  const volviendo = useRef(false)

  useEffect(() => {
    const marcar = () => {
      volviendo.current = true
      // Se limpia sola. El efecto de abajo corre en cuanto la nueva página se
      // monta, mucho antes de medio segundo; esto es solo para que la marca no
      // se quede puesta y acabe tapando el siguiente enlace que se pulse.
      window.setTimeout(() => {
        volviendo.current = false
      }, 500)
    }

    window.addEventListener('popstate', marcar)
    return () => window.removeEventListener('popstate', marcar)
  }, [])

  useEffect(() => {
    if (primera.current) {
      primera.current = false
      return
    }
    if (volviendo.current) return
    if (window.location.hash) return

    // Sin transición: esto no es un gesto que se enseña, es el sitio donde la
    // página tenía que haber aparecido. Un deslizamiento desde la mitad haría
    // pensar que algo se ha movido solo.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [ruta])

  return null
}
