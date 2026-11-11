import Link from 'next/link'
import Estado from '@/componentes/sitio/Estado'
import { ruta, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'

/** Cualquier página del sitio que no exista, con la cabecera y el pie puestos. */
export default function PaginaNoEncontrada() {
  const idioma = IDIOMA_POR_DEFECTO
  const txt = textos(idioma)

  return (
    <Estado
      antetitulo={txt.estados.antetitulo}
      titulo={txt.estados.paginaTitulo}
      texto={txt.estados.paginaTexto}
    >
      <Link href={ruta('/catalogo', idioma)} className="boton boton-oro">
        {txt.estados.verCatalogo}
      </Link>
      <Link href={ruta('/', idioma)} className="boton boton-linea">
        {txt.estados.irAlInicio}
      </Link>
    </Estado>
  )
}
