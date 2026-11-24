import { obtenerAjustes } from '@/lib/panel'
import { guardarContacto, guardarNotificaciones, traducirContenido } from '../acciones'
import SinDatos from '@/componentes/panel/SinDatos'
import Aviso from '@/componentes/panel/Aviso'
import e from '../Panel.module.css'

export const metadata = { title: 'Contact & settings' }

/** Los dos estilos que repiten todas las tarjetas de esta pantalla. */
const TITULO_TARJETA = {
  margin: '0 0 6px',
  font: '400 19px/1.25 var(--fuente-serif), Georgia, serif',
  color: 'var(--negro)',
} as const

const PISTA_TARJETA = {
  margin: '0 0 22px',
  font: '300 11.5px/1.7 var(--fuente-sans), sans-serif',
  color: '#8a8a8a',
} as const

interface Contacto {
  email?: string
  telefono?: string
  whatsapp?: string
  ciudad?: string
  horario?: string
}

interface Notificaciones {
  destinatarios?: string[]
  avisar_pedido_nuevo?: boolean
  avisar_resumen_diario?: boolean
  avisar_stock_bajo?: boolean
}

function Casilla({
  nombre,
  etiqueta,
  marcada,
}: {
  nombre: string
  etiqueta: string
  marcada?: boolean
}) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 0',
        borderTop: '1px solid rgba(0,0,0,.07)',
        font: '400 12.5px/1.4 var(--fuente-sans), sans-serif',
        color: '#5c5c5c',
      }}
    >
      <input type="checkbox" name={nombre} defaultChecked={marcada} />
      {etiqueta}
    </label>
  )
}

export default async function AjustesPanel({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; error?: string }>
}) {
  const { aviso, error: errorUrl } = await searchParams

  let ajustes

  try {
    ajustes = await obtenerAjustes()
  } catch (error) {
    return <SinDatos error={error} />
  }

  const contacto = (ajustes.find((a) => a.clave === 'contacto')?.valor ?? {}) as Contacto
  const avisos = (ajustes.find((a) => a.clave === 'notificaciones')?.valor ??
    {}) as Notificaciones

  return (
    <>
      <Aviso aviso={aviso} error={errorUrl} />

      <div className={e.cabeceraPantalla}>
        <div>
          <span className={e.antetituloPantalla}>Settings</span>
          <h1 className={e.tituloPantalla}>Contact and notifications</h1>
          <p className={e.pistaPantalla}>
            What shows in the site footer, and where notices about new orders are sent.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: '1fr' }}>
        {/* LA PRIMERA TARJETA A PROPOSITO: es lo unico de esta pantalla que
            hay que hacer una vez y no volver a tocar, asi que o se ve nada
            mas entrar o no se hace nunca. */}
        <section className={e.tarjeta}>
          <div className={e.tarjetaPad}>
            <h2 style={TITULO_TARJETA}>Write the Spanish of what is already here</h2>
            <p style={PISTA_TARJETA}>
              The site now has an English and a Spanish version, but your categories,
              techniques, products, questions and home texts were only ever saved once, in
              English — so the Spanish version shows them in English. This writes the
              Spanish for all of them at once: 13 categories, 19 techniques, the products,
              the 7 questions and the home page texts.
              <br />
              <br />
              It does not touch anything it does not recognize, and whatever you write in
              the panel afterwards always wins. You can press it twice without breaking
              anything.
            </p>

            <form action={traducirContenido}>
              <input type="hidden" name="volver" value="/panel/ajustes" />
              <div className={e.acciones}>
                <button type="submit" className={e.boton}>
                  Write the Spanish
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className={e.tarjeta}>
          <div className={e.tarjetaPad}>
            <h2
              style={{
                margin: '0 0 6px',
                font: '400 19px/1.25 var(--fuente-serif), Georgia, serif',
                color: 'var(--negro)',
              }}
            >
              Public contact
            </h2>
            <p
              style={{
                margin: '0 0 22px',
                font: '300 11.5px/1.7 var(--fuente-sans), sans-serif',
                color: '#8a8a8a',
              }}
            >
              Esto sí se ve en la web: pie de página, botones de WhatsApp y ficha de producto.
            </p>

            <form action={guardarContacto}>
              <div className={e.rejillaCampos}>
                <div>
                  <label className={e.etiqueta} htmlFor="email">
                    Email
                  </label>
                  <input
                    className={e.campo}
                    id="email"
                    name="email"
                    type="email"
                    defaultValue={contacto.email ?? ''}
                    placeholder="hola@nyx.ec"
                  />
                </div>

                <div>
                  <label className={e.etiqueta} htmlFor="telefono">
                    Phone
                  </label>
                  <input
                    className={e.campo}
                    id="telefono"
                    name="telefono"
                    defaultValue={contacto.telefono ?? ''}
                    placeholder="+1 845 972 1825"
                  />
                </div>

                <div>
                  <label className={e.etiqueta} htmlFor="whatsapp">
                    WhatsApp
                  </label>
                  <input
                    className={e.campo}
                    id="whatsapp"
                    name="whatsapp"
                    defaultValue={contacto.whatsapp ?? ''}
                    placeholder="+1 845 972 1825"
                  />
                </div>

                <div>
                  <label className={e.etiqueta} htmlFor="ciudad">
                    City
                  </label>
                  <input
                    className={e.campo}
                    id="ciudad"
                    name="ciudad"
                    defaultValue={contacto.ciudad ?? ''}
                    placeholder="United States"
                  />
                </div>

                <div className={e.completo}>
                  <label className={e.etiqueta} htmlFor="horario">
                    Opening hours
                  </label>
                  <input
                    className={e.campo}
                    id="horario"
                    name="horario"
                    defaultValue={contacto.horario ?? ''}
                    placeholder="Mon to Fri 9:00–18:00 · Sat 9:00–13:00"
                  />
                </div>
              </div>

              <div className={e.acciones}>
                <button type="submit" className={e.boton}>
                  Save contact
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className={e.tarjeta}>
          <div className={e.tarjetaPad}>
            <h2
              style={{
                margin: '0 0 6px',
                font: '400 19px/1.25 var(--fuente-serif), Georgia, serif',
                color: 'var(--negro)',
              }}
            >
              Internal notifications
            </h2>
            <p
              style={{
                margin: '0 0 22px',
                font: '300 11.5px/1.7 var(--fuente-sans), sans-serif',
                color: '#8a8a8a',
              }}
            >
              Private: this list never shows on the site.
            </p>

            <form action={guardarNotificaciones}>
              <label className={e.etiqueta} htmlFor="destinatarios">
                Emails that receive the notices
              </label>
              <textarea
                className={e.area}
                id="destinatarios"
                name="destinatarios"
                defaultValue={(avisos.destinatarios ?? []).join('\n')}
                placeholder={'pedidos@nyx.ec\nana@nyx.ec'}
              />
              <p
                style={{
                  marginTop: 8,
                  font: '300 11px/1.6 var(--fuente-sans), sans-serif',
                  color: '#8a8a8a',
                }}
              >
                Uno por línea. Se guardan las direcciones; el envío de los correos todavía no
                está implementado.
              </p>

              <div style={{ marginTop: 20 }}>
                <Casilla
                  nombre="avisar_pedido_nuevo"
                  etiqueta="Notify when a new order arrives"
                  marcada={avisos.avisar_pedido_nuevo}
                />
                <Casilla
                  nombre="avisar_resumen_diario"
                  etiqueta="Send a daily summary of the inbox"
                  marcada={avisos.avisar_resumen_diario}
                />
                <Casilla
                  nombre="avisar_stock_bajo"
                  etiqueta="Notify when a product runs low on stock"
                  marcada={avisos.avisar_stock_bajo}
                />
              </div>

              <div className={e.acciones}>
                <button type="submit" className={e.boton}>
                  Save notifications
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </>
  )
}
