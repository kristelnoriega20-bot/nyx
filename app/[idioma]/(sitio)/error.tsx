'use client'

import { useEffect } from 'react'
import Estado from '@/componentes/sitio/Estado'
import { textos } from '@/lib/textos'
import { IDIOMA_POR_DEFECTO } from '@/lib/i18n'

/**
 * Cuando algo falla al construir una página del sitio.
 *
 * Sin esto, un fallo de Supabase —una caída, una clave caducada— dejaba la
 * pantalla de error de Next, que en producción dice «Application error: a
 * server-side exception has occurred» y un número. Eso no se lo puede leer un
 * cliente.
 *
 * Es cliente obligatoriamente: Next lo exige para los límites de error, y
 * además hace falta para el botón de reintentar, que vuelve a montar el trozo
 * roto sin recargar la página entera.
 */
export default function ErrorDelSitio({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const txt = textos(IDIOMA_POR_DEFECTO)

  // Al registro del navegador, para poder mirarlo. Al visitante no se le
  // ensena: el digest no le dice nada y el mensaje puede traer detalles de
  // dentro del servidor.
  useEffect(() => {
    console.error('[nyx]', error)
  }, [error])

  return (
    <Estado
      antetitulo={txt.estados.antetitulo}
      titulo={txt.estados.errorTitulo}
      texto={txt.estados.errorTexto}
    >
      <button type="button" onClick={reset} className="boton boton-oro">
        {txt.estados.reintentar}
      </button>
    </Estado>
  )
}
