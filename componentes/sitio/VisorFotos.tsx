'use client'

import { useCallback, useEffect } from 'react'
import Image from 'next/image'
import Icono from './Icono'
import { textos } from '@/lib/textos'
import type { Idioma } from '@/lib/i18n'
import e from './VisorFotos.module.css'

/**
 * Una foto a pantalla completa, con las demás a un paso.
 *
 * Lo usan las fotos de una técnica en el catálogo y la galería de la ficha del
 * producto. Estaba metido dentro del de las técnicas, y cuando la ficha
 * necesitó lo mismo —«galería con miniaturas y ampliación cuando existan
 * varias imágenes»— había dos caminos: copiarlo o sacarlo. Copiado, el día que
 * se arregle algo aquí la ficha se queda con el fallo.
 *
 * NO GUARDA EL ÍNDICE. Lo guarda quien lo abre, porque quien lo abre ya tiene
 * uno: la miniatura elegida en la ficha, la foto pulsada en el catálogo. Con
 * el índice aquí dentro habría dos, y acabarían discrepando.
 */
export default function VisorFotos({
  fotos,
  abierta,
  nombre,
  whatsapp,
  idioma,
  alCerrar,
  alMover,
}: {
  fotos: string[]
  /** Cuál se está viendo. null = cerrado. */
  abierta: number | null
  nombre: string
  /** El enlace de WhatsApp, montado en el servidor con su mensaje. */
  whatsapp: string
  idioma: Idioma
  alCerrar: () => void
  /** +1 o -1. Quien lo recibe da la vuelta por los dos lados. */
  alMover: (paso: number) => void
}) {
  const t = textos(idioma)

  const teclado = useCallback(
    (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar()
      if (evento.key === 'ArrowRight') alMover(1)
      if (evento.key === 'ArrowLeft') alMover(-1)
    },
    [alCerrar, alMover]
  )

  // El teclado, y el bloqueo del fondo.
  //
  // Sin bloquear el scroll del documento, rodar la rueda sobre la foto grande
  // mueve la página de detrás: al cerrar, uno aparece en otro sitio de la
  // página sin saber por qué.
  useEffect(() => {
    if (abierta === null) return

    const desbordeAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', teclado)

    return () => {
      document.body.style.overflow = desbordeAnterior
      document.removeEventListener('keydown', teclado)
    }
  }, [abierta, teclado])

  if (abierta === null || fotos.length === 0) return null

  const indice = Math.min(Math.max(abierta, 0), fotos.length - 1)

  return (
    <div
      className={e.visor}
      role="dialog"
      aria-modal="true"
      aria-label={nombre}
      /* Pulsar el fondo cierra. El contenido de dentro para el clic, para que
         elegir una flecha no cierre el visor entero. */
      onClick={alCerrar}
    >
      <button
        type="button"
        className={`boton-suave ${e.cerrar}`}
        onClick={alCerrar}
        aria-label={t.catalogo.cerrarFoto}
      >
        <Icono nombre="cerrar" />
      </button>

      <div className={e.marco} onClick={(evento) => evento.stopPropagation()}>
        <div className={e.lienzo}>
          <Image
            src={fotos[indice]}
            alt={`${nombre} — ${indice + 1}`}
            fill
            sizes="100vw"
            /* contain y no cover: aquí la foto se mira entera, que es para lo
               que se ha abierto. Recortarla sería repetir en grande el recorte
               de la miniatura. */
            style={{ objectFit: 'contain' }}
            priority
          />
        </div>

        <div className={e.pie}>
          {fotos.length > 1 && (
            <div className={e.pasos}>
              <button
                type="button"
                className={`boton-linea boton-chico ${e.paso}`}
                onClick={() => alMover(-1)}
                aria-label={t.catalogo.fotoAnterior}
              >
                <Icono nombre="izquierda" />
              </button>
              <span className={e.contador}>
                {t.catalogo.contadorFoto(indice + 1, fotos.length)}
              </span>
              <button
                type="button"
                className={`boton-linea boton-chico ${e.paso}`}
                onClick={() => alMover(1)}
                aria-label={t.catalogo.fotoSiguiente}
              >
                <Icono nombre="derecha" />
              </button>
            </div>
          )}

          <a href={whatsapp} className="boton-oro">
            <Icono nombre="whatsapp" />
            {t.producto.cotizarWhatsapp}
          </a>
        </div>
      </div>
    </div>
  )
}
