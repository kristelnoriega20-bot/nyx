-- ===========================================================================
-- NYX — dejar la descripción de «Sublimación» en su última frase
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
--
-- SE PUEDE REPETIR. La segunda vez no cambia nada.
--
-- QUÉ TOCA. La sección «Sublimación» llevaba debajo del título una frase
-- larga —de qué material es la taza, si aguanta el microondas y el
-- lavavajillas— y acababa con lo único que de verdad vende: «Es el regalo
-- que más nos piden». Se queda esa.
--
-- La frase se busca POR SU TEXTO, no por la categoría en la que está: si ese
-- mismo párrafo se copió en más de una sección, todas quedan igual de cortas,
-- que es lo que se pidió.
--
-- Al final sale una tabla con las secciones que cambiaron.
-- ===========================================================================

set search_path to nyx, public;

update nyx.subcategorias
set
  descripcion_es = 'Es el regalo que más nos piden.',
  descripcion_en = 'The gift we are asked for most.'
where
  coalesce(descripcion_en, '') ilike '%gift we are asked for most%'
  or coalesce(descripcion_es, '') ilike '%regalo que más nos piden%'
  or coalesce(descripcion_es, '') ilike '%regalo que mas nos piden%';

-- ---------------------------------------------------------------------------
-- Comprobación
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select
  c.nombre_es as categoria,
  coalesce(s.nombre_es, s.nombre_en) as seccion,
  s.descripcion_es,
  s.descripcion_en
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
where s.descripcion_es = 'Es el regalo que más nos piden.'
order by c.orden;
