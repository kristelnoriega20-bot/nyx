/**
 * Estudio de diseño — modelo de datos.
 *
 * Dos reglas que sostienen todo lo demás:
 *
 * 1. Las coordenadas van en **porcentaje 0–100**, nunca en píxeles. Así el
 *    documento no depende de la resolución a la que se compuso la textura: el
 *    mismo diseño sirve para una miniatura y para un atlas de 2048.
 *
 * 2. El diseño se guarda como **documento de capas**, no como imagen. Guardar
 *    solo el PNG deja el trabajo imposible de retomar.
 */

// Solo el tipo, nunca el valor: mockups.ts importa de aquí y aquí se importa
// de mockups.ts. Los tipos se borran al compilar, así que el círculo no
// existe en tiempo de ejecución; una importación de valor sí lo crearía.
import type { ZonaImpresion } from './mockups'

export type Vista = 'frontal' | 'trasera'

export const VISTAS: Vista[] = ['frontal', 'trasera']

export const ETIQUETA_VISTA: Record<Vista, string> = {
  frontal: 'Frontal',
  trasera: 'Trasera',
}

export interface CapaLogo {
  id: string
  url: string
  nombre: string
  vista: Vista
  /** Centro, % del ancho. */
  x: number
  /** Centro, % del alto. */
  y: number
  /** % del ancho. El alto sale de la proporción real de la imagen. */
  ancho: number
  /** Grados. */
  rotacion: number
  /** 0–1. */
  opacidad: number
  /** Orden de apilado; mayor va encima. */
  z: number
}

/**
 * Cómo se alinean las líneas de un texto de varias líneas entre sí.
 *
 * No mueve la capa: el centro sigue donde estaba. Lo que decide es si las
 * líneas se cuadran por la izquierda, por el medio o por la derecha, que es
 * lo que diferencia un bloque de texto de una lista de palabras sueltas.
 */
export type Alineacion = 'izquierda' | 'centro' | 'derecha'

export interface CapaTexto {
  id: string
  texto: string
  /** Id de la familia, de FUENTES en preajustes.ts. */
  fuente: string
  vista: Vista
  /** Centro, % del ancho y del alto. */
  x: number
  y: number
  /** Altura de la letra en % del alto del lienzo. Asi el texto escala con la
   *  textura y no depende de la resolucion a la que se componga. */
  tamano: number
  color: string
  /** Grados. */
  rotacion: number
  /** 0–1. */
  opacidad: number
  /** Orden de apilado; comparte escala con los logos. */
  z: number
  alineacion: Alineacion
}

/**
 * Un mockup que ha traído el propio cliente.
 *
 * Vive DENTRO del documento y no en una lista aparte porque no es un producto
 * del catálogo de NYX: es de ese diseño y de ningún otro. Guardarlo aquí es
 * además lo que hace que el enlace del diseño siga funcionando cuando se
 * comparte, sin tener que registrar la foto en ninguna tabla.
 *
 * La foto se sube igual que un logo, así que esto es texto: la URL, no los
 * bytes.
 */
export interface MockupPropio {
  nombre: string
  imagenUrl: string
  /** Dónde se imprime, en % de la foto. La ajusta el cliente sobre el lienzo. */
  zona: ZonaImpresion
}

export interface DisenoEstudio {
  version: 1
  modeloId: string | null
  /**
   * El mockup sobre el que se esta disenando, cuando es un mockup y no un
   * modelo 3D.
   *
   * Conviven los dos campos en vez de uno solo con el tipo al lado porque
   * los disenos ya guardados traen modeloId y nada mas: un campo unico
   * obligaria a adivinar de que era cada diseno viejo. Manda este: si
   * tiene valor, el estudio abre el mockup.
   */
  mockupId: string | null
  /**
   * El producto de serie sobre el que se está diseñando, si es uno de ellos.
   *
   * QUÉ MANDA SOBRE QUÉ, de más fuerte a más débil:
   *
   *   propio → catalogoId → mockupId → modeloId
   *
   * Son cuatro campos y no uno con el tipo al lado por la misma razón por la
   * que ya convivían dos: los diseños guardados antes de cada añadido no
   * traen el campo nuevo, y un campo único obligaría a adivinar de qué era
   * cada diseño viejo. Ninguno se borra al cambiar de producto, así que
   * volver atrás devuelve el que se estaba mirando y no el primero de la
   * lista.
   */
  catalogoId: string | null
  /**
   * El sitio del producto donde se imprime: el frente entero, el pecho
   * izquierdo, la nuca.
   *
   * Va en el documento y no en el estado de la pantalla porque cambia lo que
   * se ve: las capas se guardan en % del área, de modo que el mismo logo cae
   * en un sitio u otro según cuál esté elegida. Un diseño que al reabrirlo
   * eligiera otra área se vería movido.
   */
  areaId: string | null
  /**
   * Lo mismo, pero para la espalda.
   *
   * UNO POR CARA Y NO UNO COMPARTIDO. El frente y la espalda de una camiseta
   * no tienen los mismos sitios —«pecho izquierdo» no existe por detrás, y
   * «nuca» no existe por delante—, así que un solo campo obligaría a que
   * cambiar de cara cambiara también el área de la otra, y las capas ya
   * colocadas se moverían solas.
   *
   * En blanco en los diseños guardados antes de que existiera la espalda, que
   * es lo correcto: se abren con el área principal de la cara.
   */
  areaTraseraId: string | null
  /** La foto que ha subido el cliente, si ha subido una. */
  propio: MockupPropio | null
  /**
   * Color de la prenda entera, en hex.
   *
   * Uno solo, no uno por cara. NYX no confecciona: aplica el diseno sobre una
   * prenda ya hecha, asi que la prenda es del color que sea y el frente y la
   * espalda no pueden ser distintos.
   */
  color: string
  /** De ambas caras; se filtran por `vista` al pintar. */
  logos: CapaLogo[]
  /**
   * Los textos van en su propia lista y no dentro de logos porque se pintan
   * distinto: un logo es una imagen con proporcion fija, un texto se compone
   * con una fuente que ademas hay que esperar a que cargue.
   */
  textos: CapaTexto[]
}

/**
 * Cómo se mapea la textura sobre la malla.
 *
 * - `original`: se respetan las UVs del archivo .glb.
 * - `proyeccion`: se regeneran con una proyección planar frontal.
 *
 * Lo decide el analizador al subir el modelo; ver visor3d/analisis.ts.
 */
export type Mapeo = 'original' | 'proyeccion'

export interface Modelo3D {
  id: string
  nombre: string
  archivoUrl: string
  mapeo: Mapeo
  /** Factor para llevar el modelo a ~1 unidad. */
  escala: number
  /** Centro de la caja envolvente, para trasladarlo al origen. */
  centro: { x: number; y: number; z: number }
  /** Materiales que no se pintan: cremalleras, botones, cordones. */
  materialesExcluidos: string[]
}

// ---------------------------------------------------------------------------
// Valores por defecto y normalización
// ---------------------------------------------------------------------------

export const COLOR_POR_DEFECTO = '#FFFFFF'

/**
 * Un diseño en blanco.
 *
 * Los argumentos van en un objeto y no sueltos porque ya son cuatro y todos
 * del mismo tipo: `disenoVacio(null, 'taza')` no dice en qué hueco cae esa
 * taza, y el día que se añadió el tercero se habría colado en el sitio
 * equivocado sin que el compilador dijera nada.
 */
export function disenoVacio(
  origen: {
    modeloId?: string | null
    mockupId?: string | null
    catalogoId?: string | null
    areaId?: string | null
    areaTraseraId?: string | null
    color?: string
  } = {}
): DisenoEstudio {
  return {
    version: 1,
    modeloId: origen.modeloId ?? null,
    mockupId: origen.mockupId ?? null,
    catalogoId: origen.catalogoId ?? null,
    areaId: origen.areaId ?? null,
    areaTraseraId: origen.areaTraseraId ?? null,
    propio: null,
    color: origen.color ?? COLOR_POR_DEFECTO,
    logos: [],
    textos: [],
  }
}

function numero(valor: unknown, porDefecto: number): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : porDefecto
}

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

/**
 * Hasta dónde puede irse una capa, en % del recuadro imprimible.
 *
 * No es 0–100. Una capa se coloca midiendo contra el recuadro, pero se puede
 * llevar a cualquier parte de la foto, y fuera del recuadro ese % se sale de
 * cien: con un recuadro pequeño —el de pecho izquierdo ocupa un 11% de la
 * foto— llegar al bajo de la camiseta son más de seiscientos.
 *
 * El tope sigue existiendo porque esto normaliza lo que llega de fuera —de un
 * enlace, de la base de datos— y un número absurdo dejaría el diseño en un
 * sitio del que no se puede volver. Mil es holgado de sobra para cualquier
 * recuadro de verdad y sigue siendo un número del que se puede rescatar una
 * capa arrastrándola.
 */
export const LIMITE_POSICION = 1000
const LIMITE = LIMITE_POSICION

function texto(valor: unknown, porDefecto = ''): string {
  return typeof valor === 'string' ? valor : porDefecto
}

function normalizarLogo(crudo: unknown, indice: number): CapaLogo | null {
  if (!crudo || typeof crudo !== 'object') return null
  const l = crudo as Record<string, unknown>
  const url = texto(l.url)
  if (!url) return null

  const vista: Vista = l.vista === 'trasera' ? 'trasera' : 'frontal'

  return {
    id: texto(l.id) || `logo-${indice}-${Math.random().toString(36).slice(2, 8)}`,
    url,
    nombre: texto(l.nombre, 'Logo'),
    vista,
    x: acotar(numero(l.x, 50), -LIMITE, LIMITE),
    y: acotar(numero(l.y, 50), -LIMITE, LIMITE),
    ancho: acotar(numero(l.ancho, 25), 1, 100),
    rotacion: numero(l.rotacion, 0),
    opacidad: acotar(numero(l.opacidad, 1), 0, 1),
    z: numero(l.z, indice),
  }
}

function normalizarTexto(crudo: unknown, indice: number): CapaTexto | null {
  if (!crudo || typeof crudo !== 'object') return null
  const c = crudo as Record<string, unknown>

  // Se recorta ANTES de decidir si está vacío: un texto de solo espacios
  // crearía una capa invisible que el cliente no puede ver ni seleccionar, y
  // que solo descubriría al no poder borrarla.
  const contenido = texto(c.texto).trim().slice(0, 200)
  if (!contenido) return null

  return {
    id: texto(c.id) || `texto-${indice}-${Math.random().toString(36).slice(2, 8)}`,
    texto: contenido,
    fuente: texto(c.fuente, 'sans') || 'sans',
    vista: c.vista === 'trasera' ? 'trasera' : 'frontal',
    x: acotar(numero(c.x, 50), -LIMITE, LIMITE),
    y: acotar(numero(c.y, 50), -LIMITE, LIMITE),
    tamano: acotar(numero(c.tamano, 8), 1, 60),
    color: texto(c.color, '#0B0B0B') || '#0B0B0B',
    rotacion: numero(c.rotacion, 0),
    opacidad: acotar(numero(c.opacidad, 1), 0, 1),
    z: numero(c.z, indice),
    // Centrado es como se pintaban todos antes de que esto existiera: los
    // diseños ya guardados se siguen viendo exactamente igual.
    alineacion:
      c.alineacion === 'izquierda' || c.alineacion === 'derecha' ? c.alineacion : 'centro',
  }
}

/**
 * La foto del cliente, si el documento trae una utilizable.
 *
 * Sin URL no hay nada que enseñar, y dejar el campo a medias haría que el
 * estudio abriera en un lienzo vacío sin decir por qué.
 */
function normalizarPropio(crudo: unknown): MockupPropio | null {
  if (!crudo || typeof crudo !== 'object') return null

  const p = crudo as Record<string, unknown>
  const imagenUrl = texto(p.imagenUrl)
  if (!imagenUrl) return null

  const z = (p.zona ?? {}) as Record<string, unknown>
  const ancho = acotar(numero(z.ancho, 40), 4, 100)
  const alto = acotar(numero(z.alto, 40), 4, 100)

  return {
    nombre: texto(p.nombre, 'Mi mockup') || 'Mi mockup',
    imagenUrl,
    zona: {
      ancho,
      alto,
      x: acotar(numero(z.x, 30), 0, 100 - ancho),
      y: acotar(numero(z.y, 28), 0, 100 - alto),
    },
  }
}

/**
 * Rellena lo que falte al leer un diseño de la base de datos.
 *
 * Un diseño guardado hace semanas puede no tener campos añadidos después. Sin
 * esto el editor revienta con `undefined` en vez de mostrar lo que el usuario
 * sí guardó, que es mucho peor que perder un ajuste nuevo.
 */
export function normalizarDiseno(crudo: unknown): DisenoEstudio {
  if (!crudo || typeof crudo !== 'object') return disenoVacio()

  const d = crudo as Record<string, unknown>

  // Los disenos anteriores guardaban un color por cara. Se recupera el de la
  // cara frontal, que es el que el cliente estaba mirando al guardarlo.
  const carasViejas = (d.caras ?? {}) as Record<string, { color?: unknown } | undefined>
  const color =
    texto(d.color) ||
    texto(carasViejas.frontal?.color, COLOR_POR_DEFECTO) ||
    COLOR_POR_DEFECTO

  const logos = Array.isArray(d.logos)
    ? d.logos
        .map((l, i) => normalizarLogo(l, i))
        .filter((l): l is CapaLogo => l !== null)
    : []

  // Los disenos guardados antes de que existieran los textos no traen la
  // lista: sin este respaldo, el editor reventaria al recorrerla.
  const textos = Array.isArray(d.textos)
    ? d.textos
        .map((x, i) => normalizarTexto(x, i))
        .filter((x): x is CapaTexto => x !== null)
    : []

  return {
    version: 1,
    modeloId: typeof d.modeloId === 'string' ? d.modeloId : null,
    mockupId: typeof d.mockupId === 'string' ? d.mockupId : null,
    catalogoId: typeof d.catalogoId === 'string' ? d.catalogoId : null,
    areaId: typeof d.areaId === 'string' ? d.areaId : null,
    areaTraseraId: typeof d.areaTraseraId === 'string' ? d.areaTraseraId : null,
    propio: normalizarPropio(d.propio),
    color,
    logos,
    textos,
  }
}

// ---------------------------------------------------------------------------
// Contrato del visor 3D
//
// Vive aqui, y no junto a la implementacion, porque esa carpeta esta excluida
// de la comprobacion de tipos (ver componentes/estudio/visor/README.md). Este
// archivo es el unico punto en el que el resto del proyecto y el visor se
// ponen de acuerdo.
// ---------------------------------------------------------------------------

export interface PropsVisor {
  modelo: Modelo3D
  diseno: DisenoEstudio
  /**
   * Entrega una funcion que devuelve el lienzo como PNG en base64, o null si
   * todavia no hay nada que capturar. Se llama una vez, al montar.
   */
  alPoderCapturar?: (capturar: () => string | null) => void
  /** Se llama cuando el visor sabe en que estado esta. */
  alDiagnosticar?: (d: DiagnosticoVisor) => void

  // --- Arrastrar las capas sobre la prenda ---------------------------------
  //
  // El visor sabe DONDE se ha tocado la prenda, pero no puede editar el
  // diseno: el documento y su historial de deshacer viven en el estudio. Asi
  // que avisa, y el estudio decide.

  /**
   * Se ha agarrado una capa. El estudio la selecciona, para que los controles
   * de la derecha pasen a ser los de esa capa sin tener que buscarla en la
   * lista.
   */
  alAgarrarCapa?: (id: string) => void
  /** Centro nuevo de la capa mientras se arrastra, en % de la cara. */
  alMoverCapa?: (id: string, x: number, y: number) => void
  /** Se ha soltado. Cierra el paso del historial: un arrastre, un deshacer. */
  alSoltarCapa?: () => void
}

/**
 * Lo que el visor puede contar de si mismo.
 *
 * Existe porque diagnosticar el visor a distancia resulto muy caro: "no se ve
 * nada" puede ser que el .glb no cargue, que no se reconozcan las mallas, que
 * no se sustituyan los materiales o que las UVs se disparen, y cada causa se
 * arregla en un sitio distinto. Esto lo pone en pantalla en vez de en la
 * consola del navegador, que casi nadie abre.
 */
export interface DiagnosticoVisor {
  /** Mensaje de error si el modelo no llego a cargar. */
  error?: string
  /** Mallas encontradas al recorrer el modelo. */
  mallas?: number
  /** Mallas a las que se les puso la textura del diseno. */
  pintadas?: number
  /** Rango de las UVs tras aplicar el mapeo; deberia ser 0..1. */
  rangoUV?: { min: number; max: number }
  /** Como se esta mapeando la textura sobre la malla. */
  mapeo?: Mapeo
  /** Tamano del lienzo que alimenta la textura. */
  atlas?: string
}
