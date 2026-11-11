import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  obtenerCatalogo,
  obtenerContacto,
  obtenerProducto,
  obtenerSlugsDeProductos,
  enlaceWhatsapp,
} from '@/lib/consultas'
import TarjetaProducto from '@/componentes/sitio/TarjetaProducto'
import { IDIOMAS, ruta, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import { urlCompleta } from '@/lib/sitio'
import Galeria from './Galeria'
import e from './Producto.module.css'

export const revalidate = 300

/** Cada producto, en cada idioma. */
export async function generateStaticParams() {
  const slugs = await obtenerSlugsDeProductos()
  return IDIOMAS.flatMap((idioma) => slugs.map((slug) => ({ idioma, slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ idioma: string; slug: string }>
}): Promise<Metadata> {
  const { idioma: crudo, slug } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const producto = await obtenerProducto(slug, idioma)

  if (!producto) {
    return { title: 'Product not found' }
  }

  return {
    title: producto.nombre,
    description:
      producto.descripcion ??
      `${producto.nombre}, personalized by NYX. Request a quote by quantity, material and finish.`,
    openGraph: producto.imagen ? { images: [{ url: producto.imagen }] } : undefined,
  }
}

export default async function FichaProducto({
  params,
}: {
  params: Promise<{ idioma: string; slug: string }>
}) {
  const { idioma: crudo, slug } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const txt = textos(idioma)

  const producto = await obtenerProducto(slug, idioma)

  if (!producto) notFound()

  const [contacto, relacionados] = await Promise.all([
    obtenerContacto(),
    obtenerCatalogo({ categoria: producto.categoriaSlug, porPagina: 5 }, idioma),
  ])

  const otros = relacionados.productos.filter((p) => p.slug !== producto.slug).slice(0, 4)

  // CON EL ENLACE DENTRO. Un mensaje que solo dice «me interesa la taza
  // blanca» obliga a preguntar cuál, y NYX tiene varias de cada cosa. Pegada
  // la dirección, el primer mensaje ya trae el producto exacto, y WhatsApp
  // además enseña su foto en la vista previa.
  const enlaceProducto = urlCompleta(ruta(`/catalogo/${producto.slug}`, idioma))
  const mensajeWhatsapp = txt.producto.mensajeWhatsapp(
    producto.nombre,
    producto.sku,
    enlaceProducto
  )

  return (
    <div className={e.pagina}>
      <div className="contenedor">
        <nav className={e.migas}>
          <Link href={ruta('/', idioma)}>{txt.nav.inicio}</Link> /{' '}
          <Link href={ruta('/catalogo', idioma)}>{txt.catalogo.migas}</Link> /{' '}
          {producto.categoria && (
            <>
              <Link href={ruta(`/catalogo?categoria=${producto.categoriaSlug}`, idioma)}>
                {producto.categoria}
              </Link>{' '}
              /{' '}
            </>
          )}
          {producto.nombre}
        </nav>

        <div className={e.cuerpo}>
          <Galeria fotos={producto.fotos} nombre={producto.nombre} />

          {/* La columna de la derecha se queda pegada arriba mientras bajas
              por las fotos. Es lo que hace cualquier tienda: la foto es lo que
              se mira, pero el botón de comprar —aquí, el de cotizar— no puede
              desaparecer por arriba en cuanto miras la segunda imagen. */}
          <div className={e.ficha}>
            {producto.categoria && (
              <Link
                href={ruta(`/catalogo?categoria=${producto.categoriaSlug}`, idioma)}
                className={e.categoriaEnlace}
              >
                {producto.categoria}
              </Link>
            )}

            <h1 className={e.nombre}>{producto.nombre}</h1>
            <div className={e.sku}>
              {txt.producto.referencia} {producto.sku}
            </div>

            {producto.descripcion && <p className={e.descripcion}>{producto.descripcion}</p>}

            {/* Los datos, como filas de una lista y no como cuatro recuadros.
                Eran cajas con borde en una rejilla de dos por dos: pesaban más
                que el nombre del producto. */}
            <dl className={e.datos}>
              {producto.tecnica && (
                <div className={e.dato}>
                  <dt className={e.datoEtiqueta}>{txt.catalogo.tecnicas}</dt>
                  <dd className={e.datoValor}>{producto.tecnica}</dd>
                </div>
              )}
              <div className={e.dato}>
                <dt className={e.datoEtiqueta}>{txt.producto.tiempoEstimado}</dt>
                <dd className={e.datoValor}>{txt.producto.diasHabiles}</dd>
              </div>
            </dl>

            {/* Los dos botones, a todo el ancho y uno encima de otro.
                Es el sitio donde una tienda pone «Añadir al carrito», y ahí
                nadie busca un botón pequeño en una esquina.

                WHATSAPP ES EL PRIMERO. El dorado llevaba al formulario y
                WhatsApp iba debajo, en gris. Pero NYX cotiza por WhatsApp: es
                donde se contesta, y es lo que pide quien ya ha visto el
                producto y solo quiere preguntar el precio. El formulario se
                queda para cuando hay que mandar un diseño, que es lo que dice
                ahora su texto. */}
            <div className={e.acciones}>
              <a
                href={enlaceWhatsapp(contacto.whatsapp, mensajeWhatsapp)}
                className={`boton-oro ${e.botonAncho}`}
              >
                {txt.producto.cotizarWhatsapp}
              </a>
              <Link
                href={ruta(`/cotizar?producto=${producto.slug}`, idioma)}
                className={`boton-linea sobre-claro ${e.botonAncho}`}
              >
                {txt.producto.cotizar}
              </Link>
            </div>

            {/* Aqui iba el precio. Lo sustituye esta nota, que es lo unico que
                NYX puede prometer antes de saber cantidad, material y acabado.
                Debajo de los botones y sin recuadro dorado: es una aclaración,
                no un anuncio. */}
            <p className={e.precioNota}>{txt.producto.precioNota}</p>

            <p className={e.aviso}>{txt.producto.avisoArchivo}</p>
          </div>
        </div>

        {otros.length > 0 && producto.categoria && (
          <section className={e.relacionados}>
            <h2 className={e.tituloRelacionados}>{txt.producto.masDe(producto.categoria)}</h2>
            <div className={e.rejilla}>
              {otros.map((p) => (
                <TarjetaProducto key={p.id} producto={p} variante="clara" idioma={idioma} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
