import Image from 'next/image'
import { obtenerCategoriasPanel, type SubcategoriaPanel } from '@/lib/panel'
import {
  anadirFotoSubcategoria,
  eliminarCategoria,
  eliminarFotoSubcategoria,
  eliminarSubcategoria,
  guardarCategoria,
  guardarFotoCategoria,
  guardarSubcategoria,
  guardarTecnicasFotos,
  marcarPortadaSubcategoria,
  moverFotosSubcategoria,
  quitarFotoCategoria,
} from '../acciones'
import SubirImagen from '@/componentes/panel/SubirImagen'
import SaltarA from '@/componentes/panel/SaltarA'
import SinDatos from '@/componentes/panel/SinDatos'
import Aviso from '@/componentes/panel/Aviso'
import c from '../catalogo/Catalogo.module.css'
import f from '../catalogo/Fotos.module.css'
import e from '../Panel.module.css'

export const metadata = { title: 'Categories' }

interface Categoria {
  id: string
  slug: string
  nombreEs: string
  nombreEn: string | null
  descripcionEs: string | null
  descripcionEn: string | null
  imagen: string | null
  orden: number
  visible: boolean
}

/**
 * A donde vuelve el panel despues de guardar: a donde estabas.
 *
 * Los <details> de esta pantalla son nativos, asi que al recargar se cierran
 * todos. Subir una foto dejaba arriba de la pagina con la categoria cerrada, y
 * habia que volver a abrir categoria y subcategoria por cada imagen. Con tres
 * fotos son nueve clics de los que seis no hacen nada.
 *
 * La direccion lleva que estaba abierto -- y el ancla, para que el navegador
 * salte ahi solo. El orden importa: el ancla va al final o deja de ser ancla.
 */
function volverA(categoriaId: string, subId?: string): string {
  const base = `/panel/categorias?abierta=${categoriaId}`
  return subId ? `${base}&sub=${subId}#sub-${subId}` : `${base}#cat-${categoriaId}`
}

/** El gris de las notas explicativas, repetido por toda esta pantalla. */
const NOTA = {
  font: '300 11.5px/1.6 var(--fuente-sans), sans-serif',
  color: '#8a8a8a',
} as const

function FormularioCategoria({ categoria }: { categoria?: Categoria }) {
  const prefijo = categoria?.id ?? 'nueva'

  return (
    <>
      {categoria ? (
        <div style={{ marginBottom: 20 }}>
          <div className={e.etiqueta} style={{ marginBottom: 10 }}>
            Cover photo
          </div>
          <SubirImagen
            bucket="productos"
            accion={guardarFotoCategoria}
            campos={{ volver: volverA(categoria.id), id: categoria.id }}
            urlActual={categoria.imagen}
            etiqueta="Shown on the home page and in the catalog"
            alQuitar={quitarFotoCategoria}
          />
        </div>
      ) : (
        <p style={{ margin: '0 0 18px', ...NOTA }}>
          Create the category first; then you can upload its photo.
        </p>
      )}

      <form action={guardarCategoria}>
      {categoria && (
        <>
          <input type="hidden" name="volver" value={volverA(categoria.id)} />
          <input type="hidden" name="id" value={categoria.id} />
        </>
      )}

      <div className={e.rejillaCampos}>
        {/* EL NOMBRE, EN LOS DOS IDIOMAS.

            El inglés es obligatorio y el español no: el sitio se sirve en
            inglés por defecto y es el inglés lo que se enseña cuando falta el
            español, así que es el que no puede faltar. Dejar el español vacío
            no deja un hueco en la web en español: enseña el inglés. */}
        <div>
          <label className={e.etiqueta} htmlFor={`en-${prefijo}`}>
            Name · English
          </label>
          <input
            className={e.campo}
            id={`en-${prefijo}`}
            name="nombre_en"
            required
            maxLength={120}
            defaultValue={categoria?.nombreEn ?? categoria?.nombreEs ?? ''}
            placeholder="Tumblers & bottles"
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`es-${prefijo}`}>
            Nombre · Español
          </label>
          <input
            className={e.campo}
            id={`es-${prefijo}`}
            name="nombre_es"
            maxLength={120}
            defaultValue={categoria?.nombreEs ?? ''}
            placeholder="Termos y botellas"
          />
        </div>

        {/* Sale bajo el título de la categoría en el catálogo. Para las que
            no se entienden solas por el nombre: "Tazas" no hace falta
            explicarla, "My 3D Corner" sí. */}
        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`desen-${prefijo}`}>
            Description, under the title · English
          </label>
          <textarea
            className={e.area}
            id={`desen-${prefijo}`}
            name="descripcion_en"
            rows={2}
            maxLength={400}
            defaultValue={categoria?.descripcionEn ?? categoria?.descripcionEs ?? ''}
            placeholder="A corner full of creativity, original accessories and small details printed in 3D."
          />
        </div>

        <div className={e.completo}>
          <label className={e.etiqueta} htmlFor={`des-${prefijo}`}>
            Descripción, bajo el título · Español
          </label>
          <textarea
            className={e.area}
            id={`des-${prefijo}`}
            name="descripcion_es"
            rows={2}
            maxLength={400}
            defaultValue={categoria?.descripcionEs ?? ''}
            placeholder="Un rincón lleno de creatividad, accesorios originales y detalles pequeños impresos en 3D."
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`orden-${prefijo}`}>
            Order on the site
          </label>
          <input
            className={e.campo}
            id={`orden-${prefijo}`}
            name="orden"
            type="number"
            min="0"
            defaultValue={categoria?.orden ?? 0}
          />
        </div>

        <div>
          <label className={e.etiqueta} htmlFor={`visible-${prefijo}`}>
            Visibility
          </label>
          <select
            className={e.select}
            id={`visible-${prefijo}`}
            name="visible"
            defaultValue={categoria?.visible === false ? 'false' : 'true'}
          >
            <option value="true">Shown on the site</option>
            <option value="false">Hidden</option>
          </select>
        </div>

        {/* La foto se cambia con el botón de arriba, que tiene su propio
            formulario. Viaja aquí oculta para que guardar el nombre no la
            borre: `guardarCategoria` escribe todos los campos a la vez, y un
            campo ausente llegaría vacío. */}
        <input type="hidden" name="imagen" defaultValue={categoria?.imagen ?? ''} />
      </div>

      <div className={e.acciones}>
        <button type="submit" className={e.boton}>
          {categoria ? 'Save changes' : 'Create category'}
        </button>
      </div>
      </form>
    </>
  )
}

/**
 * Las fotos de una subcategoría.
 *
 * Son varias a propósito, y es el mismo gesto que las fotos de un producto:
 * una técnica se enseña con ejemplos. Si en Tazas hay «Sublimación», lo que
 * convence no es una taza sino seis.
 *
 * La portada es la que sale en la tarjeta de la categoría; las demás se ven al
 * entrar en la subcategoría desde la web.
 */
function FotosSubcategoria({
  sub,
  hermanas,
  tecnicasConocidas,
  volver,
}: {
  sub: SubcategoriaPanel
  /** Las otras técnicas de esta misma categoría: a donde se puede mover. */
  hermanas: SubcategoriaPanel[]
  /** Las técnicas escritas en toda la web, para sugerirlas al teclear. */
  tecnicasConocidas: string[]
  volver: string
}) {
  // El formulario de mover vive FUERA de la tira, porque dentro de cada foto
  // ya hay un <form> y uno no puede anidarse en otro. Las casillas se atan a
  // él por su id, que es lo que el atributo form sirve para.
  const formMover = `mover-${sub.id}`
  const listaTecnicas = `tecnicas-${sub.id}`

  return (
    <div style={{ marginBottom: 20 }}>
      <div className={e.etiqueta} style={{ marginBottom: 4 }}>
        Photos
      </div>
      <p style={{ margin: '0 0 12px', ...NOTA, fontSize: 11 }}>
        {sub.fotos.length === 0
          ? 'With no photos, the site shows only the name.'
          : 'The one marked as cover shows on the category card. The rest show when you open the subcategory.'}
      </p>

      <div className={f.tira}>
        {sub.fotos.map((foto) => (
          <div key={foto.id} className={f.foto} data-portada={foto.esPortada}>
            {/* Imagen del bucket, de dimensiones desconocidas: <img> normal en
                vez de next/image, que exige tamaño o dominio configurado. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="" />

            {foto.esPortada && <span className={f.insignia}>Cover</span>}

            {hermanas.length > 0 && (
              <label className={f.marcar}>
                <input type="checkbox" name="foto_id" value={foto.id} form={formMover} />
                Move
              </label>
            )}

            <div className={f.acciones}>
              {!foto.esPortada && (
                <form action={marcarPortadaSubcategoria}>
                  <input type="hidden" name="volver" value={volver} />
                  <input type="hidden" name="subcategoria_id" value={sub.id} />
                  <input type="hidden" name="foto_id" value={foto.id} />
                  <button type="submit" className={f.accion}>
                    Make cover
                  </button>
                </form>
              )}

              <form action={eliminarFotoSubcategoria}>
                <input type="hidden" name="volver" value={volver} />
                <input type="hidden" name="subcategoria_id" value={sub.id} />
                <input type="hidden" name="foto_id" value={foto.id} />
                <button type="submit" className={`${f.accion} ${f.accionPeligro}`}>
                  Remove
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      {/* CON QUÉ ESTÁ HECHA CADA UNA.

          Esta sección se llama como una técnica, y mientras todo lo de dentro
          sea de esa, no hay nada que escribir. En Regalos para empresas dejó
          de serlo: bajo «Impresión DTF» había cajas armadas y piezas impresas
          en 3D, y la galería de la web afirmaba que todo era DTF.

          Se deja en blanco lo que sí es de esta técnica —en la web esas fotos
          salen sin rótulo— y se escribe solo lo que no. El título de la
          sección en la web va nombrando las que aparezcan aquí. */}
      {sub.fotos.length > 0 && (
        <form action={guardarTecnicasFotos} className={f.tecnicas}>
          <input type="hidden" name="volver" value={volver} />
          <input type="hidden" name="subcategoria_id" value={sub.id} />

          <div className={e.etiqueta} style={{ marginBottom: 4 }}>
            What each photo is made with
          </div>
          <p style={{ margin: '0 0 12px', ...NOTA, fontSize: 11 }}>
            Leave it empty when the photo is {sub.nombreEs || 'this technique'}, which is
            most of them. Fill it only for the odd one out: on the site that photo gets a
            label, and the section title starts naming that technique too.
          </p>

          <datalist id={listaTecnicas}>
            {tecnicasConocidas.map((nombre) => (
              <option key={nombre} value={nombre} />
            ))}
          </datalist>

          {sub.fotos.map((foto) => (
            <div key={foto.id} className={f.filaTecnica}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto.url} alt="" className={f.miniTecnica} />
              <input
                className={e.campo}
                type="text"
                name={`tecnica_${foto.id}`}
                defaultValue={foto.tecnica ?? ''}
                list={listaTecnicas}
                placeholder={sub.nombreEs || 'Same as this section'}
                aria-label="Technique of this photo"
              />
            </div>
          ))}

          <button type="submit" className={f.moverBoton} style={{ marginTop: 10 }}>
            Save techniques
          </button>
        </form>
      )}

      {/* Sin otra subcategoría no hay a donde mover, y sin este aviso quien
          busca cómo sacar de aquí una foto que no es de esta técnica no
          encuentra nada y cree que no se puede. */}
      {hermanas.length === 0 && sub.fotos.length > 0 && (
        <p style={{ margin: '12px 0 0', ...NOTA }}>
          If a photo belongs in a section of its own, create the other subcategory below
          first; from then on each photo gets a “Move” tick to send it there.
        </p>
      )}

      {hermanas.length > 0 && sub.fotos.length > 0 && (
        <form action={moverFotosSubcategoria} id={formMover} className={f.mover}>
          <input type="hidden" name="volver" value={volver} />
          <input type="hidden" name="subcategoria_id" value={sub.id} />
          <span className={f.moverTexto}>
            Tick “Move” on the photos that do not belong here and send them to
          </span>
          <select name="destino_id" className={f.selector} defaultValue="">
            <option value="">another subcategory…</option>
            {hermanas.map((hermana) => (
              <option key={hermana.id} value={hermana.id}>
                {hermana.nombreEs}
              </option>
            ))}
          </select>
          <button type="submit" className={f.moverBoton}>
            Move
          </button>
        </form>
      )}

      <div style={{ marginTop: 10 }}>
        <SubirImagen
          bucket="productos"
          accion={anadirFotoSubcategoria}
          campos={{ volver, subcategoria_id: sub.id }}
          urlActual={null}
          etiqueta={
            sub.fotos.length === 0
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
 * Una subcategoría: con qué se hace lo de esta categoría.
 *
 * Tiene foto y descripción propias porque en la web se enseña como una tarjeta
 * al abrir la categoría, antes de los productos. Es lo que contesta "¿qué
 * hacéis en gorras?" cuando la categoría todavía está vacía.
 */
function FormularioSubcategoria({
  categoriaId,
  sub,
  hermanas = [],
  tecnicasConocidas = [],
}: {
  categoriaId: string
  sub?: SubcategoriaPanel
  /** Todas las de la categoría, incluida esta: se filtra aquí dentro. */
  hermanas?: SubcategoriaPanel[]
  tecnicasConocidas?: string[]
}) {
  const prefijo = sub?.id ?? `nueva-${categoriaId}`

  return (
    <>
      {sub ? (
        <FotosSubcategoria
          sub={sub}
          hermanas={hermanas.filter((h) => h.id !== sub.id)}
          tecnicasConocidas={tecnicasConocidas}
          volver={volverA(categoriaId, sub.id)}
        />
      ) : (
        <p style={{ margin: '0 0 16px', ...NOTA }}>
          <strong style={{ color: '#6d6d6d' }}>Photos come after.</strong> Each photo is
          a row pointing at this subcategory, so until it exists there is nothing to point
          at. As soon as you press “Create subcategory” you come back right here, open, with
          the button to upload them.
        </p>
      )}

      <form action={guardarSubcategoria}>
        <input type="hidden" name="volver" value={volverA(categoriaId, sub?.id)} />
        {sub ? (
          <input type="hidden" name="id" value={sub.id} />
        ) : (
          <input type="hidden" name="categoria_id" value={categoriaId} />
        )}

        <div className={e.rejillaCampos}>
          <div>
            <label className={e.etiqueta} htmlFor={`sub-en-${prefijo}`}>
              Name · English
            </label>
            <input
              className={e.campo}
              id={`sub-en-${prefijo}`}
              name="nombre_en"
              required
              maxLength={120}
              defaultValue={sub?.nombreEn ?? sub?.nombreEs ?? ''}
              placeholder="Embroidery"
            />
          </div>

          <div>
            <label className={e.etiqueta} htmlFor={`sub-es-${prefijo}`}>
              Nombre · Español
            </label>
            <input
              className={e.campo}
              id={`sub-es-${prefijo}`}
              name="nombre_es"
              maxLength={120}
              defaultValue={sub?.nombreEs ?? ''}
              placeholder="Bordado"
            />
          </div>

          <div className={e.completo}>
            <label className={e.etiqueta} htmlFor={`sub-desen-${prefijo}`}>
              Description · English
            </label>
            <textarea
              className={e.area}
              id={`sub-desen-${prefijo}`}
              name="descripcion_en"
              rows={2}
              maxLength={400}
              defaultValue={sub?.descripcionEn ?? sub?.descripcionEs ?? ''}
              placeholder="Thread stitched into the fabric. Survives washing and never peels."
            />
          </div>

          <div className={e.completo}>
            <label className={e.etiqueta} htmlFor={`sub-des-${prefijo}`}>
              Descripción · Español
            </label>
            <textarea
              className={e.area}
              id={`sub-des-${prefijo}`}
              name="descripcion_es"
              rows={2}
              maxLength={400}
              defaultValue={sub?.descripcionEs ?? ''}
              placeholder="Hilo cosido en la tela. Aguanta los lavados y no se despega."
            />
          </div>

          <div>
            <label className={e.etiqueta} htmlFor={`sub-orden-${prefijo}`}>
              Order
            </label>
            <input
              className={e.campo}
              id={`sub-orden-${prefijo}`}
              name="orden"
              type="number"
              min="0"
              defaultValue={sub?.orden ?? 0}
            />
          </div>

          <div>
            <label className={e.etiqueta} htmlFor={`sub-visible-${prefijo}`}>
              Visibility
            </label>
            <select
              className={e.select}
              id={`sub-visible-${prefijo}`}
              name="visible"
              defaultValue={sub?.visible === false ? 'false' : 'true'}
            >
              <option value="true">Shown on the site</option>
              <option value="false">Hidden</option>
            </select>
          </div>

        </div>

        <div className={e.acciones}>
          <button type="submit" className={e.boton}>
            {sub ? 'Save subcategory' : 'Create subcategory'}
          </button>
        </div>
      </form>

      {sub && (
        <form action={eliminarSubcategoria} style={{ marginTop: 14 }}>
          <input type="hidden" name="volver" value={volverA(categoriaId)} />
          <input type="hidden" name="id" value={sub.id} />
          <button type="submit" className={e.botonTenue}>
            Delete subcategory
          </button>
        </form>
      )}
    </>
  )
}

function Subcategorias({
  categoria,
  abierta,
  tecnicasConocidas,
}: {
  categoria: { id: string; subcategorias: SubcategoriaPanel[] }
  /** El id de la subcategoría que estaba abierta, si la hay. */
  abierta?: string
  /** Las técnicas escritas en toda la web, para sugerirlas al teclear. */
  tecnicasConocidas: string[]
}) {
  return (
    <div style={{ marginTop: 26, paddingTop: 22, borderTop: '1px solid rgba(0,0,0,.08)' }}>
      <div className={e.etiqueta} style={{ marginBottom: 6 }}>
        Subcategories
      </div>
      <p style={{ margin: '0 0 16px', ...NOTA }}>
        How the things in this category are made: sublimation, DTF, embroidery, laser
        engraving… On the site they show as cards with their photo and text when the
        category is opened, and pressing one filters the products made with that
        technique. To upload photos to one, press its photo count in the list below.
        <br />
        <strong style={{ color: '#6d6d6d' }}>Careful when renaming:</strong> the name is
        what ties a subcategory to its products. If this says “Embroidery” and you change
        it to “Premium embroidery”, the products that said “Embroidery” stop showing when
        filtering until you change their technique in Catalog.
      </p>

      {categoria.subcategorias.length === 0 ? (
        <p style={{ margin: '0 0 14px', ...NOTA }}>
          This category has no subcategories yet.
        </p>
      ) : (
        <div className={c.tabla} style={{ marginBottom: 14 }}>
          {categoria.subcategorias.map((sub) => (
            <div key={sub.id}>
              <div className={c.fila}>
                <div className={c.miniatura}>
                  {sub.foto && <Image src={sub.foto} alt="" fill sizes="52px" />}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div className={c.nombre}>{sub.nombreEs}</div>
                  <div className={c.meta}>
                    {sub.nombreEn ?? 'no translation'}
                    {sub.descripcionEs ? '' : ' · no description'}
                  </div>
                </div>

                {/* Enlace y no texto: el botón de subir fotos vivía dentro de
                    dos acordeones, y "Editar subcategoría" es una línea finita
                    en medio de una tabla. Quien buscaba dónde añadir una
                    imagen no lo encontraba. Esto lleva directo, y lo que más se
                    ve es justo lo que falta. */}
                <a
                  href={volverA(categoria.id, sub.id)}
                  className={sub.fotos.length === 0 ? c.pedirFoto : c.verFotos}
                >
                  {sub.fotos.length === 0
                    ? '+ Add photos'
                    : sub.fotos.length === 1
                      ? '1 photo'
                      : `${sub.fotos.length} photos`}
                </a>
                <span className={c.celda}>Order {sub.orden}</span>
                <span className={c.celda}>{sub.visible ? 'Visible' : 'Hidden'}</span>
              </div>

              <details id={`sub-${sub.id}`} open={abierta === sub.id}>
                <summary className={c.filaEditar}>
                  Edit subcategory: photos, name and description
                </summary>
                <div className={c.editorCuerpo}>
                  <FormularioSubcategoria
                    categoriaId={categoria.id}
                    sub={sub}
                    hermanas={categoria.subcategorias}
                    tecnicasConocidas={tecnicasConocidas}
                  />
                </div>
              </details>
            </div>
          ))}
        </div>
      )}

      <details className={c.nuevo}>
        <summary className={c.nuevoResumen}>+ New subcategory</summary>
        <div
          className={c.editorCuerpo}
          style={{ marginTop: 12, border: '1px solid rgba(0,0,0,.08)' }}
        >
          <FormularioSubcategoria categoriaId={categoria.id} />
        </div>
      </details>
    </div>
  )
}

export default async function CategoriasPanel({
  searchParams,
}: {
  searchParams: Promise<{
    aviso?: string
    error?: string
    /** Qué dejar abierto al volver de guardar. Lo pone volverA(). */
    abierta?: string
    sub?: string
  }>
}) {
  const { aviso, error: errorUrl, abierta, sub: subAbierta } = await searchParams

  let categorias

  try {
    categorias = await obtenerCategoriasPanel()
  } catch (error) {
    return <SinDatos error={error} />
  }

  // Las técnicas que ya están escritas en algún sitio de la web, para
  // sugerirlas al poner la de una foto. Salen de los nombres de todas las
  // subcategorías y de las técnicas que ya lleve alguna foto: así escribir
  // «Impresión 3D» dos veces da las dos veces el mismo texto, y la web puede
  // reconocerlas como la misma en los dos idiomas.
  const tecnicasConocidas = [
    ...new Set(
      categorias
        .flatMap((c) =>
          c.subcategorias.flatMap((s) => [s.nombreEs, ...s.fotos.map((f) => f.tecnica)])
        )
        .map((t) => (t ?? '').trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, 'es'))

  return (
    <>
      <Aviso aviso={aviso} error={errorUrl} />

      {/* Lo más concreto primero: si se venía de editar una subcategoría se
          salta a ella, y si no, a su categoría. */}
      {subAbierta ? (
        <SaltarA id={`sub-${subAbierta}`} />
      ) : (
        abierta && <SaltarA id={`cat-${abierta}`} />
      )}

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Catalog</span>
          <h1 className={e.tituloPantalla}>Categories</h1>
          <p className={e.pistaPantalla}>
            A category is a group of the catalog: T-shirts, Mugs, Caps. Inside each one go
            its <strong>techniques</strong> — the way that thing is made: sublimation, DTF,
            embroidery, laser engraving.
          </p>
          <p className={e.pistaPantalla}>
            Where each thing shows up: the category name and its cover photo are the tile on
            the home page. Each technique, with its description and all its photos, is a
            whole block on the category page, and also appears in the Services menu at the
            top of the site.
          </p>
          <p className={e.pistaPantalla}>
            Write in English: it is the language the site is published in.
          </p>
        </div>
      </div>

      <details className={c.nuevo}>
        <summary className={c.nuevoResumen}>+ New category</summary>
        <div className={c.editorCuerpo} style={{ marginTop: 12, border: '1px solid rgba(0,0,0,.08)' }}>
          <FormularioCategoria />
        </div>
      </details>

      {categorias.length === 0 ? (
        <div className={e.vacio}>
          No categories yet. Create the first one so products can be grouped.
        </div>
      ) : (
        <div className={c.tabla}>
          {categorias.map((cat) => (
            <div key={cat.id}>
              <div className={c.fila}>
                <div className={c.miniatura}>
                  {cat.imagen && <Image src={cat.imagen} alt="" fill sizes="52px" />}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div className={c.nombre}>{cat.nombreEs}</div>
                  <div className={c.meta}>
                    {cat.slug}
                    {cat.subcategorias.length > 0 && (
                      <> · {cat.subcategorias.map((s) => s.nombreEs).join(', ')}</>
                    )}
                  </div>
                </div>

                <span className={c.celda}>{cat.productos} products</span>
                <span className={c.celda}>Order {cat.orden}</span>
                <span className={c.celda}>{cat.visible ? 'Visible' : 'Hidden'}</span>
              </div>

              {/* Abierta si es la que estabas editando. Con una subcategoría
                  en la dirección también: el <details> de dentro no se ve si
                  el de fuera sigue cerrado. */}
              <details
                id={`cat-${cat.id}`}
                open={abierta === cat.id || cat.subcategorias.some((s) => s.id === subAbierta)}
              >
                <summary className={c.filaEditar}>
                  Edit category and subcategories
                </summary>
                <div className={c.editorCuerpo}>
                  <FormularioCategoria categoria={cat} />

                  <Subcategorias
                    categoria={cat}
                    abierta={subAbierta}
                    tecnicasConocidas={tecnicasConocidas}
                  />

                  <form action={eliminarCategoria} style={{ marginTop: 26 }}>
                    <input type="hidden" name="id" value={cat.id} />
                    <button type="submit" className={e.botonPeligro}>
                      Delete category
                    </button>
                    <p style={{ marginTop: 10, ...NOTA, fontSize: 11 }}>
                      Los {cat.productos} productos no se borran: quedan sin categoría.
                      Sus {cat.subcategorias.length} subcategorías sí desaparecen.
                    </p>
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
