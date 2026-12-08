import type { Mockup } from './mockups'

/**
 * Mockup de respaldo, SOLO para cuando no hay base de datos.
 *
 * Existe para poder abrir el estudio en local y comprobar que se arrastra,
 * que se compone y que se exporta, sin tener que montar Supabase antes. En la
 * web publicada no aparece nunca: `obtenerMockups()` solo lo devuelve cuando
 * `hayBaseDeDatos()` es falso, y en producción es verdadero.
 *
 * Esa cautela no es simetría con el modelo 3D de prueba, es lo contrario a
 * propósito. Ese sí sale en producción mientras no haya ningún `.glb`, porque
 * un estudio sin ningún producto no tiene nada que enseñar. Pero poner un
 * producto de mentira en la lista de NYX sería anunciar algo que no vende:
 * mientras no suba su primer mockup, el estudio se queda con la camisa.
 *
 * La foto es una de trabajos reales que ya estaba en el sitio, no un mockup de
 * catálogo: el recuadro cae sobre la camiseta blanca de la derecha, que es la
 * que tiene el pecho despejado.
 */
export const MOCKUP_DEMO: Mockup = {
  id: 'demo-camiseta',
  nombre: 'Camiseta (foto de prueba)',
  frontal: {
    imagenUrl: '/assets/tee-oasis.jpeg',
    zona: { x: 61, y: 43, ancho: 28, alto: 20 },
  },
  trasera: null,
}
