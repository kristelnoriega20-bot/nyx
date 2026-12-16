-- ===========================================================================
-- El láser deja de estar repartido y pasa a tener categoría propia
-- ===========================================================================
--
-- SUSTITUYE A quitar-cocina-y-mesa.sql, y da igual si ese se pegó o no: cada
-- paso mira antes de tocar, y el archivo acaba igual en los dos casos.
--
-- LO QUE PASA AQUÍ.
--
-- El láser estaba en tres trozos —los imanes en Destapadores, los termos en
-- Termos y botellas, las tablas en Cocina y mesa— colgando de categorías que
-- hablan de otra cosa. Ahora es UNA categoría, «Impresión láser», con todo el
-- grabado dentro.
--
-- «Cocina y mesa» no se borra: se convierte. Es la que ya tiene dentro las
-- cinco fotos de las tablas, las cajas y el set de whisky, y lo que no se
-- mueve no se pierde. Si ya se borró con el archivo anterior, el paso 2 crea
-- la categoría y el 4 recupera las fotos de donde hubieran quedado.
--
-- LOS PRODUCTOS NO SE MUEVEN. La botella que lleva escrita la técnica del
-- láser sigue en Termos y botellas y esa página la seguirá enseñando. Lo que
-- se junta aquí son las FOTOS de trabajos.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
-- Si «Cocina y mesa» sigue ahí, se convierte.
update nyx.categorias
set slug           = 'impresion-laser',
    nombre_es      = 'Impresión láser',
    nombre_en      = 'Laser engraving',
    descripcion_es = coalesce(
      descripcion_es,
      'Madera, mármol, vidrio y acero. El láser marca la superficie misma, sin tinta, así que el diseño no se despinta ni se despega con el uso.'
    ),
    descripcion_en = coalesce(
      descripcion_en,
      'Wood, marble, glass and steel. The laser marks the surface itself, with no ink, so the design cannot fade or peel off.'
    )
where slug = 'kitchen-dining'
  and not exists (select 1 from nyx.categorias o where o.slug = 'impresion-laser');

-- --------------------------------------------------------------------- 2 ---
-- Y si ya no estaba, se crea de cero, al final de la lista.
insert into nyx.categorias (slug, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select 'impresion-laser',
       'Impresión láser',
       'Laser engraving',
       'Madera, mármol, vidrio y acero. El láser marca la superficie misma, sin tinta, así que el diseño no se despinta ni se despega con el uso.',
       'Wood, marble, glass and steel. The laser marks the surface itself, with no ink, so the design cannot fade or peel off.',
       coalesce((select max(orden) from nyx.categorias), 0) + 1,
       true
where not exists (select 1 from nyx.categorias where slug = 'impresion-laser');

-- --------------------------------------------------------------------- 3 ---
-- La técnica dentro de ella. Es la que recoge las fotos y la que el menú de
-- servicios lee.
insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select c.id,
       'Impresión láser',
       'Laser engraving',
       'Sin tinta: el láser marca la superficie misma, así que el diseño no se borra ni se despega. En acero deja ver el metal de debajo; en madera quema un tono más oscuro.',
       'No ink at all: the laser marks the surface itself, so the design cannot fade or come off. On steel it shows the metal underneath; on wood it burns a shade darker.',
       1,
       true
from nyx.categorias c
where c.slug = 'impresion-laser'
  and not exists (
    select 1 from nyx.subcategorias s
    where s.categoria_id = c.id and s.nombre_es = 'Impresión láser'
  );

-- --------------------------------------------------------------------- 4 ---
-- Todas las fotos de láser que vivan en OTRA categoría se mudan aquí.
--
-- `es_portada` se apaga a la fuerza: no puede haber dos en la misma sección.
-- El orden se suma al último que ya hubiera, para que caigan detrás y no se
-- pisen entre ellas.
with destino as (
  select s.id
  from nyx.subcategorias s
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'impresion-laser' and s.nombre_es = 'Impresión láser'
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
    where s.nombre_es = 'Impresión láser' and c.slug <> 'impresion-laser'
  );

-- --------------------------------------------------------------------- 5 ---
-- Las secciones de láser que quedaron vacías en otras categorías se van, para
-- que esas páginas no enseñen un título con nada debajo. Solo si están
-- vacías: si alguien les sube una foto después, esto no se la lleva.
delete from nyx.subcategorias s
using nyx.categorias c
where c.id = s.categoria_id
  and s.nombre_es = 'Impresión láser'
  and c.slug <> 'impresion-laser'
  and not exists (
    select 1 from nyx.subcategoria_fotos f where f.subcategoria_id = s.id
  );

-- --------------------------------------------------------------------- 6 ---
-- Una portada para la sección, por si ninguna quedó marcada: sin ella la web
-- cae a la primera por orden, que no tiene por qué ser la mejor.
update nyx.subcategoria_fotos f
set es_portada = true
where f.id = (
  select f2.id
  from nyx.subcategoria_fotos f2
  join nyx.subcategorias s on s.id = f2.subcategoria_id
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'impresion-laser'
    and s.nombre_es = 'Impresión láser'
    and not exists (
      select 1 from nyx.subcategoria_fotos f3
      where f3.subcategoria_id = s.id and f3.es_portada
    )
  order by f2.orden
  limit 1
);

-- --------------------------------------------------------------- Revisión ---
-- 1) La categoría, con su nombre en los dos idiomas.
select slug, nombre_es, nombre_en, visible from nyx.categorias where slug = 'impresion-laser';

-- 2) Las siete fotos, todas en el mismo sitio y sin repetirse.
select c.nombre_es as categoria, f.orden, f.es_portada, f.url
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where s.nombre_es = 'Impresión láser'
order by c.nombre_es, f.orden;

-- 3) Y que no quede ninguna sección de láser suelta: una sola fila.
select c.nombre_es as categoria, s.nombre_es as tecnica
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
where s.nombre_es = 'Impresión láser';
