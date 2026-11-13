import Image from 'next/image'
import {
  obtenerCategoriasPanel,
  obtenerProductosPanel,
  type CategoriaPanel,
  type ProductoPanel,
} from '@/lib/panel'
import {
  alternarVisibilidad,
  anadirFotoProducto,
  eliminarFotoProducto,
  eliminarProducto,
  guardarProducto,
  marcarPortadaProducto,
} from '../acciones'
import SubirImagen from '@/componentes/panel/SubirImagen'
import SaltarA from '@/componentes/panel/SaltarA'
import SinDatos from '@/componentes/panel/SinDatos'
import Aviso from '@/componentes/panel/Aviso'
import c from './Catalogo.module.css'
import f from './Fotos.module.css'
import e from '../Panel.module.css'

export const metadata = { title: 'Catalog' }

interface CategoriaOpcion {
  id: string
  nombreEs: string
}

/**
 * Técnicas de reserva, para cuando todavía no hay subcategorías escritas.
 *
 * Las de verdad salen de las subcategorías que haya creadas en
 * /panel/categorias (ver `tecnicasSugeridas`). Esta lista solo evita que el
 * campo quede sin ninguna sugerencia en una base recién montada.
 */
const TECNICAS_RESERVA = [
  'DTF printing',
  'Sublimation',
  'Vinyl',
  'Laser engraving',
  'Embroidery',
  '3D printing',
  'NFC',
  'Acrylic',
]

/**
 * Lo que se sugiere al escribir la técnica de un producto.
 *
 * Sale de las subcategorías reales y no de una lista fija por una razón
 * concreta: el enlace entre un producto y su subcategoría es el NOMBRE. Si en
 * /panel/categorias se crea «Grabado láser» y aquí se sugiriera otra cosa, se
 * escribiría una variante —«Laser», «grabado laser»— y el filtro de la web no
 * encontraría el producto, sin dar ningún error. Sugerir lo que existe es lo
 * que mantiene los dos lados escribiendo igual.
 *
 * Sigue siendo un datalist y no un desplegable cerrado: se puede escribir algo
 * que aún no sea subcategoría.
 */
function tecnicasSugeridas(categorias: CategoriaPanel[]): string[] {
  const nombres = categorias.flatMap((cat) => cat.subcategorias.map((s) => s.nombreEs))
  return nombres.length > 0 ? [...new Set(nombres)].sort() : TECNICAS_RESERVA
}

/**
 * A donde vuelve el panel despues de guardar: a la ficha que estabas editando.
 *
 * Los <details> son nativos, asi que al recargar se cierran todos. Subir una
 * foto dejaba arriba de la pagina con la ficha cerrada, y habia que volver a
 * buscar el producto por cada imagen.
 *
 * El ancla va al final o deja de ser ancla: lo respeta conParametro() en
 * acciones.ts, que mete el ?aviso= antes del #.
 */
function volverAFicha(productoId: string): string {
  return `/panel/catalogo?abierto=${productoId}#prod-${productoId}`
}

/** Mismo formulario para crear y para editar: cambia solo si lleva id. */
function FormularioProducto({
  categorias,
  tecnicas,
  producto,
}: {
  categorias: CategoriaOpcion[]
  /** Nombres de las subcategorías existentes, para sugerirlos. */
  tecnicas: string[]
  producto?: {
    id: string
    sku: string
    /** El español: es la columna que el panel ha escrito siempre. */
    nombre: string
    nombreEn: string | null
    categoriaId: string | null
    descripcion: string | null
    descripcionEn: string | null
    tecnica: string | null
    materiales: string | null
    personalizacion: string | null
  }
}) {
  const prefijo = producto?.id ?? 'nuevo'

  return (
    <form action={guardarProducto}>
      {producto && (
        <>
          <input type="hidden" name="volver" value={volverAFicha(producto.id)} />
          <input type="hidden" name="id" value={producto.id} />
        </>
      )}

      <div className={e.rejillaCampos}>
        {/* EL INGLÉS ES OBLIGATORIO Y EL ESPAÑOL NO: el sitio se sirve en
            inglés por defecto y el inglés es lo que se enseña cuando falta el
            español, así que es el que no puede faltar. */}
        <div>
          <label className={e.etiqueta} htmlFor={`nombre-${prefijo}`}>
            Name · English
          </label>
          <input
            className={e.campo}
            id={`nombre-${prefijo}`}
            name="nombre"
            required
            maxLength={160}
            defaultValue={producto?.nombreEn ?? producto?.nombre ?? ''}
            placeholder="Signature tumbler 750 ml"
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`nombrees-${prefijo}`}>
            Nombre · Español
          </label>
          <input
            className={e.campo}
            id={`nombrees-${prefijo}`}
            name="nombre_es"
            maxLength={160}
            defaultValue={producto?.nombre ?? ''}
            placeholder="Termo Signature 750 ml"
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`sku-${prefijo}`}>
            Code (SKU)
          </label>
          <input
            className={e.campo}
            id={`sku-${prefijo}`}
            name="sku"
            maxLength={40}
            defaultValue={producto?.sku}
            placeholder="NYX-009"
            // El SKU identifica el producto en los pedidos ya registrados:
            // cambiarlo rompería esa correspondencia.
            readOnly={Boolean(producto)}
            style={producto ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`categoria-${prefijo}`}>
            Category
          </label>
          <select
            className={e.select}
            id={`categoria-${prefijo}`}
            name="categoria_id"
            defaultValue={producto?.categoriaId ?? ''}
          >
            <option value="">No category</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombreEs}
              </option>
            ))}
          </select>
        </div>

        {/* La subcategoría. La categoría dice qué técnicas ofrece; aquí se
            elige con cuál se hizo ESTE producto, y eso es lo que permite
            filtrar al pulsar la técnica en la web.

            La lista son sugerencias, no un desplegable cerrado: se puede
            escribir cualquier otra. Pero sugerirlas evita que convivan "DTF"
            y "dtf" como si fueran dos cosas distintas. */}
        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`tecnica-${prefijo}`}>
            Technique it is made with
          </label>
          <input
            className={e.campo}
            id={`tecnica-${prefijo}`}
            name="tecnica"
            list="tecnicas-nyx"
            maxLength={80}
            defaultValue={producto?.tecnica ?? ''}
            placeholder="DTF printing"
          />
          <datalist id="tecnicas-nyx">
            {tecnicas.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`descripcion-${prefijo}`}>
            Description for the site · English
          </label>
          <textarea
            className={e.area}
            id={`descripcion-${prefijo}`}
            name="descripcion"
            maxLength={1200}
            defaultValue={producto?.descripcionEn ?? producto?.descripcion ?? ''}
          />
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`descripciones-${prefijo}`}>
            Descripción para el sitio · Español
          </label>
          <textarea
            className={e.area}
            id={`descripciones-${prefijo}`}
            name="descripcion_es"
            maxLength={1200}
            defaultValue={producto?.descripcion ?? ''}
          />
        </div>

        {/* Materiales y personalizacion.

            Salen en la ficha, cada uno en su fila, solo si estan escritos.
            Vacios no se pintan: una ficha que dice "Materials: —" queda peor
            que una que no lo menciona.

            Hacen falta las columnas de supabase/ficha-producto.sql. Sin
            ejecutarlo, lo que se escriba aqui no se guarda y el resto del
            producto si: por eso lo dice la ayuda. */}
        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`materiales-${prefijo}`}>
            What it is made of
          </label>
          <input
            className={e.campo}
            id={`materiales-${prefijo}`}
            name="materiales"
            maxLength={300}
            defaultValue={producto?.materiales ?? ''}
            placeholder="100% cotton, 180 g. Black, white and colors."
          />
          <p className={e.ayuda}>
            Appears on the product page. Leave it empty and that line does not show.
          </p>
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`personalizacion-${prefijo}`}>
            What can be personalized
          </label>
          <input
            className={e.campo}
            id={`personalizacion-${prefijo}`}
            name="personalizacion"
            maxLength={300}
            defaultValue={producto?.personalizacion ?? ''}
            placeholder="Your logo front and back. Sizes S to XXL."
          />
        </div>
      </div>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          {producto ? 'Save changes' : 'Create product'}
        </button>
      </div>
    </form>
  )
}

/**
 * Las fotos del producto.
 *
 * Van fuera del formulario de la ficha, y no por capricho: la subida ocurre en
 * el navegador y necesita su propio formulario, y un formulario no puede
 * anidarse dentro de otro.
 *
 * La primera de la fila es la portada: es la que sale en el catálogo y en la
 * portada del sitio. Las demás se ven al abrir la ficha del producto.
 */
function FotosProducto({ producto }: { producto: ProductoPanel }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div className={e.etiqueta} style={{ marginBottom: 4 }}>
        Photos
      </div>
      <p
        style={{
          margin: '0 0 12px',
          font: '300 11px/1.6 var(--fuente-sans), sans-serif',
          color: '#8a8a8a',
        }}
      >
        {producto.fotos.length === 0
          ? 'With no photos, this product shows on the site with the words “photo pending”.'
          : 'The one marked as cover shows in the catalog. The rest show on the product page.'}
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
                  <input type="hidden" name="volver" value={volverAFicha(producto.id)} />
                  <input type="hidden" name="producto_id" value={producto.id} />
                  <input type="hidden" name="foto_id" value={foto.id} />
                  <button type="submit" className={f.accion}>
                    Make cover
                  </button>
                </form>
              )}

              <form action={eliminarFotoProducto}>
                <input type="hidden" name="volver" value={volverAFicha(producto.id)} />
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
          campos={{ volver: volverAFicha(producto.id), producto_id: producto.id }}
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

export default async function CatalogoPanel({
  searchParams,
}: {
  searchParams: Promise<{
    aviso?: string
    error?: string
    /** Qué ficha dejar abierta al volver de guardar. Lo pone volverAFicha(). */
    abierto?: string
  }>
}) {
  const { aviso, error: errorUrl, abierto } = await searchParams

  let productos
  let categorias

  try {
    ;[productos, categorias] = await Promise.all([
      obtenerProductosPanel(),
      obtenerCategoriasPanel(),
    ])
  } catch (error) {
    return <SinDatos error={error} />
  }

  const opciones = categorias.map((cat) => ({ id: cat.id, nombreEs: cat.nombreEs }))
  const tecnicas = tecnicasSugeridas(categorias)

  return (
    <>
      <Aviso aviso={aviso} error={errorUrl} />

      {abierto && <SaltarA id={`prod-${abierto}`} />}

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Catalog</span>
          <h1 className={e.tituloPantalla}>Products</h1>
          <p className={e.pistaPantalla}>
            Everything the catalog of the site shows. Open one to change its name,
            its description, which category it belongs to and its photos. The switch on the
            right decides whether it appears on the site or not.
          </p>
          <p className={e.pistaPantalla}>
            There is no price or stock here: the site does not show either one, because every
            order is quoted by quantity, material and finish.
          </p>
        </div>
      </div>

      <details className={c.nuevo}>
        <summary className={c.nuevoResumen}>+ New product</summary>
        <div className={c.editorCuerpo} style={{ marginTop: 12, borderTop: '1px solid rgba(0,0,0,.08)' }}>
          <FormularioProducto categorias={opciones} tecnicas={tecnicas} />
        </div>
      </details>

      {productos.length === 0 ? (
        <div className={e.vacio}>
          Todavía no hay productos. Crea el primero o carga los de demostración con{' '}
          <code>npm run db:reset</code>.
        </div>
      ) : (
        <div className={c.tabla}>
          <div className={c.encabezado}>
            <span />
            <span>Product</span>
            <span>Category</span>
            <span>Technique</span>
            <span style={{ textAlign: 'right' }}>Visible</span>
          </div>

          {productos.map((prod) => (
            <div key={prod.id}>
              <div className={c.fila}>
                <div className={c.miniatura}>
                  {prod.foto && <Image src={prod.foto} alt="" fill sizes="52px" />}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div className={c.nombre}>{prod.nombre}</div>
                  <div className={c.meta}>{prod.sku}</div>
                </div>

                <span className={c.celda}>{prod.categoria}</span>
                <span className={c.celda}>{prod.tecnica ?? '—'}</span>

                <div className={c.acciones}>
                  <form action={alternarVisibilidad}>
                    <input type="hidden" name="id" value={prod.id} />
                    <input type="hidden" name="visible" value={String(!prod.visible)} />
                    <button
                      type="submit"
                      className={`${c.interruptor} ${
                        prod.visible ? c.interruptorEncendido : c.interruptorApagado
                      }`}
                      aria-label={
                        prod.visible
                          ? `Hide ${prod.nombre} from the site`
                          : `Show ${prod.nombre} on the site`
                      }
                      aria-pressed={prod.visible}
                    >
                      <span className={c.perilla} />
                    </button>
                  </form>
                </div>
              </div>

              {/* El editor es hermano de la fila, no hijo, para ocupar todo el
                  ancho. <details> nativo: se despliega sin JavaScript. */}
              <details id={`prod-${prod.id}`} open={abierto === prod.id}>
                <summary className={c.filaEditar}>Edit product</summary>
                <div className={c.editorCuerpo}>
                  {/* Las fotos primero: es lo que más se cambia de un producto
                      ya creado, y lo que decide si se ve bien en la web. */}
                  <FotosProducto producto={prod} />

                  <FormularioProducto categorias={opciones} tecnicas={tecnicas} producto={prod} />

                  <form action={eliminarProducto} style={{ marginTop: 20 }}>
                    <input type="hidden" name="id" value={prod.id} />
                    <button type="submit" className={e.botonPeligro}>
                      Delete product
                    </button>
                  </form>
                </div>
              </details>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
