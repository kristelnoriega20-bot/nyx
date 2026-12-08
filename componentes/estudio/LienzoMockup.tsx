'use client'

import { useCallback, useEffect, useRef } from 'react'
import {
  capaBajoElPunto,
  centroAlArrastrar,
  type CapaAgarrable,
  type PuntoDiseno,
} from '@/lib/estudio/arrastre'
import {
  capasAgarrablesEnZona,
  cargarImagen,
  componerEnZona,
  disenoListo,
} from '@/lib/estudio/compositor'
import {
  caraDe,
  encajar,
  fotoADiseno,
  pixelAFoto,
  zonaEnPixeles,
  type Encaje,
  type Mockup,
} from '@/lib/estudio/mockups'
import type { DisenoEstudio, Vista } from '@/lib/estudio/tipos'
import e from './Estudio.module.css'

/**
 * El estudio sobre una FOTO del producto.
 *
 * Lo pidió NYX: diseñar sobre mockups. Es el hermano plano del visor 3D y
 * comparte con él todo lo que importa —el documento de capas, el compositor y
 * las cuentas del arrastre—, así que un diseño hecho aquí se abre allí y al
 * revés.
 *
 * LO QUE AQUÍ NO HAY, Y ES A PROPÓSITO
 *
 * No hay color de prenda. En el 3D el color se pinta debajo del diseño porque
 * la malla no tiene color propio; aquí el producto ES la foto, y pintar un
 * color encima taparía justo lo que el cliente quiere ver. El estudio esconde
 * ese bloque cuando se está sobre un mockup.
 *
 * TRES SISTEMAS DE COORDENADAS, SIEMPRE EN ESTE ORDEN
 *
 *   píxeles del lienzo → % de la foto → % del recuadro imprimible
 *
 * El documento de capas vive en el último, igual que en el 3D. Las dos
 * conversiones están en lib/estudio/mockups.ts, sin DOM, para poder
 * comprobarlas sin navegador.
 */

interface Props {
  mockup: Mockup
  diseno: DisenoEstudio
  vista: Vista
  /** Entrega la función que devuelve el PNG, igual que hace el visor 3D. */
  alPoderCapturar?: (capturar: () => string | null) => void
  alAgarrarCapa?: (id: string) => void
  alMoverCapa?: (id: string, x: number, y: number) => void
  alSoltarCapa?: () => void
}

/** Lo que se recuerda mientras el dedo está abajo. */
interface Arrastre {
  id: string
  /** Del centro de la capa al punto que se agarró, para que no dé un salto. */
  dx: number
  dy: number
  puntero: number
}

export default function LienzoMockup({
  mockup,
  diseno,
  vista,
  alPoderCapturar,
  alAgarrarCapa,
  alMoverCapa,
  alSoltarCapa,
}: Props) {
  const lienzoRef = useRef<HTMLCanvasElement>(null)
  const arrastreRef = useRef<Arrastre | null>(null)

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

  // --- Dibujo ---------------------------------------------------------------

  /**
   * Pinta la foto y, encima, el diseño dentro del recuadro.
   *
   * Devuelve el encaje de la foto —dónde ha caído y cuánto mide— porque es lo
   * que necesita el arrastre para traducir un píxel a un punto del diseño, y
   * calcularlo dos veces sería arriesgarse a que las dos cuentas se separaran.
   */
  const pintar = useCallback((): Encaje | null => {
    const lienzo = lienzoRef.current
    if (!lienzo) return null

    const ctx = lienzo.getContext('2d')
    if (!ctx) return null

    const caja = lienzo.getBoundingClientRect()
    if (caja.width < 1 || caja.height < 1) return null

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

    ctx.clearRect(0, 0, anchoPx, altoPx)

    const foto = fotoLista(cara.imagenUrl)
    if (!foto) return null

    const encaje = encajar(foto.naturalWidth, foto.naturalHeight, anchoPx, altoPx)
    ctx.drawImage(foto, encaje.x, encaje.y, encaje.ancho, encaje.alto)

    const zona = zonaEnPixeles(cara.zona, encaje)

    componerEnZona(intermedio(), diseno, vista, zona.ancho, zona.alto)
    ctx.drawImage(intermedio(), zona.x, zona.y)

    pintarGuia(ctx, zona, densidad)

    // El encaje se devuelve en PÍXELES DEL CANVAS, que no son los del ratón
    // cuando la densidad no es 1. Lo divide quien lo use.
    return { ...encaje, x: encaje.x / densidad, y: encaje.y / densidad, ancho: encaje.ancho / densidad, alto: encaje.alto / densidad }
  }, [cara, diseno, vista])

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

  // Al cambiar de tamaño la ventana —o al abrirse el panel lateral— el lienzo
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
   * vuelve a componer todo contra la foto a tamaño completo.
   *
   * Y no lleva el recuadro de guía. Es una ayuda para colocar, no parte del
   * diseño: mandarle al cliente su taza con un rectángulo de puntos encima
   * sería mandarle un error.
   */
  const capturar = useCallback((): string | null => {
    const caras = mockup.trasera ? (['frontal', 'trasera'] as Vista[]) : (['frontal'] as Vista[])

    const imagenes = caras.map((v) => fotoLista(caraDe(mockup, v).imagenUrl))
    if (imagenes.some((img) => img === null)) return null

    const alto = Math.max(...imagenes.map((img) => img!.naturalHeight))
    const anchoTotal = imagenes.reduce((suma, img) => suma + img!.naturalWidth, 0)

    const lienzo = document.createElement('canvas')
    lienzo.width = anchoTotal
    lienzo.height = alto

    const ctx = lienzo.getContext('2d')
    if (!ctx) return null

    // Fondo blanco y no transparente: un PNG transparente se ve negro en
    // WhatsApp, que es por donde NYX manda las pruebas.
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, anchoTotal, alto)

    let x = 0
    caras.forEach((v, i) => {
      const img = imagenes[i]!
      const caraV = caraDe(mockup, v)

      ctx.drawImage(img, x, 0)

      const encaje: Encaje = { x, y: 0, ancho: img.naturalWidth, alto: img.naturalHeight }
      const zona = zonaEnPixeles(caraV.zona, encaje)

      componerEnZona(intermedio(), diseno, v, zona.ancho, zona.alto)
      ctx.drawImage(intermedio(), zona.x, zona.y)

      x += img.naturalWidth
    })

    try {
      return lienzo.toDataURL('image/png')
    } catch (error) {
      // Pasa si la foto viene de un host sin CORS: el canvas queda inservible.
      console.error('[nyx] no se pudo exportar el mockup', error)
      return null
    }
  }, [mockup, diseno])

  useEffect(() => {
    alPoderCapturar?.(capturar)
  }, [alPoderCapturar, capturar])

  // --- Arrastrar ------------------------------------------------------------

  /** De un evento del ratón o del dedo al punto del diseño. */
  const puntoDe = useCallback(
    (ev: { clientX: number; clientY: number }): PuntoDiseno | null => {
      const lienzo = lienzoRef.current
      if (!lienzo) return null

      const foto = fotoLista(cara.imagenUrl)
      if (!foto) return null

      const caja = lienzo.getBoundingClientRect()

      // Se recalcula el encaje en unidades del RATÓN —las del CSS— y no se
      // reutiliza el del dibujo, que va en píxeles del canvas. Mezclarlos
      // dejaba el logo a la mitad de camino del dedo en pantallas retina.
      const encaje = encajar(foto.naturalWidth, foto.naturalHeight, caja.width, caja.height)

      const enFoto = pixelAFoto(ev.clientX - caja.left, ev.clientY - caja.top, encaje)
      const enDiseno = fotoADiseno(enFoto, cara.zona)

      return { vista, x: enDiseno.x, y: enDiseno.y }
    },
    [cara, vista]
  )

  const capas = useCallback((): CapaAgarrable[] => {
    const lienzo = lienzoRef.current
    const foto = lienzo ? fotoLista(cara.imagenUrl) : null
    if (!lienzo || !foto) return []

    const caja = lienzo.getBoundingClientRect()
    const encaje = encajar(foto.naturalWidth, foto.naturalHeight, caja.width, caja.height)
    const zona = zonaEnPixeles(cara.zona, encaje)

    return capasAgarrablesEnZona(diseno, zona.ancho, zona.alto)
  }, [cara, diseno])

  const alBajar = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const punto = puntoDe(ev)
    if (!punto) return

    const capa = capaBajoElPunto(capas(), punto)
    if (!capa) return

    ev.preventDefault()
    lienzoRef.current?.setPointerCapture(ev.pointerId)

    arrastreRef.current = {
      id: capa.id,
      dx: capa.x - punto.x,
      dy: capa.y - punto.y,
      puntero: ev.pointerId,
    }

    alAgarrarCapa?.(capa.id)
  }

  const alMover = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const arrastre = arrastreRef.current
    if (!arrastre || arrastre.puntero !== ev.pointerId) return

    const punto = puntoDe(ev)
    if (!punto) return

    const centro = centroAlArrastrar(punto, arrastre)
    alMoverCapa?.(arrastre.id, centro.x, centro.y)
  }

  const alSubir = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const arrastre = arrastreRef.current
    if (!arrastre || arrastre.puntero !== ev.pointerId) return

    arrastreRef.current = null
    lienzoRef.current?.releasePointerCapture?.(ev.pointerId)
    alSoltarCapa?.()
  }

  return (
    <canvas
      ref={lienzoRef}
      className={e.lienzoMockup}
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

/**
 * El recuadro imprimible, marcado muy flojo.
 *
 * Sin él, un lienzo con una taza y nada más no dice en qué parte se puede
 * poner el logo, y el cliente arrastra a ciegas hasta que el logo se le para
 * solo contra un borde invisible. Va en blanco translúcido para que se lea
 * tanto sobre una camiseta negra como sobre una taza blanca.
 */
function pintarGuia(ctx: CanvasRenderingContext2D, zona: Encaje, densidad: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(201, 154, 46, 0.55)'
  ctx.lineWidth = Math.max(1, densidad)
  ctx.setLineDash([6 * densidad, 5 * densidad])
  ctx.strokeRect(zona.x, zona.y, zona.ancho, zona.alto)
  ctx.restore()
}
