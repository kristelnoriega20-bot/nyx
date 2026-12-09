/**
 * Teñir una foto de producto.
 *
 * CÓMO SE LE CAMBIA EL COLOR A UNA FOTO SIN QUE PAREZCA UN FILTRO
 *
 * Multiplicando. El producto se fotografía en blanco, y multiplicar la foto
 * por un color deja ese color donde la foto era blanca, lo oscurece donde
 * había sombra y no toca lo que ya era negro. Así el pliegue sigue siendo
 * pliegue y la tapa negra del termo sigue siendo negra: el volumen de la foto
 * se conserva entero porque viaja en el brillo, que es justo lo que multiplicar
 * respeta.
 *
 * Teñir sumando —lo que haría un `filter: hue-rotate` o pintar el color
 * encima con opacidad— es lo que da ese gris sucio que delata el truco.
 *
 * EL REALCE, que es lo que salva los colores oscuros
 *
 * Multiplicar y parar ahí funciona con un rojo o un azul, pero no con un
 * negro: multiplicar por negro da negro, toda la prenda queda plana y se ve
 * rota. En una prenda negra de verdad el brillo sigue estando, porque la luz
 * rebota en la tela independientemente de su color.
 *
 * Eso es exactamente una capa de trama (screen) con los brillos altos de la
 * foto: se levanta lo que brillaba y no se toca el resto. El filtro de
 * contraste es lo que deja «solo los brillos altos»: aplasta a negro todo lo
 * que no lo era.
 *
 * POR QUÉ DEVUELVE UNA URL Y NO UN CANVAS
 *
 * Porque aguas abajo todo —el lienzo, el compositor, la exportación— trabaja
 * con mockups, y un mockup tiene una `imagenUrl`. Devolviendo una URL de
 * datos, un producto de serie recorre exactamente el mismo camino que una
 * foto subida desde el panel, y no hay un segundo estudio que mantener.
 */

import { cargarImagen } from './compositor'

/** El cuadrado en el que se componen todos los productos. */
const LADO = 1000

/**
 * El gris del estudio, el mismo para los seis.
 *
 * Va pintado DENTRO de la imagen y no solo en el CSS del lienzo porque la
 * descarga sale del canvas: si el fondo viviera únicamente en la hoja de
 * estilos, el PNG que el cliente se lleva tendría el producto flotando sobre
 * nada. Es el mismo degradado que `.lienzo`, así que no se nota la costura.
 */
function fondoEstudio(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(
    LADO * 0.5, LADO * 0.08, 0,
    LADO * 0.5, LADO * 0.08, LADO * 1.1
  )
  g.addColorStop(0, '#f2f1ef')
  g.addColorStop(0.58, '#e4e3e0')
  g.addColorStop(1, '#d3d2cf')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, LADO, LADO)
}

const hechas = new Map<string, Promise<string>>()

/**
 * La foto del producto, de ese color y sobre el fondo del estudio.
 *
 * Se guarda lo ya hecho porque el cliente va y viene entre colores, y volver
 * a un color ya visto tiene que ser instantáneo. La clave lleva las dos
 * cosas: la misma foto de dos colores son dos imágenes.
 */
export function tenirProducto(foto: string, color: string): Promise<string> {
  const clave = foto + '|' + color
  const ya = hechas.get(clave)
  if (ya) return ya

  const tarea = (async () => {
    const img = await cargarImagen(foto)

    const lienzo = document.createElement('canvas')
    lienzo.width = LADO
    lienzo.height = LADO
    const ctx = lienzo.getContext('2d')
    if (!ctx) return foto

    fondoEstudio(ctx)

    // El producto teñido se arma aparte y se pega encima ya terminado. Hacerlo
    // sobre el fondo no vale: 'multiply' pintaría también sobre el gris y la
    // foto quedaría dentro de un recuadro más oscuro que el resto.
    const pieza = document.createElement('canvas')
    pieza.width = LADO
    pieza.height = LADO
    const p = pieza.getContext('2d')
    if (!p) return foto

    p.drawImage(img, 0, 0, LADO, LADO)

    p.globalCompositeOperation = 'multiply'
    p.fillStyle = color
    p.fillRect(0, 0, LADO, LADO)

    // Los brillos, de vuelta. `filter` no existe en navegadores viejos; si
    // falta, el producto sale solo multiplicado, que es peor con los colores
    // oscuros pero nunca está roto.
    p.globalCompositeOperation = 'screen'
    p.filter = 'brightness(0.5) contrast(3.4)'
    p.globalAlpha = 0.5
    p.drawImage(img, 0, 0, LADO, LADO)
    p.filter = 'none'
    p.globalAlpha = 1

    // Multiplicar y tramar pintan el rectángulo entero, así que hay que
    // devolverle su silueta: solo se queda lo que la foto tenía opaco.
    p.globalCompositeOperation = 'destination-in'
    p.drawImage(img, 0, 0, LADO, LADO)

    ctx.drawImage(pieza, 0, 0)

    return lienzo.toDataURL('image/webp', 0.92)
  })().catch(() => foto)

  hechas.set(clave, tarea)
  return tarea
}
