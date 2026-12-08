import Link from 'next/link'
import Image from 'next/image'
import {
  obtenerCategorias,
  obtenerContacto,
  obtenerContenido,
  obtenerDestacados,
  obtenerFaq,
  obtenerMedia,
  obtenerTecnicasConProductos,
  enlaceWhatsapp,
  type Media,
} from '@/lib/consultas'
import { MOSAICO_DEMO } from '@/lib/demo'
import { aServicios } from '@/lib/servicios'
import { ruta, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import TarjetaProducto from '@/componentes/sitio/TarjetaProducto'
import Servicios from '@/componentes/sitio/Servicios'
import PortadaRotativa, { type Diapositiva } from '@/componentes/sitio/PortadaRotativa'
import FondoConZoom from '@/componentes/sitio/FondoConZoom'
import Faq from '@/componentes/sitio/Faq'
import Icono from '@/componentes/sitio/Icono'
import Logotipo from '@/componentes/Logotipo'
import s from '@/componentes/sitio/Secciones.module.css'

// El contenido puede cambiar desde el panel: se revalida cada 5 minutos en
// lugar de quedar congelado en el build.
export const revalidate = 300

/**
 * La cinta que se desplaza sola, debajo de los destacados.
 *
 * Son las TECNICAS, no los productos. Los productos ya salen en la fila de
 * categorias unas lineas mas arriba, asi que repetirlos no anadia nada. Las
 * tecnicas, en cambio, son lo que distingue a NYX -- hacer DTF, sublimacion,
 * vinil, grabado laser, bordado, NFC e impresion 3D bajo un mismo techo -- y
 * no se cuentan en ningun otro sitio de la portada.
 *
 * Varias no se traducen porque son el nombre tecnico en los dos idiomas: DTF,
 * NFC, vinil.
 */
const PALABRAS_MARQUESINA: Record<Idioma, string[]> = {
  en: [
    'DTF', 'Sublimation', 'Vinyl', 'Laser engraving',
    'Embroidery', 'Acrylic signs', 'NFC', '3D printing',
  ],
  es: [
    'DTF', 'Sublimación', 'Vinil', 'Grabado láser',
    'Bordado', 'Letreros en acrílico', 'NFC', 'Impresión 3D',
  ],
}

/**
 * Las imágenes de la portada, con su valor por defecto.
 *
 * Cada una se puede reemplazar desde el panel: la clave (`hero-1`…) es la que
 * identifica el hueco en `contenido_media`. La ruta de `/assets` se queda como
 * respaldo para que la portada se vea entera aunque la base no responda — que
 * es justo el momento en el que menos conviene enseñar huecos grises.
 */
const FOTOS_PORTADA = [
  { clave: 'hero-1', src: '/assets/tee-newplan.jpeg', alt: 'Camiseta personalizada NYX' },
  { clave: 'hero-2', src: '/assets/bottle-create.jpeg', alt: 'Termo personalizado NYX' },
  { clave: 'hero-3', src: '/assets/kit-blue.jpeg', alt: 'Kit corporativo NYX' },
]

/**
 * LAS FOTOS DE LA SEGUNDA PORTADA, la de regalos de Navidad para empresas.
 *
 * Son trabajos reales de NYX: la caja de Navidad con la taza y la bola, y los
 * termos grabados con el nombre de cada persona de una empresa. La tercera es
 * la de las tazas con nombre que ya estaba en la casa.
 *
 * Como las de arriba, cada una se puede cambiar desde /panel/inicio: la clave
 * es la que identifica el hueco. Lo de `/assets` es el respaldo.
 */
const FOTOS_NAVIDAD = [
  {
    clave: 'navidad-1',
    src: '/assets/navidad-caja.jpg',
    alt: 'NYX Christmas gift box with a personalized mug and bauble',
  },
  {
    clave: 'navidad-2',
    src: '/assets/navidad-empresas.jpg',
    alt: 'Corporate Christmas boxes with tumblers engraved with each employee name',
  },
  {
    clave: 'navidad-3',
    src: '/assets/mug-gift.jpeg',
    alt: 'Personalized mugs with each name, boxed and ready to hand out',
  },
]

/**
 * La categoría a la que lleva el botón de la portada de Navidad.
 *
 * Si alguien le cambia el slug desde el panel, el enlace llevaría a un
 * catálogo filtrado por algo que no existe —"no encontramos nada con esos
 * filtros" en la primera pantalla de la web—, así que antes se comprueba que
 * la categoría esté y, si no, se lleva al catálogo entero.
 */
const CATEGORIA_EMPRESAS = 'libretas-y-kits'

/**
 * LA PORTADA DE NAVIDAD, ENCENDIDA O APAGADA.
 *
 * Es de temporada. En enero se pone en `false` y la portada vuelve a ser una
 * sola, sin puntos y sin temporizador, sin borrar nada: en noviembre se
 * vuelve a poner en `true` y está igual que estaba.
 */
const NAVIDAD = true

/** El identificador de My 3D Corner en la base. El mismo que en su página. */
const SLUG_RINCON = 'my-3d-corner'

/**
 * LAS CATEGORÍAS QUE NO SALEN EN LA CUADRÍCULA DE LA PORTADA.
 *
 * Las tres son 3D y las tres viven dentro de My 3D Corner:
 *
 *   · `my-3d-corner` tiene ahora su propia banda ahí abajo —título grande,
 *     foto de portada y «Ver más»—. Una ficha del mismo tamaño que las gorras,
 *     en la fila de las gorras, no es sitio para la sección que tiene su
 *     propio enlace en el menú y su propia página.
 *   · `mostrador-unas` y `llaveros-qr` ya están escritas como técnicas
 *     DENTRO de My 3D Corner —«3D Nail Display Holder» y «QR keychains»—, así
 *     que en la cuadrícula salían dos veces: como categoría suelta y otra vez
 *     dentro del rincón.
 *
 * SOLO AFECTA A ESTA CUADRÍCULA. En el catálogo, en el pie y en la lista de
 * servicios las tres siguen saliendo, porque siguen existiendo y sus productos
 * también. Para quitar una categoría de TODO el sitio está su interruptor de
 * Visibility en /panel/categorias, que es de NYX y no de este archivo.
 */
const FUERA_DE_LA_CUADRICULA = new Set([SLUG_RINCON, 'mostrador-unas', 'llaveros-qr'])

/** Busca un hueco concreto; si no está en la base, devuelve el valor de siempre. */
function media(
  m: Media,
  bloque: string,
  clave: string,
  porDefecto: string,
  altPorDefecto = ''
): { src: string; alt: string } {
  const encontrado = m[bloque]?.[clave]
  return {
    src: encontrado?.url ?? porDefecto,
    alt: encontrado?.alt || altPorDefecto,
  }
}

export default async function Portada({
  params,
}: {
  params: Promise<{ idioma: string }>
}) {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO
  const t = textos(idioma)

  const [categorias, destacados, preguntas, contenido, contacto, imagenes, conProductos] =
    await Promise.all([
      obtenerCategorias(idioma),
      obtenerDestacados(6, idioma),
      obtenerFaq(idioma),
      obtenerContenido(idioma),
      obtenerContacto(),
      obtenerMedia(),
      obtenerTecnicasConProductos(),
    ])

  const portada = contenido.portada ?? {}
  const proceso = contenido['como-funciona'] ?? {}
  const empresas = contenido.empresas ?? {}
  const nosotros = contenido.nosotros ?? {}

  const pasos = [1, 2, 3, 4].map((n) => {
    const clave = `paso-0${n}`
    return {
      numero: `0${n}`,
      titulo: proceso[clave] ?? '',
      detalle: proceso[`${clave}-detalle`] ?? '',
    }
  })

  // Las técnicas que ofrece NYX, sacadas de las subcategorías del panel. Es
  // la misma lista que ya se escribe por categoría, vuelta del revés: ahí dice
  // "en tazas hacemos sublimación" y aquí "la sublimación se puede en tazas".
  // Con `conProductos` cada servicio sabe si tiene algo detrás, y el que no
  // lo tiene se queda sin el botón que llevaría a un catálogo vacío.
  const servicios = aServicios(categorias, conProductos)

  // MY 3D CORNER: fuera de la cuadrícula y con banda propia debajo.
  const rincon = categorias.find((c) => c.slug === SLUG_RINCON) ?? null
  const categoriasCuadricula = categorias.filter((c) => !FUERA_DE_LA_CUADRICULA.has(c.slug))

  // La foto de la banda: la portada de la categoría si está puesta en el panel
  // y, si no, la primera foto que tenga alguna de sus técnicas. Sin ninguna, la
  // banda se queda en negro con su título, que se sostiene de pie; un recuadro
  // gris en mitad de la portada, no.
  const portadaRincon =
    rincon?.imagen ?? rincon?.subcategorias.flatMap((sub) => sub.fotos).find(Boolean) ?? null

  // ---------------------------------------------------------- Las portadas
  // La de siempre, intacta, y la de Navidad detrás. El componente las va
  // cambiando; con `NAVIDAD` en false solo recibe la primera y se comporta
  // como la portada de toda la vida.
  const hayCategoriaEmpresas = categorias.some((c) => c.slug === CATEGORIA_EMPRESAS)

  const diapositivas: Diapositiva[] = [
    {
      id: 'portada',
      etiqueta: portada.etiqueta ?? 'NYX Creations',
      titular: portada.titular ?? 'Anything you imagine,',
      titularEnfasis: portada.titularEnfasis ?? 'personalized',
      fotos: FOTOS_PORTADA.map((f) => ({
        clave: f.clave,
        ...media(imagenes, 'portada', f.clave, f.src, f.alt),
      })),
      botones: [
        { texto: t.nav.catalogo, href: ruta('/catalogo', idioma), principal: true },
        { texto: t.nav.cotizar, href: ruta('/cotizar', idioma), principal: false },
      ],
      datos: [t.portada.pedidosEntregados, t.portada.respuesta24, t.portada.arteRevisado],
    },
  ]

  if (NAVIDAD) {
    diapositivas.push({
      id: 'navidad',
      etiqueta: t.portada.navidadEtiqueta,
      titular: t.portada.navidadTitular,
      titularEnfasis: t.portada.navidadTitularEnfasis,
      fotos: FOTOS_NAVIDAD.map((f) => ({
        clave: f.clave,
        ...media(imagenes, 'portada', f.clave, f.src, f.alt),
      })),
      botones: [
        // Primero cotizar: un regalo de empresa son cincuenta cajas iguales y
        // eso se habla, no se mete en un carrito.
        { texto: t.nav.cotizar, href: ruta('/cotizar', idioma), principal: true },
        {
          texto: t.portada.navidadRegalos,
          href: ruta(
            hayCategoriaEmpresas ? `/catalogo?categoria=${CATEGORIA_EMPRESAS}` : '/catalogo',
            idioma
          ),
          principal: false,
        },
      ],
      datos: [t.portada.navidadNombres, t.portada.navidadEntrega, t.portada.respuesta24],
    })
  }

  const etiquetasEmpresa = (empresas.etiquetas ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

  return (
    <>
      {/* ---------------------------------------------------------- Portada */}
      {/* Dos portadas que se van cambiando solas: la de siempre y la de
          regalos de Navidad para empresas. El componente es de cliente
          porque hay que contar los segundos y escuchar los puntos; todo
          lo que enseña —fotos, titulares y botones— se decide aquí, en el
          servidor, y le llega ya hecho. */}
      <PortadaRotativa diapositivas={diapositivas} idioma={idioma} />

      {/* ------------------------------------------------------- Categorías */}
      <section className={`${s.seccionClara} seccion`}>
        <div className="contenedor al-entrar">
          <div className={s.encabezado}>
            <div>
              <span className="antetitulo">{t.portada.categoriasAntetitulo}</span>
              <h2 className="titulo-seccion">{t.portada.categoriasTitulo}</h2>
            </div>
            <Link href={ruta('/catalogo', idioma)} className={s.enlaceVerTodo}>
              {t.portada.verTodo}
            </Link>
          </div>

          <div className={s.rejillaCategorias}>
            {categoriasCuadricula.map((c) => (
              <Link
                key={c.slug}
                href={ruta(`/catalogo?categoria=${c.slug}`, idioma)}
                className={`${s.categoria} al-entrar`}
              >
                <div className={s.categoriaFoto}>
                  {c.imagen ? (
                    <Image
                      src={c.imagen}
                      alt={c.nombre}
                      fill
                      sizes="(max-width: 720px) 50vw, 25vw"
                    />
                  ) : (
                    // Una categoria recien creada no tiene foto todavia. Sin
                    // esto quedaba un recuadro gris sin nada, que parece un
                    // error de carga; con el nombre dentro se entiende que la
                    // categoria existe y lo que falta es la imagen.
                    <span className={s.categoriaSinFoto}>{c.nombre}</span>
                  )}
                </div>
                <div className={s.categoriaPie}>
                    <div className={s.categoriaNombre}>{c.nombre}</div>
                    {/* Antes siempre decia "N productos", y con N = 0 la
                        portada se dedicaba a anunciar que no hay nada. Que una
                        categoria este vacia es un estado de paso -- se esta
                        llenando -- y no algo que haya que contarle al visitante.

                        Lo que se enseña en su lugar son las TECNICAS, que es
                        lo que de verdad contesta "¿que haceis en gorras?" y
                        sirve igual con cero productos que con veinte. El
                        recuento queda de reserva para una categoria que tenga
                        productos pero ninguna subcategoria escrita. */}
                    {c.subcategorias.length > 0 ? (
                      <div className={s.categoriaCuenta}>
                        {c.subcategorias.map((sub) => sub.nombre).join(' · ')}
                      </div>
                    ) : c.cuenta > 0 ? (
                      <div className={s.categoriaCuenta}>
                        {c.cuenta} {t.portada.productos}
                      </div>
                    ) : null}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------- My 3D Corner */}
      {/* UNA BANDA, NO UNA FICHA MÁS.

          My 3D Corner era una categoría más de la cuadrícula de arriba: la
          misma foto del mismo tamaño que las camisetas, con su nombre debajo.
          Pero no es una categoría más —tiene su enlace en el menú y su propia
          página— y, puesta en fila con las otras doce, se perdía.

          Ahora es una banda de ancho completo con la foto de portada detrás,
          el nombre en grande y una sola salida: «Ver más». Va aquí, pegada a
          la cuadrícula, porque es donde estaba su ficha: quien la buscaba ahí
          la sigue encontrando ahí, pero ahora ocupa lo que es.

          TODO SALE DE LA BASE —el nombre, el texto, la foto y las técnicas—,
          así que se cambia desde /panel/categorias como cualquier otra. */}
      {rincon && (
        <section className={s.rincon3d} id="my-3d-corner">
          {portadaRincon && (
            <FondoConZoom
              src={portadaRincon}
              className={s.rincon3dFondo}
              /* MÁS QUE EL 12 % DE SERIE. La banda cruza la pantalla entera, así
                 que el acercamiento se reparte entre pantalla y media de rueda:
                 al 12 % se mueve, pero tan despacio que no se nota. Al 22 % se
                 ve que la foto se acerca sin que llegue a marear. */
              acercamiento={0.22}
            />
          )}
          <div className={s.rincon3dVelo} />

          <div className="contenedor">
            <div className={s.rincon3dContenido}>
              <span className={`antetitulo ${s.rincon3dEtiqueta}`}>{t.rincon.titulo}</span>
              <h2 className={`titulo-firma ${s.rincon3dTitulo}`}>{rincon.nombre}</h2>
              <p className={s.rincon3dTexto}>{rincon.descripcion ?? t.rincon.intro}</p>

              {/* Las técnicas del rincón, la misma línea que llevaba su ficha
                  en la cuadrícula. Es lo que contesta «¿y qué hay ahí dentro?»
                  antes de pulsar. */}
              {rincon.subcategorias.length > 0 && (
                <p className={s.rincon3dTecnicas}>
                  {rincon.subcategorias.map((sub) => sub.nombre).join(' · ')}
                </p>
              )}

              <Link
                href={ruta('/my-3d-corner', idioma)}
                className={`boton-oro boton-grande ${s.rincon3dBoton}`}
              >
                {t.rincon.verMas}
                <Icono nombre="flecha" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------- Servicios */}
      {/* Entre las categorías y los destacados a propósito: arriba se ve QUÉ
          se puede personalizar, aquí CON QUÉ se hace, y después ejemplos. Al
          revés, los destacados enseñarían técnicas que nadie ha explicado
          todavía. */}
      {servicios.length > 0 && (
        <section className={`${s.seccionCarbon} seccion`} id="servicios">
          <div className="contenedor al-entrar">
            <div className={s.encabezado}>
              <div>
                <span className="antetitulo" style={{ color: 'var(--oro-claro)' }}>
                  {t.servicios.antetitulo}
                </span>
                <h2 className="titulo-seccion">{t.servicios.titulo}</h2>
                <p className={s.notaSeccion}>{t.servicios.nota}</p>
              </div>
            </div>

            <Servicios servicios={servicios} idioma={idioma} />
          </div>
        </section>
      )}

      {/* ------------------------------------------------------- Destacados */}
      <section className={`${s.seccionOscura} seccion`}>
        <div className="contenedor al-entrar">
          <div className={s.encabezado}>
            <div>
              <span className="antetitulo" style={{ color: '#fff' }}>
                {t.portada.seleccionAntetitulo}
              </span>
              <h2 className="titulo-seccion">{t.portada.destacadosTitulo}</h2>
              <p className={s.notaSeccion}>{t.portada.destacadosNota}</p>
            </div>
            <span className={s.nota} style={{ color: 'var(--gris-suave)' }}>
              {t.portada.precioNota}
            </span>
          </div>

          <div className={s.rejillaProductos}>
            {destacados.map((p) => (
              <TarjetaProducto key={p.id} producto={p} variante="oscura"
                idioma={idioma} />
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- Marquesina */}
      <div className={s.marquesina}>
        <div className={s.marquesinaPista}>
          {[...PALABRAS_MARQUESINA[idioma], ...PALABRAS_MARQUESINA[idioma]].map((palabra, i) => (
            <span
              key={`${palabra}-${i}`}
              className={s.marquesinaItem}
              style={{ color: i % 2 ? '#ffffff' : '#6f6f6f' }}
            >
              {palabra}
              <span className={s.rombo} aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      {/* --------------------------------------------------- Trabajos reales */}
      <section className={`${s.seccionBlanca} seccion`}>
        {/* Era la única sección sin `al-entrar`: todas las demás suben al
            entrar en pantalla y esta aparecía de golpe, que al bajar se nota
            como un salto. */}
        <div className="contenedor al-entrar">
          <div className={s.encabezado}>
            <div>
              <span className="antetitulo" style={{ color: 'var(--oro-oscuro)' }}>
                {t.portada.trabajosAntetitulo}
              </span>
              <h2 className="titulo-seccion">{t.portada.trabajosTitulo}</h2>
            </div>
            <Link href={ruta('/catalogo', idioma)} className={s.enlaceVerTodo}>
              {t.portada.verTodo}
            </Link>
          </div>

          <div className={s.mosaico}>
            {MOSAICO_DEMO.map((src, i) => {
              const clave = `mosaico-${String(i + 1).padStart(2, '0')}`
              const foto = media(imagenes, 'trabajos-reales', clave, src, `${t.portada.trabajoAlt} ${i + 1}`)
              return (
              <div key={clave} className={s.mosaicoFoto}>
                <Image
                  src={foto.src}
                  alt={foto.alt}
                  fill
                  sizes="(max-width: 720px) 50vw, 20vw"
                />
              </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- Cómo funciona */}
      <section className={`${s.seccionCarbon} seccion`} id="proceso">
        <div className={`contenedor ${s.dosColumnas} al-entrar`}>
          <div>
            <span className="antetitulo" style={{ color: '#fff' }}>
              {t.portada.procesoAntetitulo}
            </span>
            <h2 className="titulo-seccion" style={{ marginBottom: 34 }}>
              {t.portada.procesoTitulo}
            </h2>

            <div>
              {pasos.map((p) => (
                <div key={p.numero} className={s.paso}>
                  <span className={s.pasoNumero}>{p.numero}</span>
                  <div>
                    <div className={s.pasoTitulo}>{p.titulo}</div>
                    <div className={s.pasoDetalle}>{p.detalle}</div>
                  </div>
                </div>
              ))}
            </div>

            <Link href={ruta('/cotizar', idioma)} className="boton-oro" style={{ marginTop: 34 }}>
              {t.portada.comenzar}
            </Link>
          </div>

          <div>
            <div className={s.previsualizacion}>
              <span className={s.cinta}>{t.portada.vistaPrevia}</span>
              <Image
                {...media(
                  imagenes,
                  'como-funciona',
                  'proceso-muestra',
                  '/assets/tee-max.jpeg',
                  'Logo preview on a t-shirt'
                )}
                fill
                sizes="(max-width: 900px) 100vw, 45vw"
              />
              <span className={s.marcaLogo}>
                {t.portada.tuLogotipo}
                <br />
                {t.portada.aqui}
              </span>
            </div>
            <p
              style={{
                margin: '16px 0 0',
                font: '300 11.5px/1.7 var(--fuente-sans), sans-serif',
                color: 'var(--gris-suave)',
              }}
            >
              {t.portada.avisoVistaPrevia}
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Empresas */}
      <section
        className={`${s.seccionOscura} seccion`}
        id="empresas"
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(90% 70% at 20% 50%, rgba(201,154,46,.12), transparent 62%)',
          }}
        />
        <div
          className={`contenedor ${s.dosColumnas} al-entrar`}
          style={{ position: 'relative' }}
        >
          <div className={s.empresasMedia}>
            <div className={s.empresasFoto}>
              <Image
                {...media(
                  imagenes,
                  'empresas',
                  'empresas-foto',
                  '/assets/kit-blue.jpeg',
                  'Kit corporativo NYX'
                )}
                width={600}
                height={800}
              />
            </div>
            <div className={s.empresasVideo}>
              <span className={s.cinta}>{t.portada.procesoNyx}</span>
              <video
                src={
                  media(imagenes, 'empresas', 'empresas-video', '/assets/nyx-proceso.mp4').src
                }
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="metadata"
              />
            </div>
          </div>

          <div>
            <span className="antetitulo" style={{ color: '#fff' }}>
              {t.portada.empresasAntetitulo}
            </span>
            <h2 className="titulo-seccion">
              {empresas.titular ?? 'We personalize your company identity'}
            </h2>
            <p className={s.parrafoIzquierda} style={{ color: 'var(--gris-texto)' }}>
              {empresas.parrafo}
            </p>

            <div className={s.pildoras}>
              {etiquetasEmpresa.map((t) => (
                <span key={t} className={s.pildora}>
                  {t}
                </span>
              ))}
            </div>

            <Link href={ruta('/cotizar', idioma)} className="boton-linea" style={{ marginTop: 34 }}>
              {t.portada.cotizarEmpresarial}
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Nosotros */}
      <section className={`${s.seccionBlanca} seccion`} id="nosotros">
        <div className={`contenedor ${s.dosColumnas} al-entrar`}>
          <div>
            {/* AQUÍ HABÍA UN LOGO PEQUEÑO, y ahora el logo es la columna de la
                derecha: tenerlo dos veces en la misma sección no decía nada la
                segunda vez. */}
            <span className="antetitulo">{t.portada.nosotrosAntetitulo}</span>
            <h2 className="titulo-seccion">
              {nosotros.titular ?? 'Detail, craft and rebirth'}
            </h2>
            <p className={s.parrafoIzquierda} style={{ color: 'var(--gris-fuerte)' }}>
              {nosotros.parrafo}
            </p>

            <div className={s.cifras}>
              <div>
                <div className={s.cifra}>{nosotros.cifra1 ?? '6 years'}</div>
                <div className={s.cifraDetalle}>{nosotros.cifra1Detalle ?? 'of experience'}</div>
              </div>
              <div>
                <div className={s.cifra}>{nosotros.cifra2 ?? '1 to 1'}</div>
                <div className={s.cifraDetalle}>
                  {nosotros.cifra2Detalle ?? 'design review'}
                </div>
              </div>
            </div>
          </div>

          {/* EL LOGO, DONDE ANTES IBA LA FOTO. Lo pidió NYX: la sección que
              cuenta quiénes son enseñaba unos llaveros colgando de una bolsa,
              que es producto y no marca. El logo ya no se puede cambiar desde
              el panel —tampoco tendría sentido que se pudiera— y por eso el
              bloque «About us» de Panel → Inicio ya no ofrece subir imágenes:
              una casilla que no cambia nada es peor que no tenerla. */}
          <div className={s.marcaNosotros}>
            <Logotipo ancho={760} alto={507} fondo="claro" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Preguntas frecuentes */}
      <section className={`${s.seccionOscura} seccion`} id="preguntas">
        <div className="contenedor al-entrar" style={{ maxWidth: 900 }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <span className="antetitulo" style={{ color: '#fff' }}>
              {t.portada.preguntasAntetitulo}
            </span>
            <h2 className="titulo-seccion">{t.portada.preguntasTitulo}</h2>
          </div>
          <Faq preguntas={preguntas} />
        </div>
      </section>

      {/* ------------------------------------------------------------ Cierre */}
      <section className={s.cierre}>
        <div className={s.cierreLuz} />
        <div className={s.cierreAro} />
        <div className={`${s.cierreContenido} al-entrar`}>
          <h2 className="titulo-seccion" style={{ margin: 0, textWrap: 'balance' }}>
            {t.portada.cierreTitulo}
          </h2>
          <p className={s.parrafo}>
            {t.portada.cierreTexto}
          </p>
          <div className={s.botonesCentrados}>
            <Link href={ruta('/cotizar', idioma)} className="boton-oro">
              {t.nav.cotizar}
            </Link>
            <a
              href={enlaceWhatsapp(contacto.whatsapp, t.portada.mensajeWhatsapp)}
              className="boton-linea"
              style={{ borderColor: 'rgba(255,255,255,.24)' }}
            >
              {t.portada.hablarWhatsapp}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
