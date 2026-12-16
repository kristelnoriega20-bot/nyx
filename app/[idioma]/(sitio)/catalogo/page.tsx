import { Fragment } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import {
  obtenerCatalogo,
  obtenerCategorias,
  obtenerContacto,
  enlaceWhatsapp,
} from '@/lib/consultas'
import TarjetaProducto from '@/componentes/sitio/TarjetaProducto'
import FotosTecnica from '@/componentes/sitio/FotosTecnica'
import { ruta, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { mejorCoincidencia } from '@/lib/busqueda'
import { mismaTecnica } from '@/lib/traduccion-inicial'
import { aServicios } from '@/lib/servicios'
import type { FotoVista } from '@/lib/demo'
import { textos } from '@/lib/textos'
import { urlCompleta } from '@/lib/sitio'
import Icono from '@/componentes/sitio/Icono'
import Estado from '@/componentes/sitio/Estado'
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

/**
 * Cuántos productos se piden.
 *
 * DENTRO DE UNA CATEGORÍA SE PIDEN TODOS. La página reparte los productos
 * entre sus técnicas —los bordados bajo «Embroidery», los sublimados bajo
 * «Sublimation»—, y para repartir hay que tenerlos todos: con 24 por página,
 * una técnica podría salir vacía solo porque sus productos cayeron en la
 * página siguiente. Una categoría de NYX tiene decenas de productos, no miles.
 *
 * En el catálogo entero siguen siendo páginas de 24, que ahí sí es una lista.
 */
const POR_PAGINA_CATEGORIA = 200
const POR_PAGINA = 24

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

/**
 * Para comparar nombres de técnica escritos a mano en el panel.
 *
 * Primero tal cual, y si no, reconociendo la misma técnica escrita en el otro
 * idioma: la sección «Bordado» tiene que recoger el producto cuya columna dice
 * «Embroidery», o se queda vacía teniendo productos dentro.
 */
const igual = (a: string | null | undefined, b: string | null | undefined): boolean => {
  const uno = (a ?? '').trim().toLowerCase()
  const otro = (b ?? '').trim().toLowerCase()
  if (!uno || !otro) return false
  return uno === otro || mismaTecnica(a, b)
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
  const porPagina = parametros.categoria ? POR_PAGINA_CATEGORIA : POR_PAGINA

  // Las categorías primero, porque la búsqueda las necesita para entenderse.
  const [categorias, contacto] = await Promise.all([
    obtenerCategorias(idioma),
    obtenerContacto(),
  ])

  // ---------------------------------------------------------------------
  // BUSCAR POR NOMBRE, POR CATEGORÍA O POR REFERENCIA
  //
  // La consulta solo miraba el nombre y el código del producto. Quien escribía
  // «mugs» o «embroidery» —que son las dos palabras que están a la vista en
  // toda la web— no encontraba nada, porque ninguna taza se llama «mugs».
  //
  // Antes de buscar texto se mira si lo escrito ES una categoría o una
  // técnica. Si lo es, se filtra por ella: es lo que la persona quería decir.
  // Y se avisa de que se ha hecho, con un enlace para deshacerlo: una búsqueda
  // que hace otra cosa sin decirlo es peor que una que no encuentra nada.
  // ---------------------------------------------------------------------
  // SE COMPARA CON `seParecen` Y NO CON `includes` A SECAS.
  //
  // Escribir «t shirts» no encontraba la categoría «T-shirts»: el guion no
  // está en lo que se teclea y `'t-shirts'.includes('t shirts')` es falso.
  // Tampoco «tshirts» del tirón, ni «caps» cuando la categoría es «Cap».
  // `seParecen` pasa los dos lados por el mismo rasero —sin mayúsculas, sin
  // tildes y con los signos convertidos en espacios— y los compara en los dos
  // sentidos.
  const consulta = (parametros.q ?? '').trim()

  const categoriaBuscada =
    consulta && !parametros.categoria
      ? mejorCoincidencia(consulta, categorias, (c) => c.nombre)
      : undefined

  const tecnicaBuscada =
    consulta && !parametros.tecnica && !categoriaBuscada
      ? mejorCoincidencia(
          consulta,
          categorias.flatMap((c) => c.subcategorias),
          (s) => s.nombre
        )
      : undefined

  const interpretada = categoriaBuscada?.nombre ?? tecnicaBuscada?.nombre ?? null

  const resultado = await obtenerCatalogo(
    {
      categoria: parametros.categoria ?? categoriaBuscada?.slug,
      tecnica: parametros.tecnica ?? tecnicaBuscada?.nombre,
      // Si lo escrito era el nombre de una categoría o de una técnica, ya se
      // ha usado como filtro: buscarlo además como texto dejaría fuera todos
      // los productos de esa categoría que no lo lleven en el nombre.
      busqueda: interpretada ? undefined : consulta || undefined,
      pagina,
      porPagina,
    },
    idioma
  )

  const categoriaActiva = categorias.find(
    (c) => c.slug === (parametros.categoria ?? categoriaBuscada?.slug)
  )

  // Aparte de categoriaActiva porque se usa en dos bloques, y repetir el
  // encadenamiento opcional en cada uno se lee peor.
  const subcategorias = categoriaActiva?.subcategorias ?? []

  // La subcategoría abierta, si la hay. Se busca sin distinguir mayúsculas
  // porque el nombre viaja en la dirección y ahí puede llegar escrito de otra
  // forma; lo que se pinta es el nombre tal como está guardado.
  const subcategoriaActiva = subcategorias.find((s) =>
    igual(s.nombre, parametros.tecnica ?? tecnicaBuscada?.nombre)
  )

  // ---------------------------------------------------------------------
  // CADA TÉCNICA, CON SUS PRODUCTOS DEBAJO
  //
  // Antes la página era: unos bloques de técnica con fotos sueltas arriba y,
  // más abajo, una rejilla con TODOS los productos de la categoría mezclados.
  // Así, quien quería ver lo bordado leía «Embroidery», miraba cuatro fotos
  // que no llevaban a ninguna parte, y luego tenía que adivinar cuáles de los
  // veinte productos de abajo eran los bordados.
  //
  // Ahora cada técnica es una sección con lo suyo dentro: el texto, los
  // productos que se hacen con ella —que se pulsan y abren su ficha— y las
  // fotos de trabajos, que se abren grandes.
  // ---------------------------------------------------------------------
  /** La técnica que se ha pedido, esté o no dada de alta en la categoría. */
  const tecnicaPedida = parametros.tecnica ?? tecnicaBuscada?.nombre

  // ---------------------------------------------------------------------
  // UNA TÉCNICA PEDIDA DESDE EL MENÚ, SIN CATEGORÍA
  //
  // Pulsar «Services → Vinyl» abre /catalogo?tecnica=Vinyl: una técnica sin
  // categoría. Y como las técnicas colgaban de `categoriaActiva`, aquí no
  // había ninguna que enseñar, así que la página contestaba «We found nothing
  // with those filters» y nada más. De los diecisiete servicios del menú,
  // CATORCE acababan en esa pantalla, porque hoy solo tres tienen productos
  // subidos.
  //
  // Es la peor pantalla posible para ese clic: el cliente acaba de pulsar
  // «vinilo» para ver vinilo, y lo que lee es que no hay nada.
  //
  // `aServicios` junta la misma técnica escrita en varias categorías y trae lo
  // que NYX ya tiene escrito de ella —su texto y sus fotos de trabajos—, que
  // es justo lo que esa pantalla tenía que estar enseñando. Es lo mismo que
  // sale en «Our services» de la portada, así que no hay nada nuevo que
  // mantener.
  // ---------------------------------------------------------------------
  const servicioPedido =
    tecnicaPedida && !categoriaActiva
      ? aServicios(categorias).find((s) => igual(s.nombre, tecnicaPedida))
      : undefined

  const secciones = (
    subcategoriaActiva
      ? [subcategoriaActiva]
      : // Se ha pedido una técnica que no está dada de alta en esta categoría:
        // enseñar aquí las demás, todas vacías, sería ruido.
        tecnicaPedida
        ? []
        : subcategorias
  ).map((sub) => ({
    sub,
    productos: resultado.productos.filter((p) => igual(p.tecnica, sub.nombre)),
  }))

  // ---------------------------------------------------------------------
  // LOS PRODUCTOS QUE NO CAEN EN NINGUNA TÉCNICA
  //
  // La página de una categoría reparte sus productos entre las técnicas que
  // esa categoría tiene dadas de alta en el panel. El producto cuya técnica no
  // coincide con ninguna —porque está escrita de otra forma, o porque esa
  // técnica no se ha añadido a esa categoría— se quedaba fuera y no salía.
  //
  // No es un caso raro: de los cinco productos publicados, DOS desaparecían
  // así. La botella Pixel pone «Laser engraving», que no está dada de alta en
  // «Tumblers & bottles», y los Clickers 3D no tienen técnica escrita. La
  // página llegaba a decir «Showing 1–1 of 1 products» y no dibujaba ninguno.
  //
  // Aquí hubo un bloque «Más de esta categoría» y se quitó, con razón: le
  // contaba al cliente un problema que no es suyo —decía que al producto le
  // falta la técnica «en el panel»— y lo ponía donde debería ir lo bueno. Pero
  // la solución fue tirar el producto con el aviso. Ahora se queda solo lo
  // bueno: el producto sale, y de la avería no se entera nadie.
  //
  //   · Si tiene técnica escrita, aunque no esté dada de alta, se agrupa bajo
  //     ese nombre y sale como una sección más. Para el cliente es idéntica a
  //     las otras; lo único que no lleva son las fotos de trabajos, que
  //     cuelgan de la técnica en el panel y por eso no existen.
  //   · Si no tiene ninguna, va a una rejilla al final.
  // ---------------------------------------------------------------------
  const colocados = new Set(secciones.flatMap((s) => s.productos.map((p) => p.id)))
  const sueltos = subcategoriaActiva
    ? []
    : resultado.productos.filter((p) => !colocados.has(p.id))

  const seccionesSueltas: typeof secciones = []
  const sinTecnica: typeof resultado.productos = []

  for (const producto of sueltos) {
    const nombre = (producto.tecnica ?? '').trim()
    if (!nombre) {
      sinTecnica.push(producto)
      continue
    }
    const ya = seccionesSueltas.find((s) => igual(s.sub.nombre, nombre))
    if (ya) ya.productos.push(producto)
    else seccionesSueltas.push({ sub: { nombre, descripcion: null, fotos: [] }, productos: [producto] })
  }

  const porTecnicas =
    Boolean(categoriaActiva) &&
    secciones.length + seccionesSueltas.length + sinTecnica.length > 0

  const desde = resultado.total === 0 ? 0 : (resultado.pagina - 1) * porPagina + 1
  const hasta = Math.min(resultado.total, resultado.pagina * porPagina)

  // ---------------------------------------------------------------------
  // EL CATÁLOGO SIN NADA PEDIDO NO ENSEÑA PRODUCTOS SUELTOS
  //
  // Entrando en «Catalog» salía, debajo del título, una rejilla con los cinco
  // productos que hay subidos: una sudadera, una botella, una taza, una gorra
  // y unos clickers. Cinco fotos sin orden ni relación entre ellas, que no
  // dicen lo que NYX hace sino lo que lleva subido hasta hoy. Y justo debajo,
  // «Everything we make» con las trece categorías y su foto, que sí lo dice.
  //
  // NYX pidió quitar las cinco y dejar esa. Aquí se quita solo cuando no se
  // ha pedido NADA: sin categoría, sin técnica y sin búsqueda.
  //
  // NO SE QUITA LA REJILLA, SE QUITA DE LA PORTADA. Quitarla del todo dejaría
  // la búsqueda sin sitio donde enseñar lo que encuentra, y buscar es lo que
  // más se arregló en esta web. Buscar «gorra», abrir una categoría o pulsar
  // una técnica siguen enseñando sus productos como siempre.
  // ---------------------------------------------------------------------
  const catalogoDesnudo = !categoriaActiva && !tecnicaPedida && !consulta

  /** La sección de una técnica: texto, productos, fotos y cotizar. */
  function bloqueTecnica(
    sub: { nombre: string; descripcion: string | null; fotos: FotoVista[] },
    productos: typeof resultado.productos
  ) {
    // El enlace a ESTA técnica dentro de esta categoría: el mismo sitio que
    // se está mirando. Quien escribe desde aquí no tiene que explicar de qué
    // estaba viendo.
    const enlace = urlCompleta(
      construirEnlace(parametros, { tecnica: sub.nombre, pagina: '1' }, idioma)
    )
    const mensaje = txt.catalogo.mensajeTecnica(
      sub.nombre,
      categoriaActiva?.nombre ?? '',
      enlace
    )
    const whatsapp = enlaceWhatsapp(contacto.whatsapp, mensaje)

    const destino = construirEnlace(parametros, { tecnica: sub.nombre, pagina: '1' }, idioma)

    // LAS DEMÁS TÉCNICAS QUE HAY AQUÍ DENTRO.
    //
    // La sección se llama como una técnica, y mientras todo lo de dentro sea
    // de esa, el título dice la verdad. En «Regalos para empresas» dejó de
    // serlo: bajo «Impresión DTF» había cajas armadas y piezas impresas en 3D.
    // Partir la sección en tres repartía el trabajo de un mismo cliente, así
    // que la sección sigue entera y el título las nombra todas.
    const otrasTecnicas: string[] = []
    for (const foto of sub.fotos) {
      const nombre = (foto.tecnica ?? '').trim()
      if (!nombre || igual(nombre, sub.nombre)) continue
      if (!otrasTecnicas.some((t) => igual(t, nombre))) otrasTecnicas.push(nombre)
    }

    // EL TÍTULO NO SE DICE DOS VECES.
    //
    // Hay una categoría que se llama igual que lo único que hay dentro:
    // «Impresión láser» es a la vez el sitio y la técnica, porque la máquina
    // hace una cosa sola. La página quedaba con «Impresión láser» de titular
    // y, tres centímetros más abajo, «Impresión láser» otra vez. El segundo
    // no añadía nada: ni dice qué es, ni distingue de qué otra cosa, porque
    // no hay otra.
    //
    // Se calla SOLO en ese caso: una única sección, llamada como la categoría
    // y sin nada más con lo que confundirse. En cuanto haya dos técnicas
    // dentro, los dos títulos vuelven, porque entonces sí separan.
    //
    // Lo de debajo no se toca: las fotos, el texto y el botón de cotizar esta
    // técnica siguen donde estaban. Lo único que se pierde es el enlace del
    // título, que desde aquí llevaba a una página con lo mismo que ya se está
    // mirando.
    const repiteLaCategoria =
      !subcategoriaActiva &&
      secciones.length === 1 &&
      seccionesSueltas.length === 0 &&
      Boolean(categoriaActiva) &&
      igual(sub.nombre, categoriaActiva?.nombre)

    return (
      <section key={sub.nombre} className={e.bloqueTecnica}>
        {/* SIN BANDA DE PORTADA.

            Cada técnica tuvo un rato su propia foto apaisada con el nombre
            encima. Eran dos portadas en la misma pantalla: la de la categoría
            arriba y otra igual unos centímetros más abajo, y la segunda le
            quitaba fuerza a la primera en vez de añadir nada. La portada es la
            de arriba y es una.

            El título sigue siendo el enlace que abre esta técnica sola, con su
            flecha al lado para que se vea que lleva a alguna parte. Estando ya
            dentro de ella no lleva a ningún sitio, así que ahí es texto. */}
        {!repiteLaCategoria && (
        <h2 className={e.bloqueTitulo}>
          {subcategoriaActiva ? (
            sub.nombre
          ) : (
            <Link href={destino} className={e.enlaceTitulo}>
              {sub.nombre}
              <Icono nombre="flecha" />
            </Link>
          )}

          {/* LAS OTRAS NO SON ENLACE. El nombre de la sección lleva a su
              filtro, que tiene productos detrás. Estas salen de las fotos y
              puede que no haya ni un producto guardado con ellas: un enlace
              que abre una página vacía es peor que no tenerlo. */}
          {otrasTecnicas.map((nombre) => (
            <Fragment key={nombre}>
              {/* EL ESPACIO IMPORTA. Sin un hueco de verdad entre un nombre y
                  el siguiente, el navegador ve una sola palabra larguisima y
                  no tiene donde partir el titulo: en un telefono se salia por
                  la derecha. Este espacio es el unico sitio por donde puede
                  partir, asi que cada tecnica cae entera en su renglon. */}
              {' '}
              <span className={e.otraTecnica}>{nombre}</span>
            </Fragment>
          ))}
        </h2>
        )}

        {sub.descripcion && <p className={e.bloqueTexto}>{sub.descripcion}</p>}

        {/* SIN AVISO CUANDO NO HAY PRODUCTOS.

            Decía «todavía no hay productos subidos con esta técnica,
            escríbenos y te enseñamos lo que hemos hecho». Dos cosas malas en
            una frase: le cuenta al cliente lo que falta por hacer por dentro
            —«subidos»—, y lo hace en el hueco donde él esperaba ver trabajo.

            No hace falta nada en su lugar. Debajo siguen las fotos de trabajos
            hechos con la técnica y el botón dorado de cotizar, que es
            exactamente lo que aquella frase pedía que hicieras. */}
        {productos.length > 0 && (
          <div className={e.rejilla}>
            {productos.map((p) => (
              <TarjetaProducto key={p.id} producto={p} variante="oscura" idioma={idioma} />
            ))}
          </div>
        )}

        {sub.fotos.length > 0 && (
          <>
            {/* Dice qué son estas fotos. Sin el rótulo, debajo de una fila de
                productos con su nombre aparecía otra fila de fotos sin él, y
                parecían productos a los que les falta el nombre. */}
            {/* «Trabajos hechos con esta técnica» deja de ser cierto en
                cuanto hay más de una ahí dentro. */}
            <div className={e.rotuloFotos}>
              {otrasTecnicas.length > 0 ? txt.catalogo.trabajosVarias : txt.catalogo.trabajos}
            </div>
            <FotosTecnica
              fotos={sub.fotos}
              nombre={sub.nombre}
              whatsapp={whatsapp}
              idioma={idioma}
            />
          </>
        )}

        {/* Cotizar ESTA técnica, por WhatsApp y con el mensaje ya escrito.
            Al final de la sección a propósito: es lo que se quiere hacer
            después de ver lo que se hace con ella, no antes. */}
        {/* EL TEXTO CORTO. Decía «Request a quote in DTF printing» —seis
            palabras en un botón dorado— y en el teléfono el nombre de la
            técnica se salía por el borde. La técnica ya está escrita en la
            portada de arriba y en el mensaje que se manda, así que en el
            botón sobra; para quien usa un lector de pantalla y lo oye fuera
            de contexto, va en la etiqueta. */}
        <a
          href={whatsapp}
          className={`boton-oro ${e.cotizarTecnica}`}
          aria-label={txt.catalogo.cotizarTecnica(sub.nombre)}
        >
          <Icono nombre="whatsapp" />
          {txt.producto.cotizarWhatsapp}
        </a>
      </section>
    )
  }

  // LA FOTO DE LA PORTADA DE LA CATEGORÍA: la que NYX le pone en el panel y,
  // si no tiene, la primera foto de sus técnicas. Sin ninguna no hay portada:
  // el título se queda sobre negro, como estaba. Aquí no se enseña una foto de
  // archivo como si fuera un trabajo de NYX.
  const imagenPortada =
    categoriaActiva?.imagen ??
    categoriaActiva?.subcategorias.flatMap((s) => s.fotos.map((f) => f.url)).find(Boolean) ??
    null

  // Las categorías que se enseñan al final. Dentro de una, se quita ella.
  const otrasCategorias = categorias.filter((c) => c.slug !== categoriaActiva?.slug)

  const migas = (
    <nav className={e.migas}>
      <Link href={ruta('/', idioma)}>{txt.nav.inicio}</Link>{' '}
      {categoriaActiva ? (
        <>
          / <Link href={ruta('/catalogo', idioma)}>{txt.catalogo.migas}</Link> /{' '}
          {categoriaActiva.nombre}
        </>
      ) : (
        <>/ {txt.catalogo.migas}</>
      )}
    </nav>
  )

  const tituloCompleto = (
    <>
      {categoriaActiva?.nombre ?? txt.catalogo.titulo}
      {parametros.tecnica && (
        <span className={e.tituloTecnica}>
          {' '}
          {/* EL NOMBRE GUARDADO, NO EL DE LA DIRECCIÓN. La técnica viaja en la
              dirección y puede llegar escrita en el otro idioma —compartir el
              enlace inglés, o cambiar a español estando dentro de una—, y
              entonces la web española titulaba «Catálogo · Embroidery».
              `servicioPedido` trae el nombre ya traducido. */}
          · {servicioPedido?.nombre ?? subcategoriaActiva?.nombre ?? parametros.tecnica}
        </span>
      )}
    </>
  )

  return (
    <div className={e.pagina}>
      {/* --------------------------------------------------------- Portada

          AL ABRIR UNA CATEGORÍA, UNA FOTO DE BORDE A BORDE. Antes lo primero
          que se veía en el teléfono era el título y, debajo, una escalera de
          recuadros: el buscador, diez pastillas con los nombres de las
          categorías y un botón dorado muy largo. Ninguno de ellos dice qué se
          hace en esta categoría. La foto sí.                               */}
      {categoriaActiva && (
        <header className={e.portada}>
          {imagenPortada && (
            <div className={e.fondoPortada}>
              <Image
                src={imagenPortada}
                alt=""
                fill
                priority
                sizes="100vw"
                className={e.imagenPortada}
              />
            </div>
          )}

          <div className={`contenedor ${e.textoPortada}`}>
            {migas}
            <h1 className={e.tituloPortada}>{tituloCompleto}</h1>

            {!parametros.tecnica && categoriaActiva.descripcion && (
              <p className={e.entradillaPortada}>{categoriaActiva.descripcion}</p>
            )}

            {resultado.total > 0 && (
              <span className={e.cuentaPortada}>
                {txt.catalogo.mostrando(desde, hasta, resultado.total)}
              </span>
            )}
          </div>
        </header>
      )}

      <div className={`contenedor ${e.interior}`}>
        {/* El catálogo entero no tiene foto de portada que sea suya, así que
            se queda con su título y su línea de texto. */}
        {!categoriaActiva && (
          <>
            {migas}
            <h1 className={e.titulo}>{tituloCompleto}</h1>
            {!parametros.tecnica && <p className={e.entradilla}>{txt.catalogo.descripcion}</p>}
          </>
        )}

        {/* Estando dentro de una técnica, la fila para cambiar de una a otra. */}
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
                data-activa={igual(parametros.tecnica, sub.nombre)}
              >
                {sub.nombre}
              </Link>
            ))}
          </div>
        )}

        <div className={e.barra}>
          {/* Formulario GET: la búsqueda vive en la dirección, sin JavaScript,
              así que funciona al compartir el enlace y al recargar. */}
          <form className={e.buscador} action={ruta('/catalogo', idioma)} method="get">
            {parametros.categoria && (
              <input type="hidden" name="categoria" value={parametros.categoria} />
            )}

            <div className={e.campoConIcono}>
              <span className={e.lupaCampo}>
                <Icono nombre="buscar" />
              </span>
              <input
                className={e.campoBusqueda}
                type="search"
                name="q"
                defaultValue={consulta}
                placeholder={txt.catalogo.buscarPlaceholder}
                aria-label={txt.catalogo.buscar}
              />
            </div>

            <button className="boton-oro" type="submit">
              {txt.catalogo.buscar}
            </button>

            {/* LIMPIAR. Un enlace y no un botón con JavaScript: lo que hace es
                ir al catálogo sin búsqueda, y eso es una dirección. */}
            {consulta && (
              <Link
                href={construirEnlace(parametros, { q: undefined, pagina: '1' }, idioma)}
                className="boton-suave"
              >
                <Icono nombre="cerrar" />
                {txt.catalogo.limpiar}
              </Link>
            )}
          </form>

          {/* La cuenta, solo si no hay portada: dentro de una categoría ya está
              escrita ahí arriba, y dos veces en la misma pantalla sobra. */}
          {/* Y tampoco la cuenta: «Showing 1–5 of 5 products» sin ningún
              producto debajo se lee como que la página se quedó a medias. */}
          {resultado.total > 0 && !categoriaActiva && !catalogoDesnudo && (
            <p className={e.resumen}>
              {txt.catalogo.mostrando(desde, hasta, resultado.total)}
            </p>
          )}
        </div>

        {/* Lo escrito era una categoría o una técnica, y se ha usado como
            filtro. Se dice, con la salida al lado. */}
        {interpretada && (
          <p className={e.interpretada}>
            {txt.catalogo.buscandoEn(consulta, interpretada)}{' '}
            <Link href={construirEnlace(parametros, { q: undefined, pagina: '1' }, idioma)}>
              {txt.catalogo.limpiar}
            </Link>
          </p>
        )}

        {/* LA LISTA DE CATEGORÍAS YA NO VA AQUÍ.

            Era una columna de texto a la izquierda —catorce nombres en gris,
            uno debajo de otro— que en el ordenador se comía un quinto de la
            pantalla y en el teléfono se metía entre el buscador y el primer
            producto. Catorce enlaces de texto antes de ver lo que se vende.

            Ahora están al final de la página, con la foto de cada una: es el
            sitio donde se mira «¿y qué más hacéis?», que es la pregunta que
            esa lista contestaba. */}
        {/* Entero y no vacío por dentro: dejando el contenedor puesto sin
            nada dentro quedaba un palmo de negro con una raya debajo del
            buscador, que se lee como que la página no terminó de cargar. */}
        {!catalogoDesnudo && (
        <div className={e.cuerpo}>
          <div>
            {servicioPedido ? (
              // La técnica pedida desde el menú, con lo que NYX tenga escrito
              // de ella: su texto, sus productos si los hay, sus fotos de
              // trabajos y el botón de cotizarla. Nunca una pantalla vacía.
              bloqueTecnica(servicioPedido, resultado.productos)
            ) : resultado.productos.length === 0 && !porTecnicas ? (
              <Estado titulo={txt.catalogo.vacioTitulo} texto={txt.catalogo.vacioTexto}>
                {consulta && (
                  <Link
                    href={construirEnlace(parametros, { q: undefined, pagina: '1' }, idioma)}
                    className="boton-linea"
                  >
                    <Icono nombre="cerrar" />
                    {txt.catalogo.limpiar}
                  </Link>
                )}
                <Link href={ruta('/cotizar', idioma)} className="boton-oro">
                  <Icono nombre="flecha" />
                  {txt.nav.cotizar}
                </Link>
              </Estado>
            ) : porTecnicas ? (
              <>
                {secciones.map(({ sub, productos }) => bloqueTecnica(sub, productos))}

                {/* Las técnicas que los productos traen escritas pero que no
                    están dadas de alta en esta categoría. Salen igual que las
                    de arriba: sin ellas, estos productos no saldrían. */}
                {seccionesSueltas.map(({ sub, productos }) => bloqueTecnica(sub, productos))}

                {/* Y los que no traen técnica ninguna. Sin título de técnica,
                    porque no la tienen, pero en la página de su categoría,
                    que es donde el cliente los está buscando. */}
                {sinTecnica.length > 0 && (
                  <section className={e.bloqueTecnica}>
                    <h2 className={e.bloqueTitulo}>
                      {txt.catalogo.masDeCategoria(categoriaActiva?.nombre ?? '')}
                    </h2>
                    <div className={e.rejilla}>
                      {sinTecnica.map((p) => (
                        <TarjetaProducto
                          key={p.id}
                          producto={p}
                          variante="oscura"
                          idioma={idioma}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <>
                <div className={e.rejilla}>
                  {resultado.productos.map((p) => (
                    <TarjetaProducto key={p.id} producto={p} variante="oscura" idioma={idioma} />
                  ))}
                </div>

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
              </>
            )}
          </div>
        </div>
        )}

        {/* ----------------------------------------------- Lo demás que hay

            Las categorías, al final y con su foto. Dentro de una categoría se
            quita la que se está mirando: enseñar «Hooded sweatshirts» como
            sugerencia a quien ya está en Hooded sweatshirts es ruido. */}
        {otrasCategorias.length > 0 && (
          // `data-solo`: entrando al catálogo sin pedir nada, esta sección ya
          // no va detrás de los productos — es LO ÚNICO que hay. Con la
          // separación de «sección que viene después» quedaba un palmo de
          // negro entre dos rayas, debajo del buscador.
          <section className={e.explorar} data-solo={catalogoDesnudo}>
            <span className="antetitulo">{txt.catalogo.categorias}</span>
            <h2 className={e.tituloExplorar}>
              {categoriaActiva ? txt.catalogo.explorarMas : txt.catalogo.explorarTodo}
            </h2>

            <div className={e.rejillaCategorias}>
              {otrasCategorias.map((c) => {
                const foto =
                  c.imagen ??
                  c.subcategorias.flatMap((s) => s.fotos.map((f) => f.url)).find(Boolean)

                return (
                  <Link
                    key={c.slug}
                    href={ruta(`/catalogo?categoria=${c.slug}`, idioma)}
                    className={e.tarjetaCategoria}
                  >
                    <span className={e.fotoCategoria}>
                      {foto ? (
                        <Image
                          src={foto}
                          alt=""
                          fill
                          sizes="(max-width: 720px) 50vw, 25vw"
                          className={e.imagenCategoria}
                        />
                      ) : (
                        /* Sin foto, un hueco con filete en vez de un
                           rectángulo liso, que parece algo que no cargó. */
                        <span className={e.sinFotoCategoria} />
                      )}
                    </span>
                    <span className={e.nombreCategoria}>{c.nombre}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
