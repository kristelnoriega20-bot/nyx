import e from './Estado.module.css'

/**
 * Una pantalla que explica por qué no hay nada que enseñar.
 *
 * La usan «producto no encontrado», el error del servidor y los listados
 * vacíos. Antes de esto, un producto que no existía caía en la pantalla de
 * Next: fondo blanco, «404 · This page could not be found» en la tipografía
 * del sistema y ni un enlace. Para quien llega desde un enlace compartido,
 * eso no es un error del catálogo: es que la tienda no existe.
 *
 * Siempre lleva una salida. Una pantalla de error sin un sitio al que ir es
 * una puerta cerrada con el cliente dentro.
 */
export default function Estado({
  antetitulo,
  titulo,
  texto,
  children,
  variante = 'oscura',
}: {
  antetitulo?: string
  titulo: string
  texto: string
  /** Los botones de salida. */
  children?: React.ReactNode
  variante?: 'oscura' | 'clara'
}) {
  return (
    <div className={`${e.bloque} ${e[variante]}`}>
      {antetitulo && <span className={`antetitulo ${e.antetitulo}`}>{antetitulo}</span>}
      <h1 className={e.titulo}>{titulo}</h1>
      <p className={e.texto}>{texto}</p>
      {children && <div className={e.acciones}>{children}</div>}
    </div>
  )
}
