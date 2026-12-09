'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { CapaAgarrable } from '@/lib/estudio/arrastre'
import {
  capasAgarrablesEnZona,
  cargarImagen,
  componerSobreFoto,
  disenoListo,
  pintarFondoEstudio,
} from '@/lib/estudio/compositor'
import {
  caraDe,
  encajar,
  type Mockup,
  type ZonaImpresion,
} from '@/lib/estudio/mockups'
import {
  cajaEnPixeles,
  capaBajoElPuntoPx,
  estirarRecuadro,
  factorAlEscalar,
  anguloAlRotar,
  imantarAngulo,
  tiradorBajoElPunto,
  tiradoresDe,
  type Caja,
  type LadoRecuadro,
  type Rect,
  type Tirador,
} from '@/lib/estudio/seleccion'
import type { DisenoEstudio, Vista } from '@/lib/estudio/tipos'
import e from './Estudio.module.css'

/**
 * El lienzo del estudio: el producto y el diseño encima.
 *
 * Es el hermano plano del visor 3D y comparte con él todo lo que importa —el
 * documento de capas, el compositor y las cuentas del arrastre—, así que un
 * diseño hecho aquí se abre allí y al revés.
 *
 * Le da igual de dónde salga el producto. Un dibujo del catálogo, una foto que
 * ha subido NYX desde el panel y una foto que ha traído el cliente llegan aquí
 * convertidos en el mismo `Mockup`. Esa es la razón de que no haya tres
 * lienzos: tres se habrían separado a la primera mejora de uno.
 *
 * UN SOLO SISTEMA DE COORDENADAS AL DIBUJAR
 *
 * Todo —la foto, el diseño, la caja de selección y los tiradores— se dibuja en
 * PÍXELES DE CSS, los mismos en los que llega el ratón, y la nitidez de las
 * pantallas de retina se consigue escalando el contexto una vez al principio.
 * La versión anterior dibujaba en píxeles del canvas y medía el ratón en
 * píxeles de CSS, y cada cuenta nueva empezaba por acordarse de dividir entre
 * la densidad; la que se olvidó dejó el logo a mitad de camino del dedo.
 */

/** Lo que se recuerda mientras el dedo está abajo. */
type Gesto =
  | { tipo: 'mover'; id: string; dx: number; dy: number; puntero: number }
  | { tipo: 'escalar'; id: string; caja: Caja; puntero: number }
  | { tipo: 'rotar'; id: string; caja: Caja; puntero: number }
  | { tipo: 'desplazar'; desdeX: number; desdeY: number; panX: number; panY: number; puntero: number }
  | { tipo: 'area'; lado: LadoRecuadro; puntero: number }
  | { tipo: 'areaMover'; dx: number; dy: number; puntero: number }

interface Props {
  mockup: Mockup
  diseno: DisenoEstudio
  vista: Vista
  /** La capa con la caja de selección, si hay alguna. */
  seleccionado: string | null
  /** 1 es «la foto entera cabe». */
  zoom: number
  /**
   * Cuando el cliente está marcando dónde se imprime en SU foto.
   *
   * Solo pasa con un mockup propio: en los del catálogo y en los que sube NYX
   * el recuadro ya viene puesto, y dejar moverlo sería dejar estropearlo.
   */
  ajustandoArea: boolean
  alPoderCapturar?: (capturar: () => string | null) => void
  alAgarrarCapa?: (id: string) => void
  alMoverCapa?: (id: string, x: number, y: number) => void
  /** `factor` va respecto al tamaño que tenía al empezar el arrastre. */
  alEscalarCapa?: (id: string, factor: number) => void
  alRotarCapa?: (id: string, grados: number) => void
  alSoltarCapa?: () => void
  alDeseleccionar?: () => void
  alCambiarArea?: (zona: ZonaImpresion) => void
  /** Avisa de si hay algo saliéndose del área imprimible. */
  alDesbordar?: (desborda: boolean) => void
}

export default function LienzoProducto({
  mockup,
  diseno,
  vista,
  seleccionado,
  zoom,
  ajustandoArea,
  alPoderCapturar,
  alAgarrarCapa,
  alMoverCapa,
  alEscalarCapa,
  alRotarCapa,
  alSoltarCapa,
  alDeseleccionar,
  alCambiarArea,
  alDesbordar,
}: Props) {
  const lienzoRef = useRef<HTMLCanvasElement>(null)
  const gestoRef = useRef<Gesto | null>(null)
  const desbordaRef = useRef(false)
  const panRef = useRef({ x: 0, y: 0 })

  /**
   * El canvas intermedio donde se compone el diseño antes de posarlo sobre la
   * foto. Uno solo para toda la vida del componente: crear uno por cuadro deja
   * al recolector de basura trabajando durante todo el arrastre.
   */
  const intermedioRef = useRef<HTMLCanvasElement | null>(null)

  function intermedio(): HTMLCanvasElement {
    if (!intermedioRef.current) intermedioRef.current = document.createElement('canvas')
    return intermedioRef.current
  }

  const cara = caraDe(mockup, vista)

  // Al cambiar de producto el desplazamiento vuelve a cero: si no, se abre una
  // taza mirando al borde de la foto porque la camiseta se había movido.
  useEffect(() => {
    panRef.current = { x: 0, y: 0 }
  }, [mockup.id])

  // --- Dónde cae cada cosa --------------------------------------------------

  /**
   * El encaje de la foto dentro del lienzo, en píxeles de CSS.
   *
   * Es el equivalente de `object-fit: contain` con el zoom aplicado, y se
   * calcula a mano porque hace falta el número: el mismo encaje sirve para
   * pintar y para saber dónde ha caído el dedo. Si lo hiciera el CSS, el
   * dibujo y el arrastre dejarían de coincidir en cuanto cambiara la forma
   * del lienzo.
   */
  const encajeDe = useCallback(
    (caja: { width: number; height: number }, foto: HTMLImageElement): Rect => {
      const base = encajar(foto.naturalWidth, foto.naturalHeight, caja.width, caja.height)
      const ancho = base.ancho * zoom
      const alto = base.alto * zoom

      // El desplazamiento se acota para que nunca se pueda sacar la foto
      // entera de la vista y quedarse mirando un lienzo vacío sin saber qué
      // ha pasado. Con la foto más pequeña que el lienzo no hay nada que
      // desplazar y se centra.
      const margenX = Math.max(0, (ancho - caja.width) / 2)
      const margenY = Math.max(0, (alto - caja.height) / 2)
      const panX = Math.min(margenX, Math.max(-margenX, panRef.current.x))
      const panY = Math.min(margenY, Math.max(-margenY, panRef.current.y))
      panRef.current = { x: panX, y: panY }

      return {
        x: (caja.width - ancho) / 2 + panX,
        y: (caja.height - alto) / 2 + panY,
        ancho,
        alto,
      }
    },
    [zoom]
  )

  /** El recuadro imprimible dentro del encaje, en píxeles de CSS. */
  const areaDe = useCallback(
    (encaje: Rect, zona: ZonaImpresion): Rect => ({
      x: encaje.x + (zona.x / 100) * encaje.ancho,
      y: encaje.y + (zona.y / 100) * encaje.alto,
      ancho: (zona.ancho / 100) * encaje.ancho,
      alto: (zona.alto / 100) * encaje.alto,
    }),
    []
  )

  /** Lo que hace falta para decidir qué hay debajo del puntero. */
  const medir = useCallback((): { encaje: Rect; area: Rect; capas: CapaAgarrable[] } | null => {
    const lienzo = lienzoRef.current
    if (!lienzo) return null

    const foto = fotoLista(cara.imagenUrl)
    if (!foto) return null

    const caja = lienzo.getBoundingClientRect()
    if (caja.width < 1 || caja.height < 1) return null

    const encaje = encajeDe(caja, foto)
    const area = areaDe(encaje, cara.zona)

    return { encaje, area, capas: capasAgarrablesEnZona(diseno, area.ancho, area.alto) }
  }, [cara, diseno, encajeDe, areaDe])

  const puntero = (ev: { clientX: number; clientY: number }) => {
    const caja = lienzoRef.current?.getBoundingClientRect()
    if (!caja) return { x: 0, y: 0 }
    return { x: ev.clientX - caja.left, y: ev.clientY - caja.top }
  }

  // --- Dibujo ---------------------------------------------------------------

  const pintar = useCallback((): void => {
    const lienzo = lienzoRef.current
    if (!lienzo) return

    const ctx = lienzo.getContext('2d')
    if (!ctx) return

    const caja = lienzo.getBoundingClientRect()
    if (caja.width < 1 || caja.height < 1) return

    // En una pantalla de retina, un canvas a 1x se ve borroso. Se dibuja al
    // doble y se deja que el CSS lo encoja. Se topa en 2 porque a 3x la foto
    // de un producto no gana nada y sí cuesta cuatro veces más por cuadro.
    const densidad = Math.min(window.devicePixelRatio || 1, 2)
    const anchoPx = Math.round(caja.width * densidad)
    const altoPx = Math.round(caja.height * densidad)

    if (lienzo.width !== anchoPx || lienzo.height !== altoPx) {
      lienzo.width = anchoPx
      lienzo.height = altoPx
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, anchoPx, altoPx)
    // A partir de aquí, todo en píxeles de CSS.
    ctx.setTransform(densidad, 0, 0, densidad, 0, 0)

    const foto = fotoLista(cara.imagenUrl)
    if (!foto) return

    const encaje = encajeDe(caja, foto)
    ctx.drawImage(foto, encaje.x, encaje.y, encaje.ancho, encaje.alto)

    const area = areaDe(encaje, cara.zona)

    // El diseño se compone a la resolución REAL del canvas y se posa
    // encogido: compuesto en píxeles de CSS, un logo se vería suave en un
    // móvil, que es justo donde más se mira.
    //
    // Se compone sobre la foto ENTERA, no sobre el recuadro: así un logo
    // colocado más abajo del pecho se sigue viendo. Las capas se miden contra
    // el recuadro, que es lo que dice el documento.
    componerSobreFoto(
      intermedio(),
      diseno,
      vista,
      {
        x: (area.x - encaje.x) * densidad,
        y: (area.y - encaje.y) * densidad,
        ancho: area.ancho * densidad,
        alto: area.alto * densidad,
      },
      { ancho: encaje.ancho * densidad, alto: encaje.alto * densidad }
    )
    ctx.drawImage(intermedio(), encaje.x, encaje.y, encaje.ancho, encaje.alto)

    if (ajustandoArea) {
      pintarAreaEditable(ctx, area)
      return
    }

    pintarGuia(ctx, area)

    const capas = capasAgarrablesEnZona(diseno, area.ancho, area.alto)
    const activa = capas.find((c) => c.id === seleccionado && c.vista === vista)
    if (activa) pintarSeleccion(ctx, cajaEnPixeles(activa, area))

    // ¿SE SALE ALGO DEL RECUADRO?
    //
    // Ya no se corta nada: el diseño se compone sobre la foto entera y lo que
    // queda fuera del recuadro se ve igual. Pero el recuadro sigue marcando
    // la zona que NYX imprime de forma estándar, así que se avisa —como
    // consejo, no como error— de que esa colocación hay que confirmarla al
    // cotizar. Se calcula aquí porque aquí están los píxeles; el estudio solo
    // recibe un sí o un no.
    //
    // Se compara con lo último avisado antes de llamar: esto corre dentro del
    // bucle de repintado, y avisar en cada cuadro sería renderizar el estudio
    // entero sesenta veces por segundo.
    const desborda = capas.some((c) => {
      if (c.vista !== vista) return false
      const caja = cajaEnPixeles(c, area)
      // Con la capa girada, lo que ocupa de verdad es su caja envolvente: una
      // capa estrecha a 45° sobresale aunque su ancho quepa de sobra.
      const rad = (Math.abs(caja.rotacion) * Math.PI) / 180
      const ancho = Math.abs(caja.ancho * Math.cos(rad)) + Math.abs(caja.alto * Math.sin(rad))
      const alto = Math.abs(caja.ancho * Math.sin(rad)) + Math.abs(caja.alto * Math.cos(rad))

      return (
        caja.cx - ancho / 2 < area.x - 0.5 ||
        caja.cy - alto / 2 < area.y - 0.5 ||
        caja.cx + ancho / 2 > area.x + area.ancho + 0.5 ||
        caja.cy + alto / 2 > area.y + area.alto + 0.5
      )
    })

    if (desborda !== desbordaRef.current) {
      desbordaRef.current = desborda
      alDesbordar?.(desborda)
    }
  }, [cara, diseno, vista, seleccionado, ajustandoArea, encajeDe, areaDe, alDesbordar])

  /**
   * Repinta hasta que todo esté cargado, y entonces para.
   *
   * No es un bucle de animación permanente: aquí no se mueve nada solo. Pero
   * las imágenes y las fuentes llegan cuando llegan, y el compositor dibuja de
   * forma síncrona saltándose lo que aún no tiene. Sin este bucle, un logo
   * recién subido aparecería solo al tocar cualquier otra cosa.
   */
  useEffect(() => {
    let vivo = true
    let id = 0

    const cuadro = () => {
      if (!vivo) return

      pintar()

      const listo = disenoListo(diseno) && fotoLista(cara.imagenUrl) !== null
      if (!listo) id = requestAnimationFrame(cuadro)
    }

    cuadro()

    return () => {
      vivo = false
      cancelAnimationFrame(id)
    }
  }, [pintar, diseno, cara])

  // Al cambiar de tamaño la ventana —o al abrirse un panel lateral— el lienzo
  // cambia de forma y la foto tiene que volver a encajarse.
  useEffect(() => {
    const lienzo = lienzoRef.current
    if (!lienzo || typeof ResizeObserver === 'undefined') return

    const observador = new ResizeObserver(() => pintar())
    observador.observe(lienzo)

    return () => observador.disconnect()
  }, [pintar])

  // --- Exportar -------------------------------------------------------------

  /**
   * El PNG de lo diseñado, a la resolución de la foto original.
   *
   * No se captura lo que hay en pantalla: en un móvil eso serían 350 píxeles
   * de ancho, y esta imagen acaba en WhatsApp y en la bandeja de pedidos. Se
   * vuelve a componer todo contra la foto a tamaño completo, sin zoom y sin
   * el recuadro de guía: el recuadro es una ayuda para colocar, no parte del
   * diseño, y mandarle al cliente su taza con un rectángulo de puntos encima
   * sería mandarle un error.
   */
  const capturar = useCallback((): string | null => {
    const caras: Vista[] = mockup.trasera ? ['frontal', 'trasera'] : ['frontal']

    const imagenes = caras.map((v) => fotoLista(caraDe(mockup, v).imagenUrl))
    if (imagenes.some((img) => img === null)) return null

    const alto = Math.max(...imagenes.map((img) => img!.naturalHeight))
    const anchoTotal = imagenes.reduce((suma, img) => suma + img!.naturalWidth, 0)

    const lienzo = document.createElement('canvas')
    lienzo.width = anchoTotal
    lienzo.height = alto

    const ctx = lienzo.getContext('2d')
    if (!ctx) return null

    // El gris del estudio, y no transparente: un PNG transparente se ve negro
    // en WhatsApp, que es por donde NYX manda las pruebas. Es el mismo gris
    // que el cliente tenía en pantalla, porque los productos del catálogo
    // viajan recortados y sin fondo propio.
    pintarFondoEstudio(ctx, anchoTotal, alto)

    let x = 0
    caras.forEach((v, i) => {
      const img = imagenes[i]!
      const caraV = caraDe(mockup, v)

      ctx.drawImage(img, x, 0)

      const encaje: Rect = { x, y: 0, ancho: img.naturalWidth, alto: img.naturalHeight }
      const area = areaDe(encaje, caraV.zona)

      componerSobreFoto(
        intermedio(),
        diseno,
        v,
        { x: area.x - encaje.x, y: area.y - encaje.y, ancho: area.ancho, alto: area.alto },
        { ancho: encaje.ancho, alto: encaje.alto }
      )
      ctx.drawImage(intermedio(), encaje.x, encaje.y)

      x += img.naturalWidth
    })

    try {
      return lienzo.toDataURL('image/png')
    } catch (error) {
      // Pasa si la foto viene de un host sin CORS: el canvas queda inservible.
      console.error('[nyx] no se pudo exportar el producto', error)
      return null
    }
  }, [mockup, diseno, areaDe])

  useEffect(() => {
    alPoderCapturar?.(capturar)
  }, [alPoderCapturar, capturar])

  // --- Gestos ---------------------------------------------------------------

  const alBajar = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const medida = medir()
    if (!medida) return

    const p = puntero(ev)
    const { area, capas } = medida

    const agarrar = (gesto: Gesto) => {
      ev.preventDefault()
      lienzoRef.current?.setPointerCapture(ev.pointerId)
      gestoRef.current = gesto
    }

    // 1. Marcando el área de la foto propia: solo responde el recuadro.
    if (ajustandoArea) {
      const lado = ladoBajoElPunto(area, p.x, p.y)
      if (lado) return agarrar({ tipo: 'area', lado, puntero: ev.pointerId })

      if (dentroDelRect(area, p.x, p.y)) {
        return agarrar({
          tipo: 'areaMover',
          dx: area.x - p.x,
          dy: area.y - p.y,
          puntero: ev.pointerId,
        })
      }
      return
    }

    // 2. Los tiradores de la capa seleccionada, ANTES que las capas: están
    //    encima de ella, y si ganara la capa no habría forma de escalar un
    //    logo que ocupa todo el recuadro.
    const activa = capas.find((c) => c.id === seleccionado && c.vista === vista)
    if (activa) {
      const caja = cajaEnPixeles(activa, area)
      const tirador = tiradorBajoElPunto(tiradoresDe(caja), p.x, p.y)

      if (tirador) {
        return agarrar({
          tipo: tirador.tipo === 'rotar' ? 'rotar' : 'escalar',
          id: activa.id,
          caja,
          puntero: ev.pointerId,
        })
      }
    }

    // 3. Una capa.
    const capa = capaBajoElPuntoPx(capas, area, p.x, p.y, vista)
    if (capa) {
      const caja = cajaEnPixeles(capa, area)
      alAgarrarCapa?.(capa.id)
      return agarrar({
        // Se guarda la distancia del centro al punto que se agarró para que
        // la capa no salte a centrarse en el dedo en cuanto se la toca.
        tipo: 'mover',
        id: capa.id,
        dx: caja.cx - p.x,
        dy: caja.cy - p.y,
        puntero: ev.pointerId,
      })
    }

    // 4. La tela. Si la foto está ampliada, se desplaza; si no, se
    //    deselecciona, que es lo que espera quien hace clic fuera.
    if (zoom > 1) {
      return agarrar({
        tipo: 'desplazar',
        desdeX: p.x,
        desdeY: p.y,
        panX: panRef.current.x,
        panY: panRef.current.y,
        puntero: ev.pointerId,
      })
    }

    alDeseleccionar?.()
  }

  const alMover = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const medida = medir()
    if (!medida) return

    const p = puntero(ev)
    const gesto = gestoRef.current

    // Sin gesto en curso, el puntero solo sirve para anunciar qué se puede
    // hacer aquí. Se escribe en el estilo y no en el estado de React: cambiar
    // de estado en cada movimiento del ratón repinta el estudio entero.
    if (!gesto) {
      const lienzo = lienzoRef.current
      if (lienzo) lienzo.style.cursor = cursorEn(medida, p, seleccionado, vista, ajustandoArea, zoom)
      return
    }

    if (gesto.puntero !== ev.pointerId) return

    const { encaje, area } = medida

    if (gesto.tipo === 'desplazar') {
      panRef.current = {
        x: gesto.panX + (p.x - gesto.desdeX),
        y: gesto.panY + (p.y - gesto.desdeY),
      }
      pintar()
      return
    }

    if (gesto.tipo === 'area' || gesto.tipo === 'areaMover') {
      if (!alCambiarArea || encaje.ancho <= 0 || encaje.alto <= 0) return

      const enFoto = (x: number, y: number) => ({
        x: ((x - encaje.x) / encaje.ancho) * 100,
        y: ((y - encaje.y) / encaje.alto) * 100,
      })

      const zona = cara.zona

      if (gesto.tipo === 'area') {
        const punto = enFoto(p.x, p.y)
        alCambiarArea(estirarRecuadro(zona, gesto.lado, punto.x, punto.y))
      } else {
        const esquina = enFoto(p.x + gesto.dx, p.y + gesto.dy)
        alCambiarArea({
          ...zona,
          x: Math.min(Math.max(esquina.x, 0), 100 - zona.ancho),
          y: Math.min(Math.max(esquina.y, 0), 100 - zona.alto),
        })
      }
      return
    }

    if (gesto.tipo === 'mover') {
      if (area.ancho <= 0 || area.alto <= 0) return

      // EL TOPE ES LA FOTO, NO EL RECUADRO.
      //
      // Antes el centro de la capa se acotaba al recuadro imprimible, y por
      // eso un logo no bajaba del pecho aunque se tirara de él: se paraba
      // solo contra un borde que ni siquiera se ve del todo. El recuadro es
      // una guía de dónde se imprime, no una pared. Lo que sí es una pared es
      // la foto: fuera de ella no hay producto sobre el que poner nada.
      //
      // La cuenta sigue devolviéndose en % del recuadro porque es lo que
      // guarda el documento; fuera del recuadro, ese % se sale de 0–100, que
      // es justo lo que ahora se permite.
      const cx = acotar(p.x + gesto.dx, encaje.x, encaje.x + encaje.ancho)
      const cy = acotar(p.y + gesto.dy, encaje.y, encaje.y + encaje.alto)

      alMoverCapa?.(
        gesto.id,
        ((cx - area.x) / area.ancho) * 100,
        ((cy - area.y) / area.alto) * 100
      )
      return
    }

    if (gesto.tipo === 'escalar') {
      alEscalarCapa?.(gesto.id, factorAlEscalar(gesto.caja, p.x, p.y))
      return
    }

    if (gesto.tipo === 'rotar') {
      alRotarCapa?.(gesto.id, imantarAngulo(anguloAlRotar(gesto.caja, p.x, p.y)))
    }
  }

  const alSubir = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const gesto = gestoRef.current
    if (!gesto || gesto.puntero !== ev.pointerId) return

    gestoRef.current = null
    lienzoRef.current?.releasePointerCapture?.(ev.pointerId)
    alSoltarCapa?.()
  }

  return (
    <canvas
      ref={lienzoRef}
      className={e.lienzoProducto}
      onPointerDown={alBajar}
      onPointerMove={alMover}
      onPointerUp={alSubir}
      onPointerCancel={alSubir}
    />
  )
}

// ---------------------------------------------------------------------------
// Apoyos
// ---------------------------------------------------------------------------

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

/**
 * La foto, si ya está; si no, la pide y devuelve null.
 *
 * Misma receta que el compositor con los logos, y por el mismo motivo: el
 * dibujo es síncrono y no puede esperar una promesa. El bucle de arriba vuelve
 * a intentarlo al cuadro siguiente.
 */
function fotoLista(url: string): HTMLImageElement | null {
  const img = imagenesResueltas.get(url)
  if (img) return img

  void cargarImagen(url)
    .then((cargada) => imagenesResueltas.set(url, cargada))
    .catch(() => undefined)

  return null
}

const imagenesResueltas = new Map<string, HTMLImageElement>()

const ORO = '#c29a45'

/**
 * El recuadro imprimible, marcado muy flojo.
 *
 * Es una guía y nada más: el logo se puede llevar donde se quiera de la foto
 * y ya no se para contra este borde. Sigue pintándose porque un lienzo con
 * una taza y nada más no dice en qué parte se imprime de serie, y el cliente
 * colocaría a ciegas.
 */
function pintarGuia(ctx: CanvasRenderingContext2D, area: Rect): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(194, 154, 69, 0.55)'
  ctx.lineWidth = 1
  ctx.setLineDash([6, 5])
  ctx.strokeRect(area.x, area.y, area.ancho, area.alto)
  ctx.restore()
}

/** La caja de la capa seleccionada, con sus cinco tiradores. */
function pintarSeleccion(ctx: CanvasRenderingContext2D, caja: Caja): void {
  ctx.save()
  ctx.translate(caja.cx, caja.cy)
  ctx.rotate((caja.rotacion * Math.PI) / 180)

  const sx = caja.ancho / 2
  const sy = caja.alto / 2

  // Dos trazos, oscuro debajo y oro encima: la caja tiene que verse sobre una
  // camiseta blanca y sobre una negra, y un solo color siempre pierde en una
  // de las dos.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.lineWidth = 3
  ctx.strokeRect(-sx, -sy, caja.ancho, caja.alto)
  ctx.strokeStyle = ORO
  ctx.lineWidth = 1.5
  ctx.strokeRect(-sx, -sy, caja.ancho, caja.alto)

  // El brazo del tirador de girar.
  ctx.beginPath()
  ctx.moveTo(0, -sy)
  ctx.lineTo(0, -sy - 34)
  ctx.stroke()

  const punto = (x: number, y: number, radio: number) => {
    ctx.beginPath()
    ctx.arc(x, y, radio, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = ORO
    ctx.lineWidth = 2
    ctx.stroke()
  }

  punto(-sx, -sy, 5.5)
  punto(sx, -sy, 5.5)
  punto(sx, sy, 5.5)
  punto(-sx, sy, 5.5)
  punto(0, -sy - 34, 7)

  ctx.restore()
}

/** El recuadro cuando es el cliente quien lo está moviendo. */
function pintarAreaEditable(ctx: CanvasRenderingContext2D, area: Rect): void {
  ctx.save()

  // Fuera del recuadro se oscurece. Es lo que convierte «un rectángulo de
  // puntos» en «esto es lo que se imprime y lo demás no».
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.beginPath()
  ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.rect(area.x, area.y, area.ancho, area.alto)
  ctx.fill('evenodd')

  ctx.strokeStyle = ORO
  ctx.lineWidth = 2
  ctx.strokeRect(area.x, area.y, area.ancho, area.alto)

  for (const t of tiradoresDelRect(area)) {
    ctx.beginPath()
    ctx.arc(t.x, t.y, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = ORO
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.restore()
}

/** Los ocho tiradores de un rectángulo recto. */
function tiradoresDelRect(r: Rect): { lado: LadoRecuadro; x: number; y: number }[] {
  const mx = r.x + r.ancho / 2
  const my = r.y + r.alto / 2
  const dx = r.x + r.ancho
  const dy = r.y + r.alto

  return [
    { lado: 'no', x: r.x, y: r.y },
    { lado: 'n', x: mx, y: r.y },
    { lado: 'ne', x: dx, y: r.y },
    { lado: 'e', x: dx, y: my },
    { lado: 'se', x: dx, y: dy },
    { lado: 's', x: mx, y: dy },
    { lado: 'so', x: r.x, y: dy },
    { lado: 'o', x: r.x, y: my },
  ]
}

function ladoBajoElPunto(r: Rect, px: number, py: number): LadoRecuadro | null {
  return tiradoresDelRect(r).find((t) => Math.hypot(t.x - px, t.y - py) <= 20)?.lado ?? null
}

function dentroDelRect(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px <= r.x + r.ancho && py >= r.y && py <= r.y + r.alto
}

const CURSOR_LADO: Record<LadoRecuadro, string> = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  o: 'ew-resize',
  ne: 'nesw-resize',
  so: 'nesw-resize',
  no: 'nwse-resize',
  se: 'nwse-resize',
}

/**
 * Qué puntero toca aquí.
 *
 * Es la única pista que tiene el ratón de que una esquina estira y el brazo de
 * arriba gira, porque los tiradores son demasiado pequeños para rotularlos.
 */
function cursorEn(
  medida: { area: Rect; capas: CapaAgarrable[] },
  p: { x: number; y: number },
  seleccionado: string | null,
  vista: Vista,
  ajustandoArea: boolean,
  zoom: number
): string {
  const { area, capas } = medida

  if (ajustandoArea) {
    const lado = ladoBajoElPunto(area, p.x, p.y)
    if (lado) return CURSOR_LADO[lado]
    return dentroDelRect(area, p.x, p.y) ? 'move' : 'default'
  }

  const activa = capas.find((c) => c.id === seleccionado && c.vista === vista)
  if (activa) {
    const caja = cajaEnPixeles(activa, area)
    const tirador: Tirador | null = tiradorBajoElPunto(tiradoresDe(caja), p.x, p.y)
    if (tirador?.tipo === 'rotar') return 'grab'
    if (tirador) return 'nwse-resize'
  }

  if (capaBajoElPuntoPx(capas, area, p.x, p.y, vista)) return 'move'

  return zoom > 1 ? 'grab' : 'default'
}

