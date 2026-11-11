/**
 * Los iconos del sitio, UNA SOLA FAMILIA.
 *
 * Todos sobre la misma retícula de 24, el mismo grosor de trazo, las mismas
 * puntas redondeadas y sin relleno. Eso es lo que hace que un grupo de iconos
 * se vea como un juego y no como un recorta y pega de tres sitios distintos:
 * no es el dibujo, es que compartan grosor y tamaño.
 *
 * DIBUJADOS AQUÍ Y NO IMPORTADOS. Una librería de iconos trae mil para usar
 * ocho, y aunque el empaquetado quite los demás, añade una dependencia más que
 * actualizar en un proyecto que va a tocar poca gente. Ocho rutas de SVG
 * caben en un archivo.
 *
 * Heredan el color del texto y el tamaño se lo pone quien los usa —los
 * botones los dejan en 17 px—, así que el mismo icono sirve en un botón
 * dorado, en una fila de la ficha y en el buscador.
 */

export type NombreIcono =
  | 'flecha'
  | 'whatsapp'
  | 'buscar'
  | 'cerrar'
  | 'izquierda'
  | 'derecha'
  | 'lupa-mas'
  | 'etiqueta'

const RUTAS: Record<NombreIcono, React.ReactNode> = {
  // Flecha a la derecha: "sigue por aquí".
  flecha: (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),

  // WhatsApp: el auricular dentro del bocadillo, redibujado con el mismo
  // trazo que el resto para que no desentone al lado de una flecha.
  whatsapp: (
    <>
      <path d="M3.4 20.6l1.4-4.1A8.3 8.3 0 1 1 7.9 19.3l-4.5 1.3z" />
      <path d="M9.3 8.6c-.6.5-.9 1.4-.3 2.6.7 1.4 2 2.4 3.3 2.9 1.1.4 1.9 0 2.3-.6" />
    </>
  ),

  buscar: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16.2 16.2 4.3 4.3" />
    </>
  ),

  cerrar: (
    <>
      <path d="M5 5l14 14" />
      <path d="M19 5 5 19" />
    </>
  ),

  izquierda: <path d="m14.5 5-7 7 7 7" />,

  derecha: <path d="m9.5 5 7 7-7 7" />,

  // Lupa con un más: "esto se abre más grande".
  'lupa-mas': (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16.2 16.2 4.3 4.3" />
      <path d="M11 8.5v5" />
      <path d="M8.5 11h5" />
    </>
  ),

  // Etiqueta: la técnica, la referencia.
  etiqueta: (
    <>
      <path d="M3.5 10.8V4.5a1 1 0 0 1 1-1h6.3a1 1 0 0 1 .7.3l8.2 8.2a1 1 0 0 1 0 1.4l-6.3 6.3a1 1 0 0 1-1.4 0L3.8 11.5a1 1 0 0 1-.3-.7z" />
      <circle cx="7.8" cy="7.8" r="1.1" />
    </>
  ),
}

export default function Icono({
  nombre,
  className,
}: {
  nombre: NombreIcono
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      // Decorativo: el botón que lo lleva ya dice lo que hace con palabras.
      aria-hidden="true"
      focusable="false"
    >
      {RUTAS[nombre]}
    </svg>
  )
}
