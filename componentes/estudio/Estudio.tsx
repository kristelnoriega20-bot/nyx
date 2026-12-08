'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { guardarDisenoEstudio } from '@/app/[idioma]/(sitio)/estudio/acciones'
import {
  aplicar,
  deshacer,
  iniciar,
  puedeDeshacer,
  puedeRehacer,
  rehacer,
  type Historial,
} from '@/lib/estudio/historial'
import {
  disenoVacio,
  VISTAS,
  type CapaLogo,
  type CapaTexto,
  type DisenoEstudio,
  type DiagnosticoVisor,
  type Modelo3D,
  type Vista,
} from '@/lib/estudio/tipos'
import {
  ErrorImagen,
  hayAlmacenamiento,
  subirImagen,
  subirVistaPrevia,
} from '@/lib/estudio/subir'
import { COLORES, FUENTES, POSICIONES } from '@/lib/estudio/preajustes'
import { textos } from '@/lib/textos'
import type { Idioma } from '@/lib/i18n'
import type { Mockup } from '@/lib/estudio/mockups'
import { tieneTrasera } from '@/lib/estudio/mockups'
import Visor from './Visor'
import LienzoMockup from './LienzoMockup'
import e from './Estudio.module.css'

/**
 * Colores de tinta habituales.
 *
 * Casi todo el texto de una prenda es blanco, negro o un tono de marca; el
 * selector del sistema sigue estando para cualquier otro, pero abrirlo para
 * poner negro es un paso de más.
 */
const TINTAS = [
  '#FFFFFF', '#0B0B0B', '#C99A2E', '#E2BD63',
  '#8C2F2F', '#3A5A8C', '#1F3D2E', '#C9C9C9',
]

/** Donde el navegador recuerda el diseño entre visitas. */
const CLAVE_TOKEN = 'nyx-diseno'

/**
 * ¿El color de la prenda es claro?
 *
 * Se usa para elegir el color inicial del texto. Sin esto, escribir sobre una
 * camisa blanca daría letra blanca: el texto existiría pero parecería que no
 * se ha añadido nada.
 *
 * La fórmula es la luminancia percibida, que pondera el verde por encima del
 * rojo y el azul porque el ojo lo ve más brillante.
 */
function esClaro(hex: string): boolean {
  const limpio = hex.replace('#', '')
  if (limpio.length < 6) return true

  const r = parseInt(limpio.slice(0, 2), 16)
  const g = parseInt(limpio.slice(2, 4), 16)
  const b = parseInt(limpio.slice(4, 6), 16)

  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55
}

/** Flechas curvas de deshacer y rehacer. */
function FlechaDeshacer({ invertida = false }: { invertida?: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={invertida ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M3 8h10a6 6 0 0 1 0 12H8" />
      <polyline points="7 4 3 8 7 12" />
    </svg>
  )
}

interface Props {
  modelos: Modelo3D[]
  /**
   * Las fotos de producto sobre las que tambien se puede disenar.
   *
   * Lista aparte y no mezclada con los modelos porque son dos cosas
   * distintas de verdad: una se gira y se le pone color, y la otra no. Se
   * juntan solo para el desplegable, que es donde el cliente si las ve
   * como lo mismo: «el producto que estoy personalizando».
   */
  mockups: Mockup[]
  disenoInicial?: DisenoEstudio
  /** Token del diseño que se está retomando, si venía en la URL. */
  tokenInicial?: string
  /**
   * EL IDIOMA, QUE ANTES NO LLEGABA AQUÍ.
   *
   * Esta pantalla tenía sus cuarenta cadenas escritas a pelo y mezcladas: la
   * web inglesa enseñaba «Deshacer», «Frontal» y «Escribe aquí», y la
   * española enseñaba «Save», «Garment color» y «Loading the model…». Pasaba
   * desapercibido porque es una pantalla que se usa con el ratón y sin leer
   * mucho, hasta que se mira de cerca.
   */
  idioma: Idioma
}

export default function Estudio({
  modelos,
  mockups,
  disenoInicial,
  tokenInicial,
  idioma,
}: Props) {
  const t = textos(idioma)
  const [historial, setHistorial] = useState<Historial<DisenoEstudio>>(() =>
    // ARRANCA EN EL PRIMER MOCKUP SI LO HAY, y no en la prenda 3D.
    //
    // Los modelos 3D son hoy una camisa de prueba; los mockups son fotos de
    // productos que NYX vende de verdad. Abrir en la camisa de prueba
    // teniendo fotos reales cargadas haria pensar que las fotos no estan.
    // El 3D sigue a un clic, en el desplegable de producto.
    iniciar(disenoInicial ?? disenoVacio(modelos[0]?.id ?? null, mockups[0]?.id ?? null))
  )
  const [vista, setVista] = useState<Vista>('frontal')
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [token, setToken] = useState<string | null>(tokenInicial ?? null)
  const [guardando, setGuardando] = useState(false)
  const [guardadoEn, setGuardadoEn] = useState<Date | null>(tokenInicial ? new Date() : null)
  const [diagnostico, setDiagnostico] = useState<DiagnosticoVisor>({})

  const alDiagnosticar = useCallback((d: DiagnosticoVisor) => {
    setDiagnostico((previo) => ({ ...previo, ...d }))
  }, [])

  const router = useRouter()
  const capturarRef = useRef<(() => string | null) | null>(null)
  const entradaLogo = useRef<HTMLInputElement>(null)

  const diseno = historial.presente

  /**
   * Único punto por el que pasa cualquier edición. Si alguna ruta escribiera el
   * estado por su cuenta, deshacer saltaría a un punto que nunca existió.
   */
  const editar = useCallback((siguiente: DisenoEstudio, fusionar = false) => {
    setHistorial((h) => aplicar(h, siguiente, fusionar))
  }, [])

  const logoActivo = diseno.logos.find((l) => l.id === seleccionado) ?? null

  /**
   * El mockup manda sobre el modelo.
   *
   * Si el documento trae un mockupId que existe, se esta disenando sobre la
   * foto y da igual lo que diga modeloId: se conserva para que volver al 3D
   * devuelva la prenda que se estaba mirando antes, no la primera de la lista.
   *
   * Un mockupId que ya no existe -NYX borro esa foto del panel- cae a null y
   * el estudio sigue en 3D, en vez de quedarse con un lienzo en blanco.
   */
  const mockup = useMemo(
    () => (diseno.mockupId ? (mockups.find((m) => m.id === diseno.mockupId) ?? null) : null),
    [mockups, diseno.mockupId]
  )

  const modelo = useMemo(
    () => modelos.find((m) => m.id === diseno.modeloId) ?? modelos[0] ?? null,
    [modelos, diseno.modeloId]
  )

  /**
   * Todo lo que se puede personalizar, en una sola lista.
   *
   * La clave lleva delante de que tipo es porque un modelo y un mockup pueden
   * tener el mismo id -son tablas distintas- y el desplegable devuelve texto:
   * sin el prefijo habria que buscar en las dos listas y confiar en que no
   * coincidan.
   */
  const opciones = useMemo(
    () => [
      ...mockups.map((m) => ({ clave: 'mockup:' + m.id, nombre: m.nombre })),
      ...modelos.map((m) => ({ clave: 'modelo:' + m.id, nombre: m.nombre })),
    ],
    [mockups, modelos]
  )

  const claveActual = mockup ? 'mockup:' + mockup.id : modelo ? 'modelo:' + modelo.id : ''

  const elegirProducto = (clave: string) => {
    const [tipo, id] = [clave.slice(0, clave.indexOf(':')), clave.slice(clave.indexOf(':') + 1)]

    if (tipo === 'mockup') {
      const elegido = mockups.find((m) => m.id === id)
      // Al pasar a una foto sin reverso, la cara vuelve al frente: si no, el
      // cliente se queda mirando un lienzo en el que su logo no esta.
      if (elegido && !tieneTrasera(elegido)) setVista('frontal')
      editar({ ...diseno, mockupId: id })
      return
    }

    editar({ ...diseno, modeloId: id, mockupId: null })
  }

  /** Las pestanas de cara solo sirven si hay dos caras que mirar. */
  const hayDosCaras = !mockup || tieneTrasera(mockup)

  // --- Operaciones sobre el diseño -----------------------------------------

  /** El color es de la prenda entera, no de una cara. */
  const cambiarColor = (color: string) => editar({ ...diseno, color })

  const cambiarLogo = (id: string, patch: Partial<CapaLogo>, fusionar = false) =>
    editar(
      { ...diseno, logos: diseno.logos.map((l) => (l.id === id ? { ...l, ...patch } : l)) },
      fusionar
    )

  const borrarLogo = (id: string) => {
    editar({ ...diseno, logos: diseno.logos.filter((l) => l.id !== id) })
    setSeleccionado(null)
  }

  const textoActivo = (diseno.textos ?? []).find((x) => x.id === seleccionado) ?? null

  const cambiarTexto = (id: string, patch: Partial<CapaTexto>, fusionar = false) =>
    editar(
      {
        ...diseno,
        textos: (diseno.textos ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
      },
      fusionar
    )

  const anadirTexto = () => {
    const nuevo: CapaTexto = {
      id: crypto.randomUUID(),
      texto: t.estudio.textoPorDefecto,
      fuente: 'sans',
      vista,
      x: 50,
      y: 55,
      tamano: 8,
      // Negro o blanco segun el fondo, para que se vea desde el primer momento
      // en vez de aparecer invisible sobre una prenda del mismo color.
      color: esClaro(diseno.color) ? '#0B0B0B' : '#FFFFFF',
      rotacion: 0,
      opacidad: 1,
      z: diseno.logos.length + (diseno.textos ?? []).length,
    }
    editar({ ...diseno, textos: [...(diseno.textos ?? []), nuevo] })
    setSeleccionado(nuevo.id)
  }

  const borrarTexto = (id: string) => {
    editar({ ...diseno, textos: (diseno.textos ?? []).filter((x) => x.id !== id) })
    setSeleccionado(null)
  }

  // --- Arrastrar una capa sobre la prenda -----------------------------------
  //
  // Lo pidió NYX: colocar el logo moviéndolo con el ratón o con el dedo en vez
  // de tocar los botones de posición. El visor sabe dónde se ha tocado la
  // prenda; el diseño y su historial viven aquí, así que la edición es cosa de
  // estas tres funciones.

  /** ¿El próximo movimiento abre un paso nuevo en el historial? */
  const primerMovimiento = useRef(true)

  const agarrarCapa = useCallback(
    (id: string) => {
      primerMovimiento.current = true
      setSeleccionado(id)

      // La pestaña de cara salta a la de la capa agarrada: quien mueve algo de
      // la espalda espera encontrar a la derecha los ajustes de la espalda.
      const capa =
        diseno.logos.find((l) => l.id === id) ??
        (diseno.textos ?? []).find((x) => x.id === id)
      if (capa) setVista(capa.vista)
    },
    [diseno]
  )

  const moverCapa = useCallback((id: string, x: number, y: number) => {
    // El primer movimiento apila un paso y los siguientes lo sustituyen: así
    // deshacer devuelve la capa de un golpe a donde estaba antes del arrastre,
    // en vez de recorrerlo al revés treinta veces.
    const fusionar = !primerMovimiento.current
    primerMovimiento.current = false

    // Se parte del presente del historial y no de `diseno`, que es el de este
    // renderizado: durante un arrastre llegan varios movimientos entre dos
    // renderizados y el segundo escribiría sobre una copia ya vieja.
    setHistorial((h) =>
      aplicar(
        h,
        {
          ...h.presente,
          logos: h.presente.logos.map((l) => (l.id === id ? { ...l, x, y } : l)),
          textos: (h.presente.textos ?? []).map((c) => (c.id === id ? { ...c, x, y } : c)),
        },
        fusionar
      )
    )
  }, [])

  const soltarCapa = useCallback(() => {
    primerMovimiento.current = true
  }, [])

  // --- Subida de imágenes ---------------------------------------------------

  async function conArchivo(
    archivo: File | undefined,
    alSubir: (url: string, nombre: string) => void
  ) {
    if (!archivo) return

    setSubiendo(true)
    setAviso('')

    try {
      const imagen = await subirImagen(archivo)
      alSubir(imagen.url, imagen.nombre)

      if (imagen.temporal) {
        setAviso(
          t.estudio.imagenTemporal
        )
      }
    } catch (error) {
      setAviso(
        error instanceof ErrorImagen ? error.message : t.estudio.errorImagen
      )
    } finally {
      setSubiendo(false)
    }
  }

  const anadirLogo = (url: string, nombre: string) => {
    const nuevo: CapaLogo = {
      id: crypto.randomUUID(),
      url,
      nombre,
      vista,
      x: 50,
      y: 40,
      ancho: 25,
      rotacion: 0,
      opacidad: 1,
      z: diseno.logos.length,
    }
    editar({ ...diseno, logos: [...diseno.logos, nuevo] })
    setSeleccionado(nuevo.id)
  }

  // --- Guardar --------------------------------------------------------------

  /**
   * Si esta pestaña no traía token pero el navegador recuerda uno de una visita
   * anterior, se recarga con ?d= para que el servidor lo traiga. Se hace por la
   * URL y no pidiendo el diseño aquí porque así el enlace queda compartible:
   * el cliente puede mandárselo a un compañero tal cual.
   */
  useEffect(() => {
    if (tokenInicial) return

    try {
      const recordado = window.localStorage.getItem(CLAVE_TOKEN)
      if (recordado) router.replace(`/estudio?d=${encodeURIComponent(recordado)}`)
    } catch {
      // Ventana privada o almacenamiento bloqueado: se empieza en blanco.
    }
  }, [tokenInicial, router])

  const guardar = useCallback(async (): Promise<string | null> => {
    setGuardando(true)
    setAviso('')

    try {
      // La miniatura solo existe si el cliente llegó a abrir la vista 3D. Si no,
      // se guarda el diseño igual: es lo que importa.
      const png = capturarRef.current?.() ?? null
      const vistaPrevia = png ? await subirVistaPrevia(png) : null

      const resultado = await guardarDisenoEstudio({
        documento: diseno,
        token,
        modeloId: diseno.modeloId,
        vistaPrevia,
      })

      if (!resultado.ok || !resultado.token) {
        setAviso(resultado.mensaje ?? t.estudio.errorGuardar)
        return null
      }

      setToken(resultado.token)
      setGuardadoEn(new Date())

      try {
        window.localStorage.setItem(CLAVE_TOKEN, resultado.token)
      } catch {
        // Sin almacenamiento el diseño se guarda igual; solo no se recupera solo.
      }

      // replaceState y no router.replace: cambiar la URL no debe recargar la
      // página ni perder lo que el cliente tiene en pantalla.
      window.history.replaceState(null, '', `/estudio?d=${encodeURIComponent(resultado.token)}`)

      return resultado.token
    } finally {
      setGuardando(false)
    }
  }, [diseno, token, t])

  /** Guarda antes de ir al formulario: sin token, el pedido llegaría sin diseño. */
  const pedirCotizacion = async () => {
    const guardado = await guardar()

    if (!guardado) {
      setAviso(t.estudio.errorGuardarCotizar)
      return
    }

    router.push(`/cotizar?diseno=${encodeURIComponent(guardado)}`)
  }

  // --- Exportar -------------------------------------------------------------

  /** Descarga el compuesto de las cuatro vistas que arma el visor. */
  const exportar = () => {
    const png = capturarRef.current?.()
    if (!png) {
      setAviso(t.estudio.abreEl3D)
      return
    }
    const enlace = document.createElement('a')
    enlace.href = png
    // Un mockup no exporta cuatro vistas sino el producto tal cual, asi
    // que llamarlo «4-vistas» mentiria sobre lo que hay dentro.
    enlace.download = mockup ? 'nyx-mockup.png' : 'nyx-diseno-4-vistas.png'
    enlace.click()
  }

  // --- Interfaz -------------------------------------------------------------

  return (
    <div className={e.estudio}>
      <div className={e.cabecera}>
        <div>
          <span className="antetitulo" style={{ color: 'var(--oro)' }}>
            {t.estudio.antetitulo}
          </span>
          <h1 className={e.titulo}>{t.estudio.titulo}</h1>
          <p className={e.pista}>{mockup ? t.estudio.introMockup : t.estudio.intro}</p>
        </div>

        <div className={e.barra}>
          <button
            type="button"
            className={e.botonIcono}
            onClick={() => setHistorial(deshacer)}
            disabled={!puedeDeshacer(historial)}
            title={t.estudio.deshacer}
            aria-label={t.estudio.deshacer}
          >
            <FlechaDeshacer />
          </button>
          <button
            type="button"
            className={e.botonIcono}
            onClick={() => setHistorial(rehacer)}
            disabled={!puedeRehacer(historial)}
            title={t.estudio.rehacer}
            aria-label={t.estudio.rehacer}
          >
            <FlechaDeshacer invertida />
          </button>
          <button type="button" className={e.botonTenue} onClick={exportar}>
            {mockup ? t.estudio.exportarMockup : t.estudio.exportar}
          </button>
          <button
            type="button"
            className={e.botonTenue}
            onClick={() => void guardar()}
            disabled={guardando || !hayAlmacenamiento()}
          >
            {guardando ? t.estudio.guardando : t.estudio.guardar}
          </button>
          <button
            type="button"
            className={e.boton}
            onClick={() => void pedirCotizacion()}
            disabled={guardando}
          >
            {guardando ? t.estudio.guardando : t.estudio.cotizar}
          </button>
        </div>
      </div>

      {guardadoEn && (
        <p
          style={{
            maxWidth: 1500,
            margin: '0 auto 14px',
            font: '300 11px/1.6 var(--fuente-sans), sans-serif',
            color: 'var(--gris-suave)',
          }}
        >
          {t.estudio.guardadoA}{' '}
          {/* La hora, en el reloj del idioma que se está leyendo: en español
              iba en formato inglés, con el AM/PM pegado y el «at» delante. */}
          {guardadoEn.toLocaleTimeString(idioma === 'es' ? 'es-US' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          . {t.estudio.guardadoNota}
        </p>
      )}

      {/* La guía va aquí arriba y no dentro de la columna del lienzo. Estaba
          dentro, y la columna es la que se queda fija al desplazar: con la
          guía y el diagnóstico dentro, ese bloque medía más que la pantalla
          del móvil, y un elemento fijo más alto que la ventana se desplaza
          igual. La prenda se iba de la vista justo al bajar a los controles,
          que es cuando hace falta verla. */}
      <div className={e.guia}>
        <span className={e.guiaPaso}>
          <span className={e.guiaNumero}>1</span>{' '}
          {mockup ? t.estudio.paso1Mockup : t.estudio.paso1}
        </span>
        <span className={e.guiaPaso}>
          <span className={e.guiaNumero}>2</span> {t.estudio.paso2}
        </span>
        <span className={e.guiaPaso}>
          <span className={e.guiaNumero}>3</span>{' '}
          {mockup ? t.estudio.paso3Mockup : t.estudio.paso3}
        </span>
      </div>

      <div className={e.cuerpo}>
        {/* Solo las pestañas y el lienzo. Todo lo que se añada aquí dentro
            resta altura a lo que queda fijo en el móvil. */}
        <div className={e.columnaLienzo}>
          <div className={e.pestanas}>
            {/* Ya no hay pestañas: el estudio es siempre la vista 3D. El
                lienzo 2D que había aquí enseñaba la prenda estirada en plano,
                y no se entendía de qué parte de la camiseta era cada trozo.
                Todo se coloca desde el panel de la derecha y se comprueba
                girando el modelo, que es como se va a ver de verdad. */}
            <span style={{ flex: 1 }} />

            {/* Se rotulan porque sin la palabra "cara" estos dos botones se
                confunden con elegir un color por delante y otro por detras.
                Lo que cambian es el lado sobre el que se colocan los logos.

                Y desaparecen sobre una foto sin reverso: una taza no tiene
                espalda, y una pestana que lleva a un lienzo donde no se
                puede poner nada se lee como que el estudio esta roto. */}
            {hayDosCaras && (
              <>
                <span
                  style={{
                    font: '400 11px/1 var(--fuente-sans), sans-serif',
                    color: 'var(--gris-suave)',
                    marginRight: 2,
                  }}
                >
                  {t.estudio.lado}
                </span>

                {VISTAS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={e.pestana}
                    data-activa={vista === v}
                    onClick={() => setVista(v)}
                  >
                    {t.estudio.vistas[v]}
                  </button>
                ))}
              </>
            )}
          </div>

          <div className={`${e.lienzo} ${e.lienzoCompacto}`}>
              {/* Sobre una foto no hay nada que girar ni que iluminar, asi
                  que tampoco hace falta cargar three: el mockup se pinta en
                  un canvas normal y el megabyte del visor 3D no entra. */}
              {mockup ? (
                <LienzoMockup
                  mockup={mockup}
                  diseno={diseno}
                  vista={vista}
                  alPoderCapturar={(f) => {
                    capturarRef.current = f
                  }}
                  alAgarrarCapa={agarrarCapa}
                  alMoverCapa={moverCapa}
                  alSoltarCapa={soltarCapa}
                />
              ) : modelo ? (
                <Visor
                  modelo={modelo}
                  diseno={diseno}
                  alPoderCapturar={(f) => {
                    capturarRef.current = f
                  }}
                  alDiagnosticar={alDiagnosticar}
                  alAgarrarCapa={agarrarCapa}
                  alMoverCapa={moverCapa}
                  alSoltarCapa={soltarCapa}
                />
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    placeItems: 'center',
                    padding: 30,
                    textAlign: 'center',
                    font: '300 12.5px/1.8 var(--fuente-sans), sans-serif',
                    color: 'var(--gris-suave)',
                  }}
                >
                  {t.estudio.sinModelo}
                </div>
              )}
          </div>

          {/* Debajo del lienzo y no dentro: dentro le quitaria altura a lo
              unico que conviene tener siempre delante en el movil. */}
          {mockup && (
            <p className={`${e.notaArrastre} ${e.notaLienzo}`}>{t.estudio.notaMockup}</p>
          )}

        </div>

        <div className={e.panel}>
          {aviso && <div className={e.aviso}>{aviso}</div>}

          {/* -------------------------------------------------- Producto */}
          {/* EL SELECTOR SALE AQUI ARRIBA Y YA NO DENTRO DEL COLOR.

              Estaba metido en el bloque "Color de la prenda" y solo aparecia
              si habia mas de un modelo 3D, de modo que con una camiseta y
              cuatro fotos de producto seguia sin salir y no habia manera de
              llegar a las fotos. Ahora cuenta las dos listas juntas, que es
              como lo ve el cliente: cosas que puede personalizar. */}
          {opciones.length > 1 && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.producto}</div>
              <p className={e.notaBloque}>{t.estudio.notaProducto}</p>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.elegirProducto}</span>
                <select
                  className={e.campoTexto}
                  value={claveActual}
                  onChange={(ev) => elegirProducto(ev.target.value)}
                >
                  {opciones.map((o) => (
                    <option key={o.clave} value={o.clave}>
                      {o.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- Prenda */}
          {/* El color solo existe en el 3D. Sobre una foto, el producto ES la
              foto: el color se pintaria DEBAJO del diseno y encima de nada,
              asi que no cambiaria ni un pixel de lo que se ve. Un selector
              que no hace nada es peor que no tenerlo. */}
          {!mockup && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.colorPrenda}</div>
              <p className={e.notaBloque}>{t.estudio.notaColor}</p>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.color}</span>
                <input
                  className={e.color}
                  type="color"
                  value={diseno.color}
                  onChange={(ev) => cambiarColor(ev.target.value)}
                  aria-label={t.estudio.colorPrenda}
                />
                <span className={e.valor}>{diseno.color}</span>
              </div>

              <div className={e.paleta}>
                {COLORES.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    className={e.muestra}
                    style={{ background: c.hex }}
                    data-activa={diseno.color.toUpperCase() === c.hex}
                    onClick={() => cambiarColor(c.hex)}
                    title={t.estudio.colores[c.hex] ?? c.nombre}
                    aria-label={`${t.estudio.color} ${t.estudio.colores[c.hex] ?? c.nombre}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------ Logos */}
          <div className={e.bloque}>
            <div className={e.tituloBloque}>{t.estudio.logos}</div>

            <input
              ref={entradaLogo}
              type="file"
              accept="image/*"
              hidden
              onChange={(ev) => void conArchivo(ev.target.files?.[0], anadirLogo)}
            />
            <button
              type="button"
              className={e.archivo}
              onClick={() => entradaLogo.current?.click()}
              disabled={subiendo}
              style={{ marginBottom: 14 }}
            >
              {subiendo
                ? t.estudio.subiendoImagen
                : diseno.logos.length === 0
                  ? t.estudio.subirLogo
                  : t.estudio.anadirOtroLogo}
            </button>

            {diseno.logos.length === 0 ? (
              <p className={e.vacio}>
                {t.estudio.sinLogos}
              </p>
            ) : (
              <div className={e.listaCapas}>
                {[...diseno.logos]
                  .sort((a, b) => b.z - a.z)
                  .map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      className={e.capa}
                      data-seleccionada={seleccionado === l.id}
                      onClick={() => {
                        setSeleccionado(l.id)
                        setVista(l.vista)
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className={e.miniCapa} src={l.url} alt="" />
                      <span className={e.nombreCapa}>{l.nombre}</span>
                      <span className={e.vistaCapa}>{t.estudio.vistas[l.vista]}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* ------------------------------------------- Logo seleccionado */}
          {/* ------------------------------------------------------- Textos */}
          <div className={e.bloque}>
            <div className={e.tituloBloque}>{t.estudio.texto}</div>

            <button
              type="button"
              className={e.archivo}
              onClick={anadirTexto}
              style={{ marginBottom: (diseno.textos ?? []).length > 0 ? 14 : 0 }}
            >
              {(diseno.textos ?? []).length === 0 ? t.estudio.anadirTexto : t.estudio.anadirOtroTexto}
            </button>

            {(diseno.textos ?? []).length > 0 && (
              <div className={e.listaCapas}>
                {[...(diseno.textos ?? [])]
                  .sort((a, b) => b.z - a.z)
                  .map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      className={e.capa}
                      data-seleccionada={seleccionado === x.id}
                      onClick={() => {
                        setSeleccionado(x.id)
                        setVista(x.vista)
                      }}
                    >
                      <span className={e.nombreCapa}>{x.texto.split('\n')[0]}</span>
                      <span className={e.vistaCapa}>{t.estudio.vistas[x.vista]}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* --------------------------------------------- Texto seleccionado */}
          {textoActivo && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.editarTexto}</div>

              <textarea
                className={e.campoTexto}
                value={textoActivo.texto}
                maxLength={200}
                rows={2}
                onChange={(ev) => cambiarTexto(textoActivo.id, { texto: ev.target.value }, true)}
                style={{ width: '100%', marginBottom: 14, resize: 'vertical' }}
                placeholder={t.estudio.escribeAqui}
              />
              <p
                style={{
                  margin: '-8px 0 14px',
                  font: '300 10.5px/1.6 var(--fuente-sans), sans-serif',
                  color: 'var(--gris-suave)',
                }}
              >
                {t.estudio.saltoDeLinea}
              </p>

              {/* Cada botón se muestra con SU tipografía: es la única forma de
                  elegir una sin tener que probarlas todas.

                  Y el nombre sale del diccionario, como los sitios de
                  colocación: vive en lib/estudio en español, así que la web
                  inglesa ofrecía «Manuscrita», «Condensada» e «Impacto». */}
              <span className={e.etiqueta}>{t.estudio.tipografia}</span>
              <div className={e.fuentes}>
                {FUENTES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={e.fuente}
                    data-activa={textoActivo.fuente === f.id}
                    onClick={() => cambiarTexto(textoActivo.id, { fuente: f.id })}
                    title={t.estudio.fuentes[f.id] ?? f.nombre}
                  >
                    <span
                      className={e.fuenteMuestra}
                      style={{ fontFamily: `var(${f.variable})`, fontWeight: f.peso }}
                    >
                      {f.muestra}
                    </span>
                    <span className={e.fuenteNombre}>
                      {t.estudio.fuentes[f.id] ?? f.nombre}
                    </span>
                  </button>
                ))}
              </div>

              {/* El arrastre va primero porque es la forma principal de
                  colocar desde que NYX lo pidió; los preajustes quedan como
                  atajo. Decirlo aquí y no solo en la guía de arriba es lo que
                  hace que se descubra: esta es la pantalla que se mira cuando
                  uno ya tiene el texto delante y quiere moverlo. */}
              <p className={e.notaArrastre}>{t.estudio.arrastrarCapa}</p>

              {/* Los mismos sitios que para los logos. Faltaban aquí, así que
                  colocar un texto en el pecho izquierdo obligaba a afinarlo a
                  mano mientras que con un logo era un clic. */}
              <span className={e.etiqueta}>{t.estudio.colocarEn}</span>
              <div className={e.posiciones}>
                {POSICIONES.filter((p) => !p.vista || p.vista === textoActivo.vista).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={e.posicion}
                    onClick={() => cambiarTexto(textoActivo.id, { x: p.x, y: p.y })}
                  >
                    {/* El nombre del preajuste vive en lib/estudio en español; el
                        que se ensena sale del diccionario, que lo tiene en los dos
                        idiomas. Si alguna vez se anade uno nuevo y se olvida el
                        diccionario, se ensena el de la lista y no un hueco. */}
                    {t.estudio.posiciones[p.id] ?? p.nombre}
                  </button>
                ))}
              </div>

              <p
                style={{
                  margin: '0 0 16px',
                  font: '300 10.5px/1.6 var(--fuente-sans), sans-serif',
                  color: 'var(--gris-suave)',
                }}
              >
                {t.estudio.giraParaVer}
              </p>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.color}</span>
                <input
                  className={e.color}
                  type="color"
                  value={textoActivo.color}
                  onChange={(ev) =>
                    cambiarTexto(textoActivo.id, { color: ev.target.value }, true)
                  }
                  aria-label={t.estudio.colorTexto}
                />
                <span className={e.valor}>{textoActivo.color}</span>
              </div>

              <div className={e.paleta} style={{ marginBottom: 14 }}>
                {TINTAS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={e.muestraTexto}
                    style={{ background: c }}
                    data-activa={textoActivo.color.toUpperCase() === c}
                    onClick={() => cambiarTexto(textoActivo.id, { color: c })}
                    aria-label={`${t.estudio.colorTexto} ${c}`}
                  />
                ))}
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.tamano}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={2}
                  max={30}
                  step={0.5}
                  value={textoActivo.tamano}
                  onChange={(ev) =>
                    cambiarTexto(textoActivo.id, { tamano: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{textoActivo.tamano.toFixed(0)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.rotacion}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={-180}
                  max={180}
                  value={textoActivo.rotacion}
                  onChange={(ev) =>
                    cambiarTexto(textoActivo.id, { rotacion: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{Math.round(textoActivo.rotacion)}°</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.horizontal}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={textoActivo.x}
                  onChange={(ev) =>
                    cambiarTexto(textoActivo.id, { x: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{textoActivo.x.toFixed(0)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.vertical}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={textoActivo.y}
                  onChange={(ev) =>
                    cambiarTexto(textoActivo.id, { y: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{textoActivo.y.toFixed(0)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.lado}</span>
                <select
                  className={e.campoTexto}
                  value={textoActivo.vista}
                  onChange={(ev) => {
                    const v = ev.target.value as Vista
                    cambiarTexto(textoActivo.id, { vista: v })
                    setVista(v)
                  }}
                >
                  {VISTAS.map((v) => (
                    <option key={v} value={v}>
                      {t.estudio.vistas[v]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className={e.botonBorrar}
                onClick={() => borrarTexto(textoActivo.id)}
              >
                {t.estudio.eliminarTexto}
              </button>
            </div>
          )}

          {logoActivo && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>
                {t.estudio.ajustar} «{logoActivo.nombre}»
              </div>

              <p className={e.notaArrastre}>{t.estudio.arrastrarCapa}</p>

              {/* Colocación rápida: casi todo el mundo quiere el logo en uno de
                  estos sitios, y llevarlo a ojo hasta el pecho izquierdo cuesta
                  más que pulsar un botón. Se mantienen junto al arrastre, no en
                  su lugar: un botón repite la misma colocación en diez prendas
                  y la mano no. */}
              <span className={e.etiqueta}>{t.estudio.colocarEn}</span>
              <div className={e.posiciones}>
                {POSICIONES.filter((p) => !p.vista || p.vista === logoActivo.vista).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={e.posicion}
                    onClick={() => cambiarLogo(logoActivo.id, { x: p.x, y: p.y, ancho: p.ancho })}
                  >
                    {/* El nombre del preajuste vive en lib/estudio en español; el
                        que se ensena sale del diccionario, que lo tiene en los dos
                        idiomas. Si alguna vez se anade uno nuevo y se olvida el
                        diccionario, se ensena el de la lista y no un hueco. */}
                    {t.estudio.posiciones[p.id] ?? p.nombre}
                  </button>
                ))}
              </div>

              <p
                style={{
                  margin: '0 0 16px',
                  font: '300 10.5px/1.6 var(--fuente-sans), sans-serif',
                  color: 'var(--gris-suave)',
                }}
              >
                {t.estudio.ajusteFino}
              </p>

              {/* Posición numérica.
                  Arrastrar sirve para colocar a ojo; esto, para repetir la
                  misma colocación en varias prendas o para afinar dos puntos
                  que a mano no se cogen. */}
              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.horizontal}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={logoActivo.x}
                  onChange={(ev) =>
                    cambiarLogo(logoActivo.id, { x: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{logoActivo.x.toFixed(0)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.vertical}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={logoActivo.y}
                  onChange={(ev) =>
                    cambiarLogo(logoActivo.id, { y: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{logoActivo.y.toFixed(0)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.tamano}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={2}
                  max={100}
                  value={logoActivo.ancho}
                  onChange={(ev) =>
                    cambiarLogo(logoActivo.id, { ancho: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{Math.round(logoActivo.ancho)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.rotacion}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={-180}
                  max={180}
                  value={logoActivo.rotacion}
                  onChange={(ev) =>
                    cambiarLogo(logoActivo.id, { rotacion: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{Math.round(logoActivo.rotacion)}°</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.opacidad}</span>
                <input
                  className={e.deslizador}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={logoActivo.opacidad}
                  onChange={(ev) =>
                    cambiarLogo(logoActivo.id, { opacidad: Number(ev.target.value) }, true)
                  }
                />
                <span className={e.valor}>{Math.round(logoActivo.opacidad * 100)}%</span>
              </div>

              <div className={e.fila}>
                <span className={e.etiqueta}>{t.estudio.lado}</span>
                <select
                  className={e.campoTexto}
                  value={logoActivo.vista}
                  onChange={(ev) => {
                    const v = ev.target.value as Vista
                    cambiarLogo(logoActivo.id, { vista: v })
                    setVista(v)
                  }}
                >
                  {VISTAS.map((v) => (
                    <option key={v} value={v}>
                      {t.estudio.vistas[v]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className={e.botonBorrar}
                onClick={() => borrarLogo(logoActivo.id)}
              >
                {t.estudio.quitarLogo}
              </button>
            </div>
          )}

          {!hayAlmacenamiento() && (
            <div className={e.bloque}>
              <p className={e.vacio}>
                {t.estudio.sinAlmacenamiento}
              </p>
            </div>
          )}
          {/* Diagnóstico del visor.
              Va en pantalla y no en la consola del navegador a propósito:
              "no se ve nada en el 3D" puede ser que el .glb no cargue, que no
              se reconozcan las mallas, que no se sustituyan los materiales o
              que las UVs se disparen — y cada causa se arregla en un sitio
              distinto. Pedirle a alguien que abra las herramientas de
              desarrollo para averiguarlo no funciona.

              Sobre un mockup no sale: habla de mallas, de UVs y de un
              atlas que ahi no existen, y lo que enseñaria son los datos
              del ultimo modelo 3D que se miro. Un diagnostico que no es
              de lo que tienes delante desorienta mas que ayuda. */}
          {!mockup && (
            <div className={e.diagnostico}>
              {diagnostico.error ? (
                <span className={e.diagnosticoMal}>
                  {t.estudio.diagNoCarga} {diagnostico.error}
                </span>
              ) : diagnostico.mallas === undefined ? (
                <span>{t.estudio.cargandoModelo}</span>
              ) : (
                <>
                  <span className={diagnostico.mallas > 0 ? e.diagnosticoBien : e.diagnosticoMal}>
                    {diagnostico.mallas} {t.estudio.diagMallas}
                  </span>
                  <span
                    className={
                      diagnostico.pintadas && diagnostico.pintadas > 0
                        ? e.diagnosticoBien
                        : e.diagnosticoMal
                    }
                  >
                    {diagnostico.pintadas ?? 0} {t.estudio.diagPintadas}
                  </span>
                  {diagnostico.rangoUV && (
                    <span
                      className={
                        diagnostico.rangoUV.min >= -0.01 && diagnostico.rangoUV.max <= 1.01
                          ? e.diagnosticoBien
                          : e.diagnosticoMal
                      }
                    >
                      UV {diagnostico.rangoUV.min.toFixed(2)}–
                      {diagnostico.rangoUV.max.toFixed(2)}
                    </span>
                  )}
                  {diagnostico.mapeo && (
                    <span className={diagnostico.mapeo === 'original' ? e.diagnosticoMal : undefined}>
                      {t.estudio.diagMapeo} {diagnostico.mapeo}
                      {diagnostico.mapeo === 'original' && ` ${t.estudio.diagMapeoMal}`}
                    </span>
                  )}
                  {diagnostico.atlas && <span>{diagnostico.atlas}</span>}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
