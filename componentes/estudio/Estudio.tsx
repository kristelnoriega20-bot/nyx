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
  LIMITE_POSICION,
  VISTAS,
  type Alineacion,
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
import {
  areaDe,
  areasDeVista,
  areaTraseraDe,
  buscarProductoCatalogo,
  CATALOGO,
  mockupDeCatalogo,
} from '@/lib/estudio/catalogo'
import { tenirProducto } from '@/lib/estudio/tenir'
import { tieneTrasera, type Mockup, type ZonaImpresion } from '@/lib/estudio/mockups'
import { textos } from '@/lib/textos'
import { ruta, type Idioma } from '@/lib/i18n'
import Visor from './Visor'
import LienzoProducto from './LienzoProducto'
import Icono, { type NombreIcono } from './Iconos'
import e from './Estudio.module.css'

/**
 * El estudio de diseño.
 *
 * Tres columnas, como cualquier editor: a la izquierda las herramientas, en
 * medio el producto y a la derecha las propiedades de lo que esté
 * seleccionado. Arriba, la galería de productos.
 *
 * LO QUE DECIDE SOBRE QUÉ SE ESTÁ DISEÑANDO
 *
 * El documento puede traer cuatro orígenes y mandan en este orden: la foto que
 * ha subido el cliente, un producto del catálogo, una foto que ha subido NYX
 * desde el panel, y por último un modelo 3D. Los cuatro —menos el 3D— llegan
 * al lienzo convertidos en el mismo `Mockup`, así que aquí abajo no hay cuatro
 * caminos sino dos: plano y 3D.
 */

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

/** Lo que tarda en guardarse solo tras el último cambio, en milisegundos. */
const ESPERA_AUTOGUARDADO = 2500

type Herramienta = 'producto' | 'logos' | 'texto' | 'capas'

const HERRAMIENTAS: { id: Herramienta; icono: NombreIcono }[] = [
  { id: 'producto', icono: 'producto' },
  { id: 'logos', icono: 'logo' },
  { id: 'texto', icono: 'texto' },
  { id: 'capas', icono: 'capas' },
]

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

/** ¿Es un color hex de seis cifras? Decide si el campo manual se aplica. */
function hexValido(valor: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(valor)
}

function acotar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor))
}

interface Props {
  modelos: Modelo3D[]
  /** Las fotos de producto que ha subido NYX desde el panel. */
  mockups: Mockup[]
  disenoInicial?: DisenoEstudio
  /** Token del diseño que se está retomando, si venía en la URL. */
  tokenInicial?: string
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
    iniciar(
      disenoInicial ??
        // Se abre en el primer producto del catálogo. Antes abría en el
        // modelo 3D, que es una camiseta de prueba, y daba la impresión de
        // que el estudio solo sabía hacer camisetas.
        disenoVacio({
          catalogoId: CATALOGO[0].id,
          color: CATALOGO[0].colorSugerido,
          modeloId: modelos[0]?.id ?? null,
        })
    )
  )

  const [vista, setVista] = useState<Vista>('frontal')
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [herramienta, setHerramienta] = useState<Herramienta>('producto')
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [aviso, setAviso] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [token, setToken] = useState<string | null>(tokenInicial ?? null)
  const [guardando, setGuardando] = useState(false)
  const [guardadoEn, setGuardadoEn] = useState<Date | null>(tokenInicial ? new Date() : null)
  const [diagnostico, setDiagnostico] = useState<DiagnosticoVisor>({})
  const [zoom, setZoom] = useState(1)
  const [ajustandoArea, setAjustandoArea] = useState(false)
  const [arrastrandoArchivo, setArrastrandoArchivo] = useState(false)
  const [desborda, setDesborda] = useState(false)

  const router = useRouter()
  const capturarRef = useRef<(() => string | null) | null>(null)
  const entradaLogo = useRef<HTMLInputElement>(null)
  const entradaMockup = useRef<HTMLInputElement>(null)
  const escenarioRef = useRef<HTMLDivElement>(null)

  const diseno = historial.presente

  /**
   * El diseño de AHORA, para las devoluciones de llamada del lienzo.
   *
   * Durante un arrastre llegan varios avisos entre dos renderizados, y una
   * función creada con `useCallback` ve el diseño del renderizado en el que
   * nació. Para editar basta con partir del presente del historial; esto hace
   * falta solo para LEER el tamaño de partida al empezar a escalar.
   */
  const disenoRef = useRef(diseno)
  disenoRef.current = diseno

  const alDiagnosticar = useCallback((d: DiagnosticoVisor) => {
    setDiagnostico((previo) => ({ ...previo, ...d }))
  }, [])

  /**
   * Único punto por el que pasa cualquier edición. Si alguna ruta escribiera el
   * estado por su cuenta, deshacer saltaría a un punto que nunca existió.
   */
  const editar = useCallback((siguiente: DisenoEstudio, fusionar = false) => {
    setHistorial((h) => aplicar(h, siguiente, fusionar))
  }, [])

  // --- Qué producto hay delante --------------------------------------------

  const productoCat = useMemo(
    () => buscarProductoCatalogo(diseno.catalogoId),
    [diseno.catalogoId]
  )

  const mockupNyx = useMemo(
    () => (diseno.mockupId ? (mockups.find((m) => m.id === diseno.mockupId) ?? null) : null),
    [mockups, diseno.mockupId]
  )

  const modelo = useMemo(
    () => modelos.find((m) => m.id === diseno.modeloId) ?? modelos[0] ?? null,
    [modelos, diseno.modeloId]
  )

  /**
   * El producto, ya convertido en algo que el lienzo sepa pintar.
   *
   * Un `catalogoId` o un `mockupId` que ya no existen —NYX borró esa foto del
   * panel, o se renombró un producto— caen a null y el estudio sigue hacia
   * abajo en la lista en vez de quedarse con un lienzo en blanco.
   */
  /**
   * La foto del producto, ya teñida del color elegido.
   *
   * Teñir necesita un canvas, así que no puede salir de un `useMemo`: va en
   * un efecto y entra cuando está. Hasta entonces se usa la foto en blanco,
   * que es la que ya está en la caché del navegador, de modo que el producto
   * aparece al instante y lo único que llega tarde es el color.
   *
   * `vivo` corta el camino a una respuesta vieja: al pasar rápido por varios
   * colores, la primera en empezar no es siempre la primera en terminar, y
   * sin esto el producto se quedaría del color por el que se pasó.
   */
  const [fotoTenida, setFotoTenida] = useState<string | null>(null)
  /** La de atrás, para los productos que la tienen. */
  const [fotoTraseraTenida, setFotoTraseraTenida] = useState<string | null>(null)

  useEffect(() => {
    if (!productoCat) {
      setFotoTenida(null)
      setFotoTraseraTenida(null)
      return
    }
    const tinte = productoCat.recolorable ? diseno.color : productoCat.colorSugerido
    const atras = productoCat.trasera
    let vivo = true

    setFotoTraseraTenida(null)

    // Las dos caras se tiñen del MISMO color y a la vez. Por separado se vería
    // la espalda cambiar un instante después del frente al mover la paleta,
    // que es justo el momento en el que se están comparando las dos.
    void Promise.all([
      tenirProducto(productoCat.foto, tinte),
      atras ? tenirProducto(atras.foto, tinte) : Promise.resolve(null),
    ]).then(([frente, espalda]) => {
      if (!vivo) return
      setFotoTenida(frente)
      setFotoTraseraTenida(espalda)
    })

    return () => {
      vivo = false
    }
  }, [productoCat, diseno.color])

  const mockup: Mockup | null = useMemo(() => {
    if (diseno.propio) {
      return {
        id: 'propio',
        nombre: diseno.propio.nombre,
        frontal: { imagenUrl: diseno.propio.imagenUrl, zona: diseno.propio.zona },
        trasera: null,
      }
    }
    if (productoCat) {
      return mockupDeCatalogo(
        productoCat,
        fotoTenida ?? productoCat.foto,
        diseno.areaId,
        fotoTraseraTenida,
        diseno.areaTraseraId
      )
    }
    return mockupNyx
  }, [
    diseno.propio,
    diseno.areaId,
    diseno.areaTraseraId,
    productoCat,
    fotoTenida,
    fotoTraseraTenida,
    mockupNyx,
  ])

  /**
   * Las áreas de impresión DE LA CARA QUE SE ESTÁ MIRANDO.
   *
   * Las de delante y las de atrás no son las mismas, así que la lista cambia
   * al pasar de una cara a otra. Enseñar las tres de delante mientras se mira
   * la espalda ofrecería colocar un logo en «pecho izquierdo» sobre una
   * espalda, que no es un sitio.
   */
  const areas = useMemo(
    () => (productoCat ? areasDeVista(productoCat, vista) : []),
    [productoCat, vista]
  )

  const areaActual = useMemo(() => {
    if (!productoCat) return null
    return vista === 'trasera'
      ? areaTraseraDe(productoCat, diseno.areaTraseraId)
      : areaDe(productoCat, diseno.areaId)
  }, [productoCat, vista, diseno.areaId, diseno.areaTraseraId])

  /** Las pestañas de cara solo sirven si hay dos caras que mirar. */
  const hayDosCaras = mockup ? tieneTrasera(mockup) : true

  /**
   * Hasta dónde llegan los deslizadores de posición, y qué número enseñan.
   *
   * Una capa se coloca en % del RECUADRO imprimible, y desde que se puede
   * sacar del recuadro ese % se sale de cien: en la camiseta, el bajo cae
   * sobre el 210%. Un deslizador de 0 a 100 se quedaba clavado en el tope
   * marcando «210%», que no dice nada y además no deja volver a mover la
   * capa desde el panel.
   *
   * Así que el recorrido se calcula de modo que cubra la FOTO entera, y el
   * número que se enseña es el sitio sobre la foto —0% arriba, 100% abajo—,
   * que es lo único que el cliente puede reconocer mirando la pantalla.
   */
  const limites = useMemo(() => {
    const zona = mockup
      ? (vista === 'trasera' && mockup.trasera ? mockup.trasera : mockup.frontal).zona
      : { x: 0, y: 0, ancho: 100, alto: 100 }

    const eje = (inicio: number, largo: number) =>
      largo > 0
        ? {
            min: (-inicio / largo) * 100,
            max: ((100 - inicio) / largo) * 100,
            enLaFoto: (v: number) => inicio + (v / 100) * largo,
          }
        : { min: 0, max: 100, enLaFoto: (v: number) => v }

    return { x: eje(zona.x, zona.ancho), y: eje(zona.y, zona.alto) }
  }, [mockup, vista])

  /** El color solo se puede cambiar donde pinta algo. */
  const hayColor = Boolean((productoCat && productoCat.recolorable) || (!mockup && modelo))

  // Al cambiar a un producto sin reverso, la cara vuelve al frente: si no, el
  // cliente se queda mirando un lienzo en el que su logo no está.
  useEffect(() => {
    if (!hayDosCaras && vista !== 'frontal') setVista('frontal')
  }, [hayDosCaras, vista])

  // --- Elegir producto ------------------------------------------------------

  const elegirCatalogo = (id: string) => {
    const p = buscarProductoCatalogo(id)
    editar({
      ...diseno,
      catalogoId: id,
      // El área vuelve a la principal del producto nuevo: la del anterior
      // puede no existir aquí, y heredarla dejaría el logo en un sitio que
      // el cliente no eligió.
      areaId: null,
      areaTraseraId: null,
      mockupId: null,
      propio: null,
      color: p && !p.recolorable ? p.colorSugerido : diseno.color,
    })
  }

  const elegirMockupNyx = (id: string) =>
    editar({
      ...diseno,
      mockupId: id,
      catalogoId: null,
      areaId: null,
      areaTraseraId: null,
      propio: null,
    })

  const elegirModelo = (id: string) =>
    editar({
      ...diseno,
      modeloId: id,
      catalogoId: null,
      mockupId: null,
      areaId: null,
      areaTraseraId: null,
      propio: null,
    })

  const quitarPropio = () => {
    setAjustandoArea(false)
    editar({ ...diseno, propio: null, catalogoId: CATALOGO[0].id, areaId: null, areaTraseraId: null })
  }

  const cambiarArea = (zona: ZonaImpresion) => {
    if (!diseno.propio) return
    editar({ ...diseno, propio: { ...diseno.propio, zona } }, true)
  }

  // --- Operaciones sobre el diseño -----------------------------------------

  const cambiarColor = (color: string) => editar({ ...diseno, color })

  const cambiarLogo = (id: string, patch: Partial<CapaLogo>, fusionar = false) =>
    editar(
      { ...diseno, logos: diseno.logos.map((l) => (l.id === id ? { ...l, ...patch } : l)) },
      fusionar
    )

  const cambiarTexto = (id: string, patch: Partial<CapaTexto>, fusionar = false) =>
    editar(
      {
        ...diseno,
        textos: (diseno.textos ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
      },
      fusionar
    )

  const logoActivo = diseno.logos.find((l) => l.id === seleccionado) ?? null
  const textoActivo = (diseno.textos ?? []).find((x) => x.id === seleccionado) ?? null
  const haySeleccion = Boolean(logoActivo || textoActivo)

  /** El z más alto del diseño; lo nuevo se apila encima de todo. */
  const zMaximo = () =>
    Math.max(
      0,
      ...diseno.logos.map((l) => l.z),
      ...(diseno.textos ?? []).map((x) => x.z)
    )

  /** Logos y textos en una sola lista, de arriba abajo, como se ven. */
  const capas = useMemo(
    () =>
      [
        ...diseno.logos.map((l) => ({
          id: l.id,
          z: l.z,
          vista: l.vista,
          nombre: l.nombre,
          miniatura: l.url,
        })),
        ...(diseno.textos ?? []).map((x) => ({
          id: x.id,
          z: x.z,
          vista: x.vista,
          nombre: x.texto.split('\n')[0] || t.estudio.texto,
          miniatura: null,
        })),
      ].sort((a, b) => b.z - a.z),
    [diseno.logos, diseno.textos, t]
  )

  const anadirLogo = (url: string, nombre: string) => {
    const nuevo: CapaLogo = {
      id: crypto.randomUUID(),
      url,
      nombre,
      vista,
      x: 50,
      y: 50,
      ancho: 45,
      rotacion: 0,
      opacidad: 1,
      z: zMaximo() + 1,
    }
    editar({ ...diseno, logos: [...diseno.logos, nuevo] })
    setSeleccionado(nuevo.id)
    setHerramienta('logos')
  }

  const anadirTexto = () => {
    const nuevo: CapaTexto = {
      id: crypto.randomUUID(),
      texto: t.estudio.textoPorDefecto,
      fuente: 'sans',
      vista,
      x: 50,
      y: 55,
      tamano: 14,
      // Negro o blanco según el fondo, para que se vea desde el primer momento
      // en vez de aparecer invisible sobre una prenda del mismo color.
      color: esClaro(diseno.color) ? '#0B0B0B' : '#FFFFFF',
      rotacion: 0,
      opacidad: 1,
      z: zMaximo() + 1,
      alineacion: 'centro',
    }
    editar({ ...diseno, textos: [...(diseno.textos ?? []), nuevo] })
    setSeleccionado(nuevo.id)
    setHerramienta('texto')
  }

  const borrarCapa = (id: string) => {
    editar({
      ...diseno,
      logos: diseno.logos.filter((l) => l.id !== id),
      textos: (diseno.textos ?? []).filter((x) => x.id !== id),
    })
    if (seleccionado === id) setSeleccionado(null)
  }

  /**
   * Duplica la capa y deja la copia un poco desplazada.
   *
   * Desplazada a propósito: una copia exactamente encima del original parece
   * que no ha pasado nada, y el cliente pulsa el botón otra vez.
   */
  const duplicarCapa = (id: string) => {
    const z = zMaximo() + 1
    const logo = diseno.logos.find((l) => l.id === id)

    if (logo) {
      const copia: CapaLogo = {
        ...logo,
        id: crypto.randomUUID(),
        x: acotar(logo.x + 5, -LIMITE_POSICION, LIMITE_POSICION),
        y: acotar(logo.y + 5, -LIMITE_POSICION, LIMITE_POSICION),
        z,
      }
      editar({ ...diseno, logos: [...diseno.logos, copia] })
      setSeleccionado(copia.id)
      return
    }

    const capaTexto = (diseno.textos ?? []).find((x) => x.id === id)
    if (!capaTexto) return

    const copia: CapaTexto = {
      ...capaTexto,
      id: crypto.randomUUID(),
      x: acotar(capaTexto.x + 5, -LIMITE_POSICION, LIMITE_POSICION),
      y: acotar(capaTexto.y + 5, -LIMITE_POSICION, LIMITE_POSICION),
      z,
    }
    editar({ ...diseno, textos: [...(diseno.textos ?? []), copia] })
    setSeleccionado(copia.id)
  }

  /**
   * Sube o baja una capa en el apilado.
   *
   * Se INTERCAMBIAN los dos z, no se renumera la lista entera: dos escrituras
   * en vez de todas, y si dos capas compartían z el intercambio las separa en
   * vez de dejarlas pegadas para siempre.
   */
  const moverEnPila = (id: string, direccion: 1 | -1) => {
    // `capas` va de arriba abajo, así que «subir» es ir hacia el índice menor.
    const i = capas.findIndex((c) => c.id === id)
    const j = i + (direccion === 1 ? -1 : 1)
    if (i < 0 || j < 0 || j >= capas.length) return

    const zA = capas[i].z
    const zB = capas[j].z
    const nuevoZ = (capaId: string, z: number) =>
      capaId === capas[i].id ? zB : capaId === capas[j].id ? zA : z

    editar({
      ...diseno,
      logos: diseno.logos.map((l) => ({ ...l, z: nuevoZ(l.id, l.z) })),
      textos: (diseno.textos ?? []).map((x) => ({ ...x, z: nuevoZ(x.id, x.z) })),
    })
  }

  const centrar = (eje: 'x' | 'y') => {
    if (logoActivo) cambiarLogo(logoActivo.id, { [eje]: 50 })
    else if (textoActivo) cambiarTexto(textoActivo.id, { [eje]: 50 })
  }

  const seleccionarCapa = (id: string) => {
    setSeleccionado(id)
    const capa =
      diseno.logos.find((l) => l.id === id) ?? (diseno.textos ?? []).find((x) => x.id === id)
    if (capa) setVista(capa.vista)
  }

  // --- Gestos sobre el lienzo ----------------------------------------------

  /** ¿El próximo movimiento abre un paso nuevo en el historial? */
  const primerMovimiento = useRef(true)

  /** El tamaño que tenía la capa al empezar a escalarla. */
  const baseEscala = useRef<{ id: string; ancho: number; tamano: number } | null>(null)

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

  /**
   * Aplica un cambio a la capa que se está arrastrando.
   *
   * El primer movimiento apila un paso y los siguientes lo sustituyen: así
   * deshacer devuelve la capa de un golpe a donde estaba antes del arrastre,
   * en vez de recorrerlo al revés treinta veces.
   *
   * Se parte del presente del historial y no de `diseno`, que es el de este
   * renderizado: durante un arrastre llegan varios movimientos entre dos
   * renderizados y el segundo escribiría sobre una copia ya vieja.
   */
  const editarArrastrando = useCallback(
    (id: string, logo: Partial<CapaLogo>, texto: Partial<CapaTexto>) => {
      const fusionar = !primerMovimiento.current
      primerMovimiento.current = false

      setHistorial((h) =>
        aplicar(
          h,
          {
            ...h.presente,
            logos: h.presente.logos.map((l) => (l.id === id ? { ...l, ...logo } : l)),
            textos: (h.presente.textos ?? []).map((c) =>
              c.id === id ? { ...c, ...texto } : c
            ),
          },
          fusionar
        )
      )
    },
    []
  )

  const moverCapa = useCallback(
    (id: string, x: number, y: number) => editarArrastrando(id, { x, y }, { x, y }),
    [editarArrastrando]
  )

  /**
   * Escalar llega como un FACTOR respecto al tamaño que tenía al agarrar, no
   * como un tamaño nuevo.
   *
   * El lienzo sabe cuánto se ha movido el dedo, pero no si lo que tiene
   * debajo es un logo —que se mide por el ancho— o un texto —que se mide por
   * la altura de la letra—. Así que manda la proporción y aquí se decide
   * sobre qué se aplica. El tamaño de partida se apunta en el primer aviso
   * del gesto y no se vuelve a leer: tomándolo del diseño en cada movimiento,
   * cada paso multiplicaría al anterior y el logo se dispararía.
   */
  const escalarCapa = useCallback(
    (id: string, factor: number) => {
      if (baseEscala.current?.id !== id) {
        const d = disenoRef.current
        const l = d.logos.find((c) => c.id === id)
        const x = (d.textos ?? []).find((c) => c.id === id)
        baseEscala.current = { id, ancho: l?.ancho ?? 25, tamano: x?.tamano ?? 10 }
      }

      const base = baseEscala.current

      editarArrastrando(
        id,
        { ancho: acotar(base.ancho * factor, 2, 200) },
        { tamano: acotar(base.tamano * factor, 2, 100) }
      )
    },
    [editarArrastrando]
  )

  const rotarCapa = useCallback(
    (id: string, rotacion: number) => editarArrastrando(id, { rotacion }, { rotacion }),
    [editarArrastrando]
  )

  const soltarCapa = useCallback(() => {
    primerMovimiento.current = true
    baseEscala.current = null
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

      if (imagen.temporal) setAviso(t.estudio.imagenTemporal)
    } catch (error) {
      setAviso(error instanceof ErrorImagen ? error.message : t.estudio.errorImagen)
    } finally {
      setSubiendo(false)
    }
  }

  /**
   * La foto del cliente pasa a ser el producto.
   *
   * El recuadro nace centrado y se abre el modo de ajuste: NYX no ha visto esa
   * foto, así que no hay forma de adivinar dónde se imprime, y un recuadro en
   * el sitio equivocado sin avisar sería peor que no ponerlo.
   */
  const usarMockupPropio = (imagenUrl: string, nombre: string) => {
    editar({
      ...diseno,
      propio: { nombre, imagenUrl, zona: { x: 30, y: 28, ancho: 40, alto: 40 } },
      catalogoId: null,
      mockupId: null,
      areaId: null,
      areaTraseraId: null,
    })
    setAjustandoArea(true)
    setHerramienta('producto')
    setPanelAbierto(true)
  }

  const soltarArchivo = (ev: React.DragEvent, comoMockup: boolean) => {
    ev.preventDefault()
    setArrastrandoArchivo(false)

    const archivo = ev.dataTransfer.files?.[0]
    if (!archivo) return

    void conArchivo(archivo, comoMockup ? usarMockupPropio : anadirLogo)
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
      // Con el idioma delante: sin él, abrir el estudio en español y tener un
      // diseño recordado mandaba al inglés nada más entrar, antes de tocar
      // nada. Era lo que hacía que pulsar «ES» pareciera no funcionar.
      if (recordado) router.replace(`${ruta('/estudio', idioma)}?d=${encodeURIComponent(recordado)}`)
    } catch {
      // Ventana privada o almacenamiento bloqueado: se empieza en blanco.
    }
  }, [tokenInicial, router, idioma])

  const guardar = useCallback(
    async (conVistaPrevia = true): Promise<string | null> => {
      setGuardando(true)
      setAviso('')

      try {
        // La miniatura cuesta componer el producto entero a tamaño completo y
        // subirlo. Al guardar a mano vale la pena; al guardar solo, cada dos
        // segundos y medio, no: sería la operación más cara del estudio
        // repetida sin que nadie la haya pedido.
        const png = conVistaPrevia ? (capturarRef.current?.() ?? null) : null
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
        //
        // CON EL IDIOMA DELANTE. Esta línea decía «/estudio» a secas, que es
        // la dirección inglesa, así que al estudio en español le bastaba con
        // guardarse solo —cada dos segundos y medio— para dejar al cliente en
        // /estudio sin el /es. Pulsar «ES» parecía no hacer nada: la página
        // abría en español y se volvía al inglés sola. Y el enlace que se
        // comparte para recuperar el diseño salía siempre en inglés.
        window.history.replaceState(
          null,
          '',
          `${ruta('/estudio', idioma)}?d=${encodeURIComponent(resultado.token)}`
        )

        return resultado.token
      } finally {
        setGuardando(false)
      }
    },
    [diseno, token, t, idioma]
  )

  /**
   * Guardado automático.
   *
   * Lo pidió el cliente, y resuelve el miedo que tiene cualquiera a pasar
   * media hora colocando un logo y perderlo al cerrar sin querer. Espera a que
   * pare la mano: guardar en cada movimiento del ratón sería una llamada por
   * cuadro durante un arrastre.
   *
   * No se guarda el diseño en blanco con el que se abre: crearía un diseño
   * vacío en la base por cada visita a la página, y le pondría a cada visitante
   * un `?d=` que no lleva a nada suyo.
   */
  const disenoGuardable = diseno.logos.length > 0 || (diseno.textos ?? []).length > 0

  useEffect(() => {
    if (!hayAlmacenamiento() || !disenoGuardable) return

    const id = setTimeout(() => void guardar(false), ESPERA_AUTOGUARDADO)
    return () => clearTimeout(id)
    // `guardar` cambia con cada edición del diseño, que es justo cuando el
    // temporizador tiene que reiniciarse.
  }, [guardar, disenoGuardable])

  /** Guarda antes de ir al formulario: sin token, el pedido llegaría sin diseño. */
  const pedirCotizacion = async () => {
    const guardado = await guardar()

    if (!guardado) {
      setAviso(t.estudio.errorGuardarCotizar)
      return
    }

    router.push(`${ruta('/cotizar', idioma)}?diseno=${encodeURIComponent(guardado)}`)
  }

  const reiniciar = () => {
    if (!window.confirm(t.estudio.confirmarReinicio)) return

    setSeleccionado(null)
    setAjustandoArea(false)
    editar(
      disenoVacio({
        catalogoId: diseno.catalogoId,
        mockupId: diseno.mockupId,
        modeloId: diseno.modeloId,
        areaId: diseno.areaId,
        areaTraseraId: diseno.areaTraseraId,
        color: diseno.color,
      })
    )
  }

  // --- Exportar -------------------------------------------------------------

  const exportar = () => {
    const png = capturarRef.current?.()
    if (!png) {
      setAviso(t.estudio.abreEl3D)
      return
    }
    const enlace = document.createElement('a')
    enlace.href = png
    enlace.download = mockup ? 'nyx-mockup.png' : 'nyx-diseno-4-vistas.png'
    enlace.click()
  }

  const pantallaCompleta = () => {
    const caja = escenarioRef.current
    if (!caja) return

    if (document.fullscreenElement) void document.exitFullscreen()
    else void caja.requestFullscreen?.()
  }

  // --- Interfaz -------------------------------------------------------------

  const nombreProducto = productoCat
    ? (t.estudio.productos[productoCat.id] ?? productoCat.nombre)
    : diseno.propio
      ? diseno.propio.nombre
      : mockupNyx
        ? mockupNyx.nombre
        : (modelo?.nombre ?? '')

  return (
    <div className={e.estudio}>
      {/* ------------------------------------------------------- Cabecera */}
      <header className={e.cabecera}>
        <div>
          <span className={e.antetitulo}>{t.estudio.antetitulo}</span>
          <h1 className={e.titulo}>{t.estudio.titulo}</h1>
          <p className={e.pista}>{t.estudio.intro}</p>
        </div>

        <div className={e.barra}>
          <div className={e.grupoIconos}>
            <button
              type="button"
              className={e.botonIcono}
              onClick={() => setHistorial(deshacer)}
              disabled={!puedeDeshacer(historial)}
              title={t.estudio.deshacer}
              aria-label={t.estudio.deshacer}
            >
              <Icono nombre="deshacer" />
            </button>
            <button
              type="button"
              className={e.botonIcono}
              onClick={() => setHistorial(rehacer)}
              disabled={!puedeRehacer(historial)}
              title={t.estudio.rehacer}
              aria-label={t.estudio.rehacer}
            >
              <Icono nombre="rehacer" />
            </button>
            <button
              type="button"
              className={e.botonIcono}
              onClick={reiniciar}
              title={t.estudio.reiniciar}
              aria-label={t.estudio.reiniciar}
            >
              <Icono nombre="reiniciar" />
            </button>
          </div>

          <button type="button" className={e.botonTenue} onClick={exportar}>
            <Icono nombre="descargar" />
            {mockup ? t.estudio.exportarMockup : t.estudio.exportar}
          </button>
          <button
            type="button"
            className={e.botonTenue}
            onClick={() => void guardar()}
            disabled={guardando || !hayAlmacenamiento()}
          >
            <Icono nombre="guardar" />
            {guardando ? t.estudio.guardando : t.estudio.guardar}
          </button>
          <button
            type="button"
            className={e.boton}
            onClick={() => void pedirCotizacion()}
            disabled={guardando}
          >
            <Icono nombre="cotizar" />
            {guardando ? t.estudio.guardando : t.estudio.cotizar}
          </button>
        </div>
      </header>

      {aviso && <div className={e.aviso}>{aviso}</div>}

      {/* -------------------------------------------------------- Galería */}
      <section className={e.galeria}>
        <h2 className={e.tituloPaso}>
          <span className={e.numeroPaso}>1</span>
          {t.estudio.pasoProducto}
        </h2>

        <div className={e.tiraProductos}>
          {CATALOGO.map((p) => (
            <button
              key={p.id}
              type="button"
              className={e.tarjetaProducto}
              data-activa={!diseno.propio && diseno.catalogoId === p.id}
              onClick={() => elegirCatalogo(p.id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={e.miniProducto}
                src={p.sello}
                alt=""
              />
              <span className={e.nombreProducto}>{t.estudio.productos[p.id] ?? p.nombre}</span>
            </button>
          ))}

          {/* Las fotos que sube NYX van después del catálogo y antes del 3D:
              son productos reales suyos, pero el catálogo es lo que hay
              siempre y tiene que abrir la fila. */}
          {mockups.map((m) => (
            <button
              key={m.id}
              type="button"
              className={e.tarjetaProducto}
              data-activa={!diseno.propio && diseno.mockupId === m.id}
              onClick={() => elegirMockupNyx(m.id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={e.miniProducto} src={m.frontal.imagenUrl} alt="" />
              <span className={e.nombreProducto}>{m.nombre}</span>
            </button>
          ))}

          {modelos.map((m) => (
            <button
              key={m.id}
              type="button"
              className={e.tarjetaProducto}
              data-activa={!mockup && diseno.modeloId === m.id}
              onClick={() => elegirModelo(m.id)}
            >
              <span className={e.miniTexto}>3D</span>
              <span className={e.nombreProducto}>{m.nombre}</span>
            </button>
          ))}

          {/* ---------------------------------------------- Mockup propio */}
          <input
            ref={entradaMockup}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(ev) => void conArchivo(ev.target.files?.[0], usarMockupPropio)}
          />
          <button
            type="button"
            className={`${e.tarjetaProducto} ${e.tarjetaSubir}`}
            data-activa={Boolean(diseno.propio)}
            data-soltando={arrastrandoArchivo}
            onClick={() => entradaMockup.current?.click()}
            onDragOver={(ev) => {
              ev.preventDefault()
              setArrastrandoArchivo(true)
            }}
            onDragLeave={() => setArrastrandoArchivo(false)}
            onDrop={(ev) => soltarArchivo(ev, true)}
            disabled={subiendo}
          >
            {diseno.propio ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={e.miniProducto} src={diseno.propio.imagenUrl} alt="" />
                <span className={e.nombreProducto}>{t.estudio.tuMockup}</span>
              </>
            ) : (
              <>
                <span className={e.miniSubir}>
                  <Icono nombre="subirArchivo" tamano={22} />
                </span>
                <span className={e.nombreProducto}>
                  {subiendo ? t.estudio.subiendoImagen : t.estudio.tuMockup}
                </span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* ---------------------------------------------------------- Cuerpo */}
      <div className={e.cuerpo}>
        {/* ------------------------------------------------- Rail de tools */}
        <nav className={e.rail} aria-label={t.estudio.herramientasTitulo}>
          {HERRAMIENTAS.map((h) => (
            <button
              key={h.id}
              type="button"
              className={e.railBoton}
              data-activa={herramienta === h.id}
              onClick={() => {
                // En el móvil el panel es una hoja que sube desde abajo: tocar
                // la herramienta que ya estaba abierta la cierra, que es lo
                // que hace cualquier hoja de este tipo.
                setPanelAbierto(herramienta === h.id ? !panelAbierto : true)
                setHerramienta(h.id)
              }}
            >
              <Icono nombre={h.icono} tamano={19} />
              <span>{t.estudio.herramientas[h.id]}</span>
            </button>
          ))}
        </nav>

        {/* ------------------------------------------------------ Escenario */}
        <div className={e.escenario} ref={escenarioRef}>
          <div className={e.barraEscenario}>
            {hayDosCaras && (
              <div className={e.pestanas}>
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
              </div>
            )}

            <span className={e.nombreEnBarra}>{nombreProducto}</span>

            <div className={e.grupoIconos}>
              <button
                type="button"
                className={e.botonIcono}
                onClick={() => setZoom((z) => acotar(z / 1.25, 1, 4))}
                disabled={zoom <= 1}
                title={t.estudio.alejar}
                aria-label={t.estudio.alejar}
              >
                <Icono nombre="menos" />
              </button>
              <span className={e.valorZoom}>{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className={e.botonIcono}
                onClick={() => setZoom((z) => acotar(z * 1.25, 1, 4))}
                disabled={zoom >= 4}
                title={t.estudio.acercar}
                aria-label={t.estudio.acercar}
              >
                <Icono nombre="mas" />
              </button>
              <button
                type="button"
                className={e.botonIcono}
                onClick={() => setZoom(1)}
                disabled={zoom === 1}
                title={t.estudio.encuadrar}
                aria-label={t.estudio.encuadrar}
              >
                <Icono nombre="encuadrar" />
              </button>
              <button
                type="button"
                className={e.botonIcono}
                onClick={pantallaCompleta}
                title={t.estudio.pantallaCompleta}
                aria-label={t.estudio.pantallaCompleta}
              >
                <Icono nombre="pantalla" />
              </button>
            </div>
          </div>

          <div
            className={e.lienzo}
            data-soltando={arrastrandoArchivo}
            onDragOver={(ev) => {
              ev.preventDefault()
              setArrastrandoArchivo(true)
            }}
            onDragLeave={() => setArrastrandoArchivo(false)}
            onDrop={(ev) => soltarArchivo(ev, false)}
          >
            {/* Sobre una foto no hay nada que girar ni que iluminar, así que
                tampoco hace falta cargar three: el producto se pinta en un
                canvas normal y el megabyte del visor 3D no entra. */}
            {mockup ? (
              <LienzoProducto
                mockup={mockup}
                diseno={diseno}
                vista={vista}
                seleccionado={seleccionado}
                zoom={zoom}
                ajustandoArea={ajustandoArea}
                alPoderCapturar={(f) => {
                  capturarRef.current = f
                }}
                alAgarrarCapa={agarrarCapa}
                alMoverCapa={moverCapa}
                alEscalarCapa={escalarCapa}
                alRotarCapa={rotarCapa}
                alSoltarCapa={soltarCapa}
                alDeseleccionar={() => setSeleccionado(null)}
                alCambiarArea={cambiarArea}
                alDesbordar={setDesborda}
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
              <div className={e.lienzoVacio}>{t.estudio.sinModelo}</div>
            )}

            {arrastrandoArchivo && <div className={e.soltarAqui}>{t.estudio.soltarLogo}</div>}
          </div>

          <p className={e.notaLienzo} data-aviso={desborda && !ajustandoArea}>
            {ajustandoArea
              ? t.estudio.notaAjustarArea
              : desborda
                ? t.estudio.avisoFuera
                : haySeleccion
                ? t.estudio.notaTiradores
                : mockup
                  ? t.estudio.notaMockup
                  : t.estudio.notaGirar}
          </p>
        </div>

        {/* ---------------------------------------------------------- Panel */}
        <aside className={e.panel} data-abierto={panelAbierto}>
          {/* ----------------------------------------------------- Producto */}
          {herramienta === 'producto' && (
            <>
              {hayColor && (
                <div className={e.bloque}>
                  <div className={e.tituloBloque}>{t.estudio.colorPrenda}</div>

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

                  {/* El campo HEX lo pidió el cliente, y resuelve un caso real:
                      una empresa que pide su prenda en el color exacto de su
                      marca, que no va a estar en ninguna paleta. */}
                  <div className={e.fila}>
                    <input
                      className={e.color}
                      type="color"
                      value={diseno.color}
                      onChange={(ev) => cambiarColor(ev.target.value)}
                      aria-label={t.estudio.colorPrenda}
                    />
                    <input
                      className={e.campoHex}
                      value={diseno.color.toUpperCase()}
                      maxLength={7}
                      spellCheck={false}
                      aria-label={t.estudio.hex}
                      onChange={(ev) => {
                        const v = ev.target.value.startsWith('#')
                          ? ev.target.value
                          : '#' + ev.target.value
                        if (hexValido(v)) cambiarColor(v)
                      }}
                    />
                  </div>
                </div>
              )}

              {areas.length > 1 && (
                <div className={e.bloque}>
                  <div className={e.tituloBloque}>{t.estudio.areaImpresion}</div>
                  <p className={e.notaBloque}>{t.estudio.notaArea}</p>

                  <div className={e.posiciones}>
                    {areas.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className={e.posicion}
                        data-activa={areaActual?.id === a.id}
                        onClick={() =>
                          editar(
                            vista === 'trasera'
                              ? { ...diseno, areaTraseraId: a.id }
                              : { ...diseno, areaId: a.id }
                          )
                        }
                      >
                        {t.estudio.areas[a.id] ?? a.nombre}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {diseno.propio && (
                <div className={e.bloque}>
                  <div className={e.tituloBloque}>{t.estudio.tuMockup}</div>
                  <p className={e.notaBloque}>{t.estudio.notaMockupPropio}</p>

                  <button
                    type="button"
                    className={ajustandoArea ? e.boton : e.archivo}
                    onClick={() => setAjustandoArea((a) => !a)}
                  >
                    <Icono nombre="marco" />
                    {ajustandoArea ? t.estudio.terminarArea : t.estudio.ajustarArea}
                  </button>

                  <button
                    type="button"
                    className={e.botonBorrar}
                    onClick={quitarPropio}
                    style={{ marginTop: 10 }}
                  >
                    {t.estudio.quitarMockup}
                  </button>
                </div>
              )}
            </>
          )}

          {/* -------------------------------------------------------- Logos */}
          {herramienta === 'logos' && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.logos}</div>
              <p className={e.notaBloque}>{t.estudio.notaLogos}</p>

              <input
                ref={entradaLogo}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                onChange={(ev) => void conArchivo(ev.target.files?.[0], anadirLogo)}
              />
              <button
                type="button"
                className={e.archivo}
                onClick={() => entradaLogo.current?.click()}
                disabled={subiendo}
              >
                <Icono nombre="subirArchivo" />
                {subiendo
                  ? t.estudio.subiendoImagen
                  : diseno.logos.length === 0
                    ? t.estudio.subirLogo
                    : t.estudio.anadirOtroLogo}
              </button>

              {diseno.logos.length === 0 && <p className={e.vacio}>{t.estudio.sinLogos}</p>}
            </div>
          )}

          {/* -------------------------------------------------------- Texto */}
          {herramienta === 'texto' && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.texto}</div>

              <button type="button" className={e.archivo} onClick={anadirTexto}>
                <Icono nombre="texto" />
                {(diseno.textos ?? []).length === 0
                  ? t.estudio.anadirTexto
                  : t.estudio.anadirOtroTexto}
              </button>

              {textoActivo && (
                <>
                  <textarea
                    className={e.campoTexto}
                    value={textoActivo.texto}
                    maxLength={200}
                    rows={2}
                    onChange={(ev) =>
                      cambiarTexto(textoActivo.id, { texto: ev.target.value }, true)
                    }
                    placeholder={t.estudio.escribeAqui}
                    style={{ width: '100%', margin: '14px 0 6px', resize: 'vertical' }}
                  />
                  <p className={e.notaBloque}>{t.estudio.saltoDeLinea}</p>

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

                  <span className={e.etiqueta}>{t.estudio.alineacion}</span>
                  <div className={e.grupoBotones}>
                    {(
                      [
                        ['izquierda', 'alinearIzq'],
                        ['centro', 'alinearCentro'],
                        ['derecha', 'alinearDer'],
                      ] as [Alineacion, NombreIcono][]
                    ).map(([valor, icono]) => (
                      <button
                        key={valor}
                        type="button"
                        className={e.botonGrupo}
                        data-activa={(textoActivo.alineacion ?? 'centro') === valor}
                        onClick={() => cambiarTexto(textoActivo.id, { alineacion: valor })}
                        title={t.estudio.alineaciones[valor]}
                        aria-label={t.estudio.alineaciones[valor]}
                      >
                        <Icono nombre={icono} />
                      </button>
                    ))}
                  </div>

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
                  </div>

                  <div className={e.paleta}>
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
                </>
              )}

              {!textoActivo && (diseno.textos ?? []).length === 0 && (
                <p className={e.vacio}>{t.estudio.sinTextos}</p>
              )}
            </div>
          )}

          {/* -------------------------------------------------------- Capas */}
          {herramienta === 'capas' && (
            <div className={e.bloque}>
              <div className={e.tituloBloque}>{t.estudio.capas}</div>
              <p className={e.notaBloque}>{t.estudio.notaCapas}</p>

              {capas.length === 0 ? (
                <p className={e.vacio}>{t.estudio.sinCapas}</p>
              ) : (
                <div className={e.listaCapas}>
                  {capas.map((c, i) => (
                    <div
                      key={c.id}
                      className={e.filaCapa}
                      data-seleccionada={seleccionado === c.id}
                    >
                      <button
                        type="button"
                        className={e.capa}
                        onClick={() => seleccionarCapa(c.id)}
                      >
                        {c.miniatura ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className={e.miniCapa} src={c.miniatura} alt="" />
                        ) : (
                          <span className={e.miniCapaTexto}>
                            <Icono nombre="texto" tamano={14} />
                          </span>
                        )}
                        <span className={e.nombreCapa}>{c.nombre}</span>
                        <span className={e.vistaCapa}>{t.estudio.vistas[c.vista]}</span>
                      </button>

                      <button
                        type="button"
                        className={e.botonIconoMini}
                        onClick={() => moverEnPila(c.id, 1)}
                        disabled={i === 0}
                        title={t.estudio.subirCapa}
                        aria-label={t.estudio.subirCapa}
                      >
                        <Icono nombre="subir" tamano={14} />
                      </button>
                      <button
                        type="button"
                        className={e.botonIconoMini}
                        onClick={() => moverEnPila(c.id, -1)}
                        disabled={i === capas.length - 1}
                        title={t.estudio.bajarCapa}
                        aria-label={t.estudio.bajarCapa}
                      >
                        <Icono nombre="bajar" tamano={14} />
                      </button>
                      <button
                        type="button"
                        className={e.botonIconoMini}
                        onClick={() => borrarCapa(c.id)}
                        title={t.estudio.eliminar}
                        aria-label={t.estudio.eliminar}
                      >
                        <Icono nombre="borrar" tamano={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------ Elemento seleccionado */}
          {/* Este bloque sale SIEMPRE, con cualquier herramienta abierta: lo
              que se está ajustando es lo que hay seleccionado en el lienzo, y
              esconderlo al cambiar de pestaña obligaría a volver atrás para
              subir dos puntos un logo. */}
          <div className={e.bloque}>
            <div className={e.tituloBloque}>{t.estudio.elemento}</div>

            {!haySeleccion ? (
              <p className={e.vacio}>{t.estudio.sinSeleccion}</p>
            ) : (
              <>
                <div className={e.grupoBotones}>
                  <button
                    type="button"
                    className={e.botonGrupo}
                    onClick={() => centrar('x')}
                    title={t.estudio.centrarH}
                    aria-label={t.estudio.centrarH}
                  >
                    <Icono nombre="centrarH" />
                  </button>
                  <button
                    type="button"
                    className={e.botonGrupo}
                    onClick={() => centrar('y')}
                    title={t.estudio.centrarV}
                    aria-label={t.estudio.centrarV}
                  >
                    <Icono nombre="centrarV" />
                  </button>
                  <button
                    type="button"
                    className={e.botonGrupo}
                    onClick={() => duplicarCapa(seleccionado!)}
                    title={t.estudio.duplicar}
                    aria-label={t.estudio.duplicar}
                  >
                    <Icono nombre="duplicar" />
                  </button>
                  <button
                    type="button"
                    className={e.botonGrupo}
                    onClick={() => moverEnPila(seleccionado!, 1)}
                    title={t.estudio.subirCapa}
                    aria-label={t.estudio.subirCapa}
                  >
                    <Icono nombre="subir" />
                  </button>
                  <button
                    type="button"
                    className={e.botonGrupo}
                    onClick={() => moverEnPila(seleccionado!, -1)}
                    title={t.estudio.bajarCapa}
                    aria-label={t.estudio.bajarCapa}
                  >
                    <Icono nombre="bajar" />
                  </button>
                  <button
                    type="button"
                    className={`${e.botonGrupo} ${e.botonGrupoBorrar}`}
                    onClick={() => borrarCapa(seleccionado!)}
                    title={t.estudio.eliminar}
                    aria-label={t.estudio.eliminar}
                  >
                    <Icono nombre="borrar" />
                  </button>
                </div>

                <span className={e.etiqueta}>{t.estudio.colocarEn}</span>
                <div className={e.posiciones}>
                  {POSICIONES.filter(
                    (p) => !p.vista || p.vista === (logoActivo ?? textoActivo)!.vista
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={e.posicion}
                      onClick={() =>
                        logoActivo
                          ? cambiarLogo(logoActivo.id, { x: p.x, y: p.y })
                          : cambiarTexto(textoActivo!.id, { x: p.x, y: p.y })
                      }
                    >
                      {t.estudio.posiciones[p.id] ?? p.nombre}
                    </button>
                  ))}
                </div>

                <Deslizador
                  etiqueta={t.estudio.tamano}
                  min={2}
                  max={logoActivo ? 120 : 60}
                  paso={0.5}
                  valor={logoActivo ? logoActivo.ancho : textoActivo!.tamano}
                  formato={(v) => `${Math.round(v)}%`}
                  alCambiar={(v) =>
                    logoActivo
                      ? cambiarLogo(logoActivo.id, { ancho: v }, true)
                      : cambiarTexto(textoActivo!.id, { tamano: v }, true)
                  }
                />

                <Deslizador
                  etiqueta={t.estudio.rotacion}
                  min={-180}
                  max={180}
                  paso={1}
                  valor={(logoActivo ?? textoActivo)!.rotacion}
                  formato={(v) => `${Math.round(v)}°`}
                  alCambiar={(v) =>
                    logoActivo
                      ? cambiarLogo(logoActivo.id, { rotacion: v }, true)
                      : cambiarTexto(textoActivo!.id, { rotacion: v }, true)
                  }
                />

                <Deslizador
                  etiqueta={t.estudio.horizontal}
                  min={limites.x.min}
                  max={limites.x.max}
                  paso={0.5}
                  valor={(logoActivo ?? textoActivo)!.x}
                  formato={(v) => `${Math.round(limites.x.enLaFoto(v))}%`}
                  alCambiar={(v) =>
                    logoActivo
                      ? cambiarLogo(logoActivo.id, { x: v }, true)
                      : cambiarTexto(textoActivo!.id, { x: v }, true)
                  }
                />

                <Deslizador
                  etiqueta={t.estudio.vertical}
                  min={limites.y.min}
                  max={limites.y.max}
                  paso={0.5}
                  valor={(logoActivo ?? textoActivo)!.y}
                  formato={(v) => `${Math.round(limites.y.enLaFoto(v))}%`}
                  alCambiar={(v) =>
                    logoActivo
                      ? cambiarLogo(logoActivo.id, { y: v }, true)
                      : cambiarTexto(textoActivo!.id, { y: v }, true)
                  }
                />

                <Deslizador
                  etiqueta={t.estudio.opacidad}
                  min={0}
                  max={1}
                  paso={0.01}
                  valor={(logoActivo ?? textoActivo)!.opacidad}
                  formato={(v) => `${Math.round(v * 100)}%`}
                  alCambiar={(v) =>
                    logoActivo
                      ? cambiarLogo(logoActivo.id, { opacidad: v }, true)
                      : cambiarTexto(textoActivo!.id, { opacidad: v }, true)
                  }
                />

                {hayDosCaras && (
                  <div className={e.fila}>
                    <span className={e.etiqueta}>{t.estudio.lado}</span>
                    <select
                      className={e.campoTexto}
                      value={(logoActivo ?? textoActivo)!.vista}
                      onChange={(ev) => {
                        const v = ev.target.value as Vista
                        if (logoActivo) cambiarLogo(logoActivo.id, { vista: v })
                        else cambiarTexto(textoActivo!.id, { vista: v })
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
                )}
              </>
            )}
          </div>

          {guardadoEn && (
            <p className={e.guardado}>
              {t.estudio.guardadoA}{' '}
              {/* La hora, en el reloj del idioma que se está leyendo. */}
              {guardadoEn.toLocaleTimeString(idioma === 'es' ? 'es-US' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              . {t.estudio.guardadoNota}
            </p>
          )}

          {!hayAlmacenamiento() && <p className={e.vacio}>{t.estudio.sinAlmacenamiento}</p>}

          {/* Diagnóstico del visor.
              Va en pantalla y no en la consola del navegador a propósito: «no
              se ve nada en el 3D» puede ser que el .glb no cargue, que no se
              reconozcan las mallas, que no se sustituyan los materiales o que
              las UVs se disparen, y cada causa se arregla en un sitio
              distinto. Sobre un producto plano no sale: habla de mallas, de
              UVs y de un atlas que ahí no existen. */}
          {!mockup && modelo && (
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
                  {diagnostico.atlas && <span>{diagnostico.atlas}</span>}
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Un deslizador con su rótulo y su valor
//
// Eran seis bloques de quince líneas calcados, y cada arreglo había que
// hacerlo seis veces. Aquí van una vez.
// ---------------------------------------------------------------------------

function Deslizador({
  etiqueta,
  min,
  max,
  paso,
  valor,
  formato,
  alCambiar,
}: {
  etiqueta: string
  min: number
  max: number
  paso: number
  valor: number
  formato: (valor: number) => string
  alCambiar: (valor: number) => void
}) {
  return (
    <div className={e.fila}>
      <span className={e.etiqueta}>{etiqueta}</span>
      <input
        className={e.deslizador}
        type="range"
        min={min}
        max={max}
        step={paso}
        value={valor}
        onChange={(ev) => alCambiar(Number(ev.target.value))}
      />
      <span className={e.valor}>{formato(valor)}</span>
    </div>
  )
}
