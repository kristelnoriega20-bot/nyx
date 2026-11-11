import Link from 'next/link'
import Image from 'next/image'
import type { ProductoVista } from '@/lib/demo'
import { ruta, type Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import estilos from './TarjetaProducto.module.css'

interface Props {
  producto: ProductoVista
  /** "oscura" sobre las secciones negras, "clara" sobre las de fondo claro. */
  variante?: 'oscura' | 'clara'
  idioma: Idioma
}

/**
 * Una ficha de producto en una rejilla.
 *
 * SIN CAJA. Antes era una tarjeta de verdad: recuadro, fondo propio, una
 * etiqueta con la técnica encima de la foto, una raya y un botón «Ver
 * producto». Seis adornos alrededor de una foto, repetidos doce veces en el
 * catálogo. Lo que se miraba eran los recuadros.
 *
 * Ahora queda la foto sobre el fondo de la sección y, debajo, el nombre y una
 * línea con la categoría y la técnica. Nada más. Es lo que hacen los catálogos
 * caros, y no por gusto: cuando se quita el marco, lo único que queda para
 * mirar es el producto, que es lo que se vende.
 *
 * UN SOLO ENLACE, Y ES TODA LA TARJETA. El enlace es el nombre y se estira por
 * encima con un ::after. Antes había tres al mismo sitio —la foto, el nombre y
 * el botón—: tres paradas del tabulador y el mismo destino leído tres veces
 * por un lector de pantalla.
 */
export default function TarjetaProducto({
  producto,
  variante = 'oscura',
  idioma,
}: Props) {
  const href = ruta(`/catalogo/${producto.slug}`, idioma)
  const t = textos(idioma)

  // Categoría y técnica en la misma línea, separadas por un punto medio. Si
  // falta una, no queda ni el separador suelto ni la línea vacía.
  const pie = [producto.categoria, producto.tecnica].filter(Boolean).join(' · ')

  return (
    <article className={`${estilos.tarjeta} ${estilos[variante]} al-entrar`}>
      <div className={`${estilos.foto} ${producto.imagen ? '' : estilos.fotoVacia}`}>
        {producto.imagen ? (
          <Image
            src={producto.imagen}
            alt={producto.nombre}
            fill
            sizes="(max-width: 720px) 50vw, 25vw"
          />
        ) : (
          <span className={estilos.sinFoto}>{t.catalogo.fotoPendiente}</span>
        )}
      </div>

      <Link href={href} className={estilos.nombre}>
        {producto.nombre}
      </Link>

      {pie && <div className={estilos.meta}>{pie}</div>}

      {variante === 'clara' && producto.descripcion && (
        <div className={estilos.detalle}>{producto.descripcion}</div>
      )}
    </article>
  )
}
