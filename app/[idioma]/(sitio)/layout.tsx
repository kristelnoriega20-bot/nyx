import Cabecera from '@/componentes/sitio/Cabecera'
import Pie from '@/componentes/sitio/Pie'
import AlLlegarArriba from '@/componentes/sitio/AlLlegarArriba'
import { obtenerCategorias } from '@/lib/consultas'
import { aServicios } from '@/lib/servicios'
import { esIdioma, type Idioma, IDIOMA_POR_DEFECTO } from '@/lib/i18n'

/**
 * La cabecera lee de la base —el desplegable de servicios sale de las
 * subcategorías del panel—, así que el layout también se revalida. Sin esto,
 * una técnica nueva no aparecería en el menú hasta el siguiente despliegue.
 */
export const revalidate = 300

/**
 * La cabecera y el pie del sitio publico.
 *
 * El <html>, el idioma y la metadata viven en la raiz de [idioma]; aqui solo
 * esta lo que envuelve al contenido.
 *
 * Ya no hay carrito. NYX trabaja por encargo: todo pasa por una cotizacion,
 * asi que no habia nada que meter en un carrito ni precio cerrado que sumar.
 */
export default async function LayoutSitio({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ idioma: string }>
}) {
  const { idioma: crudo } = await params
  const idioma: Idioma = esIdioma(crudo) ? crudo : IDIOMA_POR_DEFECTO

  // Las técnicas del taller, para el desplegable «Servicios» de la cabecera.
  // Son las mismas subcategorías que se escriben en /panel/categorias: añadir
  // una ahí la pone en el menú de todas las páginas, sin tocar código.
  const servicios = aServicios(await obtenerCategorias(idioma)).map((s) => s.nombre)

  return (
    <>
      {/* No pinta nada: se encarga de que al abrir una página se empiece por
          arriba y no a la altura a la que se estaba leyendo la anterior. */}
      <AlLlegarArriba />
      <Cabecera idioma={idioma} servicios={servicios} />
      <main>{children}</main>
      <Pie idioma={idioma} />
    </>
  )
}
