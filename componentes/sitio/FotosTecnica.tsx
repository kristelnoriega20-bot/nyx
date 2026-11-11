'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { textos } from '@/lib/textos'
import type { Idioma } from '@/lib/i18n'
import e from './FotosTecnica.module.css'

interface Props {
  /** Las fotos de trabajos hechos con esta técnica. */
  fotos: string[]
  /** El nombre de la técnica, para los textos alternativos. */
  nombre: string
  /** El enlace de WhatsApp, ya montado en el servidor con su mensaje. */
  whatsapp: string
  idioma: Idioma
}

/**
 * Las fotos de una técnica, QUE SE ABREN.
 *
 * Antes eran fotos muertas: un comentario en el código decía que no llevaban
 * a ninguna parte «porque ya están todas aquí». Es verdad que están todas,
 * pero están a 220 píxeles de ancho. Quien ve un bordado y quiere ver el
 * bordado, pulsa. Y si al pulsar no pasa nada, lo que aprende no es que esa
 * foto no se amplía: es que en esta web no se pulsa.
 *
 * Ahora cada una abre a pantalla completa, se pasa con las flechas y lleva
 * dentro el botón de cotizar por WhatsApp, que es lo que se quiere hacer justo
 * después de ver una foto de cerca y que gusta.
 *
 * ES CLIENTE porque hay que pulsar y escuchar el teclado. Las fotos salen en
 * el HTML del servidor igual que antes; lo único que añade el JavaScript es
 * poder abrirlas.
 */
export default function FotosTecnica({ fotos, nombre, whatsapp, idioma }: Props) {
  const [abierta, setAbierta] = useState<number | null>(null)
  const t = textos(idioma)

  const cerrar = useCallback(() => setAbierta(null), [])

  const mover = useCallback(
    (paso: number) => {
      setAbierta((actual) => {
        if (actual === null) return actual
        // Da la vuelta por los dos lados: desde la primera, «anterior» lleva a
        // la última. Un botón que no hace nada en un extremo parece roto.
        return (actual + paso + fotos.length) % fotos.length
      })
    },
    [fotos.length]
  )

  // El teclado, y el bloqueo del fondo.
  //
  // Sin bloquear el scroll del documento, rodar la rueda sobre la foto grande
  // mueve la página de detrás: al cerrar, uno aparece en otro sitio de la
  // página sin saber por qué.
  useEffect(() => {
    if (abierta === null) return

    function tecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') cerrar()
      if (evento.key === 'ArrowRight') mover(1)
      if (evento.key === 'ArrowLeft') mover(-1)
    }

    const desbordeAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', tecla)

    return () => {
      document.body.style.overflow = desbordeAnterior
      document.removeEventListener('keydown', tecla)
    }
  }, [abierta, cerrar, mover])

  if (fotos.length === 0) return null

  return (
    <>
      <div className={e.galeria}>
        {fotos.map((foto, indice) => (
          <button
            key={foto}
            type="button"
            className={e.foto}
            onClick={() => setAbierta(indice)}
            aria-label={`${t.catalogo.ampliar} — ${nombre} ${indice + 1}`}
          >
            <Image
              src={foto}
              alt={`${nombre} — ${indice + 1}`}
              fill
              sizes="(max-width: 720px) 50vw, 20vw"
            />
            {/* La lupa aparece al pasar por encima. En el teléfono no hay
                «pasar por encima», así que ahí se queda siempre puesta: es la
                única pista de que la foto se abre. */}
            <span className={e.lupa} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 17 17" fill="none">
                <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.4" />
                <path d="M11 11L15.5 15.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        ))}
      </div>

      {abierta !== null && (
        <div
          className={e.visor}
          role="dialog"
          aria-modal="true"
          aria-label={nombre}
          /* Pulsar el fondo cierra. El contenido de dentro para el clic, para
             que elegir una flecha no cierre el visor entero. */
          onClick={cerrar}
        >
          <button type="button" className={e.cerrar} onClick={cerrar} aria-label={t.catalogo.cerrarFoto}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M2 2L16 16M16 2L2 16" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>

          <div className={e.marco} onClick={(evento) => evento.stopPropagation()}>
            <div className={e.lienzo}>
              <Image
                src={fotos[abierta]}
                alt={`${nombre} — ${abierta + 1}`}
                fill
                sizes="100vw"
                /* contain y no cover: aquí la foto se mira entera, que es para
                   lo que se ha abierto. Recortarla sería repetir en grande el
                   recorte de la miniatura. */
                style={{ objectFit: 'contain' }}
                priority
              />
            </div>

            <div className={e.pie}>
              {fotos.length > 1 && (
                <div className={e.pasos}>
                  <button type="button" onClick={() => mover(-1)} aria-label={t.catalogo.fotoAnterior}>
                    ‹
                  </button>
                  <span className={e.contador}>
                    {t.catalogo.contadorFoto(abierta + 1, fotos.length)}
                  </span>
                  <button type="button" onClick={() => mover(1)} aria-label={t.catalogo.fotoSiguiente}>
                    ›
                  </button>
                </div>
              )}

              <a href={whatsapp} className={`boton-oro ${e.cotizar}`}>
                {t.producto.cotizarWhatsapp}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
