import { Fraunces, Manrope } from 'next/font/google'

/**
 * Las dos familias de NYX.
 *
 * ANTES ERAN PLAYFAIR DISPLAY + MONTSERRAT, que no están mal: están gastadas.
 * Son la pareja por defecto de casi todas las plantillas de los últimos diez
 * años, y por eso una web hecha con ellas se lee como una plantilla aunque no
 * lo sea. El encargo pedía quitar esa sensación de tipografía genérica, y eso
 * no se arregla con tamaños: se arregla cambiando la letra.
 *
 * FRAUNCES para los títulos. Es una serif de display contemporánea con cosas
 * que ninguna Playfair tiene: un eje SOFT que redondea los remates y un eje
 * WONK que suelta las formas raras de la itálica y de algunas letras. Puesta
 * grande tiene carácter; puesta pequeña sigue leyéndose. Es lo que pone la
 * personalidad en los títulos de colección y en My 3D Corner.
 *
 * MANROPE para todo lo demás. Geométrica pero con el ojo abierto, con cifras
 * que no se confunden y con un gris de página tranquilo a tamaño pequeño, que
 * es donde vive la mitad del sitio: descripciones, navegación y formularios.
 * Montserrat es más ancha y más redonda, y en párrafos largos cansa.
 *
 * DOS FAMILIAS Y NO MÁS. Las dos son variables, así que todos los pesos viajan
 * en un archivo por familia: pesa menos que las cuatro instancias sueltas de
 * Playfair que había antes.
 *
 * Viven fuera de los layouts porque hay DOS raíces —el sitio público y el
 * panel— y next/font tiene que cargarlas una sola vez. Declaradas en cada
 * layout se descargarían por duplicado con nombres distintos.
 *
 * next/font las sirve desde el propio dominio: sin llamada a Google al cargar
 * y sin salto de tipografía.
 */

export const serif = Fraunces({
  subsets: ['latin'],
  // Sin `weight`: es variable y vienen todos los pesos.
  axes: ['SOFT', 'WONK', 'opsz'],
  style: ['normal', 'italic'],
  variable: '--fuente-serif',
  display: 'swap',
})

export const sans = Manrope({
  subsets: ['latin'],
  variable: '--fuente-sans',
  display: 'swap',
})

/** Lo que va en el className del <html>. */
export const CLASES_FUENTES = `${serif.variable} ${sans.variable}`
