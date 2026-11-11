import Link from 'next/link'
import Image from 'next/image'
import Icono from './Icono'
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
 * SIN CAJA. La foto va sobre el fondo de la sección y, debajo, el nombre y una
 * línea con la categoría y la técnica. Cuando se quita el marco, lo único que
 * queda para mirar es el producto, que es lo que se vende.
 *
 * UN SOLO ENLACE, Y ES TODA LA TARJETA. El enlace es el nombre y se estira por
 * encima con un ::after. Tres enlaces al mismo sitio —la foto, el nombre y un
 * botón— son tres paradas del tabulador y el mismo destino leído tres veces
 * por un lector de pantalla.
 *
 * SE NOTA QUE SE PULSA. Antes, lo único que decía que la tarjeta era un enlace
 * era que el nombre cambiaba de color al pasar por encima, y en una pantalla
 * táctil eso no existe. Ahora la foto se acerca, aparece una pastilla con una
 * flecha, y en táctil esa pastilla está siempre puesta.
 *
 * LA DIRECCIÓN, CON RESPALDO. Si el producto no tiene slug escrito —pasa con
 * los que se crearon antes de que el panel lo generara solo—, se enlaza por su
 * id. Sin esto, la tarjeta apuntaba a /catalogo/ y pulsarla devolvía al
 * catálogo: el «pulso un producto y no pasa nada».
 */
export default function TarjetaProducto({
  producto,
  variante = 'oscura',
  idioma,
}: Props) {
  const destino = (producto.slug ?? '').trim() || producto.id
  const href = ruta(`/catalogo/${encodeURIComponent(destino)}`, idioma)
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

        {/* La pastilla que dice que esto se pulsa. El texto solo aparece donde
            hay ratón; en el teléfono se queda la flecha sola, que ocupa una
            esquina en vez de un tercio de la foto. */}
        <span className={estilos.pastilla} aria-hidden="true">
          <span className={estilos.pastillaTexto}>{t.catalogo.verProducto}</span>
          <Icono nombre="flecha" />
        </span>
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
