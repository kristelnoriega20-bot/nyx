/**
 * Estudio de diseño — compositor.
 *
 * Pinta el diseño en un `<canvas>` 2D. Sin React y sin three, a propósito: lo
 * usan tanto el editor 2D como el visor 3D, y si cada uno pintara por su
 * cuenta, la previsualización y el modelo acabarían mostrando cosas distintas.
 *
 * Solo funciona en el navegador (usa `Image` y `document`).
 */

import {
  VISTAS,
  type CapaLogo,
  type CapaTexto,
  type DisenoEstudio,
  type Vista,
} from './tipos'
import { buscarFuente } from './preajustes'
import type { CapaAgarrable } from './arrastre'

/** Potencia de dos: es lo que espera WebGL para poder generar mipmaps. */
export const LADO_TEXTURA = 1024

// ---------------------------------------------------------------------------
// Caché de imágenes
// ---------------------------------------------------------------------------

/**
 * Hay dos mapas, pero UNA sola vía de entrada.
 *
 * `cacheImagenes` evita lanzar dos peticiones para la misma URL; `resueltas`
 * permite consultar de forma síncrona desde el bucle de dibujo, que no puede
 * esperar promesas.
 *
 * Lo importante es que `resueltas` se rellena **dentro del `onload`** de la
 * única promesa que existe por URL. Si en su lugar se rellenara desde un
 * `.then()` del llamante, habría dos cachés de verdad: la precarga llenaría
 * una y el dibujo consultaría la otra, siempre vacía. El síntoma de ese bug es
 * desconcertante — el modelo 3D solo muestra el color de fondo, porque es lo
 * único que no necesita cargar nada.
 */
const cacheImagenes = new Map<string, Promise<HTMLImageElement>>()
const resueltas = new Map<string, HTMLImageElement>()

export function cargarImagen(url: string): Promise<HTMLImageElement> {
  const cacheada = cacheImagenes.get(url)
  if (cacheada) return cacheada

  const promesa = new Promise<HTMLImageElement>((resolver, rechazar) => {
    const img = new Image()

    // Sin esto el canvas queda "tainted" y toDataURL() lanza al exportar.
    // Obliga a que el host de las imágenes responda con CORS.
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      resueltas.set(url, img)
      resolver(img)
    }
    img.onerror = () => {
      // Que un fallo de red no envenene la caché para siempre.
      cacheImagenes.delete(url)
      rechazar(new Error(`No se pudo cargar la imagen: ${url}`))
    }

    img.src = url
  })

  cacheImagenes.set(url, promesa)
  return promesa
}

/** Todas las URLs que necesita un diseño, sin repetir. */
function urlsDe(diseno: DisenoEstudio): Set<string> {
  return new Set(diseno.logos.map((l) => l.url))
}

export async function precargarDiseno(diseno: DisenoEstudio): Promise<void> {
  const fuentes = new Set((diseno.textos ?? []).map((t) => t.fuente))

  // allSettled y no all: una imagen rota no debe tumbar la composición entera.
  await Promise.allSettled([
    ...[...urlsDe(diseno)].map((url) => cargarImagen(url)),
    ...[...fuentes].map((f) => cargarFuente(f)),
  ])
}

/**
 * Consulta síncrona. Si la imagen no está, lanza la carga y devuelve null: esa
 * capa se salta este cuadro y aparecerá en cuanto llegue.
 */
function imagenLista(url: string): HTMLImageElement | null {
  const ya = resueltas.get(url)
  if (ya) return ya

  void cargarImagen(url).catch(() => undefined)
  return null
}

/** ¿Están ya todas las imágenes del diseño? El visor lo usa para dejar de repintar. */
export function disenoListo(diseno: DisenoEstudio): boolean {
  for (const url of urlsDe(diseno)) {
    if (!resueltas.has(url)) return false
  }
  for (const capa of diseno.textos ?? []) {
    if (!fuentesResueltas.has(capa.fuente)) return false
  }
  return true
}

/** Solo para las pruebas: vacía la caché entre casos. */
export function vaciarCache(): void {
  cacheImagenes.clear()
  resueltas.clear()
  cacheFuentes.clear()
  fuentesResueltas.clear()
}

// ---------------------------------------------------------------------------
// Fuentes
//
// Mismo problema que con las imagenes y misma solucion: el dibujo es sincrono
// y no puede esperar. Si se pinta un texto antes de que su familia este
// cargada, el canvas usa una de reserva y el resultado no se parece a lo que
// el cliente eligio -- y lo peor es que no vuelve a pintarse solo.
// ---------------------------------------------------------------------------

const cacheFuentes = new Map<string, Promise<void>>()
const fuentesResueltas = new Set<string>()

/**
 * La familia real detras de la variable CSS.
 *
 * next/font genera nombres ofuscados que cambian en cada compilacion, asi que
 * no se pueden escribir a mano; la variable si es estable.
 */
function familiaDe(variable: string): string {
  if (typeof document === 'undefined') return 'sans-serif'

  const valor = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  return valor ? `${valor}, sans-serif` : 'sans-serif'
}

/** Descripcion de fuente tal como la entienden ctx.font y document.fonts. */
function descripcionFuente(idFuente: string, px: number): string {
  const fuente = buscarFuente(idFuente)
  return `${fuente.peso} ${px}px ${familiaDe(fuente.variable)}`
}

export function cargarFuente(idFuente: string): Promise<void> {
  const cacheada = cacheFuentes.get(idFuente)
  if (cacheada) return cacheada

  // El tamano da igual para cargarla: se pide uno cualquiera y queda
  // disponible para todos.
  const descripcion = descripcionFuente(idFuente, 64)

  const promesa = (async () => {
    try {
      await document.fonts.load(descripcion)
    } catch (error) {
      // Una familia que no carga no debe tumbar la composicion: se pintara con
      // la de reserva, que es feo pero visible.
      console.error(`[nyx] no se pudo cargar la fuente ${idFuente}`, error)
    }
    fuentesResueltas.add(idFuente)
  })()

  cacheFuentes.set(idFuente, promesa)
  return promesa
}

// ---------------------------------------------------------------------------
// Dibujo
// ---------------------------------------------------------------------------

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

/**
 * El lienzo sobre el que se pinta una cara, y con que se miden las capas.
 *
 * Son cuatro numeros y no uno porque el estudio pinta en dos sitios de forma
 * distinta:
 *
 *   - el modelo 3D pinta en un CUADRADO, porque asi es el atlas de textura;
 *   - un mockup pinta dentro del rectangulo imprimible de la foto, que tiene
 *     la forma que tenga: el frente de una taza es apaisado y la pechera de
 *     una camiseta casi cuadrada.
 *
 * «ancho» y «alto» son el lienzo, y COLOCAN: una capa en x=50 cae a la mitad
 * del ancho, mida lo que mida.
 *
 * «refAncho» y «refAlto» son con lo que se MIDEN las capas, y cada uno sale
 * de lo que el documento dice que es cada cosa: el ancho de un logo es un
 * ancho, y el tamano de un texto es una altura de letra. Medir los dos con el
 * mismo numero -se probo- hace que en una zona apaisada la letra salga enorme
 * y en una estrecha, ilegible.
 *
 * En el cuadrado los cuatro valen lo mismo, asi que el 3D pinta exactamente
 * igual que antes de que esto existiera.
 */
export interface Medida {
  ancho: number
  alto: number
  refAncho: number
  refAlto: number
}

export function cuadrado(lado: number): Medida {
  return { ancho: lado, alto: lado, refAncho: lado, refAlto: lado }
}

/**
 * El gris del estudio: el mismo degradado que `.lienzo` en la hoja de estilos.
 *
 * UN SOLO FONDO, Y QUE CUBRA TODO.
 *
 * Antes el gris iba pintado DENTRO de la foto teñida —un cuadrado de mil por
 * mil con su propio degradado— y además en el CSS del lienzo, que es ancho.
 * Los dos degradados tenían los mismos colores pero no la misma forma, así
 * que donde acababa la foto se veía una costura: un rectángulo de un gris
 * ligeramente distinto alrededor del producto. Con un color oscuro saltaba a
 * la vista y parecía que la foto estuviera recortada.
 *
 * Ahora el producto viaja con el fondo transparente y el gris se pinta una
 * sola vez: en pantalla lo pone el CSS, que cubre el lienzo entero, y aquí se
 * repite para la descarga, que no pasa por el CSS.
 *
 * El degradado de CSS es una ELIPSE —118% de ancho por 92% de alto— y los del
 * canvas son círculos, así que se aplasta el eje vertical con una escala. El
 * relleno previo con el último color es lo que tapa las esquinas que la
 * elipse no alcanza, y como es justo el color en el que el degradado termina,
 * no se nota.
 */
export function pintarFondoEstudio(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number
): void {
  if (ancho <= 0 || alto <= 0) return

  ctx.save()
  ctx.fillStyle = '#d3d2cf'
  ctx.fillRect(0, 0, ancho, alto)

  const radio = ancho * 1.18
  const aplastar = (alto * 0.92) / radio

  ctx.translate(ancho * 0.5, alto * 0.08)
  ctx.scale(1, aplastar)

  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radio)
  g.addColorStop(0, '#f2f1ef')
  g.addColorStop(0.58, '#e4e3e0')
  g.addColorStop(1, '#d3d2cf')
  ctx.fillStyle = g
  ctx.fillRect(-radio, -radio, radio * 2, radio * 2)
  ctx.restore()
}

/**
 * Apila logos y textos y los pinta en orden.
 *
 * Van en la MISMA escala de z y se ordenan juntos: si se pintaran por
 * separado, un texto siempre quedaria por encima o por debajo de todos los
 * logos, sin poder intercalarlos.
 */
function pintarCapas(
  ctx: CanvasRenderingContext2D,
  diseno: DisenoEstudio,
  vista: Vista,
  medida: Medida
): void {
  const capas = [
    ...diseno.logos.filter((l) => l.vista === vista).map((l) => ({ z: l.z, logo: l })),
    ...(diseno.textos ?? [])
      .filter((x) => x.vista === vista)
      .map((x) => ({ z: x.z, texto: x })),
  ].sort((a, b) => a.z - b.z)

  for (const capa of capas) {
    if ('logo' in capa) {
      const img = imagenLista(capa.logo.url)
      if (img) pintarLogo(ctx, img, capa.logo, medida)
    } else {
      pintarTexto(ctx, capa.texto, medida)
    }
  }
}

/**
 * Logo.
 *
 * El alto sale de la proporción real de la imagen. Escalar los dos ejes por
 * separado deforma el logo, que es justo lo que un cliente nota al instante.
 */
function pintarLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  logo: CapaLogo,
  medida: Medida
): void {
  const ancho = (logo.ancho / 100) * medida.refAncho
  const alto = ancho * (img.naturalHeight / (img.naturalWidth || 1))

  ctx.save()
  ctx.globalAlpha = acotar(logo.opacidad, 0, 1)
  ctx.translate((logo.x / 100) * medida.ancho, (logo.y / 100) * medida.alto)
  if (logo.rotacion) ctx.rotate((logo.rotacion * Math.PI) / 180)
  ctx.drawImage(img, -ancho / 2, -alto / 2, ancho, alto)
  ctx.restore()
}

/**
 * Texto.
 *
 * El tamano va en % del alto del lienzo y no en pixeles, por lo mismo que las
 * coordenadas: asi el mismo diseno sirve para una miniatura y para un atlas de
 * 2048 sin que la letra cambie de proporcion.
 *
 * Se admiten varias lineas separando con saltos: escribir dos palabras una
 * debajo de otra es de lo primero que pide cualquiera.
 */
function pintarTexto(
  ctx: CanvasRenderingContext2D,
  capa: CapaTexto,
  medida: Medida
): void {
  const px = (capa.tamano / 100) * medida.refAlto
  if (px <= 0) return

  ctx.save()
  ctx.globalAlpha = acotar(capa.opacidad, 0, 1)
  ctx.fillStyle = capa.color || '#000000'
  ctx.font = descripcionFuente(capa.fuente, px)
  ctx.textBaseline = 'middle'

  ctx.translate((capa.x / 100) * medida.ancho, (capa.y / 100) * medida.alto)
  if (capa.rotacion) ctx.rotate((capa.rotacion * Math.PI) / 180)

  const lineas = capa.texto.split(/\r?\n/)
  const alturaLinea = px * 1.15
  // Se centra el bloque entero, no la primera linea, para que anadir una
  // segunda no desplace lo que ya estaba colocado.
  const inicio = -((lineas.length - 1) * alturaLinea) / 2

  // LA ALINEACION SE RESUELVE CONTRA EL BLOQUE, NO CONTRA EL LIENZO.
  //
  // Lo natural seria poner textAlign = 'left' y pintar en x = 0, pero
  // entonces alinear a la izquierda EMPUJA el texto hacia la derecha: la
  // capa esta colocada por su centro, asi que la x = 0 local es el centro y
  // el bloque entero se iria medio ancho. Se mide el bloque y se pinta
  // desde su borde, de modo que cambiar la alineacion recoloca las lineas
  // entre si y deja la capa donde estaba.
  const alineacion = capa.alineacion ?? 'centro'
  const anchoBloque =
    alineacion === 'centro' ? 0 : Math.max(...lineas.map((l) => ctx.measureText(l).width), 0)

  ctx.textAlign =
    alineacion === 'izquierda' ? 'left' : alineacion === 'derecha' ? 'right' : 'center'
  const x = alineacion === 'izquierda' ? -anchoBloque / 2 : alineacion === 'derecha' ? anchoBloque / 2 : 0

  lineas.forEach((linea, i) => {
    ctx.fillText(linea, x, inicio + i * alturaLinea)
  })

  ctx.restore()
}

/**
 * Pinta una cara completa.
 *
 * Síncrona a propósito: el visor repinta dentro de su bucle de animación y no
 * puede esperar promesas. Lo que no esté cargado se salta y entra al cuadro
 * siguiente.
 */
export function componerCara(
  canvas: HTMLCanvasElement,
  diseno: DisenoEstudio,
  vista: Vista,
  lado: number = LADO_TEXTURA
): void {
  canvas.width = lado
  canvas.height = lado

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, lado, lado)

  // Un solo color para toda la prenda: NYX no confecciona, aplica el diseno
  // sobre una prenda ya hecha, asi que frente y espalda son del mismo color.
  ctx.fillStyle = diseno.color || '#FFFFFF'
  ctx.fillRect(0, 0, lado, lado)

  pintarCapas(ctx, diseno, vista, cuadrado(lado))
}

/**
 * Pinta una cara SIN fondo, sobre TODA la foto del producto.
 *
 * Es lo que usa el mockup: ahi el producto es la foto, de modo que pintar un
 * color debajo del diseno taparia justo lo que el cliente quiere ver. El
 * lienzo queda transparente y se dibuja encima de la foto.
 *
 * El lienzo es la foto entera y no solo el recuadro imprimible, aunque las
 * capas se sigan midiendo contra el recuadro. NYX lo pidio asi: «no deja
 * poner el texto y logo en cualquier parte porque tiene un cuadrado pequeño
 * [...] quiero que se pueda poner mas abajo o mas arriba». Antes el lienzo
 * era del tamano exacto del recuadro, asi que un logo colocado por debajo
 * del pecho no es que no se pudiera mover: es que al salirse del lienzo
 * desaparecia. Pintando sobre la foto entera, el recuadro deja de ser una
 * pared y pasa a ser lo que siempre debio ser, una guia.
 *
 * Las capas se siguen midiendo contra el RECUADRO —`zona`— y no contra la
 * foto. Es a proposito: un logo al 40% significa «40% de lo que se imprime»
 * en los disenos ya guardados, y medirlo contra la foto los encogeria a
 * todos de golpe.
 *
 * Todo va en pixeles y no en proporcion para que el resultado se pueda
 * dibujar sobre la foto SIN reescalarlo: componer en cuadrado y estirarlo
 * despues es exactamente lo que deforma un logo.
 */
export function componerSobreFoto(
  canvas: HTMLCanvasElement,
  diseno: DisenoEstudio,
  vista: Vista,
  zona: { x: number; y: number; ancho: number; alto: number },
  foto: { ancho: number; alto: number }
): void {
  const ancho = Math.max(1, Math.round(foto.ancho))
  const alto = Math.max(1, Math.round(foto.alto))

  canvas.width = ancho
  canvas.height = alto

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, ancho, alto)

  const anchoZona = Math.max(1, zona.ancho)
  const altoZona = Math.max(1, zona.alto)

  ctx.save()
  ctx.translate(zona.x, zona.y)
  pintarCapas(ctx, diseno, vista, {
    ancho: anchoZona,
    alto: altoZona,
    refAncho: anchoZona,
    refAlto: altoZona,
  })
  ctx.restore()
}

/**
 * Atlas de dos caras.
 *
 * Frente y espalda comparten malla en un .glb y no se pueden separar de forma
 * fiable, así que van en un solo mapa lado a lado y son las UVs las que mandan
 * cada cara a su mitad.
 *
 * 2048×1024 sigue siendo potencia de dos en ambos lados, que es lo que hace
 * falta para los mipmaps.
 */
export function componerAtlas(
  canvas: HTMLCanvasElement,
  diseno: DisenoEstudio,
  lado: number = LADO_TEXTURA
): void {
  canvas.width = lado * 2
  canvas.height = lado

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, lado * 2, lado)

  // Reutiliza componerCara en vez de repetir aquí las reglas de dibujo: si
  // divergieran, el 3D y la previsualización 2D dejarían de coincidir.
  const temporal = document.createElement('canvas')
  VISTAS.forEach((vista, i) => {
    componerCara(temporal, diseno, vista, lado)
    ctx.drawImage(temporal, i * lado, 0)
  })
}

// ---------------------------------------------------------------------------
// Cuánto ocupa cada capa
//
// Hace falta para poder agarrarla con el dedo: el visor necesita saber si el
// punto que se ha tocado cae encima de un logo. Y se mide aquí, junto al
// dibujo, porque el tamaño real de una capa sale de las mismas dos cosas que
// la pintan: la proporción de la imagen y las métricas de la fuente. Medirlo
// en otro sitio sería tenerlo que mantener a la par de pintarlo.
// ---------------------------------------------------------------------------

/**
 * Lo que ocupa un logo, en % de la cara.
 *
 * El alto sale de la proporción real de la imagen, igual que al pintarlo. Si la
 * imagen aún no ha cargado se supone cuadrada: la zona sensible queda un poco
 * mal un instante, nunca a cambio de un fallo.
 */
export function medidaDeLogo(logo: CapaLogo): { ancho: number; alto: number } {
  const img = resueltas.get(logo.url)
  const proporcion = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1

  return { ancho: logo.ancho, alto: logo.ancho * proporcion }
}

/**
 * Un contexto 2D suelto, solo para medir texto.
 *
 * `undefined` es «todavía no se ha intentado» y `null` «no se pudo»: así no se
 * crea un canvas por cada medición ni se reintenta en bucle en un entorno sin
 * canvas, como el renderizado en el servidor.
 */
let contextoMedidor: CanvasRenderingContext2D | null | undefined

function medidor(): CanvasRenderingContext2D | null {
  if (contextoMedidor === undefined) {
    contextoMedidor =
      typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  }

  return contextoMedidor
}

/**
 * Lo que ocupa un texto, en % de la cara.
 *
 * Se mide con la misma descripción de fuente con la que se pinta. Si la familia
 * no ha cargado aún, el navegador mide con la de reserva y el resultado es
 * aproximado; para decidir si el dedo ha tocado el texto, sobra.
 */
export function medidaDeTexto(capa: CapaTexto): { ancho: number; alto: number } {
  const lineas = capa.texto.split(/\r?\n/)

  // Mismo 1.15 que pintarTexto, y el alto de la última línea entero.
  const alto = capa.tamano * (1 + (lineas.length - 1) * 1.15)

  const ctx = medidor()
  if (!ctx) {
    // Sin canvas no hay métricas: se estima por el número de letras. Es tosco,
    // pero solo se usa donde no hay navegador y ahí nadie arrastra nada.
    const letras = Math.max(...lineas.map((l) => l.length), 1)
    return { ancho: capa.tamano * 0.6 * letras, alto }
  }

  const px = (capa.tamano / 100) * LADO_TEXTURA
  ctx.font = descripcionFuente(capa.fuente, px)

  const anchoPx = Math.max(...lineas.map((l) => ctx.measureText(l).width), 0)

  return { ancho: (anchoPx / LADO_TEXTURA) * 100, alto }
}

/**
 * Todas las capas del diseño medidas, listas para la búsqueda del visor.
 *
 * Logos y textos salen en la misma lista y con la misma escala de z, igual que
 * al pintar: lo que está encima es lo que se agarra.
 */
export function capasAgarrables(diseno: DisenoEstudio): CapaAgarrable[] {
  return [
    ...diseno.logos.map((l) => ({
      id: l.id,
      vista: l.vista,
      x: l.x,
      y: l.y,
      rotacion: l.rotacion,
      z: l.z,
      ...medidaDeLogo(l),
    })),
    ...(diseno.textos ?? []).map((c) => ({
      id: c.id,
      vista: c.vista,
      x: c.x,
      y: c.y,
      rotacion: c.rotacion,
      z: c.z,
      ...medidaDeTexto(c),
    })),
  ]
}

/**
 * Lo mismo, pero medido contra un rectangulo que no es cuadrado.
 *
 * Hace falta para arrastrar sobre un mockup. «capasAgarrables» devuelve cada
 * capa en las unidades en las que el documento la describe -el logo se mide
 * por el ancho, el texto por el alto-, y en un cuadrado eso da igual porque
 * ancho y alto son el mismo numero. En el frente apaisado de una taza no:
 * ahi un logo que ocupa el 40% del ancho puede ocupar el 90% del alto, y si
 * no se convierte, la zona por la que responde al dedo queda aplastada y el
 * cliente agarra el aire justo encima de su logo.
 *
 * Las dos conversiones son la misma regla de tres en sentidos contrarios:
 * del logo se convierte el ALTO, que venia en unidades de ancho; del texto
 * se convierte el ANCHO, que venia en unidades de alto.
 */
export function capasAgarrablesEnZona(
  diseno: DisenoEstudio,
  anchoPx: number,
  altoPx: number
): CapaAgarrable[] {
  // Un rectangulo sin area no puede existir, pero si llegara, dividir por el
  // daria Infinity y la busqueda del arrastre dejaria de encontrar nada.
  if (anchoPx <= 0 || altoPx <= 0) return capasAgarrables(diseno)

  const anchoAAlto = anchoPx / altoPx

  return [
    ...diseno.logos.map((l) => {
      const m = medidaDeLogo(l)
      return {
        id: l.id,
        vista: l.vista,
        x: l.x,
        y: l.y,
        rotacion: l.rotacion,
        z: l.z,
        ancho: m.ancho,
        alto: m.alto * anchoAAlto,
      }
    }),
    ...(diseno.textos ?? []).map((c) => {
      const m = medidaDeTexto(c)
      return {
        id: c.id,
        vista: c.vista,
        x: c.x,
        y: c.y,
        rotacion: c.rotacion,
        z: c.z,
        ancho: m.ancho / anchoAAlto,
        alto: m.alto,
      }
    }),
  ]
}
