'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import s from './Secciones.module.css'

/** Una de las portadas: sus fotos, su titular y sus botones. */
export interface Diapositiva {
  /** Identificador estable para las claves de React. */
  id: string
  etiqueta: string
  titular: string
  /** La segunda línea del titular, en itálica. */
  titularEnfasis: string
  fotos: { clave: string; src: string; alt: string }[]
  botones: { texto: string; href: string; principal: boolean }[]
  /** La fila de tres frases bajo los botones. */
  datos: string[]
}

/**
 * Cada cuánto cambia sola.
 *
 * Tres segundos, que es lo que pidió NYX. Empezó en siete, pasó por cuatro y
 * medio y se quedó aquí.
 *
 * A este ritmo la portada se lee de un vistazo y no de una lectura: da para
 * el titular, no para el titular y las tres frases de abajo. Es una decisión
 * tomada a sabiendas —la portada tiene que enseñar que hay dos cosas, no
 * contarlas enteras—, y quien quiera pararse tiene las barritas de abajo y
 * el propio ratón, que para el turno en cuanto entra.
 *
 * Por eso el fundido también se acorta: medio segundo de los tres. Con los
 * 0,7 de antes, una cuarta parte del turno era una portada a medio pintar.
 */
const CADA = 3000

interface Props {
  diapositivas: Diapositiva[]
  idioma: Idioma
}

/**
 * LA PORTADA, QUE AHORA SON DOS.
 *
 * La de siempre y la de regalos de Navidad para empresas, cambiando sola cada
 * tres segundos.
 *
 * TRES DECISIONES QUE NO SE VEN PERO SE NOTAN:
 *
 *   · LAS FOTOS DE LAS DOS ESTÁN SIEMPRE PUESTAS, una encima de otra, y lo
 *     que cambia es la opacidad. Montarlas y desmontarlas haría que la
 *     segunda portada empezara a descargar sus fotos justo cuando le toca
 *     salir: se vería el negro unos segundos mientras cargan.
 *
 *   · EL TEXTO, EN CAMBIO, SE MONTA Y SE DESMONTA. Así solo hay un <h1> en la
 *     página —dos titulares, uno escondido, es lo que confunde a Google y a un
 *     lector de pantalla— y de paso la animación de entrada arranca sola cada
 *     vez, porque React monta un bloque nuevo.
 *
 *   · SE PARA AL PASAR EL RATÓN O AL LLEGAR CON EL TABULADOR, y no arranca
 *     siquiera si el sistema pide menos animaciones. Una portada que se mueve
 *     sola mientras se está leyendo o pulsando un botón es una portada que te
 *     quita el botón de debajo del dedo.
 *
 * Con una sola diapositiva se comporta como la portada de toda la vida: ni
 * temporizador, ni puntos, ni nada que tocar.
 */
export default function PortadaRotativa({ diapositivas, idioma }: Props) {
  const [activa, setActiva] = useState(0)
  const [parada, setParada] = useState(false)
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const t = textos(idioma)

  const varias = diapositivas.length > 1

  useEffect(() => {
    if (!varias || parada) return

    // Si el sistema pide menos movimiento, la portada no se mueve sola. Los
    // puntos siguen ahí para verlas a mano.
    const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (menosMovimiento.matches) return

    const reloj = setInterval(
      () => setActiva((n) => (n + 1) % diapositivas.length),
      CADA
    )
    return () => clearInterval(reloj)
  }, [varias, parada, diapositivas.length])

  if (diapositivas.length === 0) return null

  const actual = diapositivas[activa] ?? diapositivas[0]

  /** Las flechas recorren los puntos, como en cualquier juego de pestañas. */
  function teclas(evento: React.KeyboardEvent<HTMLDivElement>) {
    const ultimo = diapositivas.length - 1
    let destino: number | null = null

    if (evento.key === 'ArrowRight') destino = activa === ultimo ? 0 : activa + 1
    else if (evento.key === 'ArrowLeft') destino = activa === 0 ? ultimo : activa - 1
    else if (evento.key === 'Home') destino = 0
    else if (evento.key === 'End') destino = ultimo

    if (destino === null) return
    evento.preventDefault()
    setActiva(destino)
    botones.current[destino]?.focus()
  }

  return (
    <section
      className={s.hero}
      aria-roledescription="carousel"
      aria-label={t.portada.carruselTitulo}
      onMouseEnter={() => setParada(true)}
      onMouseLeave={() => setParada(false)}
      onFocusCapture={() => setParada(true)}
      onBlurCapture={() => setParada(false)}
    >
      {diapositivas.map((d, i) => (
        <div
          key={d.id}
          className={`${s.heroFondo} ${i === activa ? s.heroFondoActivo : ''}`}
          aria-hidden={i !== activa}
        >
          {d.fotos.map((foto, j) => (
            <div key={foto.clave} className={s.heroImagen}>
              <Image
                src={foto.src}
                alt={foto.alt}
                fill
                /* Solo la primera foto de la primera portada: es la única que
                   se ve antes de que nadie toque nada. */
                priority={i === 0 && j === 0}
                sizes="(max-width: 720px) 100vw, 33vw"
              />
            </div>
          ))}
        </div>
      ))}

      <div className={s.heroVelo} />

      <div className={s.heroContenido}>
        {/* La clave remonta el bloque al cambiar de portada, y con él vuelve a
            arrancar la animación de entrada. */}
        <div key={actual.id} className={s.heroTexto}>
          <span className={s.etiqueta}>{actual.etiqueta}</span>
          <h1 className={s.heroTitulo}>
            {actual.titular}
            <br />
            <em>{actual.titularEnfasis}</em>
          </h1>

          <div className={s.botones}>
            {actual.botones.map((boton) => (
              <Link
                key={boton.href}
                href={boton.href}
                className={boton.principal ? 'boton-oro' : 'boton-linea'}
                style={boton.principal ? undefined : { borderColor: 'rgba(255,255,255,.35)' }}
              >
                {boton.texto}
              </Link>
            ))}
          </div>

          <div className={s.heroDatos}>
            {actual.datos.map((dato) => (
              <div key={dato} className={s.heroDato}>
                {dato}
              </div>
            ))}
          </div>
        </div>

        {varias && (
          <div className={s.puntos} role="tablist" aria-label={t.portada.carruselTitulo} onKeyDown={teclas}>
            {diapositivas.map((d, i) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={i === activa}
                aria-label={t.portada.carruselIr(i + 1)}
                tabIndex={i === activa ? 0 : -1}
                ref={(el) => {
                  botones.current[i] = el
                }}
                className={`${s.punto} ${i === activa ? s.puntoActivo : ''}`}
                onClick={() => setActiva(i)}
              >
                {/* La barrita es el ::after del botón; el botón en sí es más
                    grande que ella para que se pueda pulsar con el dedo. */}
                <span className={s.puntoBarra} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
