'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import Icono from './Icono'
import VisorFotos from './VisorFotos'
import { textos } from '@/lib/textos'
import type { FotoVista } from '@/lib/demo'
import type { Idioma } from '@/lib/i18n'
import e from './FotosTecnica.module.css'

interface Props {
  /** Las fotos de trabajos hechos, cada una con la suya si no es la de aquí. */
  fotos: FotoVista[]
  /** El nombre de la sección: la técnica de las fotos que no dicen otra. */
  nombre: string
  /** El enlace de WhatsApp, ya montado en el servidor con su mensaje. */
  whatsapp: string
  idioma: Idioma
}

/**
 * Las fotos de una técnica, QUE SE ABREN.
 *
 * Antes eran fotos muertas: un comentario en el código decía que no llevaban a
 * ninguna parte «porque ya están todas aquí». Es verdad que están todas, pero
 * están a 200 píxeles de ancho. Quien ve un bordado y quiere ver el bordado,
 * pulsa. Y si al pulsar no pasa nada, lo que aprende no es que esa foto no se
 * amplía: es que en esta web no se pulsa.
 *
 * El visor vive aparte, en VisorFotos, porque la galería de la ficha del
 * producto abre exactamente igual.
 */
export default function FotosTecnica({ fotos, nombre, whatsapp, idioma }: Props) {
  const [abierta, setAbierta] = useState<number | null>(null)
  const t = textos(idioma)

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

  if (fotos.length === 0) return null

  // El visor abre urls, no fichas: la técnica se enseña en la miniatura.
  const urls = fotos.map((f) => f.url)

  return (
    <>
      <div className={e.galeria}>
        {fotos.map((foto, indice) => (
          <button
            key={foto.url}
            type="button"
            className={e.foto}
            onClick={() => setAbierta(indice)}
            aria-label={`${t.catalogo.ampliar} — ${foto.tecnica ?? nombre} ${indice + 1}`}
          >
            <Image
              src={foto.url}
              alt={`${foto.tecnica ?? nombre} — ${indice + 1}`}
              fill
              sizes="(max-width: 720px) 50vw, 20vw"
            />
            {/* La lupa aparece al pasar por encima. En el teléfono no hay
                «pasar por encima», así que ahí se queda siempre puesta: es la
                única pista de que la foto se abre. */}
            <span className={e.lupa}>
              <Icono nombre="lupa-mas" />
            </span>

            {/* Con qué está hecho ESTE trabajo. Solo cuando no es la técnica
                que da nombre a la sección: repetirla en las nueve fotos de
                una sección que ya se llama así es ruido, y el rótulo deja de
                leerse justo cuando importa. */}
            {foto.tecnica && <span className={e.tecnica}>{foto.tecnica}</span>}
          </button>
        ))}
      </div>

      <VisorFotos
        fotos={urls}
        abierta={abierta}
        nombre={nombre}
        whatsapp={whatsapp}
        idioma={idioma}
        alCerrar={() => setAbierta(null)}
        alMover={mover}
      />
    </>
  )
}
