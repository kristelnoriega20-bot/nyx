/**
 * Los iconos del estudio.
 *
 * Trazados sueltos y no una fuente de iconos ni un paquete: son veinte
 * dibujos de veinte palabras cada uno, y una dependencia para esto costaría
 * más de descargar que todo el estudio. Todos comparten rejilla de 24, trazo
 * de 1.8 y puntas redondeadas, que es lo que hace que se vean de la misma
 * familia.
 *
 * Van con `currentColor` para que hereden el color del botón: así el mismo
 * icono sirve en un botón dorado, en uno apagado y en uno deshabilitado sin
 * tener que repetirlo en tres tonos.
 */

export type NombreIcono =
  | 'producto'
  | 'logo'
  | 'texto'
  | 'capas'
  | 'deshacer'
  | 'rehacer'
  | 'mas'
  | 'menos'
  | 'encuadrar'
  | 'pantalla'
  | 'duplicar'
  | 'borrar'
  | 'subir'
  | 'bajar'
  | 'centrarH'
  | 'centrarV'
  | 'descargar'
  | 'guardar'
  | 'reiniciar'
  | 'cotizar'
  | 'subirArchivo'
  | 'alinearIzq'
  | 'alinearCentro'
  | 'alinearDer'
  | 'marco'

const TRAZOS: Record<NombreIcono, string> = {
  producto:
    'M8 4 5 5.5 3 7l2 3 2-1v10h10V9l2 1 2-3-2-1.5L16 4a4 4 0 0 1-8 0Z',
  logo: 'M4 5h16v14H4z M4 15l4.5-4.5L13 15l3-3 4 4 M9 9.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  texto: 'M5 6V4h14v2 M12 4v16 M9 20h6',
  capas: 'm12 3 9 5-9 5-9-5 9-5Z M3 13l9 5 9-5 M3 17l9 5 9-5',
  deshacer: 'M3 8h10a6 6 0 0 1 0 12H8 M7 4 3 8l4 4',
  rehacer: 'M21 8H11a6 6 0 0 0 0 12h5 M17 4l4 4-4 4',
  mas: 'M11 5v12 M5 11h12 M20 20l-4.5-4.5 M11 17a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z',
  menos: 'M5 11h12 M20 20l-4.5-4.5 M11 17a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z',
  encuadrar: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  pantalla: 'M8 4H4v4 M16 4h4v4 M8 20H4v-4 M16 20h4v-4',
  duplicar: 'M9 9h10v10H9z M5 15H4V5h10v1',
  borrar: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5',
  subir: 'M12 19V5 M6 11l6-6 6 6',
  bajar: 'M12 5v14 M6 13l6 6 6-6',
  centrarH: 'M12 3v18 M8 8H3l3-3 M16 8h5l-3-3 M8 16H3l3 3 M16 16h5l-3 3',
  centrarV: 'M3 12h18 M8 8V3l-3 3 M8 16v5l-3-3 M16 8V3l3 3 M16 16v5l3-3',
  descargar: 'M12 3v12 M7 11l5 5 5-5 M4 20h16',
  guardar: 'M5 4h11l4 4v12H5z M9 4v5h6V4 M8 20v-6h8v6',
  reiniciar: 'M20 12a8 8 0 1 1-2.5-5.8 M20 4v5h-5',
  cotizar: 'M6 3h9l4 4v14H6z M10 12h6 M10 16h6 M10 8h3',
  subirArchivo: 'M12 19V7 M7 11l5-5 5 5 M4 20h16',
  alinearIzq: 'M4 6h16 M4 12h10 M4 18h13',
  alinearCentro: 'M4 6h16 M7 12h10 M6 18h12',
  alinearDer: 'M4 6h16 M10 12h10 M7 18h13',
  marco: 'M4 4h16v16H4z M9 9h6v6H9z',
}

interface Props {
  nombre: NombreIcono
  /** En píxeles; por defecto el tamaño de un icono en un botón. */
  tamano?: number
}

export default function Icono({ nombre, tamano = 17 }: Props) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
