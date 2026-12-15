'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { ServicioVista } from '@/lib/servicios'
import { ruta, type Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import Icono from './Icono'
import s from './Servicios.module.css'

/**
 * Cuántas fotos se enseñan de cada servicio.
 *
 * TRES. Eran cuatro, y cuatro no es un número que se pueda repartir bien en un
 * teléfono: salían dos y dos, o tres arriba y una suelta debajo. Con tres hay
 * una composición que funciona en las dos anchuras —una grande y dos debajo en
 * el teléfono, tres en fila en el escritorio— y además se ven más grandes.
 */
const MAXIMO_FOTOS = 3

interface Props {
  servicios: ServicioVista[]
  idioma: Idioma
}

/**
 * «Lo que hacemos»: la lista de servicios, y al tocar uno sus fotos.
 *
 * POR QUÉ NO ES UNA REJILLA DE TARJETAS. La portada ya tiene dos rejillas de
 * fotos antes de esta sección —categorías y destacados— y una tercera se lee
 * como más de lo mismo. Aquí lo que hay que entender es otra cosa: no QUÉ
 * vende NYX, sino CON QUÉ lo hace. Una lista de nombres, con las fotos de uno
 * solo al lado, deja leer los ocho de un vistazo y mirar el que interese.
 *
 * LO QUE CAMBIÓ. La lista eran nombres sueltos sobre el negro y el panel era
 * texto y fotos flotando al lado, sin nada que los separase: ocho renglones
 * grises y un hueco. Ahora cada servicio es una fila con su superficie, y lo
 * que se abre es una ficha con borde, con su título, sus fotos y un pie. Se
 * ve dónde se toca y dónde empieza y acaba lo que se ha abierto.
 *
 * ES CLIENTE porque hay que tocar. Es el único trozo interactivo de la
 * portada: el resto se renderiza en el servidor y así se queda.
 *
 * SIN ESTADO EN LA DIRECCIÓN a propósito. Cambiar de servicio no toca la URL
 * ni hace una consulta: las fotos de todos vienen en el HTML y cambiar solo
 * decide cuál se ve. Mover la URL aquí haría que el botón «atrás» del
 * navegador recorriera los servicios en lugar de volver a la página anterior.
 */
export default function Servicios({ servicios, idioma }: Props) {
  const [activo, setActivo] = useState(0)
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const t = textos(idioma)

  if (servicios.length === 0) return null

  // Si la lista cambiara de tamaño entre renders, el índice podría quedar
  // fuera: el respaldo evita una pantalla en blanco por un detalle.
  const servicio = servicios[activo] ?? servicios[0]
  const fotos = servicio.fotos.slice(0, MAXIMO_FOTOS)

  /**
   * Las flechas recorren la lista, como en cualquier juego de pestañas.
   *
   * Hace falta porque los botones que no están abiertos se quitan del paso del
   * tabulador —si no, llegar al panel desde el teclado serían ocho tabuladores—
   * y sin flechas no habría forma de llegar a ellos.
   */
  function teclas(evento: React.KeyboardEvent<HTMLDivElement>) {
    const ultimo = servicios.length - 1
    let destino: number | null = null

    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      destino = activo === ultimo ? 0 : activo + 1
    } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      destino = activo === 0 ? ultimo : activo - 1
    } else if (evento.key === 'Home') {
      destino = 0
    } else if (evento.key === 'End') {
      destino = ultimo
    }

    if (destino === null) return
    evento.preventDefault()
    setActivo(destino)
    botones.current[destino]?.focus()
  }

  return (
    <div className={s.bloque}>
      {/* La lista. role="tablist" y no una lista normal porque es lo que es:
          cada nombre enseña un panel distinto sin cambiar de página. */}
      <div className={s.carril}>
        <div className={s.lista} role="tablist" aria-label={t.servicios.titulo} onKeyDown={teclas}>
          {servicios.map((item, i) => (
            <button
              key={item.nombre}
              type="button"
              role="tab"
              id={`servicio-${i}`}
              aria-selected={i === activo}
              aria-controls="servicio-panel"
              tabIndex={i === activo ? 0 : -1}
              ref={(el) => {
                botones.current[i] = el
              }}
              className={`${s.nombre} ${i === activo ? s.nombreActivo : ''}`}
              onClick={() => setActivo(i)}
            >
              <span className={s.nombreTexto}>{item.nombre}</span>
              <span className={s.marca} aria-hidden="true">
                <Icono nombre="flecha" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div
        className={s.panel}
        role="tabpanel"
        id="servicio-panel"
        aria-labelledby={`servicio-${activo}`}
        /* La clave fuerza a React a montar un panel nuevo al cambiar de
           servicio, y con él vuelve a arrancar la animación de entrada. Sin
           esto el texto y las fotos se sustituyen sin más y el cambio no se
           nota: parece que no ha pasado nada. */
        key={servicio.nombre}
      >
        {/* El nombre del servicio, OTRA VEZ, también en el escritorio.
            Antes solo salía en el teléfono, porque en el escritorio ya estaba
            en la lista de al lado. Pero ahora lo que se abre es una ficha con
            borde, y una ficha sin título empieza por un párrafo suelto: no se
            sabe de qué habla hasta mirar a la izquierda y buscar cuál está
            encendido. */}
        <header className={s.cabeceraPanel}>
          <h3 className={s.tituloPanel}>{servicio.nombre}</h3>
          {servicio.descripcion && <p className={s.descripcion}>{servicio.descripcion}</p>}
        </header>

        {/* Un servicio sin ninguna foto no dice nada en su lugar. Decía
            «todavía no hay fotos de esta técnica, escríbenos y te enseñamos
            trabajos», y eso es contarle al cliente lo que falta por subir.
            La ficha se queda con su texto y su botón, que es con lo que se
            sigue adelante. */}
        {fotos.length > 0 && (
          <div className={s.fotos}>
            {fotos.map((foto, i) => (
              <div
                key={foto.url}
                className={s.foto}
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <Image
                  src={foto.url}
                  alt={`${foto.tecnica ?? servicio.nombre} — ${t.portada.trabajoAlt}`}
                  fill
                  sizes="(max-width: 720px) 92vw, 24vw"
                />
              </div>
            ))}
          </div>
        )}

        {/* EL PIE SOLO SALE SI LLEVA A ALGUNA PARTE.

            Las dos cosas que hay aquí —en qué categorías se hace y el botón de
            "ver todo lo que hacemos en X"— llevan al catálogo filtrado por
            esta técnica. Mientras no haya ni un producto con ella, las dos
            llevan a la misma pantalla: "no encontramos nada con esos filtros".

            Un botón que no lleva a ninguna parte es peor que no tener botón:
            el que lo pulsa se lleva la impresión de que la web está rota, no
            de que esa técnica todavía no tiene fotos subidas. La técnica sigue
            entera arriba —su nombre, su texto y sus fotos—, que es lo que se
            vino a ver. */}
        {servicio.hayProductos && (
          <footer className={s.pie}>
            {servicio.categorias.length > 0 && (
              <p className={s.categorias}>
                {t.servicios.disponibleEn}{' '}
                {servicio.categorias.map((c, i) => (
                  <span key={c.slug}>
                    {i > 0 && <span className={s.separador}> · </span>}
                    <Link
                      href={ruta(
                        `/catalogo?categoria=${c.slug}&tecnica=${encodeURIComponent(servicio.nombre)}`,
                        idioma
                      )}
                      className={s.categoriaEnlace}
                    >
                      {c.nombre}
                    </Link>
                  </span>
                ))}
              </p>
            )}

            <Link
              href={ruta(`/catalogo?tecnica=${encodeURIComponent(servicio.nombre)}`, idioma)}
              className={`boton-linea boton-chico ${s.enlaceVer}`}
            >
              {t.servicios.ver(servicio.nombre)}
              <Icono nombre="flecha" />
            </Link>
          </footer>
        )}
      </div>
    </div>
  )
}
