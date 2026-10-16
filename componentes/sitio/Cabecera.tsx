'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ruta, type Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import BotonIdioma from './BotonIdioma'
import estilos from './Cabecera.module.css'

export default function Cabecera({ idioma }: { idioma: Idioma }) {
  const [abierto, setAbierto] = useState(false)
  const rutaActual = usePathname()
  const t = textos(idioma)

  // Todos los enlaces pasan por ruta(): uno sin prefijo devuelve al español a
  // mitad de navegación, y el fallo es de los que nadie reporta porque parece
  // que la web se estropeó sola.
  //
  // "Personalizables" y "Entrega inmediata" se quitaron de aquí: eran el
  // catálogo con un filtro puesto, así que repetían el enlace de al lado.
  //
  // "My 3D Corner" también es el catálogo con un filtro, y aun así se queda.
  // La diferencia es que tiene nombre propio y se presenta como una sección
  // aparte: quien lo busca lo busca por ese nombre, no bajando por el
  // catálogo. El límite real es el ancho — siete enlaces más el idioma y el
  // botón de cotizar es lo que cabe en un portátil de 1280, y el gap con
  // clamp de la hoja de estilos es lo que lo sostiene.
  const ENLACES = [
    { texto: t.nav.inicio, href: '/' },
    { texto: t.nav.catalogo, href: '/catalogo' },
    // Es el catálogo con un filtro puesto, igual que lo eran
    // "Personalizables" y "Entrega inmediata" antes de quitarlos. Esta se
    // queda porque no es un filtro cualquiera: tiene nombre propio y se
    // presenta como una sección aparte.
    { texto: t.nav.rincon3d, href: '/catalogo?categoria=my-3d-corner' },
    { texto: t.nav.estudio, href: '/estudio' },
    { texto: t.nav.nosotros, href: '/#nosotros' },
    { texto: t.nav.preguntas, href: '/#preguntas' },
    { texto: t.nav.contacto, href: '/#contacto' },
  ]

  return (
    <header className={estilos.cabecera} style={{ position: 'sticky' }}>
      <Link href={ruta('/', idioma)} className={estilos.logo} aria-label={t.nav.irAlInicio}>
        {/* El tamaño lo manda la hoja de estilos, que lo baja en móvil.
            Antes venía un style={{ height: 'auto' }} aquí mismo, y un estilo en
            línea gana a cualquier clase: la altura del CSS no se aplicaba nunca
            y el logo salía igual de grande en el teléfono. */}
        <Image
          src="/assets/nyx-logo-dark.png"
          alt="NYX"
          width={140}
          height={36}
          priority
        />
      </Link>

      <nav className={estilos.navegacion}>
        {ENLACES.map((e) => {
          const destino = ruta(e.href, idioma)
          return (
            <Link
              key={e.href}
              href={destino}
              className={estilos.enlace}
              data-activo={rutaActual === destino}
            >
              {e.texto}
            </Link>
          )
        })}
        <Link href={ruta('/cotizar', idioma)} className={estilos.cta}>
          {t.nav.cotizar}
        </Link>
      </nav>

      {/* Fuera de <nav> a propósito: la navegación se oculta en pantalla
          estrecha y el selector de idioma quedaría inalcanzable en el móvil. */}
      <div className={estilos.acciones}>
        <BotonIdioma idioma={idioma} />
      </div>

      <button
        type="button"
        className={estilos.hamburguesa}
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-label={abierto ? t.nav.cerrarMenu : t.nav.abrirMenu}
      >
        <span />
        <span />
        <span />
      </button>

      {abierto && (
        <div className={estilos.desplegable}>
          {ENLACES.map((e) => (
            <Link
              key={e.href}
              href={ruta(e.href, idioma)}
              className={estilos.enlaceMovil}
              onClick={() => setAbierto(false)}
            >
              {e.texto}
            </Link>
          ))}
          <Link
            href={ruta('/cotizar', idioma)}
            className={estilos.ctaMovil}
            onClick={() => setAbierto(false)}
          >
            {t.nav.cotizar}
          </Link>
        </div>
      )}
    </header>
  )
}
