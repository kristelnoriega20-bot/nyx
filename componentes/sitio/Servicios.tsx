'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { ServicioVista } from '@/lib/servicios'
import { ruta, type Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import s from './Servicios.module.css'

/**
 * Cuántas fotos caben en la rejilla sin que la sección crezca sin medida.
 *
 * Ocho son dos filas llenas en un portátil. Más obligaría a bajar para ver el
 * resto de los servicios, que son el motivo de la sección.
 */
const MAXIMO_FOTOS = 8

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
 * vende NYX, sino CON QUÉ lo hace. Una lista de nombres grandes, con las fotos
 * de uno solo al lado, deja leer los ocho de un vistazo y mirar el que
 * interese; ocho tarjetas iguales obligan a leerlas todas.
 *
 * ES CLIENTE porque hay que tocar. Es el único trozo interactivo de la
 * portada: el resto se renderiza en el servidor y así se queda.
 *
 * SIN ESTADO EN LA DIRECCIÓN a propósito. Cambiar de servicio no toca la URL
 * ni hace una consulta: las fotos de los ocho vienen en el HTML y cambiar solo
 * decide cuál se ve. Mover la URL aquí haría que el botón «atrás» del
 * navegador recorriera los servicios en lugar de volver a la página anterior.
 */
export default function Servicios({ servicios, idioma }: Props) {
  const [activo, setActivo] = useState(0)
  const t = textos(idioma)

  if (servicios.length === 0) return null

  // Si la lista cambiara de tamaño entre renders, el índice podría quedar
  // fuera: el respaldo evita una pantalla en blanco por un detalle.
  const servicio = servicios[activo] ?? servicios[0]
  const fotos = servicio.fotos.slice(0, MAXIMO_FOTOS)

  return (
    <div className={s.bloque}>
      {/* La lista. role="tablist" y no una lista normal porque es lo que es:
          cada nombre enseña un panel distinto sin cambiar de página. */}
      <div className={s.lista} role="tablist" aria-label={t.servicios.titulo}>
        {servicios.map((item, i) => (
          <button
            key={item.nombre}
            type="button"
            role="tab"
            id={`servicio-${i}`}
            aria-selected={i === activo}
            aria-controls="servicio-panel"
            className={`${s.nombre} ${i === activo ? s.nombreActivo : ''}`}
            onClick={() => setActivo(i)}
          >
            <span className={s.indice}>{String(i + 1).padStart(2, '0')}</span>
            <span className={s.nombreTexto}>{item.nombre}</span>
          </button>
        ))}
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
        {servicio.descripcion && <p className={s.descripcion}>{servicio.descripcion}</p>}

        {fotos.length > 0 ? (
          <div className={s.fotos}>
            {fotos.map((url, i) => (
              <div key={url} className={s.foto} style={{ animationDelay: `${i * 0.05}s` }}>
                <Image
                  src={url}
                  alt={`${servicio.nombre} — ${t.portada.trabajoAlt}`}
                  fill
                  sizes="(max-width: 720px) 45vw, 22vw"
                />
              </div>
            ))}
          </div>
        ) : (
          // Un servicio sin ninguna foto ni categoría detrás. Mejor decirlo que
          // dejar un hueco: el hueco parece un error de carga.
          <p className={s.sinFotos}>{t.servicios.sinFotos}</p>
        )}

        {servicio.categorias.length > 0 && (
          <div className={s.categorias}>
            <span className={s.categoriasEtiqueta}>{t.servicios.disponibleEn}</span>
            {servicio.categorias.map((c) => (
              <Link
                key={c.slug}
                href={ruta(`/catalogo?categoria=${c.slug}&tecnica=${encodeURIComponent(servicio.nombre)}`, idioma)}
                className={s.categoriaEnlace}
              >
                {c.nombre}
              </Link>
            ))}
          </div>
        )}

        <Link
          href={ruta(`/catalogo?tecnica=${encodeURIComponent(servicio.nombre)}`, idioma)}
          className={s.enlaceVer}
        >
          {t.servicios.ver(servicio.nombre)}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>
    </div>
  )
}
