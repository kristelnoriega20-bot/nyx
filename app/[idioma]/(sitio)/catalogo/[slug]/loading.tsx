import e from '@/componentes/sitio/Estado.module.css'

/**
 * La ficha del producto mientras llega.
 *
 * En claro, porque la ficha es blanca: un esqueleto oscuro seguido de una
 * página blanca es un fogonazo en la cara.
 *
 * NOTA SOBRE EL 404. Teniendo esqueleto, la respuesta empieza a enviarse antes
 * de saber si el producto existe, y el estado HTTP ya no se puede cambiar: un
 * producto que no existe enseña la pantalla de «no está aquí» pero responde
 * 200 en vez de 404. Para quien navega no cambia nada; para un buscador, sí.
 * Si algún día pesa más lo segundo, se borra este archivo y el de la carpeta
 * de al lado —los dos, porque el del catálogo también envuelve a esta página—
 * y el 404 vuelve a serlo de verdad.
 */
export default function CargandoFicha() {
  return (
    <div className={`${e.cargando} ${e.clara}`} style={{ background: '#fff' }} aria-busy="true">
      <div className={e.fichaCarga}>
        <div className={`${e.piezaClara} ${e.principalCarga}`} />
        <div>
          <div className={`${e.piezaClara} ${e.tituloCarga}`} />
          <div className={`${e.piezaClara} ${e.filaCarga}`} />
          <div className={`${e.piezaClara} ${e.filaCarga}`} />
          <div className={`${e.piezaClara} ${e.filaCarga}`} />
          <div className={`${e.piezaClara} ${e.botonCarga}`} />
        </div>
      </div>
    </div>
  )
}
