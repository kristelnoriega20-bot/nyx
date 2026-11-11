import e from '@/componentes/sitio/Estado.module.css'

/**
 * El catálogo mientras llega.
 *
 * Un hueco con la forma de la rejilla, no un disco girando: dice que vienen
 * productos y cuántos caben, y cuando llegan no salta nada de sitio.
 */
export default function CargandoCatalogo() {
  return (
    <div className={e.cargando} aria-busy="true">
      <div className={e.rejillaCarga}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className={`${e.pieza} ${e.fotoCarga}`} />
            <div className={`${e.pieza} ${e.lineaCarga}`} />
            <div className={`${e.pieza} ${e.lineaCortaCarga}`} />
          </div>
        ))}
      </div>
    </div>
  )
}
