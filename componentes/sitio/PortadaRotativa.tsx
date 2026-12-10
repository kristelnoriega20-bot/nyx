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
 * A este ritmo la portada se lee de un vistazo y no de una lectura: da para el
 * titular, no para el titular y las tres frases de abajo. Es una decisión
 * tomada a sabiendas —la portada tiene que enseñar que hay dos cosas, no
 * contarlas enteras—, y quien quiera pararse tiene las barritas de abajo y el
 * propio ratón, que para el turno en cuanto entra.
 *
 * LOS TRES SEGUNDOS SE REPARTEN ASÍ, y los números están atados a este:
 *
 *   0,0 → 0,8  la portada entra deslizándose hacia la derecha
 *   0,0 → 2,2  las fotos hacen su zoom lento, y se paran
 *   2,2 → 3,0  quieta, que es cuando de verdad se lee
 *   3,0        empieza a salir y entra la siguiente
 *
 * Si se toca CADA hay que mirar también DESLIZA aquí abajo y la duración del
 * zoom en Secciones.module.css, o la portada se queda moviéndose justo cuando
 * le toca estarse quieta.
 */
const CADA = 3000

/**
 * Lo que tarda en deslizarse de una a otra.
 *
 * Tiene que coincidir con la transición de `.heroFondoActiva` del CSS: es el
 * tiempo que se espera antes de devolver la que acaba de salir a su sitio de
 * espera, a la izquierda. Si aquí fuera menos, se vería cruzar la pantalla de
 * vuelta.
 */
const DESLIZA = 800

interface Props {
  diapositivas: Diapositiva[]
  idioma: Idioma
}

/**
 * LA PORTADA, QUE AHORA SON DOS.
 *
 * La de siempre y la de regalos de Navidad para empresas, deslizándose sola
 * hacia la derecha cada tres segundos.
 *
 * CÓMO SE MUEVE. Las dos están puestas a la vez, una al lado de la otra fuera
 * de la pantalla. La que se ve está en su sitio; las demás esperan a la
 * izquierda, fuera del encuadre. Al cambiar, la que estaba se va hacia la
 * derecha y la nueva entra por la izquierda empujando: todo viaja en el mismo
 * sentido, que es lo que hace que se lea como un deslizamiento y no como dos
 * cosas que se cruzan. La que acaba de salir se devuelve a la izquierda sin
 * animación, ya fuera de la pantalla, lista para su siguiente turno.
 *
 * TRES DECISIONES QUE NO SE VEN PERO SE NOTAN:
 *
 *   · LAS FOTOS DE LAS DOS ESTÁN SIEMPRE PUESTAS. Montarlas y desmontarlas
 *     haría que la segunda portada empezara a descargar sus fotos justo
 *     cuando le toca salir: se vería el negro unos segundos mientras cargan.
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
  /** La que se está yendo por la derecha. `null` cuando no se mueve nada. */
  const [saliendo, setSaliendo] = useState<number | null>(null)
  const [parada, setParada] = useState(false)
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const t = textos(idioma)

  const varias = diapositivas.length > 1

  function cambiar(destino: number) {
    if (destino === activa) return
    setSaliendo(activa)
    setActiva(destino)
  }

  // El turno. Es un temporizador y no un intervalo a propósito: al pulsar una
  // barrita se vuelve a montar con los tres segundos enteros, en vez de
  // cambiar a los cuatro décimas porque el intervalo venía ya corriendo.
  useEffect(() => {
    if (!varias || parada) return

    // Si el sistema pide menos movimiento, la portada no se mueve sola. Las
    // barritas siguen ahí para verlas a mano.
    const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (menosMovimiento.matches) return

    const reloj = setTimeout(() => {
      setSaliendo(activa)
      setActiva((n) => (n + 1) % diapositivas.length)
    }, CADA)

    return () => clearTimeout(reloj)
  }, [varias, parada, activa, diapositivas.length])

  // Devuelve a su sitio de espera la que acaba de salir, cuando ya está fuera
  // de la pantalla. Sin esto se quedaría a la derecha y en su próximo turno
  // entraría desde el lado equivocado.
  useEffect(() => {
    if (saliendo === null) return
    const reloj = setTimeout(() => setSaliendo(null), DESLIZA)
    return () => clearTimeout(reloj)
  }, [saliendo, activa])

  if (diapositivas.length === 0) return null

  const actual = diapositivas[activa] ?? diapositivas[0]

  /** Las flechas recorren las barritas, como en cualquier juego de pestañas. */
  function teclas(evento: React.KeyboardEvent<HTMLDivElement>) {
    const ultimo = diapositivas.length - 1
    let destino: number | null = null

    if (evento.key === 'ArrowRight') destino = activa === ultimo ? 0 : activa + 1
    else if (evento.key === 'ArrowLeft') destino = activa === 0 ? ultimo : activa - 1
    else if (evento.key === 'Home') destino = 0
    else if (evento.key === 'End') destino = ultimo

    if (destino === null) return
    evento.preventDefault()
    cambiar(destino)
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
          className={[
            s.heroFondo,
            i === activa ? s.heroFondoActiva : '',
            i === saliendo ? s.heroFondoSaliendo : '',
          ]
            .filter(Boolean)
            .join(' ')}
          /* Cuántas columnas reparte el ancho. El banner de temporada puede
             quedarse en dos fotos o en una si NYX quita alguna desde el
             panel, y entonces las que quedan ocupan la pantalla entera. */
          style={{ '--hero-columnas': d.fotos.length } as React.CSSProperties}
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
          <div
            className={s.puntos}
            role="tablist"
            aria-label={t.portada.carruselTitulo}
            onKeyDown={teclas}
          >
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
                onClick={() => cambiar(i)}
              >
                {/* La barrita es el hijo del botón; el botón en sí es más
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
