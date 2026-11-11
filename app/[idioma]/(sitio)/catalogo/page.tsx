import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { obtenerCatalogo, obtenerCategorias } from '@/lib/consultas'
import TarjetaProducto from '@/componentes/sitio/TarjetaProducto'
import { ruta, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import e from './Catalogo.module.css'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ idioma: string }>
}): Promise<Metadata> {
  const { idioma: crudo } = await params
  const t = textos(esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO)
  return { title: t.catalogo.titulo, description: t.catalogo.descripcion }
}

type Parametros = {
  categoria?: string
  /** La subcategoría: DTF, Sublimación, Bordado… */
  tecnica?: string
  q?: string
  pagina?: string
}

/** Conserva los filtros vigentes al cambiar uno solo. */
function construirEnlace(
  actuales: Parametros,
  cambios: Parametros,
  idioma: Idioma
): string {
  const params = new URLSearchParams()
  const fusion = { ...actuales, ...cambios }

  for (const [clave, valor] of Object.entries(fusion)) {
    // "todos" y la página 1 son el estado por defecto: fuera de la URL.
    if (!valor || valor === 'todos' || (clave === 'pagina' && valor === '1')) continue
    params.set(clave, valor)
  }

  const cadena = params.toString()
  return ruta(cadena ? `/catalogo?${cadena}` : '/catalogo', idioma)
}

export default async function Catalogo({
  params,
  searchParams,
}: {
  params: Promise<{ idioma: string }>
  searchParams: Promise<Parametros>
}) {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const txt = textos(idioma)

  const parametros = await searchParams
  const pagina = Number(parametros.pagina) || 1

  const [categorias, resultado] = await Promise.all([
    obtenerCategorias(idioma),
    obtenerCatalogo(
      {
        categoria: parametros.categoria,
        tecnica: parametros.tecnica,
        busqueda: parametros.q,
        pagina,
      },
      idioma
    ),
  ])

  const categoriaActiva = categorias.find((c) => c.slug === parametros.categoria)

  // Aparte de categoriaActiva porque se usa en dos bloques, y repetir el
  // encadenamiento opcional en cada uno se lee peor.
  const subcategorias = categoriaActiva?.subcategorias ?? []

  // La subcategoría abierta, si la hay. Se busca sin distinguir mayúsculas
  // porque el nombre viaja en la dirección y ahí puede llegar escrito de otra
  // forma; lo que se pinta es el nombre tal como está guardado.
  const subcategoriaActiva = subcategorias.find(
    (s) => s.nombre.toLowerCase() === (parametros.tecnica ?? '').toLowerCase()
  )
  const desde = resultado.total === 0 ? 0 : (resultado.pagina - 1) * 24 + 1
  const hasta = Math.min(resultado.total, resultado.pagina * 24)

  return (
    <div className={e.pagina}>
      <div className="contenedor">
        <nav className={e.migas}>
          <Link href={ruta('/', idioma)}>{txt.nav.inicio}</Link> / {txt.catalogo.migas}
          {categoriaActiva ? ` / ${categoriaActiva.nombre}` : ''}
        </nav>

        <h1 className={e.titulo}>
          {categoriaActiva?.nombre ?? txt.catalogo.titulo}
          {parametros.tecnica && (
            <span className={e.tituloTecnica}>
              {' '}
              · {subcategoriaActiva?.nombre ?? parametros.tecnica}
            </span>
          )}
        </h1>

        {/* Qué es esta página, en una línea.

            Sin esto, el catálogo empezaba con el título «Catalog» y, debajo,
            «Showing 1–8 of 8 products»: un dato de servicio donde tenía que
            haber una frase. Quien llega de fuera no sabe todavía que NYX
            personaliza lo que le lleves, y esa es justo la primera cosa que
            hay que decirle. El mismo texto que ya iba en los buscadores.

            Solo en el catálogo entero: dentro de una categoría manda su propia
            descripción, que es más concreta. */}
        {!categoriaActiva && !parametros.tecnica && (
          <p className={e.entradilla}>{txt.catalogo.descripcion}</p>
        )}

        {/* La descripción de la categoría, bajo su título. Solo cuando no hay
            una subcategoría abierta: dentro manda la de la subcategoría, que
            es más concreta, y dos párrafos seguidos diciendo casi lo mismo se
            leen peor que uno. */}
        {!parametros.tecnica && categoriaActiva?.descripcion && (
          <p className={e.entradilla}>{categoriaActiva.descripcion}</p>
        )}

        {/* Dentro de una subcategoría, su descripción. Es el mismo texto que se
            lee en la tarjeta de la categoría: si desapareciera al entrar, lo
            que se escribe en el panel solo se vería de pasada. */}
        {subcategoriaActiva?.descripcion && (
          <p className={e.entradilla}>{subcategoriaActiva.descripcion}</p>
        )}

        {/* Los ejemplos de esta técnica, antes de los productos.
            Es lo que de verdad la explica: «sublimación» no dice nada, seis
            tazas sublimadas sí. Van arriba porque muchas subcategorías todavía
            no tienen productos cargados y esto es lo único que hay que
            enseñar. */}
        {subcategoriaActiva && subcategoriaActiva.fotos.length > 0 && (
          <div className={e.galeriaSubcategoria}>
            {subcategoriaActiva.fotos.map((foto, indice) => (
              <div key={foto} className={e.galeriaFoto}>
                <Image
                  src={foto}
                  alt={`${subcategoriaActiva.nombre} — ${indice + 1}`}
                  fill
                  sizes="(max-width: 720px) 50vw, 25vw"
                />
              </div>
            ))}
          </div>
        )}

        {/* Las subcategorías de esta categoría: con qué se fabrica lo que hay
            dentro. Es lo que hay que saber ANTES de que haya productos —una
            camiseta de NYX se hace en DTF y no sublimada— y conviene decirlo
            aunque el catálogo de camisetas esté todavía vacío.

            Se enseñan de dos formas según dónde estés:

            · Al entrar en la categoría, como TARJETAS con foto y descripción.
              Ahí son el contenido principal: lo que explica qué hace NYX con
              ese producto.
            · Ya dentro de una subcategoría, como una fila de CHIPS. Ahí ya no
              hay que explicarlas, solo poder cambiar de una a otra sin que
              ocupen media pantalla. */}
        {subcategorias.length > 0 && !parametros.tecnica && (
          <div className={e.rejillaSubcategorias}>
            {subcategorias.map((sub) => (
              <Link
                key={sub.nombre}
                href={construirEnlace(parametros, { tecnica: sub.nombre, pagina: '1' }, idioma)}
                className={`${e.subcategoria} ${sub.fotos[0] ? '' : e.subcategoriaSoloTexto}`}
              >
                {/* SIN FOTO NO SE PINTA EL MARCO.

                    Antes se dibujaba el recuadro igual y dentro iba el nombre
                    de la técnica en mayúsculas, con el mismo nombre otra vez
                    debajo. Un rectángulo vacío del tamaño de una foto, con el
                    texto repetido: lo que más pesaba en la pantalla era el
                    hueco. Sin marco queda una ficha de texto —el nombre y para
                    qué sirve— que se lee bien y no promete una imagen que no
                    está. */}
                {sub.fotos[0] && (
                  <div className={e.subcategoriaFoto}>
                    <Image
                      src={sub.fotos[0]}
                      alt={sub.nombre}
                      fill
                      sizes="(max-width: 720px) 50vw, 25vw"
                    />

                    {/* Cuántas hay dentro. Sin esto, una subcategoría con seis
                        ejemplos de sublimación se ve igual que una con uno, y
                        no hay motivo para entrar. */}
                    {sub.fotos.length > 1 && (
                      <span className={e.subcategoriaCuantas}>
                        {sub.fotos.length} {txt.catalogo.fotos}
                      </span>
                    )}
                  </div>
                )}
                <div className={e.subcategoriaCuerpo}>
                  <div className={e.subcategoriaNombre}>{sub.nombre}</div>
                  {sub.descripcion && (
                    <p className={e.subcategoriaTexto}>{sub.descripcion}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {subcategorias.length > 0 && parametros.tecnica && (
          <div className={e.tecnicas}>
            <span className={e.tecnicasEtiqueta}>{txt.catalogo.tecnicas}</span>

            <Link
              href={construirEnlace(parametros, { tecnica: undefined, pagina: '1' }, idioma)}
              className={e.tecnica}
              data-activa={false}
            >
              {txt.catalogo.todas}
            </Link>

            {subcategorias.map((sub) => (
              <Link
                key={sub.nombre}
                href={construirEnlace(parametros, { tecnica: sub.nombre, pagina: '1' }, idioma)}
                className={e.tecnica}
                data-activa={
                  (parametros.tecnica ?? '').toLowerCase() === sub.nombre.toLowerCase()
                }
              >
                {sub.nombre}
              </Link>
            ))}
          </div>
        )}
        {/* Solo cuando hay algo que contar. Con cero resultados esto decia
            "Sin resultados para los filtros seleccionados" aqui arriba, y el
            bloque de abajo repetia lo mismo con mas palabras: dos avisos del
            mismo vacio, separados por el buscador y la lista de categorias. */}
        <div className={e.barra}>
          {/* Formulario GET: la búsqueda vive en la URL, sin JavaScript. */}
          <form className={e.buscador} action={ruta('/catalogo', idioma)} method="get">
            {parametros.categoria && (
              <input type="hidden" name="categoria" value={parametros.categoria} />
            )}
            <input
              className={e.campoBusqueda}
              type="search"
              name="q"
              defaultValue={parametros.q ?? ''}
              placeholder={txt.catalogo.buscarPlaceholder}
              aria-label={txt.catalogo.buscar}
            />
            <button className={e.botonBuscar} type="submit">
              {txt.catalogo.buscar}
            </button>
          </form>

          {/* El recuento, al otro extremo de la misma fila que el buscador.
              Estaba pegado bajo el título, en el sitio donde se espera leer de
              qué va la página; aquí es lo que es: un dato del listado. */}
          {resultado.total > 0 && (
            <p className={e.resumen}>
              {txt.catalogo.mostrando(desde, hasta, resultado.total)}
            </p>
          )}
        </div>

        <div className={e.cuerpo}>
          <aside className={e.lateral}>
            <div className={e.tituloFiltro}>{txt.catalogo.categorias}</div>
            <div className={e.listaFiltro}>
              <Link
                href={construirEnlace(parametros, { categoria: undefined, pagina: '1' }, idioma)}
                className={e.opcionFiltro}
                data-activa={!parametros.categoria}
              >
                {txt.catalogo.todas}
              </Link>
              {categorias.map((c) => (
                <Link
                  key={c.slug}
                  href={construirEnlace(parametros, { categoria: c.slug, pagina: '1' }, idioma)}
                  className={e.opcionFiltro}
                  data-activa={parametros.categoria === c.slug}
                >
                  {c.nombre}
                </Link>
              ))}
            </div>
          </aside>

          <div>
            {resultado.productos.length === 0 ? (
              <div className={e.vacio}>
                <div className={e.vacioTitulo}>{txt.catalogo.vacioTitulo}</div>
                <p className={e.vacioTexto}>
                  {txt.catalogo.vacioTexto}
                </p>
                <Link href={ruta('/cotizar', idioma)} className="boton-oro">
                  {txt.nav.cotizar}
                </Link>
              </div>
            ) : (
              <div className={e.rejilla}>
                {resultado.productos.map((p) => (
                  <TarjetaProducto key={p.id} producto={p} variante="oscura" idioma={idioma} />
                ))}
              </div>
            )}

            {resultado.paginas > 1 && (
              <nav className={e.paginacion} aria-label={txt.catalogo.titulo}>
                {Array.from({ length: resultado.paginas }, (_, i) => i + 1).map((n) => (
                  <Link
                    key={n}
                    href={construirEnlace(parametros, { pagina: String(n) }, idioma)}
                    className={e.numeroPagina}
                    data-activa={n === resultado.pagina}
                    aria-current={n === resultado.pagina ? 'page' : undefined}
                  >
                    {n}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
