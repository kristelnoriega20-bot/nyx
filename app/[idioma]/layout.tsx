import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CLASES_FUENTES } from '@/app/fuentes'
import { ETIQUETA_HTML, IDIOMAS, esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import '@/app/globals.css'

/**
 * La raíz del sitio público.
 *
 * Es una raíz de verdad —trae su propio <html>— y no un layout más. Next
 * permite varias raíces cuando cada zona vive en su propio segmento de primer
 * nivel, y aquí hacía falta por una razón concreta: el atributo lang depende
 * del idioma, y el idioma está en esta ruta.
 *
 * Con una sola raíz arriba, lang tenía que deducirse de las cabeceras, y eso
 * no funciona: las páginas se generan en el build, cuando no hay petición que
 * mirar. El resultado era /en sirviéndose con lang="es-EC", que hace que un
 * lector de pantalla lea el inglés con voz española, palabra por palabra.
 *
 * El panel tiene la suya en app/(admin)/layout.tsx.
 */

const DESCRIPCION: Record<Idioma, string> = {
  en: 'We personalize every detail to create products that represent your brand, event or idea. Shirts, mugs, tumblers, caps and corporate kits.',
}

const TITULO: Record<Idioma, string> = {
  en: 'NYX Creations — Personalized products',
}

export function generateStaticParams() {
  return IDIOMAS.map((idioma) => ({ idioma }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ idioma: string }>
}): Promise<Metadata> {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO

  return {
    // Base para resolver las imágenes de Open Graph. Vercel expone el dominio
    // del despliegue en VERCEL_PROJECT_PRODUCTION_URL; en local vale localhost.
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITIO_URL ??
        (process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : 'http://localhost:3000')
    ),
    title: { default: TITULO[idioma], template: '%s · NYX Creations' },
    description: DESCRIPCION[idioma],
    // Sin hreflang: ya no hay dos versiones que distinguir. Dejar el de
    // español apuntando a / le diría a Google que existe una página que ahora
    // redirige, y acabaría indexando un rodeo.
    alternates: { canonical: '/' },
    openGraph: {
      title: TITULO[idioma],
      description: DESCRIPCION[idioma],
      type: 'website',
      locale: 'en_US',
    },
  }
}

export default async function RaizSitio({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ idioma: string }>
}) {
  const { idioma } = await params

  // Cualquier otra cosa en esa posición no es un idioma, es una ruta que no
  // existe: /portugues daría una página en blanco en vez de un 404 honesto.
  if (!esIdioma(idioma)) notFound()

  return (
    <html lang={ETIQUETA_HTML[idioma]} className={CLASES_FUENTES}>
      <body>{children}</body>
    </html>
  )
}
