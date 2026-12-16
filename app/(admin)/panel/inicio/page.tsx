import { Fragment } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  obtenerBloquesPanel,
  obtenerCategoriasPanel,
  obtenerProductosPanel,
  type BloquePanel,
  type CategoriaPanel,
  type ProductoPanel,
} from '@/lib/panel'
import {
  alternarDestacado,
  anadirFotoProducto,
  guardarProducto,
  eliminarFotoProducto,
  eliminarMedia,
  guardarBloque,
  guardarMedia,
  guardarTextoProducto,
  marcarPortadaProducto,
  prepararTemporada,
} from '../acciones'
import SubirImagen from '@/componentes/panel/SubirImagen'
import SinDatos from '@/componentes/panel/SinDatos'
import SaltarA from '@/componentes/panel/SaltarA'
import Aviso from '@/componentes/panel/Aviso'
import s from '@/componentes/panel/SubirImagen.module.css'
import c from '../catalogo/Catalogo.module.css'
import f from '../catalogo/Fotos.module.css'
import e from '../Panel.module.css'
import p from './Inicio.module.css'

export const metadata = { title: 'Inicio' }

const RUTA = '/panel/inicio'

/**
 * Las secciones de la portada, EN EL MISMO ORDEN EN QUE SE VEN EN LA WEB.
 *
 * Esa es toda la idea de esta pantalla. Antes el panel se organizaba por
 * tablas —"Contenido", "Catálogo", "Categorías"— y para cambiar la foto
 * grande de arriba había que saber que eso vivía en el bloque "portada" de la
 * sección "Contenido". Aquí se baja por la lista igual que se baja por la web.
 *
 * Por eso aparecen también las secciones que NO se editan aquí: si se saltaran,
 * quien busca dónde cambiar la foto de una categoría se quedaría sin pista. Se
 * muestran con un enlace a la pantalla que sí las gestiona.
 */
type Seccion =
  | {
      tipo: 'bloque'
      /** La clave en contenido_bloques. */
      clave: string
      /** Cómo se llama en la web, no en la base de datos. */
      nombre: string
      /** Los huecos de imagen de esta sección, en orden. */
      imagenes?: { clave: string; etiqueta: string; video?: boolean }[]
    }
  | { tipo: 'enlace'; nombre: string; explicacion: string; href: string; texto: string }
  | { tipo: 'fija'; nombre: string; explicacion: string }
  // El banner de temporada no es un bloque más: tiene interruptor, elige a qué
  // categoría lleva su botón y, mientras no exista en la base, hay que
  // ofrecer crearlo. Por eso va aparte.
  | { tipo: 'temporada'; nombre: string; explicacion: string }
  // Los destacados no son texto ni imagen: son qué productos salen. Por eso
  // tienen su propio tipo en vez de un enlace a otra pantalla.
  | { tipo: 'destacados'; nombre: string; explicacion: string }

const SECCIONES: Seccion[] = [
  {
    tipo: 'bloque',
    clave: 'portada',
    nombre: 'The first thing you see',
    imagenes: [
      { clave: 'hero-1', etiqueta: 'Photo 1 · the only one shown on mobile' },
      { clave: 'hero-2', etiqueta: 'Photo 2 · center' },
      { clave: 'hero-3', etiqueta: 'Photo 3 · right' },
      // Las tres fotos de Navidad vivían aquí y se han ido a su propia
      // sección, la de abajo: eran de otro banner y se podían rellenar pero
      // no vaciar, que es justo lo que había que arreglar.
    ],
  },
  {
    tipo: 'temporada',
    nombre: 'Seasonal banner',
    explicacion:
      'A second banner that slides in after the main one: Christmas, Mother’s Day, Black Friday, back to school. You decide whether it is shown, what it says, which photos it has and which category its button goes to. Turn it off and the home page goes back to a single banner.',
  },
  {
    tipo: 'enlace',
    nombre: 'Categories',
    explicacion: 'The row of categories with their photo and product count.',
    href: '/panel/categorias',
    texto: 'Edit categories',
  },
  {
    tipo: 'destacados',
    nombre: 'Featured products',
    explicacion:
      'The six products shown on the home page. Pick the ones you want; while none are picked, the site spreads one per technique on its own —sublimation, DTF, laser engraving, embroidery and 3D printing— so everything you do is visible.',
  },
  {
    tipo: 'fija',
    nombre: 'Scrolling word strip',
    explicacion:
      'The gold strip that scrolls on its own (Sublimation · T-shirts · Hoodies…). It is part of the design and is not edited here.',
  },
  {
    tipo: 'bloque',
    clave: 'trabajos-reales',
    nombre: 'Real work',
    imagenes: Array.from({ length: 12 }, (_, i) => ({
      clave: `mosaico-${String(i + 1).padStart(2, '0')}`,
      etiqueta: `Photo ${i + 1}`,
    })),
  },
  {
    tipo: 'bloque',
    clave: 'como-funciona',
    // Sin hueco de foto: la sección de la web ya no tiene imagen, son los
    // cuatro pasos y nada más. Dejar aquí el subidor sería ofrecer un sitio
    // donde subir una foto que después no sale en ninguna parte.
    nombre: 'How it works',
    imagenes: [],
  },
  {
    tipo: 'bloque',
    clave: 'empresas',
    nombre: 'Companies',
    imagenes: [
      { clave: 'empresas-foto', etiqueta: 'Vertical photo' },
      { clave: 'empresas-video', etiqueta: 'Process video · MP4', video: true },
    ],
  },
  {
    tipo: 'bloque',
    clave: 'nosotros',
    nombre: 'About us',
    // SIN IMAGENES A PROPOSITO. Esta seccion ahora ensena el logo de NYX, que
    // no se cambia desde aqui. Tenia dos huecos -el logo pequeno de arriba y
    // la foto vertical-, y dejarlos seria ofrecer subir algo que no se ve en
    // ningun sitio.
  },
  {
    tipo: 'enlace',
    nombre: 'FAQ',
    explicacion: 'The accordion at the end. They show in whatever order they have.',
    href: '/panel/preguntas',
    texto: 'Edit questions',
  },
  {
    tipo: 'enlace',
    nombre: 'Closing and footer',
    explicacion: 'The WhatsApp button, the email, the city and the opening hours.',
    href: '/panel/ajustes',
    texto: 'Edit contact',
  },
]

/**
 * Los productos de la portada: su foto y su texto.
 *
 * Es un editor y no una lista de casillas. Lo que se quiere cambiar de un
 * destacado es lo que se ve —la foto y lo que dice—, y hasta ahora eso solo se
 * podía desde Catálogo, que ya no está en el menú.
 *
 * Cada producto se abre y dentro tiene sus fotos y sus textos. Elegir si sale
 * en la portada sigue estando, pero como un botón que dice lo que hace en vez
 * de un interruptor que hay que interpretar.
 */
function Destacados({
  productos,
  categorias,
  explicacion,
  abierto,
}: {
  productos: ProductoPanel[]
  categorias: CategoriaPanel[]
  explicacion: string
  /** El producto que se estaba editando, para no cerrarlo al guardar. */
  abierto?: string
}) {
  const visibles = productos.filter((prod) => prod.visible)
  const elegidos = visibles.filter((prod) => prod.destacado)

  // Los de la portada primero: son los que se van a querer tocar.
  const ordenados = [...visibles].sort((a, b) => {
    if (a.destacado !== b.destacado) return a.destacado ? -1 : 1
    return a.orden - b.orden
  })

  return (
    <>
      <p className={p.explicacion}>{explicacion}</p>

      {visibles.length === 0 ? (
        <p className={p.explicacion}>
          No visible products, so the home page has none to show.
        </p>
      ) : (
        <>
          <p className={p.explicacion}>
            {elegidos.length === 0
              ? 'Right now the site spreads one per technique on its own. As soon as you put the first one on the home page, your choice takes over.'
              : elegidos.length === 1
                ? '1 product is on the home page.'
                : `${elegidos.length} products are on the home page.`}
            {elegidos.length > 6 &&
              ' Only six fit: the first six by order are shown.'}
          </p>

          <div className={c.tabla}>
            {ordenados.map((prod) => (
              <div key={prod.id}>
                <div className={c.fila}>
                  <div className={c.miniatura}>
                    {prod.foto && <Image src={prod.foto} alt="" fill sizes="52px" />}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div className={c.nombre}>{prod.nombre}</div>
                    <div className={c.meta}>
                      {prod.categoria}
                      {prod.tecnica ? ` · ${prod.tecnica}` : ''}
                      {prod.fotos.length === 0 ? ' · no photo' : ''}
                      {prod.descripcion ? '' : ' · no description'}
                    </div>
                  </div>

                  <span className={c.celda}>
                    {prod.destacado ? 'On the home page' : 'Not shown'}
                  </span>

                  {/* Un botón con su texto, no un interruptor: dice lo que va a
                      pasar al pulsarlo en vez de pedir que se interprete el
                      estado por la posición de una bolita. */}
                  <form action={alternarDestacado}>
                    <input
                      type="hidden"
                      name="volver"
                      value={`${RUTA}?abierto=${prod.id}#prod-${prod.id}`}
                    />
                    <input type="hidden" name="id" value={prod.id} />
                    <input
                      type="hidden"
                      name="destacado"
                      value={prod.destacado ? 'false' : 'true'}
                    />
                    <button
                      type="submit"
                      className={prod.destacado ? e.botonTenue : e.boton}
                    >
                      {prod.destacado ? 'Remove from home page' : 'Put on home page'}
                    </button>
                  </form>
                </div>

                <details id={`prod-${prod.id}`} open={abierto === prod.id}>
                  <summary className={c.filaEditar}>
                    Change its photos and text
                  </summary>
                  <div className={c.editorCuerpo}>
                    <FotosDestacado producto={prod} />
                    <TextosDestacado producto={prod} categorias={categorias} />
                  </div>
                </details>
              </div>
            ))}
          </div>
        </>
      )}

      <NuevoProducto categorias={categorias} />
    </>
  )
}

/**
 * Crear un producto desde aquí.
 *
 * Hacía falta: desde que Catálogo salió del menú no había ninguna forma de
 * añadir uno, y las categorías vacías no se podían llenar por mucho que se
 * quisiera.
 *
 * Solo pide lo imprescindible. El SKU y la dirección se generan solos, y la
 * foto se sube después: hasta que el producto exista no hay fila a la que
 * colgarla, igual que pasa con las subcategorías.
 */
function NuevoProducto({ categorias }: { categorias: CategoriaPanel[] }) {
  const tecnicas = [
    ...new Set(categorias.flatMap((cat) => cat.subcategorias.map((s) => s.nombreEs))),
  ].sort()

  return (
    <details className={c.nuevo} style={{ marginTop: 16 }}>
      <summary className={c.nuevoResumen}>+ New product</summary>
      <div
        className={c.editorCuerpo}
        style={{ marginTop: 12, border: '1px solid rgba(0,0,0,.08)' }}
      >
        <form action={guardarProducto}>
          <input type="hidden" name="volver" value={`${RUTA}#destacados`} />

          <div className={e.rejillaCampos}>
            <div>
              <label className={e.etiqueta} htmlFor="nuevo-nombre">
                Name
              </label>
              <input
                className={e.campo}
                id="nuevo-nombre"
                name="nombre"
                required
                maxLength={160}
                placeholder="Clickers 3D"
              />
            </div>

            <div>
              <label className={e.etiqueta} htmlFor="nuevo-cat">
                Category
              </label>
              <select className={e.select} id="nuevo-cat" name="categoria_id" defaultValue="">
                <option value="">No category</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombreEs}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={e.etiqueta} htmlFor="nuevo-tec">
                Technique
              </label>
              <input
                className={e.campo}
                id="nuevo-tec"
                name="tecnica"
                list="tecnicas-nuevo"
                maxLength={80}
                placeholder="3D printing"
              />
              <datalist id="tecnicas-nuevo">
                {tecnicas.map((tec) => (
                  <option key={tec} value={tec} />
                ))}
              </datalist>
            </div>

            <div className={e.completo}>
              <label className={e.etiqueta} htmlFor="nuevo-des">
                Description
              </label>
              <textarea
                className={e.area}
                id="nuevo-des"
                name="descripcion"
                rows={3}
                maxLength={600}
              />
            </div>
          </div>

          <p className={p.explicacion}>
            It is created visible and without a photo. As soon as you save it, it shows
            in the list above and you can upload its photos.
          </p>

          <div className={e.acciones}>
            <button type="submit" className={e.boton}>
              Create product
            </button>
          </div>
        </form>
      </div>
    </details>
  )
}

/** Las fotos del producto, igual que en la ficha de Catálogo. */
function FotosDestacado({ producto }: { producto: ProductoPanel }) {
  const volver = `${RUTA}?abierto=${producto.id}#prod-${producto.id}`

  return (
    <div style={{ marginBottom: 22 }}>
      <div className={e.etiqueta} style={{ marginBottom: 4 }}>
        Photos
      </div>
      <p className={p.explicacion} style={{ marginBottom: 12 }}>
        {producto.fotos.length === 0
          ? 'With no photos, the site shows the words “photo pending”.'
          : 'The one marked as cover is what shows on the home page and in the catalog.'}
      </p>

      <div className={f.tira}>
        {producto.fotos.map((foto) => (
          <div key={foto.id} className={f.foto} data-portada={foto.esPortada}>
            {/* Imagen del bucket, de dimensiones desconocidas: <img> normal en
                vez de next/image, que exige tamaño o dominio configurado. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="" />

            {foto.esPortada && <span className={f.insignia}>Cover</span>}

            <div className={f.acciones}>
              {!foto.esPortada && (
                <form action={marcarPortadaProducto}>
                  <input type="hidden" name="volver" value={volver} />
                  <input type="hidden" name="producto_id" value={producto.id} />
                  <input type="hidden" name="foto_id" value={foto.id} />
                  <button type="submit" className={f.accion}>
                    Make cover
                  </button>
                </form>
              )}

              <form action={eliminarFotoProducto}>
                <input type="hidden" name="volver" value={volver} />
                <input type="hidden" name="producto_id" value={producto.id} />
                <input type="hidden" name="foto_id" value={foto.id} />
                <button type="submit" className={`${f.accion} ${f.accionPeligro}`}>
                  Remove
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 10 }}>
        <SubirImagen
          bucket="productos"
          accion={anadirFotoProducto}
          campos={{ volver, producto_id: producto.id }}
          urlActual={null}
          etiqueta={
            producto.fotos.length === 0
              ? 'Upload the first photo: it will be the cover'
              : 'Add another photo'
          }
          textoVacio="Add photo"
        />
      </div>
    </div>
  )
}

/**
 * El nombre y la descripción, en los dos idiomas.
 *
 * Usa guardarTextoProducto y no guardarProducto: el segundo escribe todos los
 * campos de la ficha, así que desde aquí dejaría sin categoría, sin precio y
 * sin técnica a cualquier producto que se guardara.
 */
function TextosDestacado({
  producto,
  categorias,
}: {
  producto: ProductoPanel
  categorias: CategoriaPanel[]
}) {
  // Las técnicas que existen de verdad, sacadas de las subcategorías. Si aquí
  // se escribiera una variante —"Laser" en vez de "Grabado láser"— el filtro
  // de la web no encontraría el producto y no avisaría nadie.
  const tecnicas = [
    ...new Set(categorias.flatMap((cat) => cat.subcategorias.map((s) => s.nombreEs))),
  ].sort()

  return (
    <form action={guardarTextoProducto}>
      <input
        type="hidden"
        name="volver"
        value={`${RUTA}?abierto=${producto.id}#prod-${producto.id}`}
      />
      <input type="hidden" name="id" value={producto.id} />

      <div className={e.rejillaCampos}>
        <div>
          <label className={e.etiqueta} htmlFor={`nom-${producto.id}`}>
            Name · English
          </label>
          <input
            className={e.campo}
            id={`nom-${producto.id}`}
            name="nombre"
            required
            maxLength={160}
            defaultValue={producto.nombreEn ?? producto.nombre}
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`nomes-${producto.id}`}>
            Nombre · Español
          </label>
          <input
            className={e.campo}
            id={`nomes-${producto.id}`}
            name="nombre_es"
            maxLength={160}
            defaultValue={producto.nombre}
          />
        </div>

        {/* Las dos etiquetas que se pintan en la tarjeta del producto, en la
            portada y en el catálogo. Admiten vacío: es la forma de que una
            etiqueta que no cuadra desaparezca sin inventarse una categoría. */}
        <div>
          <label className={e.etiqueta} htmlFor={`cat-${producto.id}`}>
            Category
          </label>
          <select
            className={e.select}
            id={`cat-${producto.id}`}
            name="categoria_id"
            defaultValue={producto.categoriaId ?? ''}
          >
            <option value="">No category (the label is not shown)</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombreEs}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`tec-${producto.id}`}>
            Technique
          </label>
          <input
            className={e.campo}
            id={`tec-${producto.id}`}
            name="tecnica"
            list={`tecnicas-${producto.id}`}
            maxLength={80}
            defaultValue={producto.tecnica ?? ''}
            placeholder="Leave it empty so it is not shown"
          />
          <datalist id={`tecnicas-${producto.id}`}>
            {tecnicas.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`des-${producto.id}`}>
            Description
          </label>
          <textarea
            className={e.area}
            id={`des-${producto.id}`}
            name="descripcion"
            rows={3}
            maxLength={600}
            defaultValue={producto.descripcion ?? ''}
          />
        </div>

      </div>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          Save texts
        </button>
      </div>
    </form>
  )
}

function Cabecera({ nombre, posicion }: { nombre: string; posicion: number }) {
  return (
    <div className={p.cabeceraSeccion}>
      <span className={p.posicion}>{posicion}</span>
      <h2 className={p.nombreSeccion}>{nombre}</h2>
    </div>
  )
}

function Textos({
  bloque,
  volver = RUTA,
  omitir = [],
  listas,
}: {
  bloque: BloquePanel
  /** A dónde volver tras guardar. Con ancla, para no acabar arriba del todo. */
  volver?: string
  /** Campos que la pantalla pinta por su cuenta, fuera de este formulario. */
  omitir?: string[]
  /**
   * Campos que se eligen de una lista en vez de escribirse, por su clave.
   *
   * No todo lo que hay en un bloque es un texto: «a qué categoría lleva el
   * botón» es un slug, y tecleado a mano se escribe mal una vez de cada tres
   * y el botón lleva a un catálogo vacío sin avisar.
   */
  listas?: Record<string, { valor: string; texto: string }[]>
}) {
  const campos = bloque.campos.filter((campo) => !omitir.includes(campo.clave))
  if (campos.length === 0) return null

  return (
    <form action={guardarBloque}>
      <input type="hidden" name="volver" value={volver} />

      <div className={e.rejillaCampos}>
        {campos.map((campo) => {
          const lista = listas?.[campo.clave]

          if (lista) {
            return (
              <CampoLista
                key={campo.id}
                campo={campo}
                etiqueta={campo.etiqueta}
                valor={campo.valorEn ?? campo.valorEs ?? ''}
                opciones={lista}
              />
            )
          }

          return (
            <Fragment key={campo.id}>
              {/* CADA TEXTO, DOS VECES. Primero el inglés, que es lo que ve
                  quien entra sin pedir idioma; debajo el español, que puede ir
                  vacío: vacío se enseña el inglés, no un hueco. */}
              <CampoTexto
                campo={campo}
                idioma="en"
                etiqueta={`${campo.etiqueta} · English`}
                valor={campo.valorEn ?? campo.valorEs ?? ''}
              />
              <CampoTexto
                campo={campo}
                idioma="es"
                etiqueta={`${campo.etiqueta} · Español`}
                valor={campo.valorEs ?? ''}
              />
            </Fragment>
          )
        })}
      </div>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          Save texts
        </button>
      </div>
    </form>
  )
}

/** Los tres huecos de foto del banner de temporada, en orden. */
const FOTOS_TEMPORADA = [
  { clave: 'temporada-1', etiqueta: 'Photo 1 · the only one shown on mobile' },
  { clave: 'temporada-2', etiqueta: 'Photo 2 · center' },
  { clave: 'temporada-3', etiqueta: 'Photo 3 · right' },
]

/**
 * EL BANNER DE TEMPORADA.
 *
 * Es la segunda portada: la de Navidad ahora, la del Día de la Madre en mayo.
 * Tiene su propia sección y no es un bloque más por tres razones, y las tres
 * las pidió NYX:
 *
 *   · SE ENCIENDE Y SE APAGA. Si no hay temporada, no hay banner, y la portada
 *     vuelve a ser una sola. Es un botón, no un texto que haya que escribir
 *     bien.
 *   · SUS FOTOS SE QUITAN DE VERDAD. Mientras el banner estaba escrito en el
 *     código, quitar una foto desde el panel no la quitaba de la web: volvía a
 *     salir la del código. Aquí, quitada es quitada.
 *   · SU BOTÓN ELIGE CATEGORÍA. «Ver regalos para empresas» en diciembre y
 *     «Ver tazas» en mayo no pueden llevar al mismo sitio.
 */
function Temporada({
  bloque,
  categorias,
  explicacion,
}: {
  bloque: BloquePanel | undefined
  categorias: CategoriaPanel[]
  explicacion: string
}) {
  const volver = `${RUTA}?salta=temporada#temporada`

  // Todavía en el código. Se ve en la web —es el banner de Navidad— pero no
  // se puede tocar desde aquí hasta que exista en la base.
  if (!bloque) {
    return (
      <>
        <p className={p.explicacion}>{explicacion}</p>
        <p className={p.explicacion}>
          Right now this banner is the Christmas one, and it is written into the site:
          its photos and its words cannot be changed from here. Press the button and it
          becomes yours. Nothing changes on the site — the same banner keeps showing,
          only now you can edit it, change its photos or turn it off.
        </p>
        <form action={prepararTemporada}>
          <input type="hidden" name="volver" value={volver} />
          <button type="submit" className={e.boton}>
            Set up the seasonal banner
          </button>
        </form>
      </>
    )
  }

  const campoActiva = bloque.campos.find((campo) => campo.clave === 'activa')
  const activa =
    (campoActiva?.valorEn ?? campoActiva?.valorEs ?? 'si').trim().toLowerCase() !== 'no'

  const media = new Map(bloque.media.filter((m) => m.clave).map((m) => [m.clave as string, m]))
  const conFoto = FOTOS_TEMPORADA.filter((hueco) => media.get(hueco.clave)?.url).length

  return (
    <>
      <p className={p.explicacion}>{explicacion}</p>

      {/* EL INTERRUPTOR, ARRIBA DEL TODO. Lo primero que se quiere saber al
          abrir esta sección es si el banner se está viendo o no. */}
      <div className={p.interruptor}>
        <div>
          <div className={p.estado} data-encendido={activa}>
            {activa ? 'Shown on the home page' : 'Hidden'}
          </div>
          <p className={p.explicacion}>
            {activa
              ? 'The home page shows two banners, one after the other.'
              : 'The home page shows only the main banner. Nothing here is lost: turn it back on and it comes back as it was.'}
          </p>
        </div>

        {campoActiva && (
          <form action={guardarBloque}>
            <input type="hidden" name="volver" value={volver} />
            <input
              type="hidden"
              name={`campo_${campoActiva.id}_ambos`}
              value={activa ? 'no' : 'si'}
            />
            <button type="submit" className={activa ? e.botonTenue : e.boton}>
              {activa ? 'Hide it' : 'Show it on the site'}
            </button>
          </form>
        )}
      </div>

      {activa && conFoto === 0 && (
        <p className={p.aviso}>
          This banner has no photos, so the site is not showing it. Add at least one.
        </p>
      )}

      <div style={{ margin: '26px 0' }}>
        <div className={e.etiqueta} style={{ marginBottom: 10 }}>
          Images
        </div>

        <div className={s.rejilla}>
          {FOTOS_TEMPORADA.map((hueco) => (
            <SubirImagen
              key={hueco.clave}
              bucket="contenido"
              accion={guardarMedia}
              campos={{
                volver,
                bloque_id: bloque.id,
                clave: hueco.clave,
                alt: media.get(hueco.clave)?.alt ?? hueco.etiqueta,
              }}
              urlActual={media.get(hueco.clave)?.url || null}
              etiqueta={hueco.etiqueta}
              alQuitar={eliminarMedia}
            />
          ))}
        </div>

        <p className={p.explicacion} style={{ marginTop: 10 }}>
          Removing a photo removes it from the site: the banner spreads the ones that
          are left across the screen.
        </p>
      </div>

      <Textos
        bloque={bloque}
        volver={volver}
        omitir={['activa']}
        listas={{
          categoria: [
            { valor: '', texto: 'The whole catalog' },
            ...categorias.map((cat) => ({ valor: cat.slug, texto: cat.nombreEs })),
          ],
        }}
      />
    </>
  )
}

export default async function InicioPanel({
  searchParams,
}: {
  searchParams: Promise<{
    aviso?: string
    error?: string
    /** El producto que se estaba editando. Lo pone el volver de sus formularios. */
    abierto?: string
    /**
     * La sección a la que hay que volver tras guardar.
     *
     * El `#ancla` de la dirección no basta: una redirección desde una Server
     * Action puede llegar con la vista puesta arriba. Esto es lo que lee
     * SaltarA. Solo se admite un nombre conocido, porque va directo a
     * getElementById.
     */
    salta?: string
  }>
}) {
  const { aviso, error: errorUrl, abierto, salta } = await searchParams

  // Solo se salta si se viene de tocar algo de los destacados, no al entrar en
  // la pantalla: entrar tiene que dejar arriba, en la portada.
  const volverADestacados = Boolean(abierto || (aviso && aviso.includes('portada')))
  const volverATemporada = salta === 'temporada'

  let bloques: BloquePanel[]
  let productos: ProductoPanel[]
  let categorias: CategoriaPanel[]

  try {
    ;[bloques, productos, categorias] = await Promise.all([
      obtenerBloquesPanel(),
      obtenerProductosPanel(),
      obtenerCategoriasPanel(),
    ])
  } catch (error) {
    return <SinDatos error={error} />
  }

  const porClave = new Map(bloques.map((b) => [b.clave, b]))

  return (
    <>
      <Aviso aviso={aviso} error={errorUrl} />

      {/* Marcar un destacado recarga la pantalla. Sin esto se vuelve arriba
          del todo y hay que bajar otra vez por cada producto. */}
      {volverADestacados && <SaltarA id={abierto ? `prod-${abierto}` : 'destacados'} />}
      {volverATemporada && <SaltarA id="temporada" />}

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Home</span>
          <h1 className={e.tituloPantalla}>The home page</h1>
          <p className={e.pistaPantalla}>
            The sections are in the same order you see them on the site. Changes appear
            there within a few minutes.
            <br />
            Write in English: it is the language the site is published in.
          </p>
        </div>

        <Link href="/" target="_blank" rel="noopener noreferrer" className={e.botonTenue}>
          See the site
        </Link>
      </div>

      <div className={p.lista}>
        {SECCIONES.map((seccion, i) => {
          const posicion = i + 1

          if (seccion.tipo === 'fija') {
            return (
              <section key={seccion.nombre} className={`${e.tarjeta} ${p.tarjetaTenue}`}>
                <Cabecera nombre={seccion.nombre} posicion={posicion} />
                <div className={e.tarjetaPad}>
                  <p className={p.explicacion}>{seccion.explicacion}</p>
                </div>
              </section>
            )
          }

          if (seccion.tipo === 'temporada') {
            return (
              <section key={seccion.nombre} id="temporada" className={e.tarjeta}>
                <Cabecera nombre={seccion.nombre} posicion={posicion} />
                <div className={e.tarjetaPad}>
                  <Temporada
                    bloque={porClave.get('temporada')}
                    categorias={categorias}
                    explicacion={seccion.explicacion}
                  />
                </div>
              </section>
            )
          }

          if (seccion.tipo === 'destacados') {
            return (
              <section key={seccion.nombre} id="destacados" className={e.tarjeta}>
                <Cabecera nombre={seccion.nombre} posicion={posicion} />
                <div className={e.tarjetaPad}>
                  <Destacados
                    productos={productos}
                    categorias={categorias}
                    explicacion={seccion.explicacion}
                    abierto={abierto}
                  />
                </div>
              </section>
            )
          }

          if (seccion.tipo === 'enlace') {
            return (
              <section key={seccion.nombre} className={`${e.tarjeta} ${p.tarjetaTenue}`}>
                <Cabecera nombre={seccion.nombre} posicion={posicion} />
                <div className={e.tarjetaPad}>
                  <p className={p.explicacion}>{seccion.explicacion}</p>
                  <Link href={seccion.href} className={e.botonTenue}>
                    {seccion.texto}
                  </Link>
                </div>
              </section>
            )
          }

          const bloque = porClave.get(seccion.clave)

          if (!bloque) {
            return (
              <section key={seccion.clave} className={`${e.tarjeta} ${p.tarjetaTenue}`}>
                <Cabecera nombre={seccion.nombre} posicion={posicion} />
                <div className={e.tarjetaPad}>
                  <p className={p.explicacion}>
                    This section is not in the database yet, so the site shows the sample
                    values. Run <code>supabase/contenido-inicial.sql</code> in Supabase to be
                    able to edit it.
                  </p>
                </div>
              </section>
            )
          }

          const media = new Map(
            bloque.media.filter((m) => m.clave).map((m) => [m.clave as string, m])
          )

          return (
            <section key={bloque.id} className={e.tarjeta}>
              <Cabecera nombre={seccion.nombre} posicion={posicion} />

              <div className={e.tarjetaPad}>
                {seccion.imagenes && seccion.imagenes.length > 0 && (
                  <div style={{ marginBottom: 26 }}>
                    <div className={e.etiqueta} style={{ marginBottom: 10 }}>
                      {seccion.imagenes.length === 1 ? 'Image' : 'Images'}
                    </div>

                    <div className={s.rejilla}>
                      {seccion.imagenes.map((hueco) => (
                        <SubirImagen
                          key={hueco.clave}
                          bucket="contenido"
                          accion={guardarMedia}
                          campos={{
                            volver: RUTA,
                            bloque_id: bloque.id,
                            clave: hueco.clave,
                            alt: media.get(hueco.clave)?.alt ?? hueco.etiqueta,
                          }}
                          urlActual={media.get(hueco.clave)?.url || null}
                          etiqueta={hueco.etiqueta}
                          admiteVideo={hueco.video}
                          alQuitar={eliminarMedia}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <Textos bloque={bloque} />

                {bloque.nota && <p className={p.nota}>{bloque.nota}</p>}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

/**
 * Una casilla de texto de la portada, en un idioma.
 *
 * El nombre del campo lleva el idioma dentro —campo_<id>_en, campo_<id>_es—
 * porque es lo que lee `guardarBloque` para saber en qué columna escribir.
 * Así un bloque entero, en los dos idiomas, se guarda de una sola vez: es
 * como se edita de verdad, leyendo las dos versiones una al lado de la otra.
 */
function CampoTexto({
  campo,
  idioma,
  etiqueta,
  valor,
}: {
  campo: { id: string; multilinea: boolean }
  idioma: 'en' | 'es'
  etiqueta: string
  valor: string
}) {
  const nombre = `campo_${campo.id}_${idioma}`

  return (
    <div className={campo.multilinea ? e.completo : undefined}>
      <label className={e.etiqueta} htmlFor={nombre}>
        {etiqueta}
      </label>
      {campo.multilinea ? (
        <textarea
          className={e.area}
          id={nombre}
          name={nombre}
          defaultValue={valor}
          maxLength={2000}
        />
      ) : (
        <input
          className={e.campo}
          id={nombre}
          name={nombre}
          defaultValue={valor}
          maxLength={500}
        />
      )}
    </div>
  )
}

/**
 * Un campo que se ELIGE de una lista, no se escribe.
 *
 * Va en una sola casilla y no en dos —inglés y español— porque lo que guarda
 * no es un texto traducible: es el nombre interno de una categoría, el mismo
 * en las dos webs. Por eso se envía como `_ambos`, que escribe el valor en las
 * dos columnas de una vez; si solo se guardara en inglés, la web en español
 * seguiría llevando a la categoría anterior.
 */
function CampoLista({
  campo,
  etiqueta,
  valor,
  opciones,
}: {
  campo: { id: string }
  etiqueta: string
  valor: string
  opciones: { valor: string; texto: string }[]
}) {
  const nombre = `campo_${campo.id}_ambos`

  // Si lo guardado ya no está en la lista —una categoría renombrada o
  // borrada— se añade al final en vez de enseñar otra cosa: así se ve que
  // apunta a algo que ya no existe, en lugar de cambiarlo a escondidas.
  const conocido = opciones.some((o) => o.valor === valor)
  const lista = conocido ? opciones : [...opciones, { valor, texto: `${valor} (no longer exists)` }]

  return (
    <div>
      <label className={e.etiqueta} htmlFor={nombre}>
        {etiqueta}
      </label>
      <select className={e.select} id={nombre} name={nombre} defaultValue={valor}>
        {lista.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.texto}
          </option>
        ))}
      </select>
    </div>
  )
}
