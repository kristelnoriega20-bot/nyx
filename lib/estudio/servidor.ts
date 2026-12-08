import 'server-only'

import { crearClienteServidor } from '@/lib/supabase/server'
import { hayBaseDeDatos } from '@/lib/consultas'
import type { Mapeo, Modelo3D } from './tipos'
import { mockupDeFila, type Mockup } from './mockups'
import { MODELO_DEMO } from './modelo-demo'
import { MOCKUP_DEMO } from './mockup-demo'

/**
 * Lecturas del estudio que pasan por el servidor.
 *
 * Igual que el resto del sitio publico: si no hay Supabase, o si la tabla esta
 * vacia, se cae al modelo de prueba de public/modelos/. Asi el visor siempre
 * tiene algo que ensenar en vez de una pantalla en blanco, y el estudio se
 * puede revisar antes de que existan modelos de verdad.
 */
export async function obtenerModelos3D(): Promise<Modelo3D[]> {
  if (!hayBaseDeDatos()) return [MODELO_DEMO]

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('modelos_3d')
      .select(
        'id, nombre, archivo_url, mapeo, escala, centro_x, centro_y, centro_z, materiales_excluidos'
      )
      .eq('visible', true)
      .order('orden')

    if (error) throw error

    // Tabla vacia: mejor el modelo de prueba que un visor sin nada.
    if (!data?.length) return [MODELO_DEMO]

    /* eslint-disable @typescript-eslint/no-explicit-any */
    return data.map((m: any) => ({
      id: m.id,
      nombre: m.nombre,
      archivoUrl: m.archivo_url,
      mapeo: m.mapeo as Mapeo,
      escala: Number(m.escala) || 1,
      centro: {
        x: Number(m.centro_x) || 0,
        y: Number(m.centro_y) || 0,
        z: Number(m.centro_z) || 0,
      },
      materialesExcluidos: m.materiales_excluidos ?? [],
    }))
    /* eslint-enable @typescript-eslint/no-explicit-any */
  } catch (error) {
    console.error('[nyx] no se pudieron leer los modelos 3D', error)
    return [MODELO_DEMO]
  }
}

/**
 * Los mockups: una foto de producto y el recuadro donde se imprime.
 *
 * Devuelve lista VACIA cuando no hay ninguno, y ahi se separa de
 * obtenerModelos3D(), que en ese caso cae en la camisa de prueba. El motivo
 * es que un estudio sin ningun modelo no tiene nada que ensenar, mientras
 * que un estudio sin mockups sigue teniendo su modelo 3D: inventar un
 * producto de mentira pondria en la web de NYX un articulo que no vende.
 */
export async function obtenerMockups(): Promise<Mockup[]> {
  // Sin Supabase, el de prueba: asi el estudio se puede revisar en local.
  if (!hayBaseDeDatos()) return [MOCKUP_DEMO]

  try {
    const supabase = await crearClienteServidor()
    const { data, error } = await supabase
      .from('mockups')
      .select(
        `id, nombre, imagen_url, zona_x, zona_y, zona_ancho, zona_alto,
         imagen_trasera_url, zona_trasera_x, zona_trasera_y,
         zona_trasera_ancho, zona_trasera_alto`
      )
      .eq('visible', true)
      .order('orden')

    if (error) throw error

    // mockupDeFila descarta el que venga sin foto; filter(Boolean) no vale
    // aqui porque TypeScript no deduce que quita los null.
    return (data ?? [])
      .map(mockupDeFila)
      .filter((m): m is Mockup => m !== null)
  } catch (error) {
    // Mientras no se haya ejecutado supabase/mockups.sql la tabla no existe,
    // y eso NO es un fallo: el estudio sigue con sus modelos 3D.
    console.error('[nyx] no se pudieron leer los mockups', error)
    return []
  }
}
