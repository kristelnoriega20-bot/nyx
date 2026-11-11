import Link from 'next/link'
import Estado from '@/componentes/sitio/Estado'
import { obtenerContacto, enlaceWhatsapp } from '@/lib/consultas'
import { ruta, IDIOMA_POR_DEFECTO } from '@/lib/i18n'
import { textos } from '@/lib/textos'

/**
 * Cuando el producto de la dirección no existe.
 *
 * Antes de esto, aquí salía la pantalla de Next: fondo blanco, «404 · This
 * page could not be found» en la tipografía del sistema, sin cabecera, sin pie
 * y sin un solo enlace. Quien llegaba desde un enlace compartido no leía «ese
 * producto ya no está»; leía «esta tienda está rota».
 *
 * El idioma no se puede leer de los parámetros —una pantalla de no encontrado
 * no los recibe—, pero la web ya es solo inglesa, así que se usa el de por
 * defecto, que es el único que hay.
 */
export default async function ProductoNoEncontrado() {
  const idioma = IDIOMA_POR_DEFECTO
  const txt = textos(idioma)
  const contacto = await obtenerContacto()

  return (
    <Estado
      antetitulo={txt.estados.antetitulo}
      titulo={txt.estados.productoTitulo}
      texto={txt.estados.productoTexto}
    >
      <Link href={ruta('/catalogo', idioma)} className="boton boton-oro">
        {txt.estados.verCatalogo}
      </Link>
      <a
        href={enlaceWhatsapp(contacto.whatsapp, txt.portada.mensajeWhatsapp)}
        className="boton boton-linea"
      >
        {txt.producto.preguntarWhatsapp}
      </a>
    </Estado>
  )
}
