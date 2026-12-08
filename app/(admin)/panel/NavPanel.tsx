'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import e from './Panel.module.css'

/**
 * El menú sigue el recorrido de la web, no la forma de la base de datos.
 *
 * Antes iba por tablas —Catálogo, Categorías, Contenido, Preguntas— y para
 * cambiar la foto grande de la portada había que saber que eso vivía dentro de
 * "Contenido". Ahora se busca por donde se ve: lo de la página principal está
 * en Inicio, lo del pie en Contacto.
 *
 * Pedidos se queda arriba del todo aunque no salga en la web: es la bandeja de
 * trabajo, lo que se abre cada mañana.
 */
/**
 * Cada sección, con una línea que dice qué se hace ahí.
 *
 * El menú eran siete palabras sueltas —Orders, Home page, Categories…— y
 * desde fuera no se sabe si las fotos de los productos están en «Catalog» o
 * en «Categories», ni que lo del pie de la web se cambia en «Contact». La
 * línea de debajo no es decoración: es lo que evita abrir tres pantallas
 * hasta dar con la buena.
 */
const SECCIONES = [
  {
    href: '/panel/pedidos',
    etiqueta: 'Orders',
    detalle: 'What customers asked for, and how each one is going',
  },
  {
    href: '/panel/catalogo',
    etiqueta: 'Products',
    detalle: 'Add products, write them and upload their photos',
  },
  {
    href: '/panel/categorias',
    etiqueta: 'Categories',
    detalle: 'The groups of the catalog and the techniques inside each one',
  },
  {
    href: '/panel/inicio',
    etiqueta: 'Home page',
    detalle: 'The texts and photos of the first page',
  },
  {
    href: '/panel/preguntas',
    etiqueta: 'FAQ',
    detalle: 'Questions and answers at the bottom of the home page',
  },
  {
    href: '/panel/ajustes',
    etiqueta: 'Contact & footer',
    detalle: 'WhatsApp, email, hours and what the footer says',
  },
  // Las dos del estudio van al final y juntas: no forman parte del recorrido
  // de la web, y la primera es la que NYX va a usar de verdad.
  {
    href: '/panel/mockups',
    etiqueta: 'Studio mockups',
    detalle: 'Product photos customers can put their design on',
  },
  // Lo tecnico de verdad, al final del todo.
  {
    href: '/panel/modelos',
    // Se llamaba «3D models». Decía de qué está hecho por dentro —archivos
    // 3D— en vez de para qué sirve, y no había forma de relacionarlo con el
    // «Design Studio» que se ve en la web, que es lo que esta pantalla llena.
    etiqueta: 'Design Studio',
    detalle: 'The garments offered in the Design Studio',
  },
]
export default function NavPanel({ pedidosNuevos }: { pedidosNuevos: number }) {
  const ruta = usePathname()

  return (
    <nav className={e.nav}>
      {SECCIONES.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          className={e.navEnlace}
          data-activo={ruta.startsWith(s.href)}
        >
          <span className={e.navFila}>
            <span className={e.navNombre}>{s.etiqueta}</span>
            {s.href === '/panel/pedidos' && pedidosNuevos > 0 && (
              <span className={e.insigniaNav}>{pedidosNuevos}</span>
            )}
          </span>
          <span className={e.navDetalle}>{s.detalle}</span>
        </Link>
      ))}
    </nav>
  )
}
