-- ===========================================================================
-- NYX — el termo de los monogramas a «Grabado láser», y por qué no entraba
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
--
-- SE PUEDE REPETIR.
--
-- DOS INTENTOS FALLARON ANTES. El primero buscaba la sección por el nombre
-- exacto «Grabado láser» y no la encontró: la web traduce los nombres al
-- enseñarlos, así que lo que se lee en pantalla no es lo que hay guardado.
-- El segundo ya buscaba la palabra «laser» en las dos columnas, que eso sí
-- tenía que acertar, y tampoco entró.
--
-- LO QUE QUEDA POR DESCARTAR es la otra condición que llevaba: «no la metas
-- si ese archivo ya está colgado en alguna parte». Si la foto sigue viva en
-- una sección escondida —invisible, o de otra categoría—, esa condición la
-- estaba frenando sin que se viera por ningún lado.
--
-- Aquí esa condición se estrecha: ahora solo mira dentro de la sección de
-- destino. Sigue sin poder duplicarla ahí, que es lo que importaba, y deja
-- de depender de lo que haya en el resto de la base.
--
-- AL FINAL SALE UNA TABLA DE DIAGNÓSTICO. Las primeras filas son las
-- secciones de «Termos y botellas» con sus dos nombres tal como están
-- guardados; la última, si aparece, dice en qué sección vive hoy el termo
-- grabado. Con eso se acaba de adivinar.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. La foto, en la sección de grabado láser de esta categoría
-- ---------------------------------------------------------------------------

insert into nyx.subcategoria_fotos (subcategoria_id, url, orden, es_portada)
select
  d.id,
  'https://qpwjwfparpupfyuxoskx.supabase.co/storage/v1/object/public/productos/80ecef65-5413-4925-a762-7030b25cd572.jpeg',
  coalesce((select max(f2.orden) + 1 from nyx.subcategoria_fotos f2 where f2.subcategoria_id = d.id), 0),
  not exists (
    select 1 from nyx.subcategoria_fotos f3
    where f3.subcategoria_id = d.id and f3.es_portada
  )
from nyx.subcategorias d
join nyx.categorias c on c.id = d.categoria_id
where c.slug = 'termos-y-botellas'
  and (
    lower(coalesce(d.nombre_es, '')) like '%laser%'
    or lower(coalesce(d.nombre_es, '')) like '%láser%'
    or lower(coalesce(d.nombre_en, '')) like '%laser%'
    or lower(coalesce(d.nombre_en, '')) like '%láser%'
  )
  -- SOLO DENTRO DEL DESTINO. Antes esto miraba la base entera.
  and not exists (
    select 1 from nyx.subcategoria_fotos f
    where f.subcategoria_id = d.id
      and f.url like '%80ecef65-5413-4925-a762-7030b25cd572%'
  );

-- ---------------------------------------------------------------------------
-- 2. Que ninguna sección se quede con fotos y sin portada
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
-- 3. El diagnóstico
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select
  'seccion de termos' as que,
  coalesce(s.nombre_es, '(vacío)') as en_espanol,
  coalesce(s.nombre_en, '(vacío)') as en_ingles,
  s.visible::text as se_ve,
  count(f.id)::text as fotos
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
where c.slug = 'termos-y-botellas'
group by s.id, s.nombre_es, s.nombre_en, s.visible

union all

select
  'el termo grabado vive en' as que,
  coalesce(c2.nombre_es, '(vacío)'),
  coalesce(s2.nombre_es, s2.nombre_en, '(vacío)'),
  s2.visible::text,
  '1'
from nyx.subcategoria_fotos f2
join nyx.subcategorias s2 on s2.id = f2.subcategoria_id
join nyx.categorias c2 on c2.id = s2.categoria_id
where f2.url like '%80ecef65-5413-4925-a762-7030b25cd572%'

order by 1, 2;
