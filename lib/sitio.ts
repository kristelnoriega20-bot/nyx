/**
 * La dirección pública del sitio.
 *
 * Hace falta siempre que haya que escribir un enlace ABSOLUTO: dentro de un
 * mensaje de WhatsApp, por ejemplo, donde «/en/catalogo/taza» no lleva a
 * ninguna parte porque quien lo recibe no está en la web.
 *
 * De dónde sale, por orden:
 *
 *   1. NEXT_PUBLIC_SITIO_URL, que es lo que hay que poner cuando NYX use su
 *      dominio propio. Es lo único que manda si está.
 *   2. El dominio que Vercel expone solo en cada despliegue.
 *   3. localhost, para trabajar en local.
 *
 * SIN BARRA AL FINAL. Las rutas del sitio ya empiezan por barra, y juntarlas
 * daría «https://nyx.ec//en/catalogo»: funciona, pero se ve a la legua en un
 * mensaje que va a leer un cliente.
 */
export function urlDelSitio(): string {
  const base =
    process.env.NEXT_PUBLIC_SITIO_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')

  return base.replace(/\/+$/, '')
}

/** La dirección completa de una ruta del sitio, para pegarla en un mensaje. */
export function urlCompleta(rutaDelSitio: string): string {
  return `${urlDelSitio()}${rutaDelSitio.startsWith('/') ? '' : '/'}${rutaDelSitio}`
}
