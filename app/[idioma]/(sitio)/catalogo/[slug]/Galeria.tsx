'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import Icono from '@/componentes/sitio/Icono'
import VisorFotos from '@/componentes/sitio/VisorFotos'
import { textos } from '@/lib/textos'
import type { Idioma } from '@/lib/i18n'
import estilos from './Producto.module.css'

/**
 * Las fotos del producto: una grande, las demás debajo, y todas se abren.
 *
 * LA GRANDE TAMBIÉN SE PULSA. Antes era una imagen y ya: las miniaturas
 * cambiaban cuál se veía, pero la foto grande no hacía nada. En una ficha de
 * producto eso es justo lo contrario de lo que se espera: la foto grande es lo
 * primero que alguien toca para ver el detalle de un bordado o la textura de
 * una pieza impresa.
 *
 * El visor es el mismo que usan las fotos de técnica del catálogo.
 */
export default function Galeria({
  fotos,
  nombre,
  whatsapp,
  idioma,
}: {
  fotos: string[]
  nombre: string
  /** El enlace de WhatsApp del producto, montado en el servidor. */
  whatsapp: string
  idioma: Idioma
}) {
  const [activa, setActiva] = useState(0)
  const [abierta, setAbierta] = useState<number | null>(null)
  const t = textos(idioma)

  const mover = useCallback(
    (paso: number) => {
      setAbierta((actual) => {
        if (actual === null) return actual
        const siguiente = (actual + paso + fotos.length) % fotos.length
        // La miniatura marcada sigue a la foto abierta: al cerrar, la grande
        // es la última que se estaba mirando y no la de antes de abrir.
        setActiva(siguiente)
        return siguiente
      })
    },
    [fotos.length]
  )

  if (fotos.length === 0) {
    return (
      <div className={estilos.principal} aria-label={`No photos of ${nombre}`}>
        <span className={estilos.sinFoto}>photo coming soon</span>
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        className={estilos.principal}
        onClick={() => setAbierta(activa)}
        aria-label={t.catalogo.ampliar}
      >
        <Image
          src={fotos[activa]}
          alt={nombre}
          fill
          priority
          sizes="(max-width: 900px) 100vw, 50vw"
        />
        <span className={estilos.lupa}>
          <Icono nombre="lupa-mas" />
        </span>
      </button>

      {fotos.length > 1 && (
        <div className={estilos.miniaturas}>
          {fotos.map((foto, i) => (
            <button
              key={foto}
              type="button"
              className={estilos.miniatura}
              data-activa={i === activa}
              onClick={() => setActiva(i)}
              aria-label={`View photo ${i + 1} of ${nombre}`}
              aria-pressed={i === activa}
            >
              <Image src={foto} alt="" fill sizes="120px" />
            </button>
          ))}
        </div>
      )}

      <VisorFotos
        fotos={fotos}
        abierta={abierta}
        nombre={nombre}
        whatsapp={whatsapp}
        idioma={idioma}
        alCerrar={() => setAbierta(null)}
        alMover={mover}
      />
    </div>
  )
}
