'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ruta, type Idioma } from '@/lib/i18n'
import { textos } from '@/lib/textos'
import estilos from './Cabecera.module.css'

export default function Cabecera({ idioma }: { idioma: Idioma }) {
  const [abierto, setAbierto] = useState(false)
  const [buscando, setBuscando] = useState(false)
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
          estrecha y lo de aquí quedaría inalcanzable en el móvil. */}
      <div className={estilos.acciones}>
        {/* Buscar, desde cualquier página.

            El buscador vivía solo dentro del catálogo, y desde que cada
            técnica enseña todas sus fotos, esa página es larga: para buscar
            una taza había que entrar al catálogo y bajar. Aquí está siempre, y
            no ocupa sitio hasta que se pulsa. */}
        <button
          type="button"
          className={estilos.botonBuscar}
          onClick={() => {
            setBuscando((v) => !v)
            setAbierto(false)
          }}
          aria-expanded={buscando}
          aria-label={t.catalogo.buscar}
        >
          {/* La lupa, dibujada a mano: un icono suelto no justifica cargar una
              librería entera de iconos. */}
          <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.4" />
            <path d="M11 11L15.5 15.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* La banda del buscador, bajo la cabecera.

          Es un formulario GET normal: la búsqueda viaja en la dirección y
          funciona igual que la del catálogo, que es a donde lleva. */}
      {buscando && (
        <div className={estilos.bandaBusqueda}>
          <form
            className={estilos.formBusqueda}
            action={ruta('/catalogo', idioma)}
            method="get"
            onKeyDown={(evento) => {
              if (evento.key === 'Escape') setBuscando(false)
            }}
          >
            <input
              className={estilos.campoBusqueda}
              type="search"
              name="q"
              autoFocus
              placeholder={t.catalogo.buscarPlaceholder}
              aria-label={t.catalogo.buscar}
            />
            <button type="submit" className={estilos.enviarBusqueda}>
              {t.catalogo.buscar}
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className={estilos.hamburguesa}
        onClick={() => {
          setAbierto((v) => !v)
          setBuscando(false)
        }}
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
