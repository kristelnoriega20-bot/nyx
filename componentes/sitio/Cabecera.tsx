'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  IDIOMAS,
  NOMBRE_IDIOMA,
  SIGLA_IDIOMA,
  mismaRuta,
  ruta,
  type Idioma,
} from '@/lib/i18n'
import { textos } from '@/lib/textos'
import Icono from './Icono'
import estilos from './Cabecera.module.css'

export default function Cabecera({
  idioma,
  /**
   * Las tecnicas del taller, para el desplegable «Servicios».
   *
   * Vienen del layout, que las saca de las subcategorias del panel. Si la
   * lista llega vacia —base recien montada, o nadie ha escrito ninguna— el
   * desplegable no se pinta: un menu que se abre y no tiene nada dentro es
   * peor que no tenerlo.
   */
  servicios = [],
}: {
  idioma: Idioma
  servicios?: string[]
}) {
  const [abierto, setAbierto] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [serviciosAbiertos, setServiciosAbiertos] = useState(false)
  const cajaServicios = useRef<HTMLDivElement>(null)

  // Cerrar al pulsar fuera y con Escape. Un desplegable que solo se cierra
  // volviendo a pulsar su boton se queda abierto tapando la pagina en cuanto
  // alguien mira a otro lado.
  useEffect(() => {
    if (!serviciosAbiertos) return

    function fuera(evento: MouseEvent) {
      if (!cajaServicios.current?.contains(evento.target as Node)) {
        setServiciosAbiertos(false)
      }
    }

    function tecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setServiciosAbiertos(false)
    }

    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [serviciosAbiertos])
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
    // Ya no es el catálogo con un filtro: tiene página propia, con su
    // portada y su colección. Era lo que faltaba para que el enlace del menú
    // llevara a algo que se pareciera a lo que promete su nombre.
    { texto: t.nav.rincon3d, href: '/my-3d-corner' },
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
          const enlace = (
            <Link
              key={e.href}
              href={destino}
              className={estilos.enlace}
              data-activo={rutaActual === destino}
            >
              {e.texto}
            </Link>
          )

          // «Servicios» va detrás del catálogo: primero QUÉ se personaliza y
          // luego CON QUÉ se hace, el mismo orden que la portada.
          if (e.href !== '/catalogo') return enlace

          return (
            <span key={e.href} className={estilos.grupo}>
              {enlace}
              {servicios.length > 0 && (
                <span className={estilos.caja} ref={cajaServicios}>
                  <button
                    type="button"
                    className={estilos.enlace}
                    onClick={() => {
                      setServiciosAbiertos((v) => !v)
                      setBuscando(false)
                    }}
                    aria-expanded={serviciosAbiertos}
                  >
                    {t.nav.servicios}
                    <span className={estilos.puntaFlecha} aria-hidden="true" />
                  </button>

                  {serviciosAbiertos && (
                    <div className={estilos.desplegableServicios}>
                      {servicios.map((nombre) => (
                        <Link
                          key={nombre}
                          href={ruta(
                            `/catalogo?tecnica=${encodeURIComponent(nombre)}`,
                            idioma
                          )}
                          className={estilos.enlaceServicio}
                          onClick={() => setServiciosAbiertos(false)}
                        >
                          {nombre}
                        </Link>
                      ))}
                    </div>
                  )}
                </span>
              )}
            </span>
          )
        })}
        <Link href={ruta('/cotizar', idioma)} className={estilos.cta}>
          {t.nav.cotizar}
        </Link>
      </nav>

      {/* Fuera de <nav> a propósito: la navegación se oculta en pantalla
          estrecha y lo de aquí quedaría inalcanzable en el móvil. */}
      <div className={estilos.acciones}>
        {/* EL IDIOMA, ARRIBA Y SIEMPRE A LA VISTA. Estuvo un rato dentro del
            menú del teléfono y ahí quedaba por debajo del borde de la
            pantalla, detrás de diez técnicas y del botón de cotizar: quien
            entra y quiere leer en su idioma no va a buscarlo tan abajo. */}
        <Idiomas
          idioma={idioma}
          rutaActual={rutaActual}
          etiqueta={t.comun.cambiarIdioma}
          className={estilos.idiomas}
        />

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
          <Icono nombre="buscar" />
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
            <button type="submit" className={`boton-oro ${estilos.enviarBusqueda}`}>
              <Icono nombre="buscar" />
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

      {/* EL MENÚ DEL TELÉFONO.
       *
       * LAS TÉCNICAS VAN AL FINAL, y en el escritorio detrás del catálogo. Es
       * la única diferencia de orden entre los dos, y es a propósito.
       *
       * Estaban intercaladas donde el escritorio las pone, justo tras
       * «Catálogo», para que las dos pantallas se leyeran igual. Pero en el
       * escritorio son un desplegable que se abre aparte, y en el teléfono son
       * diecisiete líneas seguidas dentro de la lista: empujaban «My 3D
       * Corner», «Design Studio», «Nosotros», «Preguntas», «Contacto» y el
       * botón de cotizar por debajo del borde de la pantalla. Se reportó que
       * «Design Studio» no aparecía en el celular, y no aparecía ninguna de
       * las seis.
       *
       * Así, las siete secciones y el botón de cotizar caben sin desplazar
       * nada, y las técnicas quedan debajo para quien las busque. Lo que se
       * usa a diario primero; la lista larga, después.
       */}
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

          {servicios.length > 0 && (
            <>
              <span className={estilos.rotuloMovil}>{t.nav.servicios}</span>
              {servicios.map((nombre) => (
                <Link
                  key={nombre}
                  href={ruta(`/catalogo?tecnica=${encodeURIComponent(nombre)}`, idioma)}
                  className={estilos.servicioMovil}
                  onClick={() => setAbierto(false)}
                >
                  {nombre}
                </Link>
              ))}
            </>
          )}
        </div>
      )}
    </header>
  )
}

/**
 * EL SELECTOR DE IDIOMA.
 *
 * Dos enlaces, no un desplegable: con dos idiomas, un menú que hay que abrir
 * para elegir entre dos cosas son dos pulsaciones donde cabía una. El que se
 * está leyendo se queda marcado en vez de desaparecer, porque desaparecer deja
 * un solo botón y quien lo mira no sabe si eso es el idioma actual o el otro.
 *
 * CADA ENLACE LLEVA A ESTA MISMA PÁGINA EN EL OTRO IDIOMA, no a la portada.
 * Quien está leyendo la ficha de una gorra en inglés y pulsa «ES» quiere esa
 * gorra en español; mandarlo a la portada le obliga a volver a buscarla.
 *
 * `hrefLang` se lo dice al navegador y a Google; `aria-label` hace que un
 * lector de pantalla diga «Español» y no deletree «E, S».
 */
function Idiomas({
  idioma,
  rutaActual,
  etiqueta,
  className,
  alPulsar,
}: {
  idioma: Idioma
  rutaActual: string
  etiqueta: string
  className?: string
  alPulsar?: () => void
}) {
  return (
    <div className={className} role="group" aria-label={etiqueta}>
      {IDIOMAS.map((otro) => (
        <Link
          key={otro}
          href={mismaRuta(rutaActual, otro)}
          hrefLang={otro}
          aria-label={NOMBRE_IDIOMA[otro]}
          aria-current={otro === idioma ? 'true' : undefined}
          data-activo={otro === idioma}
          className={estilos.idioma}
          onClick={alPulsar}
        >
          {SIGLA_IDIOMA[otro]}
        </Link>
      ))}
    </div>
  )
}
