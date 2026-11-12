'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'

interface Props {
  src: string
  /** Vacío a propósito: es una foto de fondo, no contenido. */
  alt?: string
  /** La clase del contenedor, que es quien se coloca. */
  className?: string
  /** La clase de la foto, para los filtros y recortes de cada sitio. */
  claseImagen?: string
  priority?: boolean
  sizes?: string
  /** Cuánto se acerca como mucho. 0.12 son doce por ciento. */
  acercamiento?: number
  /**
   * DE DÓNDE SALE EL AVANCE. Son dos sitios distintos y necesitan dos cuentas
   * distintas:
   *
   *   · 'asoma' —lo normal— para una foto que está en mitad de la página. El
   *     recorrido va de cuando asoma por abajo a cuando se va por arriba, así
   *     que empieza a tamaño real y se acerca entera mientras se la ve.
   *
   *   · 'cabecera' para la foto que es lo primero de una página. Esa ya está
   *     puesta antes de tocar nada: con la cuenta de arriba saldría ya un 6 %
   *     ampliada nada más entrar, recortada sin que nadie haya bajado. Aquí el
   *     recorrido empieza en cero al cargar y avanza según la foto se va por
   *     arriba.
   */
  modo?: 'asoma' | 'cabecera'
}

/**
 * UNA FOTO DE FONDO QUE SE ACERCA MIENTRAS SE BAJA.
 *
 * No es una animación que arranca y termina: el avance lo manda la posición de
 * la foto en la pantalla. Se acerca al bajar, se para si uno se para y
 * retrocede al subir.
 *
 * POR QUÉ EN JAVASCRIPT Y NO EN CSS. En CSS esto se escribe en cuatro líneas
 * con `animation-timeline: view()`, y así estaba. El problema es que eso solo
 * lo entienden Chrome y los Safari nuevos: en Firefox —y en cualquier
 * navegador de hace dos años— la regla se ignora y queda el respaldo, una
 * animación de unos segundos que corre al cargar la página y termina mucho
 * antes de que nadie llegue a esa parte. El resultado es una foto quieta, que
 * es justo lo que NYX vio y lo que había que arreglar.
 *
 * LO QUE CUESTA, CONTROLADO:
 *
 *   · El `scroll` se escucha en pasivo y solo apunta trabajo para el siguiente
 *     fotograma, así que por mucho que se mueva la rueda se calcula una vez
 *     por fotograma y no cien.
 *   · Mientras la foto no está en pantalla no se calcula nada: un observador
 *     la enciende al asomar y la apaga al salir.
 *   · Si el sistema pide menos movimiento, esto no se enchufa siquiera y la
 *     foto se queda como estaba, a su tamaño.
 *
 * Lo que se escribe es una variable CSS en el contenedor, `--acerque`, que la
 * hoja de estilos usa donde quiera. Así cada sitio decide qué hace con ella
 * —la portada del rincón además la oscurece y la desatura— sin que este
 * componente sepa nada de eso.
 */
export default function FondoConZoom({
  src,
  alt = '',
  className,
  claseImagen,
  priority,
  sizes = '100vw',
  acercamiento = 0.12,
  modo = 'asoma',
}: Props) {
  const caja = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const nodo = caja.current
    if (!nodo) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let pedido = 0
    let dentro = false

    const pintar = () => {
      pedido = 0
      const sitio = nodo.getBoundingClientRect()
      const pantalla = window.innerHeight || document.documentElement.clientHeight
      if (!pantalla) return

      const avance =
        modo === 'cabecera'
          ? // 0 con la foto en su sitio, 1 cuando ha terminado de salir por
            // arriba. Lo que se ve al entrar es la foto entera.
            -sitio.top / (sitio.height || 1)
          : // 0 cuando el borde de arriba de la foto toca el borde de abajo de
            // la pantalla —acaba de asomar— y 1 cuando su borde de abajo toca
            // el de arriba, es decir cuando termina de irse.
            (pantalla - sitio.top) / (pantalla + sitio.height)

      const acotado = Math.min(1, Math.max(0, avance))

      nodo.style.setProperty('--acerque', String(1 + acotado * acercamiento))
    }

    const alMover = () => {
      if (!dentro || pedido) return
      pedido = requestAnimationFrame(pintar)
    }

    const vigia = new IntersectionObserver((entradas) => {
      dentro = entradas.some((e) => e.isIntersecting)
      if (dentro) pintar()
    })
    vigia.observe(nodo)

    window.addEventListener('scroll', alMover, { passive: true })
    window.addEventListener('resize', alMover)
    pintar()

    return () => {
      vigia.disconnect()
      window.removeEventListener('scroll', alMover)
      window.removeEventListener('resize', alMover)
      if (pedido) cancelAnimationFrame(pedido)
    }
  }, [acercamiento, modo])

  return (
    <div ref={caja} className={className}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className={claseImagen}
      />
    </div>
  )
}
