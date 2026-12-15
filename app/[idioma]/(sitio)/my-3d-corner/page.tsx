import type { Metadata } from 'next'
import Link from 'next/link'
import {
  obtenerCatalogo,
  obtenerCategorias,
  obtenerContacto,
  enlaceWhatsapp,
} from '@/lib/consultas'
import TarjetaProducto from '@/componentes/sitio/TarjetaProducto'
import FotosTecnica from '@/componentes/sitio/FotosTecnica'
import FondoConZoom from '@/componentes/sitio/FondoConZoom'
import Icono from '@/componentes/sitio/Icono'
import Estado from '@/componentes/sitio/Estado'
import { ruta, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import { urlCompleta } from '@/lib/sitio'
import e from './Rincon.module.css'

export const revalidate = 300

/** El identificador de la categoría en la base. Si cambia, cambia aquí. */
const SLUG = 'my-3d-corner'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ idioma: string }>
}): Promise<Metadata> {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const t = textos(idioma)
  const categoria = (await obtenerCategorias(idioma)).find((c) => c.slug === SLUG)

  return {
    title: t.rincon.antetitulo,
    description: categoria?.descripcion ?? t.rincon.intro,
    openGraph: categoria?.imagen ? { images: [{ url: categoria.imagen }] } : undefined,
  }
}

/**
 * MY 3D CORNER, CON PÁGINA PROPIA.
 *
 * Era una categoría más del catálogo: el mismo título, la misma barra de
 * búsqueda y la misma lista de categorías a la izquierda que las camisetas.
 * Pero no es una categoría más: es la parte del taller que NYX enseña con
 * nombre propio, la que tiene su enlace en el menú, y lo que se vende ahí no
 * es «una camiseta con algo impreso» sino piezas que no existen hasta que
 * alguien las imprime.
 *
 * Lo que la hace distinta:
 *
 *   · UNA PORTADA ANCHA de verdad, con una foto real de NYX. No es la portada
 *     del inicio ni la sustituye: es la de esta sección.
 *   · LA COLECCIÓN POR SUS GRUPOS REALES —clickers, llaveros, accesorios,
 *     figuras—, cada uno con sus fotos grandes en una composición que alterna
 *     el lado para que bajar no sea leer la misma fila ocho veces.
 *   · UNA CUADRÍCULA ORDENADA AL FINAL con todas las piezas, para quien venga
 *     a buscar y no a mirar.
 *
 * Todo sale de la base: las técnicas son las subcategorías que NYX escribe en
 * /panel/categorias, y las fotos las que sube ahí. Esta página no trae ni una
 * imagen propia, porque una foto de archivo enseñada como trabajo de NYX es
 * una mentira pequeña que se nota.
 */
export default async function RincónTresD({
  params,
}: {
  params: Promise<{ idioma: string }>
}) {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const txt = textos(idioma)

  const [categorias, contacto, resultado] = await Promise.all([
    obtenerCategorias(idioma),
    obtenerContacto(),
    obtenerCatalogo({ categoria: SLUG, porPagina: 200 }, idioma),
  ])

  const categoria = categorias.find((c) => c.slug === SLUG)

  // La categoría no existe en la base: alguien la borró o le cambió el slug
  // desde el panel. Mejor decirlo con una salida que enseñar una portada
  // vacía con un título encima.
  if (!categoria) {
    return (
      <Estado
        antetitulo={txt.rincon.antetitulo}
        titulo={txt.estados.paginaTitulo}
        texto={txt.estados.paginaTexto}
      >
        <Link href={ruta('/catalogo', idioma)} className="boton-oro">
          <Icono nombre="flecha" />
          {txt.estados.verCatalogo}
        </Link>
      </Estado>
    )
  }

  const grupos = categoria.subcategorias

  // LA FOTO DE LA PORTADA, de lo que haya: la de la categoría si está puesta
  // en el panel y, si no, la primera foto del primer grupo que tenga alguna.
  // Sin ninguna, la portada se queda en negro con su título, que es digno;
  // enseñar ahí una foto de archivo no lo sería.
  const portada =
    categoria.imagen ?? grupos.flatMap((g) => g.fotos.map((f) => f.url)).find(Boolean) ?? null

  const mensaje = txt.rincon.mensajeWhatsapp(urlCompleta(ruta('/my-3d-corner', idioma)))
  const whatsapp = enlaceWhatsapp(contacto.whatsapp, mensaje)

  const productos = resultado.productos

  return (
    <div className={e.pagina}>
      {/* ---------------------------------------------------------- Portada */}
      <header className={e.portada}>
        {/* La foto se acerca mientras se baja, igual que la banda de la
            portada del inicio. Llevaba un acercamiento de catorce segundos que
            arrancaba al cargar y se acababa solo: para cuando alguien miraba,
            la foto estaba quieta. */}
        {portada && (
          <FondoConZoom
            src={portada}
            className={e.fondoPortada}
            claseImagen={e.imagenPortada}
            modo="cabecera"
            priority
          />
        )}

        <div className={`contenedor ${e.textoPortada}`}>
          <span className={`antetitulo ${e.antetitulo}`}>{txt.rincon.antetitulo}</span>
          <h1 className="titulo-firma">{txt.rincon.titulo}</h1>
          <p className={e.introPortada}>{categoria.descripcion ?? txt.rincon.intro}</p>

          <div className={e.accionesPortada}>
            <a href="#coleccion" className="boton-oro boton-grande">
              <Icono nombre="flecha" />
              {txt.rincon.explorar}
            </a>
            <a href={whatsapp} className="boton-linea boton-grande">
              <Icono nombre="whatsapp" />
              {txt.producto.cotizarWhatsapp}
            </a>
          </div>
        </div>
      </header>

      {/* -------------------------------------------------------- Colección
          SIN GRUPOS, SIN SECCIÓN. Antes el título salía igual y debajo ponía
          «todavía no hay grupos en esta sección; se crean desde el panel»:
          una frase sobre el panel de NYX puesta delante de un cliente. Y un
          titular con una disculpa debajo es peor que no estar.

          Lo de abajo —«El rincón, en orden»— no depende de los grupos y se
          sigue viendo, con su invitación a cotizar. */}
      {grupos.length > 0 && (
        <section id="coleccion" className={`contenedor ${e.coleccion}`}>
          <div className={e.encabezado}>
            <span className="antetitulo">{txt.rincon.coleccionAntetitulo}</span>
            <h2 className="titulo-seccion">{txt.rincon.coleccionTitulo}</h2>
          </div>

          {grupos.map((grupo, indice) => {
            const suyos = productos.filter(
              (p) =>
                (p.tecnica ?? '').trim().toLowerCase() === grupo.nombre.trim().toLowerCase()
            )

            const mensajeGrupo = txt.catalogo.mensajeTecnica(
              grupo.nombre,
              categoria.nombre,
              urlCompleta(ruta('/my-3d-corner', idioma))
            )

            return (
              <article
                key={grupo.nombre}
                className={e.grupo}
                /* Alterna el lado del texto. Con ocho bloques iguales, bajar
                   por la página es leer la misma fila ocho veces. */
                data-invertido={indice % 2 === 1}
              >
                <div className={e.textoGrupo}>
                  <h3 className={e.tituloGrupo}>{grupo.nombre}</h3>
                  {grupo.descripcion && (
                    <p className={e.descripcionGrupo}>{grupo.descripcion}</p>
                  )}

                  {/* Texto corto en el botón: el grupo ya está escrito en el
                      título que tiene justo encima, y el nombre completo
                      dentro del botón se salía del borde en un teléfono. */}
                  <a
                    href={enlaceWhatsapp(contacto.whatsapp, mensajeGrupo)}
                    className="boton-linea"
                    aria-label={txt.catalogo.cotizarTecnica(grupo.nombre)}
                  >
                    <Icono nombre="whatsapp" />
                    {txt.producto.cotizarWhatsapp}
                  </a>
                </div>

                {/* Sin fotos no se escribe nada en su lugar: decía «todavía no
                    hay fotos de este grupo», que es un parte de trabajo
                    pendiente, no algo que el cliente haya venido a leer. El
                    grupo se queda con su nombre, su texto y su botón de
                    cotizar. */}
                {grupo.fotos.length > 0 && (
                  <div className={e.fotosGrupo}>
                    <FotosTecnica
                      fotos={grupo.fotos}
                      nombre={grupo.nombre}
                      whatsapp={enlaceWhatsapp(contacto.whatsapp, mensajeGrupo)}
                      idioma={idioma}
                    />
                  </div>
                )}

                {suyos.length > 0 && (
                  <div className={e.productosGrupo}>
                    {suyos.map((p) => (
                      <TarjetaProducto
                        key={p.id}
                        producto={p}
                        variante="oscura"
                        idioma={idioma}
                      />
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </section>
      )}

      {/* ------------------------------------------------------- Cuadrícula */}
      <section className={`contenedor ${e.cuadricula}`}>
        <div className={e.encabezado}>
          <span className="antetitulo">{txt.rincon.piezasAntetitulo}</span>
          <h2 className="titulo-seccion">{txt.rincon.piezasTitulo}</h2>
          <p className={e.notaPiezas}>{txt.rincon.piezasNota}</p>
        </div>

        {productos.length > 0 ? (
          <div className={e.rejilla}>
            {productos.map((p) => (
              <TarjetaProducto key={p.id} producto={p} variante="oscura" idioma={idioma} />
            ))}
          </div>
        ) : (
          <Estado titulo={txt.rincon.sinPiezasTitulo} texto={txt.rincon.sinPiezasTexto}>
            <a href={whatsapp} className="boton-oro">
              <Icono nombre="whatsapp" />
              {txt.producto.cotizarWhatsapp}
            </a>
            <Link href={ruta('/catalogo', idioma)} className="boton-linea">
              {txt.estados.verCatalogo}
            </Link>
          </Estado>
        )}
      </section>
    </div>
  )
}
