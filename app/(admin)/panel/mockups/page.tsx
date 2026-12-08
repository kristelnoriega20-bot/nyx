import Link from 'next/link'
import { obtenerMockupsPanel } from '@/lib/panel'
import { fecha } from '@/lib/formato'
import { alternarVisibilidadMockup, eliminarMockup } from '../acciones'
import SinDatos from '@/componentes/panel/SinDatos'
import Aviso from '@/componentes/panel/Aviso'
import SubirMockup from '@/componentes/panel/SubirMockup'
import EditorMockup from '@/componentes/panel/EditorMockup'
import c from '../catalogo/Catalogo.module.css'
import e from '../Panel.module.css'

export const metadata = { title: 'Mockups' }

export default async function MockupsPanel({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; error?: string }>
}) {
  const { aviso, error: errorUrl } = await searchParams

  let mockups

  try {
    mockups = await obtenerMockupsPanel()
  } catch (error) {
    return <SinDatos error={error} />
  }

  return (
    <>
      <Aviso aviso={aviso} error={errorUrl} />

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Studio</span>
          <h1 className={e.tituloPantalla}>Mockups</h1>
          <p className={e.pistaPantalla}>
            Fotos de productos sobre las que el cliente coloca su diseño en el{' '}
            <Link href="/estudio" style={{ borderBottom: '1px solid var(--oro)' }}>
              estudio
            </Link>
            . Sube la foto, marca encima el recuadro donde se imprime y ya se puede
            personalizar. No hace falta ningún archivo 3D.
          </p>
        </div>
      </div>

      <SubirMockup />

      {mockups.length === 0 ? (
        <div className={e.vacio}>
          Todavía no hay ninguno. Mientras no haya mockups, el estudio sigue enseñando solo
          las prendas 3D de <Link href="/panel/modelos">Design Studio</Link>.
        </div>
      ) : (
        <div className={c.tabla}>
          {mockups.map((m) => (
            <div key={m.id}>
              <div
                className={c.fila}
                style={{ gridTemplateColumns: '64px minmax(0,2fr) minmax(0,1fr) 110px' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.imagenUrl}
                  alt=""
                  style={{
                    width: 56,
                    height: 56,
                    objectFit: 'cover',
                    border: '1px solid #e2e2e2',
                  }}
                />

                <div style={{ minWidth: 0 }}>
                  <div className={c.nombre}>{m.nombre}</div>
                  <div className={c.meta}>added on {fecha(m.creadoEn)}</div>
                </div>

                <span className={c.celda}>
                  {m.imagenTraseraUrl ? 'front and back' : 'front only'}
                </span>

                <div className={c.acciones}>
                  <form action={alternarVisibilidadMockup}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="visible" value={String(!m.visible)} />
                    <button
                      type="submit"
                      className={`${c.interruptor} ${
                        m.visible ? c.interruptorEncendido : c.interruptorApagado
                      }`}
                      aria-label={
                        m.visible
                          ? `Ocultar ${m.nombre} del estudio`
                          : `Mostrar ${m.nombre} en el estudio`
                      }
                      aria-pressed={m.visible}
                    >
                      <span className={c.perilla} />
                    </button>
                  </form>
                </div>
              </div>

              <details>
                <summary className={c.filaEditar}>Where it prints</summary>
                <div className={c.editorCuerpo}>
                  <EditorMockup mockup={m} />

                  {/* Borrar va al final y aparte del formulario de guardar: un
                      botón de borrar dentro del mismo formulario se dispara con
                      la tecla Intro desde cualquier campo. */}
                  <form action={eliminarMockup} style={{ marginTop: 22 }}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className={e.botonPeligro}>
                      Delete this mockup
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
