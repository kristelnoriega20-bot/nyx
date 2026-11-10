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
 * Ya no distingue entre personalizable y entrega inmediata: NYX trabaja por
 * encargo y todo pasa por una cotización, así que esa diferencia dejó de
 * existir. Lo que sí se enseña es la TÉCNICA, que es lo que de verdad cambia
 * de un producto a otro.
 *
 * UN SOLO ENLACE, Y ES TODA LA TARJETA. Antes había tres —la foto, el nombre y
 * el botón— los tres al mismo sitio. Para quien ve la pantalla da igual, pero
 * con el tabulador son tres paradas para un producto, y un lector de pantalla
 * lee el mismo destino tres veces. Ahora el enlace es el nombre y se estira
 * por encima de la tarjeta con un ::after, que es lo que la hace clicable
 * entera: una parada, un destino, y se puede pulsar en cualquier parte.
 *
 * Por eso «Ver producto» es un <span> y no un enlace. No es un botón de
 * verdad: es la señal de que la tarjeta lleva a algún sitio.
 */
export default function TarjetaProducto({
  producto,
  variante = 'oscura',
  idioma,
}: Props) {
  const href = ruta(`/catalogo/${producto.slug}`, idioma)
  const t = textos(idioma)

  return (
    <article className={`${estilos.tarjeta} ${estilos[variante]} al-entrar`}>
      <div className={estilos.foto}>
        {producto.imagen ? (
          <Image
            src={producto.imagen}
            alt={producto.nombre}
            fill
            sizes="(max-width: 720px) 50vw, 25vw"
          />
        ) : (
          <span className={estilos.sinFoto}>
            {t.catalogo.fotoPendiente} · {producto.slug}
          </span>
        )}

        {/* La técnica, encima de la foto y no en una línea de texto debajo.
            Es el dato que distingue dos productos que se parecen —una taza
            sublimada de una grabada— y sobre la foto se lee al mirarla, que es
            cuando hace falta. Abajo competía con el nombre por el mismo
            renglón. */}
        {producto.tecnica && <span className={estilos.tecnica}>{producto.tecnica}</span>}
      </div>

      <div className={estilos.cuerpo}>
        {producto.categoria && <div className={estilos.categoria}>{producto.categoria}</div>}

        <Link href={href} className={estilos.nombre}>
          {producto.nombre}
        </Link>

        {variante === 'clara' && producto.descripcion && (
          <div className={estilos.detalle}>{producto.descripcion}</div>
        )}

        {/* Sin precio: NYX trabaja por encargo y el valor depende de cantidad,
            material y acabado. Un numero aqui seria una promesa que la
            cotizacion no puede cumplir. */}
        <div className={estilos.pie}>
          <span className={estilos.accion}>
            {t.catalogo.verProducto}
            <span className={estilos.flecha} aria-hidden="true">
              →
            </span>
          </span>
        </div>
      </div>
    </article>
  )
}
