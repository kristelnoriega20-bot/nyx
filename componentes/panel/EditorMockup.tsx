'use client'

import { useEffect, useRef, useState } from 'react'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { guardarMockup } from '@/app/(admin)/panel/acciones'
import { normalizarZona, ZONA_MINIMA, type ZonaImpresion } from '@/lib/estudio/mockups'
import type { MockupPanel } from '@/lib/panel'
import e from '@/app/(admin)/panel/Panel.module.css'
import s from './EditorMockup.module.css'

/**
 * Marcar sobre la foto dónde se imprime.
 *
 * Es la mitad del trabajo de un mockup. La otra mitad —la foto— ya la resuelve
 * cualquier subida; lo que no se puede adivinar es qué trozo del producto se
 * estampa, y sin ese dato el estudio no sabría dónde poner el logo del
 * cliente.
 *
 * Se marca ARRASTRANDO sobre la foto, no escribiendo cuatro números. Los
 * números salen debajo porque ayudan a repetir el mismo encuadre en dos fotos
 * parecidas, pero nadie debería tener que calcular que el pecho de una
 * camiseta empieza en el 31% y acaba en el 68%.
 */

type Cara = 'frontal' | 'trasera'

/** Qué se está arrastrando y desde dónde. */
interface Gesto {
  modo: 'mover' | 'tamano'
  puntero: number
  /** Posición del puntero al empezar, en % de la foto. */
  x: number
  y: number
  /** El recuadro tal como estaba al empezar. */
  zona: ZonaImpresion
}

const LIMITE = 5 * 1024 * 1024
const TIPOS = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']

export default function EditorMockup({ mockup }: { mockup: MockupPanel }) {
  const [nombre, setNombre] = useState(mockup.nombre)
  const [cara, setCara] = useState<Cara>('frontal')
  const [frontalUrl, setFrontalUrl] = useState(mockup.imagenUrl)
  const [traseraUrl, setTraseraUrl] = useState(mockup.imagenTraseraUrl)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')

  const [frontal, setFrontal] = useState<ZonaImpresion>(() =>
    normalizarZona({
      x: mockup.zonaX,
      y: mockup.zonaY,
      ancho: mockup.zonaAncho,
      alto: mockup.zonaAlto,
    })
  )
  const [trasera, setTrasera] = useState<ZonaImpresion>(() =>
    normalizarZona({
      x: mockup.zonaTraseraX,
      y: mockup.zonaTraseraY,
      ancho: mockup.zonaTraseraAncho,
      alto: mockup.zonaTraseraAlto,
    })
  )

  const formRef = useRef<HTMLFormElement>(null)
  const cajaRef = useRef<HTMLDivElement>(null)
  const gestoRef = useRef<Gesto | null>(null)
  const entradaRef = useRef<HTMLInputElement>(null)
  const entradaFrontal = useRef<HTMLInputElement>(null)

  /**
   * La proporción de la foto, para dar forma a la caja.
   *
   * Hasta que se sabe, la caja va cuadrada. Un 1 de reserva es mejor que no
   * pintar nada: la foto aparece en cuanto carga y la caja se ajusta sola.
   */
  const [proporcion, setProporcion] = useState(1)

  const urlActual = cara === 'frontal' ? frontalUrl : traseraUrl
  const zona = cara === 'frontal' ? frontal : trasera
  const ponerZona = cara === 'frontal' ? setFrontal : setTrasera

  useEffect(() => {
    if (!urlActual) return

    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setProporcion(img.naturalWidth / img.naturalHeight)
      }
    }
    img.src = urlActual
  }, [urlActual])

  // --- Arrastrar el recuadro -----------------------------------------------

  /** El puntero, en % de la foto. */
  function enPorCiento(ev: { clientX: number; clientY: number }) {
    const caja = cajaRef.current?.getBoundingClientRect()
    if (!caja || caja.width < 1 || caja.height < 1) return null

    return {
      x: ((ev.clientX - caja.left) / caja.width) * 100,
      y: ((ev.clientY - caja.top) / caja.height) * 100,
    }
  }

  function empezar(modo: Gesto['modo'], ev: React.PointerEvent) {
    const punto = enPorCiento(ev)
    if (!punto) return

    ev.preventDefault()
    ev.stopPropagation()
    ;(ev.target as Element).setPointerCapture?.(ev.pointerId)

    gestoRef.current = { modo, puntero: ev.pointerId, x: punto.x, y: punto.y, zona }
  }

  function mover(ev: React.PointerEvent) {
    const gesto = gestoRef.current
    if (!gesto || gesto.puntero !== ev.pointerId) return

    const punto = enPorCiento(ev)
    if (!punto) return

    const dx = punto.x - gesto.x
    const dy = punto.y - gesto.y

    // normalizarZona hace el acotado, el mismo que la acción del servidor y el
    // mismo que el CHECK de la tabla. Tres sitios, una sola regla.
    if (gesto.modo === 'mover') {
      ponerZona(
        normalizarZona({ ...gesto.zona, x: gesto.zona.x + dx, y: gesto.zona.y + dy })
      )
      return
    }

    ponerZona(
      normalizarZona({
        ...gesto.zona,
        ancho: Math.min(gesto.zona.ancho + dx, 100 - gesto.zona.x),
        alto: Math.min(gesto.zona.alto + dy, 100 - gesto.zona.y),
      })
    )
  }

  function soltar(ev: React.PointerEvent) {
    if (gestoRef.current?.puntero === ev.pointerId) gestoRef.current = null
  }

  // --- La foto del reverso --------------------------------------------------

  async function subirFoto(archivo: File | undefined, destino: Cara) {
    if (!archivo) return

    setError('')

    if (!TIPOS.includes(archivo.type)) {
      setError('Only PNG, JPG, WEBP or AVIF.')
      return
    }
    if (archivo.size > LIMITE) {
      setError(`The photo is ${(archivo.size / 1048576).toFixed(1)} MB and the limit is 5 MB.`)
      return
    }

    setSubiendo(true)
    try {
      const supabase = crearClienteNavegador()
      const extension = archivo.name.split('.').pop() || 'jpg'
      const ruta = `mockups/${crypto.randomUUID()}.${extension}`

      const { error: fallo } = await supabase.storage
        .from('productos')
        .upload(ruta, archivo, { contentType: archivo.type })

      if (fallo) throw fallo

      const { data } = supabase.storage.from('productos').getPublicUrl(ruta)

      if (destino === 'frontal') {
        setFrontalUrl(data.publicUrl)
        setCara('frontal')
      } else {
        setTraseraUrl(data.publicUrl)
        setCara('trasera')
      }
    } catch (fallo) {
      console.error('[nyx] no se pudo subir la foto del mockup', fallo)
      setError('The photo could not be uploaded. Check that you are signed in as staff.')
    } finally {
      setSubiendo(false)
    }
  }

  const redondo = (n: number) => Math.round(n * 10) / 10

  return (
    <form ref={formRef} action={guardarMockup}>
      <input type="hidden" name="id" value={mockup.id} />
      <input type="hidden" name="nombre" value={nombre} />
      {/* Solo se manda si ha cambiado. Vacio quiere decir «dejala como
          esta», y asi guardar el recuadro no arrastra la foto. */}
      <input
        type="hidden"
        name="imagen_url"
        value={frontalUrl === mockup.imagenUrl ? '' : frontalUrl}
      />
      <input type="hidden" name="imagen_trasera_url" value={traseraUrl ?? ''} />
      <input type="hidden" name="zona_x" value={frontal.x} />
      <input type="hidden" name="zona_y" value={frontal.y} />
      <input type="hidden" name="zona_ancho" value={frontal.ancho} />
      <input type="hidden" name="zona_alto" value={frontal.alto} />
      <input type="hidden" name="zona_trasera_x" value={trasera.x} />
      <input type="hidden" name="zona_trasera_y" value={trasera.y} />
      <input type="hidden" name="zona_trasera_ancho" value={trasera.ancho} />
      <input type="hidden" name="zona_trasera_alto" value={trasera.alto} />

      <label className={e.etiqueta} htmlFor={`nombre-${mockup.id}`}>
        Name
      </label>
      <input
        id={`nombre-${mockup.id}`}
        className={e.campo}
        value={nombre}
        onChange={(ev) => setNombre(ev.target.value)}
        style={{ marginBottom: 16 }}
      />

      {/* Las pestañas solo si hay reverso que mirar: una taza no tiene. */}
      {traseraUrl && (
        <div className={s.caras}>
          {(['frontal', 'trasera'] as Cara[]).map((c) => (
            <button
              key={c}
              type="button"
              className={s.cara}
              data-activa={cara === c}
              onClick={() => setCara(c)}
            >
              {c === 'frontal' ? 'Front' : 'Back'}
            </button>
          ))}
        </div>
      )}

      {urlActual ? (
        <div
          ref={cajaRef}
          className={s.foto}
          style={{ aspectRatio: String(proporcion) }}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlActual} alt="" draggable={false} />

          <div
            className={s.zona}
            style={{
              left: `${zona.x}%`,
              top: `${zona.y}%`,
              width: `${zona.ancho}%`,
              height: `${zona.alto}%`,
            }}
            onPointerDown={(ev) => empezar('mover', ev)}
          >
            <span className={s.tirador} onPointerDown={(ev) => empezar('tamano', ev)} />
          </div>
        </div>
      ) : (
        <p className={e.vacio} style={{ marginBottom: 12 }}>
          No back photo. Upload one if this product prints on both sides.
        </p>
      )}

      {frontalUrl !== mockup.imagenUrl && (
        <p className={s.medidas} style={{ color: 'var(--oro-oscuro)' }}>
          New photo chosen. Check the frame and press Save.
        </p>
      )}

      <p className={s.medidas}>
        {cara === 'frontal' ? 'Front' : 'Back'} · x {redondo(zona.x)}% · y {redondo(zona.y)}% ·{' '}
        {redondo(zona.ancho)} × {redondo(zona.alto)}% (min {ZONA_MINIMA}%)
      </p>

      {error && (
        <p className={e.avisoError} style={{ marginBottom: 12 }}>
          {error}
        </p>
      )}

      <div className={s.acciones}>
        <button type="submit" className={e.boton}>
          Save
        </button>

        <input
          ref={entradaFrontal}
          type="file"
          accept="image/*"
          hidden
          onChange={(ev) => void subirFoto(ev.target.files?.[0], 'frontal')}
        />
        <button
          type="button"
          className={e.botonTenue}
          onClick={() => entradaFrontal.current?.click()}
          disabled={subiendo}
        >
          {subiendo ? 'Uploading…' : 'Replace photo'}
        </button>

        <input
          ref={entradaRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(ev) => void subirFoto(ev.target.files?.[0], 'trasera')}
        />
        <button
          type="button"
          className={e.botonTenue}
          onClick={() => entradaRef.current?.click()}
          disabled={subiendo}
        >
          {subiendo ? 'Uploading…' : traseraUrl ? 'Replace back photo' : 'Add back photo'}
        </button>

        {traseraUrl && (
          <button
            type="button"
            className={e.botonTenue}
            onClick={() => {
              setTraseraUrl(null)
              setCara('frontal')
            }}
          >
            Remove back
          </button>
        )}
      </div>
    </form>
  )
}
