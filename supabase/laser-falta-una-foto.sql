-- ===========================================================================
-- La foto de los imanes, que se quedó atrás
-- ===========================================================================
--
-- Al juntar el láser en una sola categoría se movieron seis fotos, pero la de
-- los imanes destapadores siguió colgando de «Destapadores».
--
-- POR QUÉ. El archivo anterior buscaba las secciones por su nombre exacto,
-- «Impresión láser». La de Destapadores se llama por dentro de otra forma
-- —el nombre viejo, en inglés— y la web la enseña traducida, así que PARECÍA
-- que ya se llamaba igual sin estarlo. Por eso no la encontró.
--
-- Aquí se busca por parecido: cualquier sección que hable de láser, se llame
-- como se llame y esté en el idioma que esté, y que no sea la de la categoría
-- del láser. Así no vuelve a quedarse ninguna fuera.
--
-- SE PUEDE PEGAR DOS VECES sin estropear nada: si ya no queda ninguna suelta,
-- no hace nada.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
-- Las fotos de cualquier sección de láser que viva en otra categoría se mudan
-- a la del láser, detrás de las que ya están y sin portada, que ya hay una.
with destino as (
  select s.id
  from nyx.subcategorias s
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'impresion-laser'
    and (s.nombre_es ilike '%láser%' or s.nombre_es ilike '%laser%')
  order by s.orden
  limit 1
),
tope as (
  select coalesce(max(f.orden), 0) as n
  from nyx.subcategoria_fotos f
  where f.subcategoria_id = (select id from destino)
)
update nyx.subcategoria_fotos f
set subcategoria_id = (select id from destino),
    es_portada      = false,
    orden           = f.orden + (select n from tope)
where (select id from destino) is not null
  and f.subcategoria_id <> (select id from destino)
  and f.subcategoria_id in (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug <> 'impresion-laser'
      and (
        s.nombre_es ilike '%láser%'
        or s.nombre_es ilike '%laser%'
        or s.nombre_en ilike '%laser%'
        or s.nombre_en ilike '%láser%'
      )
  );

-- --------------------------------------------------------------------- 2 ---
-- Y la sección que queda vacía se va, para que «Destapadores» no enseñe un
-- título de láser con nada debajo. Solo si está vacía de verdad.
delete from nyx.subcategorias s
using nyx.categorias c
where c.id = s.categoria_id
  and c.slug <> 'impresion-laser'
  and (
    s.nombre_es ilike '%láser%'
    or s.nombre_es ilike '%laser%'
    or s.nombre_en ilike '%laser%'
    or s.nombre_en ilike '%láser%'
  )
  and not exists (
    select 1 from nyx.subcategoria_fotos f where f.subcategoria_id = s.id
  );

-- --------------------------------------------------------------- Revisión ---
-- 1) Una sola fila: la sección de láser de la categoría del láser.
select c.nombre_es as categoria, s.nombre_es as seccion, s.nombre_en
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
where s.nombre_es ilike '%láser%' or s.nombre_es ilike '%laser%'
   or s.nombre_en ilike '%laser%' or s.nombre_en ilike '%láser%';

-- 2) Las siete fotos, todas juntas.
select f.orden, f.es_portada, f.url
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where c.slug = 'impresion-laser'
order by f.orden;
