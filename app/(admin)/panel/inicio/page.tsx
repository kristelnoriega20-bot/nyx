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
  // Los destacados no son texto ni imagen: son qué productos salen. Por eso
  // tienen su propio tipo en vez de un enlace a otra pantalla.
  | { tipo: 'destacados'; nombre: string; explicacion: string }

const SECCIONES: Seccion[] = [
  {
    tipo: 'bloque',
    clave: 'portada',
    nombre: 'Lo primero que se ve',
    imagenes: [
      { clave: 'hero-1', etiqueta: 'Foto 1 · la única que se ve en el móvil' },
      { clave: 'hero-2', etiqueta: 'Foto 2 · centro' },
      { clave: 'hero-3', etiqueta: 'Foto 3 · derecha' },
    ],
  },
  {
    tipo: 'enlace',
    nombre: 'Categorías',
    explicacion: 'La fila de categorías con su foto y el número de productos.',
    href: '/panel/categorias',
    texto: 'Editar categorías',
  },
  {
    tipo: 'destacados',
    nombre: 'Productos destacados',
    explicacion:
      'Los seis productos que salen en la portada. Marca los que quieras enseñar; mientras no marques ninguno, la web reparte sola uno por técnica —sublimación, DTF, grabado láser, bordado e impresión 3D— para que se vea todo lo que haces.',
  },
  {
    tipo: 'fija',
    nombre: 'Cinta de palabras',
    explicacion:
      'La tira dorada que se desplaza sola (Sublimación · Camisas · Buzos…). Forma parte del diseño y no se edita desde aquí.',
  },
  {
    tipo: 'bloque',
    clave: 'trabajos-reales',
    nombre: 'Trabajos reales',
    imagenes: Array.from({ length: 12 }, (_, i) => ({
      clave: `mosaico-${String(i + 1).padStart(2, '0')}`,
      etiqueta: `Foto ${i + 1}`,
    })),
  },
  {
    tipo: 'bloque',
    clave: 'como-funciona',
    nombre: 'Cómo funciona',
    imagenes: [{ clave: 'proceso-muestra', etiqueta: 'Camiseta de muestra con el logotipo' }],
  },
  {
    tipo: 'bloque',
    clave: 'empresas',
    nombre: 'Empresas',
    imagenes: [
      { clave: 'empresas-foto', etiqueta: 'Foto vertical' },
      { clave: 'empresas-video', etiqueta: 'Vídeo del proceso · MP4', video: true },
    ],
  },
  {
    tipo: 'bloque',
    clave: 'nosotros',
    nombre: 'Sobre nosotros',
    imagenes: [
      { clave: 'nosotros-logo', etiqueta: 'Logotipo sobre el texto' },
      { clave: 'nosotros-foto', etiqueta: 'Foto vertical' },
    ],
  },
  {
    tipo: 'enlace',
    nombre: 'Preguntas frecuentes',
    explicacion: 'El acordeón del final. Se muestran en el orden que tengan.',
    href: '/panel/preguntas',
    texto: 'Editar preguntas',
  },
  {
    tipo: 'enlace',
    nombre: 'Cierre y pie de página',
    explicacion: 'El botón de WhatsApp, el correo, la ciudad y el horario.',
    href: '/panel/ajustes',
    texto: 'Editar contacto',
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
          No hay productos visibles, así que la portada no puede enseñar ninguno.
        </p>
      ) : (
        <>
          <p className={p.explicacion}>
            {elegidos.length === 0
              ? 'Ahora mismo la web reparte sola uno por técnica. En cuanto pongas el primero en la portada, manda tu elección.'
              : elegidos.length === 1
                ? 'Hay 1 producto puesto en la portada.'
                : `Hay ${elegidos.length} productos puestos en la portada.`}
            {elegidos.length > 6 &&
              ' Solo caben seis: salen los seis primeros por orden.'}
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
                      {prod.fotos.length === 0 ? ' · sin foto' : ''}
                      {prod.descripcion ? '' : ' · sin descripción'}
                    </div>
                  </div>

                  <span className={c.celda}>
                    {prod.destacado ? 'En la portada' : 'No sale'}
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
                      {prod.destacado ? 'Quitar de la portada' : 'Poner en la portada'}
                    </button>
                  </form>
                </div>

                <details id={`prod-${prod.id}`} open={abierto === prod.id}>
                  <summary className={c.filaEditar}>
                    Cambiar sus fotos y su texto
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
      <summary className={c.nuevoResumen}>+ Nuevo producto</summary>
      <div
        className={c.editorCuerpo}
        style={{ marginTop: 12, border: '1px solid rgba(0,0,0,.08)' }}
      >
        <form action={guardarProducto}>
          <input type="hidden" name="volver" value={`${RUTA}#destacados`} />

          <div className={e.rejillaCampos}>
            <div>
              <label className={e.etiqueta} htmlFor="nuevo-nombre">
                Nombre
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
                Categoría
              </label>
              <select className={e.select} id="nuevo-cat" name="categoria_id" defaultValue="">
                <option value="">Sin categoría</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombreEs}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={e.etiqueta} htmlFor="nuevo-tec">
                Técnica
              </label>
              <input
                className={e.campo}
                id="nuevo-tec"
                name="tecnica"
                list="tecnicas-nuevo"
                maxLength={80}
                placeholder="Impresión 3D"
              />
              <datalist id="tecnicas-nuevo">
                {tecnicas.map((tec) => (
                  <option key={tec} value={tec} />
                ))}
              </datalist>
            </div>

            <div className={e.completo}>
              <label className={e.etiqueta} htmlFor="nuevo-des">
                Descripción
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
            Se crea visible y sin foto. En cuanto lo guardes aparecerá en la lista de
            arriba y podrás subirle las fotos.
          </p>

          <div className={e.acciones}>
            <button type="submit" className={e.boton}>
              Crear producto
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
        Fotos
      </div>
      <p className={p.explicacion} style={{ marginBottom: 12 }}>
        {producto.fotos.length === 0
          ? 'Sin fotos, en la web sale el texto «foto pendiente».'
          : 'La marcada como portada es la que se ve en la página principal y en el catálogo.'}
      </p>

      <div className={f.tira}>
        {producto.fotos.map((foto) => (
          <div key={foto.id} className={f.foto} data-portada={foto.esPortada}>
            {/* Imagen del bucket, de dimensiones desconocidas: <img> normal en
                vez de next/image, que exige tamaño o dominio configurado. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="" />

            {foto.esPortada && <span className={f.insignia}>Portada</span>}

            <div className={f.acciones}>
              {!foto.esPortada && (
                <form action={marcarPortadaProducto}>
                  <input type="hidden" name="volver" value={volver} />
                  <input type="hidden" name="producto_id" value={producto.id} />
                  <input type="hidden" name="foto_id" value={foto.id} />
                  <button type="submit" className={f.accion}>
                    Hacer portada
                  </button>
                </form>
              )}

              <form action={eliminarFotoProducto}>
                <input type="hidden" name="volver" value={volver} />
                <input type="hidden" name="producto_id" value={producto.id} />
                <input type="hidden" name="foto_id" value={foto.id} />
                <button type="submit" className={`${f.accion} ${f.accionPeligro}`}>
                  Quitar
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
              ? 'Sube la primera foto: será la portada'
              : 'Añadir otra foto'
          }
          textoVacio="Añadir foto"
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
            Nombre
          </label>
          <input
            className={e.campo}
            id={`nom-${producto.id}`}
            name="nombre"
            required
            maxLength={160}
            defaultValue={producto.nombre}
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`nomen-${producto.id}`}>
            Nombre en inglés
          </label>
          <input
            className={e.campo}
            id={`nomen-${producto.id}`}
            name="nombre_en"
            maxLength={160}
            defaultValue={producto.nombreEn ?? ''}
          />
        </div>

        {/* Las dos etiquetas que se pintan en la tarjeta del producto, en la
            portada y en el catálogo. Admiten vacío: es la forma de que una
            etiqueta que no cuadra desaparezca sin inventarse una categoría. */}
        <div>
          <label className={e.etiqueta} htmlFor={`cat-${producto.id}`}>
            Categoría
          </label>
          <select
            className={e.select}
            id={`cat-${producto.id}`}
            name="categoria_id"
            defaultValue={producto.categoriaId ?? ''}
          >
            <option value="">Sin categoría (no sale la etiqueta)</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombreEs}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`tec-${producto.id}`}>
            Técnica
          </label>
          <input
            className={e.campo}
            id={`tec-${producto.id}`}
            name="tecnica"
            list={`tecnicas-${producto.id}`}
            maxLength={80}
            defaultValue={producto.tecnica ?? ''}
            placeholder="Déjalo vacío para que no salga"
          />
          <datalist id={`tecnicas-${producto.id}`}>
            {tecnicas.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`des-${producto.id}`}>
            Descripción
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

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`desen-${producto.id}`}>
            Descripción en inglés
          </label>
          <textarea
            className={e.area}
            id={`desen-${producto.id}`}
            name="descripcion_en"
            rows={3}
            maxLength={600}
            defaultValue={producto.descripcionEn ?? ''}
          />
        </div>
      </div>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          Guardar textos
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

function Textos({ bloque }: { bloque: BloquePanel }) {
  if (bloque.campos.length === 0) return null

  return (
    <form action={guardarBloque}>
      <input type="hidden" name="volver" value={RUTA} />

      <div className={e.rejillaCampos}>
        {bloque.campos.map((campo) => (
          <div key={campo.id} className={campo.multilinea ? e.completo : undefined}>
            <label className={e.etiqueta} htmlFor={`campo_${campo.id}_es`}>
              {campo.etiqueta}
            </label>
            {campo.multilinea ? (
              <textarea
                className={e.area}
                id={`campo_${campo.id}_es`}
                name={`campo_${campo.id}_es`}
                defaultValue={campo.valorEs ?? ''}
                maxLength={2000}
              />
            ) : (
              <input
                className={e.campo}
                id={`campo_${campo.id}_es`}
                name={`campo_${campo.id}_es`}
                defaultValue={campo.valorEs ?? ''}
                maxLength={500}
              />
            )}
          </div>
        ))}
      </div>

      {/* El inglés va plegado: la web todavía no tiene versión en inglés, y
          tenerlo siempre a la vista duplicaba la longitud del formulario por
          algo que hoy no se publica en ninguna parte. */}
      <details className={p.ingles}>
        <summary>Versión en inglés</summary>
        <div className={e.rejillaCampos} style={{ marginTop: 14 }}>
          {bloque.campos.map((campo) => (
            <div key={campo.id}>
              <label className={e.etiqueta} htmlFor={`campo_${campo.id}_en`}>
                {campo.etiqueta}
              </label>
              <input
                className={e.campo}
                id={`campo_${campo.id}_en`}
                name={`campo_${campo.id}_en`}
                defaultValue={campo.valorEn ?? ''}
                maxLength={2000}
              />
            </div>
          ))}
        </div>
      </details>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          Guardar textos
        </button>
      </div>
    </form>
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
  }>
}) {
  const { aviso, error: errorUrl, abierto } = await searchParams

  // Solo se salta si se viene de tocar algo de los destacados, no al entrar en
  // la pantalla: entrar tiene que dejar arriba, en la portada.
  const volverADestacados = Boolean(abierto || (aviso && aviso.includes('portada')))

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

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Inicio</span>
          <h1 className={e.tituloPantalla}>La página principal</h1>
          <p className={e.pistaPantalla}>
            Las secciones están en el mismo orden en que se ven en la web. Los cambios
            aparecen en el sitio en unos minutos.
          </p>
        </div>

        <Link href="/" target="_blank" rel="noopener noreferrer" className={e.botonTenue}>
          Ver la web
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
                    Esta sección todavía no está en la base de datos, así que la web muestra
                    los valores de ejemplo. Ejecuta <code>supabase/contenido-inicial.sql</code>{' '}
                    en Supabase para poder editarla.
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
                      {seccion.imagenes.length === 1 ? 'Imagen' : 'Imágenes'}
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
