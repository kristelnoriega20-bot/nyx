/**
 * Estudio de diseño — mockups.
 *
 * Un mockup es una FOTO de un producto más un rectángulo que dice dónde se
 * imprime. Nada más. Lo pidió NYX: el estudio solo sabía trabajar con modelos
 * 3D y conseguir un `.glb` por producto es caro y lento, así que el estudio
 * enseñaba una camiseta y nada más. Con una foto se cubren las tazas, los
 * termos, las gorras, los llaveros y lo que venga, porque NYX ya les hace
 * fotos.
 *
 * Este archivo no toca el DOM ni la red a propósito: es solo la forma del dato
 * y las cuentas para pasar de un punto de la foto a un punto del diseño. Así
 * se puede comprobar con `npm run verificar` sin navegador.
 *
 * LAS DOS COORDENADAS QUE CONVIVEN AQUÍ
 *
 *   · «foto»   0–100 sobre la imagen entera del producto.
 *   · «diseño» 0–100 dentro del rectángulo imprimible.
 *
 * El documento de capas se guarda SIEMPRE en coordenadas de diseño, igual que
 * con el 3D. Así el mismo diseño vale para una foto de 800 px y para una de
 * 3000, y mover el rectángulo en el panel recoloca lo que ya había encima sin
 * tener que tocar ningún diseño guardado.
 */

import type { Vista } from './tipos'

/**
 * El rectángulo imprimible, en % de la foto.
 *
 * `x` e `y` son la ESQUINA SUPERIOR IZQUIERDA y no el centro. Es lo contrario
 * que una capa del diseño, y es a propósito: una capa se coloca por su centro
 * porque se arrastra, y un rectángulo se dibuja por su esquina porque se
 * estira. Mezclar los dos criterios fue el primer error al escribir esto.
 */
export interface ZonaImpresion {
  x: number
  y: number
  ancho: number
  alto: number
}

/** Una cara del mockup: su foto y dónde se imprime en ella. */
export interface CaraMockup {
  imagenUrl: string
  zona: ZonaImpresion
}

export interface Mockup {
  id: string
  nombre: string
  frontal: CaraMockup
  /**
   * La espalda es opcional y casi siempre falta: una taza no tiene reverso.
   * Cuando no está, el estudio esconde las pestañas de cara en vez de
   * ofrecer una que no lleva a ninguna parte.
   */
  trasera: CaraMockup | null
}

/** Rectángulo centrado, el que se ofrece al subir una foto nueva. */
export const ZONA_POR_DEFECTO: ZonaImpresion = { x: 30, y: 28, ancho: 40, alto: 40 }

/**
 * Lo más pequeño que se admite, en % de la foto.
 *
 * Un rectángulo de medio punto es imposible de volver a agarrar con el dedo:
 * quien lo encoja sin querer se queda sin poder arreglarlo.
 */
export const ZONA_MINIMA = 4

function numero(valor: unknown, porDefecto: number): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : porDefecto
}

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

/**
 * Deja una zona dentro de la foto y con un tamaño usable.
 *
 * Primero se acota el tamaño y después la posición, nunca al revés: acotando
 * la posición primero, un rectángulo que empieza en 90 y mide 40 se quedaría
 * en 90 y se saldría igual.
 */
export function normalizarZona(crudo: unknown): ZonaImpresion {
  const z = (crudo ?? {}) as Record<string, unknown>

  const ancho = acotar(numero(z.ancho, ZONA_POR_DEFECTO.ancho), ZONA_MINIMA, 100)
  const alto = acotar(numero(z.alto, ZONA_POR_DEFECTO.alto), ZONA_MINIMA, 100)

  return {
    ancho,
    alto,
    x: acotar(numero(z.x, ZONA_POR_DEFECTO.x), 0, 100 - ancho),
    y: acotar(numero(z.y, ZONA_POR_DEFECTO.y), 0, 100 - alto),
  }
}

// ---------------------------------------------------------------------------
// De la foto al diseño y vuelta
// ---------------------------------------------------------------------------

export interface Punto {
  x: number
  y: number
}

/** Un punto del diseño (0–100 dentro de la zona), llevado a % de la foto. */
export function disenoAFoto(punto: Punto, zona: ZonaImpresion): Punto {
  return {
    x: zona.x + (punto.x / 100) * zona.ancho,
    y: zona.y + (punto.y / 100) * zona.alto,
  }
}

/**
 * Un punto de la foto, llevado a coordenadas del diseño.
 *
 * NO se acota al 0–100: al arrastrar hace falta saber que el dedo se ha salido
 * del rectángulo para poder frenar la capa en el borde, y un valor ya acotado
 * no distingue «justo en el borde» de «dos palmos fuera».
 *
 * Una zona de ancho o alto cero no puede existir —normalizarZona lo impide—
 * pero si llegara se devuelve el centro en vez de dividir por cero.
 */
export function fotoADiseno(punto: Punto, zona: ZonaImpresion): Punto {
  return {
    x: zona.ancho ? ((punto.x - zona.x) / zona.ancho) * 100 : 50,
    y: zona.alto ? ((punto.y - zona.y) / zona.alto) * 100 : 50,
  }
}

/**
 * La cara que toca, con la frontal como red de seguridad.
 *
 * Un diseño guardado con capas en la espalda puede abrirse más tarde sobre un
 * mockup que ya no tiene espalda —NYX la borró del panel—, y entonces esas
 * capas no se pintarían en ninguna parte y parecerían perdidas.
 */
export function caraDe(mockup: Mockup, vista: Vista): CaraMockup {
  return vista === 'trasera' ? (mockup.trasera ?? mockup.frontal) : mockup.frontal
}

/** ¿Este mockup tiene reverso? Decide si salen las pestañas de cara. */
export function tieneTrasera(mockup: Mockup): boolean {
  return mockup.trasera !== null
}

// ---------------------------------------------------------------------------
// Cómo cae la foto dentro del lienzo
// ---------------------------------------------------------------------------

export interface Encaje {
  /** Esquina de la foto dentro del lienzo, en píxeles. */
  x: number
  y: number
  ancho: number
  alto: number
}

/**
 * La foto, centrada y entera dentro del lienzo.
 *
 * Es el equivalente de `object-fit: contain`, y se calcula a mano porque hace
 * falta el número: el mismo encaje sirve para pintar la foto y para saber
 * dónde ha caído el dedo. Si se dejara el encaje al CSS, el dibujo y el
 * arrastre dejarían de coincidir en cuanto el lienzo cambiara de forma.
 *
 * Recortar (`cover`) estaba descartado desde el principio: se comería justo
 * los bordes del producto, que es donde NYX enseña el asa de la taza o la
 * visera de la gorra.
 */
export function encajar(
  anchoFoto: number,
  altoFoto: number,
  anchoLienzo: number,
  altoLienzo: number
): Encaje {
  if (anchoFoto <= 0 || altoFoto <= 0) {
    return { x: 0, y: 0, ancho: anchoLienzo, alto: altoLienzo }
  }

  const escala = Math.min(anchoLienzo / anchoFoto, altoLienzo / altoFoto)
  const ancho = anchoFoto * escala
  const alto = altoFoto * escala

  return {
    x: (anchoLienzo - ancho) / 2,
    y: (altoLienzo - alto) / 2,
    ancho,
    alto,
  }
}

/** Un píxel del lienzo, llevado a % de la foto. */
export function pixelAFoto(px: number, py: number, encaje: Encaje): Punto {
  return {
    x: encaje.ancho ? ((px - encaje.x) / encaje.ancho) * 100 : 0,
    y: encaje.alto ? ((py - encaje.y) / encaje.alto) * 100 : 0,
  }
}

/** El rectángulo imprimible, en píxeles del lienzo. */
export function zonaEnPixeles(zona: ZonaImpresion, encaje: Encaje): Encaje {
  return {
    x: encaje.x + (zona.x / 100) * encaje.ancho,
    y: encaje.y + (zona.y / 100) * encaje.alto,
    ancho: (zona.ancho / 100) * encaje.ancho,
    alto: (zona.alto / 100) * encaje.alto,
  }
}

// ---------------------------------------------------------------------------
// Lectura de la base
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Arma un mockup con lo que venga de la tabla.
 *
 * Devuelve null si falta la foto de delante: un mockup sin foto no se puede
 * enseñar, y colarlo en la lista dejaría al cliente con un producto que al
 * elegirlo no pinta nada.
 */
export function mockupDeFila(fila: any): Mockup | null {
  const imagenUrl = typeof fila?.imagen_url === 'string' ? fila.imagen_url : ''
  if (!imagenUrl) return null

  const traseraUrl =
    typeof fila?.imagen_trasera_url === 'string' && fila.imagen_trasera_url
      ? fila.imagen_trasera_url
      : null

  return {
    id: String(fila.id),
    nombre: typeof fila.nombre === 'string' && fila.nombre ? fila.nombre : 'Mockup',
    frontal: {
      imagenUrl,
      zona: normalizarZona({
        x: Number(fila.zona_x),
        y: Number(fila.zona_y),
        ancho: Number(fila.zona_ancho),
        alto: Number(fila.zona_alto),
      }),
    },
    trasera: traseraUrl
      ? {
          imagenUrl: traseraUrl,
          zona: normalizarZona({
            x: Number(fila.zona_trasera_x),
            y: Number(fila.zona_trasera_y),
            ancho: Number(fila.zona_trasera_ancho),
            alto: Number(fila.zona_trasera_alto),
          }),
        }
      : null,
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
