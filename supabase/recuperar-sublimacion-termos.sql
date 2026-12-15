-- ===========================================================================
-- NYX — devolver la sección «Sublimación» a Termos y botellas
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
--
-- SE PUEDE REPETIR. Lo que ya esté puesto no se duplica.
--
-- QUÉ PASÓ. La sección «Sublimación» de «Termos y botellas» se borró entera,
-- con sus cinco fotos. Las imágenes NO se perdieron: borrar una sección quita
-- las fichas que dicen dónde va cada foto, pero los archivos siguen guardados
-- en el almacén, y las cinco responden. Lo que hace falta es volver a crear la
-- sección y volver a colgar de ella esas fotos.
--
-- LO QUE NO SE PUEDE RECUPERAR es el texto que llevaba debajo del título: ese
-- solo estaba en la base. El que va aquí es nuevo, escrito para que la sección
-- no salga desnuda, y se cambia desde el panel en cualquier momento.
--
-- Y DE PASO, lo de antes: el termo de los monogramas —los tres termos con el
-- nombre grabado en plateado— no vuelve a «Sublimación», que no es su sitio.
-- Entra directamente en «Grabado láser», que es a lo que íbamos.
--
-- Al final sale una tabla con las secciones de la categoría y cuántas fotos
-- tiene cada una. Deberían salir cuatro en Sublimación y una en Grabado láser.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. La sección
--
-- Se busca antes de crearla, y se busca por los dos nombres y en los dos
-- idiomas: la web traduce al enseñar, así que una sección que se ve
-- «Sublimación» puede estar guardada como «Sublimation». Si ya existe —porque
-- esto se ejecute dos veces, o porque se vuelva a crear desde el panel— no se
-- crea otra.
--
-- Entra la última de la categoría. Recolocarla entre «Copas térmicas
-- sublimadas» y «Grabado láser» obligaría a renumerar las otras, y renumerar
-- lo que no se ha roto es buscarse un segundo problema; el orden se arregla
-- desde el panel en dos segundos.
-- ---------------------------------------------------------------------------

insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select
  c.id,
  'Sublimación',
  'Sublimation',
  'Fotos, nombres y dibujos impresos en todo el contorno del termo o la botella. El color va dentro del recubrimiento, así que no se raya ni se borra con el uso.',
  'Photos, names and artwork printed all the way around the tumbler or bottle. The color goes inside the coating, so it will not scratch or wear off.',
  coalesce((select max(s2.orden) + 1 from nyx.subcategorias s2 where s2.categoria_id = c.id), 1),
  true
from nyx.categorias c
where c.slug = 'termos-y-botellas'
  and not exists (
    select 1 from nyx.subcategorias s
    where s.categoria_id = c.id
      and (
        lower(coalesce(s.nombre_es, '')) in ('sublimación', 'sublimacion', 'sublimation')
        or lower(coalesce(s.nombre_en, '')) in ('sublimación', 'sublimacion', 'sublimation')
      )
  );

-- ---------------------------------------------------------------------------
-- 2. Las cuatro fotos que sí son sublimación
--
-- En el mismo orden en que estaban: las botellas de A.B.M., el termo de
-- Stitch, la botella de Jayden y las dos de Hello Kitty y Baby Shark. La
-- primera vuelve a ser la portada.
--
-- Cada foto se salta si su archivo ya está colgado en alguna sección, sea
-- cual sea: así esto no deja fotos repetidas por ejecutarlo dos veces ni
-- pisa lo que se haya subido a mano mientras tanto.
-- ---------------------------------------------------------------------------

insert into nyx.subcategoria_fotos (subcategoria_id, url, orden, es_portada)
select
  d.id,
  'https://qpwjwfparpupfyuxoskx.supabase.co/storage/v1/object/public/productos/' || x.archivo,
  x.puesto,
  x.puesto = 0
from nyx.subcategorias d
join nyx.categorias c on c.id = d.categoria_id
cross join (values
  ('8e61592d-372f-4d04-aa23-93c535a1bd69.jpeg', 0),
  ('f663f9f0-1847-45ad-91db-a15ff03264f9.jpeg', 1),
  ('bbb3cff0-638d-4e7d-b804-b1f85e6cea08.jpeg', 2),
  ('67677b17-3c7f-4d0e-bb52-de8d3784735e.jpeg', 3)
) as x(archivo, puesto)
where c.slug = 'termos-y-botellas'
  and (
    lower(coalesce(d.nombre_es, '')) in ('sublimación', 'sublimacion', 'sublimation')
    or lower(coalesce(d.nombre_en, '')) in ('sublimación', 'sublimacion', 'sublimation')
  )
  and not exists (
    select 1 from nyx.subcategoria_fotos f where f.url like '%' || x.archivo
  );

-- ---------------------------------------------------------------------------
-- 3. El termo de los monogramas, a «Grabado láser»
--
-- Ese grabado plateado que deja ver el metal por debajo es láser, no
-- sublimación. La sección existe y estaba vacía, así que esta foto entra de
-- portada: una sección sin portada sale sin foto en la tarjeta.
--
-- La sección se busca por la palabra «laser», con tilde o sin ella, en las
-- dos columnas. Buscarla por el nombre exacto fue lo que falló la vez
-- anterior.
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
  and not exists (
    select 1 from nyx.subcategoria_fotos f
    where f.url like '%80ecef65-5413-4925-a762-7030b25cd572%'
  );

-- ---------------------------------------------------------------------------
-- 4. Que ninguna sección se quede con fotos y sin portada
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
-- 5. Comprobación
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select
  s.orden,
  s.nombre_es,
  s.nombre_en,
  count(f.id) as fotos
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
where c.slug = 'termos-y-botellas'
group by s.id, s.orden, s.nombre_es, s.nombre_en
order by s.orden;
