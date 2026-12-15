-- ===========================================================================
-- NYX — el termo de los monogramas pasa de «Sublimación» a «Grabado láser»
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
--
-- SE PUEDE REPETIR. La segunda vez no hace nada: la foto ya está donde toca.
--
-- QUÉ PASA. En «Termos y botellas» la sección «Sublimación» tenía cinco
-- fotos, y una de ellas —tres termos, uno verde agua, uno blanco con una «S»
-- grande y «STEPHEN», y uno negro con «Morgan Howell»— no es sublimación: ese
-- grabado plateado que deja ver el metal por debajo es láser. La categoría ya
-- tiene su sección «Grabado láser», y estaba vacía.
--
-- Una foto en la sección equivocada no es solo un detalle de orden: el
-- cliente que entra buscando grabado láser no ve ni un ejemplo, y el que
-- mira la sublimación se lleva una idea equivocada de lo que sale de ella.
--
-- QUÉ TOCA. Cambia de sección esa foto y nada más. No borra nada.
--
-- Al final sale una tabla con las fotos de las dos secciones. Si el termo
-- aparece bajo «Grabado láser», ya está.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. El traslado
--
-- La foto se busca por el nombre de su archivo en el almacén, que es único y
-- no cambia nunca; buscarla por su posición en la galería sería frágil, que
-- las posiciones se mueven cada vez que se sube algo.
--
-- Llega como portada porque la sección de destino está vacía: una sección sin
-- portada sale sin foto en la tarjeta de la categoría. Si algún día ya
-- tuviera una, esta entra detrás y la de antes se queda de portada.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f
set
  subcategoria_id = d.id,
  -- Vuelve a la técnica de su sección: allí TODO es grabado láser, así que
  -- un rótulo encima de la foto repetiría el título y sobra.
  tecnica = null,
  orden = coalesce(
    (select max(f2.orden) + 1 from nyx.subcategoria_fotos f2 where f2.subcategoria_id = d.id),
    0
  ),
  es_portada = not exists (
    select 1 from nyx.subcategoria_fotos f3
    where f3.subcategoria_id = d.id and f3.es_portada
  )
from nyx.subcategorias d
join nyx.categorias c on c.id = d.categoria_id
where c.slug = 'termos-y-botellas'
  and (d.nombre_es = 'Grabado láser' or d.nombre_en = 'Laser engraving')
  and f.url like '%80ecef65-5413-4925-a762-7030b25cd572%'
  and f.subcategoria_id <> d.id;

-- ---------------------------------------------------------------------------
-- 2. Que ninguna sección se quede sin portada
--
-- Si la foto que se fue era la portada de «Sublimación», esa sección se
-- quedaría con cuatro fotos y ninguna elegida, y saldría en blanco en la
-- tarjeta de la categoría. Asciende la primera de las que quedan.
--
-- Va a lo ancho de toda la base a propósito: una sección con fotos y sin
-- portada es un fallo venga de donde venga, y arreglarlo aquí evita tener
-- que acordarse la próxima vez.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos
set es_portada = true
where id in (
  select distinct on (f.subcategoria_id) f.id
  from nyx.subcategoria_fotos f
  where not exists (
    select 1 from nyx.subcategoria_fotos p
    where p.subcategoria_id = f.subcategoria_id and p.es_portada
  )
  order by f.subcategoria_id, f.orden, f.creado_en
);

-- ---------------------------------------------------------------------------
-- 3. Que PostgREST se entere (por si acaso) y comprobación
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select
  s.nombre_es as seccion,
  f.orden,
  f.es_portada as portada,
  right(f.url, 45) as archivo
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where c.slug = 'termos-y-botellas'
order by s.orden, f.orden;
