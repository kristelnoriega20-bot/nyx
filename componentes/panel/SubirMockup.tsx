'use client'

import { useRef, useState } from 'react'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { crearMockup } from '@/app/(admin)/panel/acciones'
import e from '@/app/(admin)/panel/Panel.module.css'

/**
 * Añadir un producto nuevo al estudio a partir de una foto.
 *
 * La foto va DIRECTA del navegador al bucket y al servidor solo llega la URL,
 * igual que las del catálogo y que los .glb: una Server Action recibe el
 * archivo entero en memoria, y eso es pedirle al servidor que haga peor lo que
 * el bucket hace bien y gratis.
 *
 * El recuadro de impresión no se pide aquí. Se crea con uno centrado y se
 * ajusta después sobre la foto ya subida, que es cuando se puede ver dónde
 * cae: preguntarlo antes sería pedir cuatro números a ciegas.
 */

const LIMITE = 5 * 1024 * 1024
const TIPOS = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']

export default function SubirMockup() {
  const [nombre, setNombre] = useState('')
  const [vista, setVista] = useState<string | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')

  const formRef = useRef<HTMLFormElement>(null)
  const entradaRef = useRef<HTMLInputElement>(null)

  function elegir(elegido: File | undefined) {
    if (!elegido) return
    setError('')

    if (!TIPOS.includes(elegido.type)) {
      setError('Only PNG, JPG, WEBP or AVIF.')
      return
    }
    if (elegido.size > LIMITE) {
      setError(`The photo is ${(elegido.size / 1048576).toFixed(1)} MB and the limit is 5 MB.`)
      return
    }

    setArchivo(elegido)
    setVista(URL.createObjectURL(elegido))
    // El nombre del archivo como punto de partida: casi siempre dice qué es
    // («taza-blanca.jpg»), y se puede cambiar antes de guardar.
    setNombre((n) => n || elegido.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' '))
  }

  async function subirYGuardar() {
    if (!archivo || !nombre.trim()) {
      setError('A name and a photo are both needed.')
      return
    }

    setSubiendo(true)
    setError('')

    try {
      const supabase = crearClienteNavegador()
      const extension = archivo.name.split('.').pop() || 'jpg'
      const ruta = `mockups/${crypto.randomUUID()}.${extension}`

      const { error: fallo } = await supabase.storage
        .from('productos')
        .upload(ruta, archivo, { contentType: archivo.type })

      if (fallo) throw fallo

      const { data } = supabase.storage.from('productos').getPublicUrl(ruta)

      const campo = formRef.current?.elements.namedItem('imagen_url') as HTMLInputElement | null
      if (campo) campo.value = data.publicUrl

      formRef.current?.requestSubmit()
    } catch (fallo) {
      console.error('[nyx] no se pudo subir la foto del mockup', fallo)
      setError(
        'The photo could not be uploaded. Check that the "productos" bucket exists in Supabase and that your user is staff.'
      )
      setSubiendo(false)
    }
  }

  return (
    <div className={e.tarjeta} style={{ marginBottom: 22 }}>
      <div className={e.tarjetaPad}>
        <h2
          style={{
            margin: '0 0 6px',
            font: '400 19px/1.25 var(--fuente-serif), Georgia, serif',
            color: 'var(--negro)',
          }}
        >
          Add a product photo
        </h2>
        <p
          style={{
            margin: '0 0 20px',
            font: '300 11.5px/1.7 var(--fuente-sans), sans-serif',
            color: '#8a8a8a',
          }}
        >
          PNG o JPG, hasta 5 MB. Sale mejor con el producto <strong>liso y de frente</strong>,
          sin nada estampado encima: lo que ya lleve impreso se verá debajo del diseño del
          cliente.
        </p>

        <form ref={formRef} action={crearMockup} style={{ display: 'contents' }}>
          <input type="hidden" name="imagen_url" />
          <input type="hidden" name="nombre" value={nombre} />
        </form>

        <div className={e.rejillaCampos}>
          <div>
            <label className={e.etiqueta} htmlFor="mockup-nombre">
              Name
            </label>
            <input
              id="mockup-nombre"
              className={e.campo}
              value={nombre}
              onChange={(ev) => setNombre(ev.target.value)}
              placeholder="White 11 oz mug"
            />
          </div>

          <div>
            <label className={e.etiqueta}>Photo</label>
            <input
              ref={entradaRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(ev) => elegir(ev.target.files?.[0])}
            />
            <button
              type="button"
              className={e.botonTenue}
              onClick={() => entradaRef.current?.click()}
            >
              {archivo ? archivo.name : 'Choose a photo'}
            </button>
          </div>
        </div>

        {vista && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={vista}
            alt=""
            style={{
              display: 'block',
              width: '100%',
              maxWidth: 220,
              margin: '16px 0 0',
              border: '1px solid #e2e2e2',
            }}
          />
        )}

        {error && (
          <p className={e.avisoError} style={{ margin: '14px 0 0' }}>
            {error}
          </p>
        )}

        <button
          type="button"
          className={e.boton}
          onClick={() => void subirYGuardar()}
          disabled={subiendo || !archivo || !nombre.trim()}
          style={{ marginTop: 18 }}
        >
          {subiendo ? 'Uploading…' : 'Add to the studio'}
        </button>
      </div>
    </div>
  )
}
