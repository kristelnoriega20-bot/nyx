import Image from 'next/image'
import e from './Logotipo.module.css'

/**
 * El logotipo de la marca: el ave, NYX y «Creations» debajo.
 *
 * NYX lo pidió así: «en todos lados donde dice NYX tiene que ir abajo
 * Creations en pequeño». El archivo del logo solo trae el ave y la palabra
 * NYX, así que «Creations» se escribe con texto en vez de retocar la imagen.
 * Sale mejor de las dos maneras: se lee nítido a cualquier tamaño y en
 * cualquier pantalla, y el día que cambie el logo no hay que rehacer nada.
 *
 * Vive fuera de componentes/sitio porque también lo usan el panel y la
 * pantalla de acceso: el sitio y el panel enseñaban el mismo logo desde cinco
 * sitios distintos, y así «Creations» no se queda fuera de ninguno.
 */
export default function Logotipo({
  ancho = 140,
  alto = 36,
  fondo = 'oscuro',
  prioritario = false,
  className,
}: {
  /** Medidas del archivo; la altura real la manda la hoja de estilos de quien lo usa. */
  ancho?: number
  alto?: number
  /**
   * Sobre qué está puesto.
   *
   * No es un capricho de color: son DOS ARCHIVOS. El de fondo oscuro trae la
   * palabra NYX en blanco y sobre blanco no se ve nada; el de fondo claro la
   * trae en negro. Elegir mal deja el logo invisible, no feo.
   */
  fondo?: 'oscuro' | 'claro'
  prioritario?: boolean
  className?: string
}) {
  const enOscuro = fondo === 'oscuro'

  return (
    <span className={`${e.logotipo} ${className ?? ''}`} data-fondo={fondo}>
      <Image
        src={enOscuro ? '/assets/nyx-logo-dark.png' : '/assets/nyx-logo.jpeg'}
        /* El texto alternativo lleva el nombre entero: quien no ve la imagen
           tiene que leer el nombre del negocio, no solo las tres letras. */
        alt="NYX Creations"
        width={ancho}
        height={alto}
        priority={prioritario}
      />

      {/* aria-hidden porque el nombre ya va entero en el alt de la imagen: sin
          esto, un lector de pantalla diría «NYX Creations Creations». */}
      <span className={e.creations} aria-hidden="true">
        Creations
      </span>
    </span>
  )
}
