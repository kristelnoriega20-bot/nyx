'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import Icono from './Icono'
import VisorFotos from './VisorFotos'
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
            <span className={e.lupa}>
              <Icono nombre="lupa-mas" />
            </span>
          </button>
        ))}
      </div>

      <VisorFotos
        fotos={fotos}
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
