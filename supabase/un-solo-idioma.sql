-- ===========================================================================
-- NYX — dejar un solo texto por campo, en inglés
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR.
--
-- POR QUÉ HACE FALTA
--
-- La base guarda cada texto dos veces: nombre_es y nombre_en, descripcion_es y
-- descripcion_en, y así en cinco tablas. Venía de cuando la web era bilingüe.
--
-- Ahora el sitio es solo en inglés y se escribe directamente en inglés desde
-- el panel. El panel escribe en las columnas _es, que son las que siempre ha
-- escrito. El problema es que la web leía PRIMERO la _en: en las categorías
-- que ya tienen inglés —T-shirts, Mugs, Caps, Blankets…— lo que escribieras en
-- el panel no se vería nunca, porque la columna vieja seguiría ganando.
--
-- QUÉ HACE
--
-- Mueve el inglés a la columna que el panel escribe. Donde hay inglés, gana el
-- inglés; donde no lo hay, se queda lo que estuviera, que habrá que reescribir
-- a mano desde el panel.
--
-- Las columnas _en NO SE BORRAN. Quedan como estaban, sin que nadie las lea.
-- Borrarlas es una migración que no se puede deshacer, y esto sí.
--
-- DESPUÉS DE EJECUTARLO, en /panel/categorias verás "T-shirts" donde antes
-- ponía "Camisetas". Eso es la señal de que funcionó.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Categorías
-- ---------------------------------------------------------------------------

update nyx.categorias set
  nombre_es      = coalesce(nullif(btrim(nombre_en), ''), nombre_es),
  descripcion_es = coalesce(nullif(btrim(descripcion_en), ''), descripcion_es);

-- ---------------------------------------------------------------------------
-- 2. Subcategorías
-- ---------------------------------------------------------------------------

update nyx.subcategorias set
  nombre_es      = coalesce(nullif(btrim(nombre_en), ''), nombre_es),
  descripcion_es = coalesce(nullif(btrim(descripcion_en), ''), descripcion_es);

-- ---------------------------------------------------------------------------
-- 3. Productos
-- ---------------------------------------------------------------------------

update nyx.productos set
  nombre_es      = coalesce(nullif(btrim(nombre_en), ''), nombre_es),
  descripcion_es = coalesce(nullif(btrim(descripcion_en), ''), descripcion_es);

-- ---------------------------------------------------------------------------
-- 4. Preguntas frecuentes
-- ---------------------------------------------------------------------------

update nyx.faq set
  pregunta_es  = coalesce(nullif(btrim(pregunta_en), ''), pregunta_es),
  respuesta_es = coalesce(nullif(btrim(respuesta_en), ''), respuesta_es);

-- ---------------------------------------------------------------------------
-- 5. Textos de la portada
-- ---------------------------------------------------------------------------

update nyx.contenido_campos set
  valor_es = coalesce(nullif(btrim(valor_en), ''), valor_es);

-- ---------------------------------------------------------------------------
-- 6. Avisar a la API
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 7. Qué queda por traducir a mano
--
-- Lo que salga aquí no tenía versión en inglés, así que sigue en español y hay
-- que reescribirlo desde el panel. Si la lista sale vacía, no queda nada.
-- ---------------------------------------------------------------------------

select 'categoría' as donde, nombre_es as texto
from nyx.categorias
where coalesce(btrim(nombre_en), '') = ''

union all
select 'subcategoría', s.nombre_es
from nyx.subcategorias s
where coalesce(btrim(s.nombre_en), '') = ''

union all
select 'producto', p.nombre_es
from nyx.productos p
where coalesce(btrim(p.nombre_en), '') = ''

order by 1, 2;
