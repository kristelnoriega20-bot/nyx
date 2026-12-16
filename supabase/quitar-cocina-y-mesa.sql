-- ===========================================================================
-- Quitar «Cocina y mesa», sin perder las fotos de las tablas
-- ===========================================================================
--
-- EL ORDEN IMPORTA Y NO SE PUEDE CAMBIAR.
--
-- Borrar una categoría se lleva por delante sus técnicas, y con ellas todas
-- sus fotos. Las cinco de las tablas, los posavasos, las cajas y el set de
-- whisky viven ahí dentro. Así que primero se mudan y después se borra; al
-- revés, se pierden sin aviso.
--
-- Se mudan a «Impresión láser» de DESTAPADORES, que es la otra sección de
-- láser con fotos propias. Siendo la misma técnica, el menú de servicios las
-- sigue enseñando igual: ahí no se va a notar nada. Donde sí se nota es en la
-- página de Destapadores, que pasa a enseñar tablas de cocina bajo
-- «Impresión láser».
--
-- LOS PRODUCTOS NO SE BORRAN. La columna que los ata a su categoría se queda
-- en blanco, así que un producto de Cocina y mesa seguiría existiendo, sin
-- categoría. Hoy no hay ninguno; la comprobación del final lo confirma.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
-- Las fotos se mudan.
--
-- `es_portada` se apaga a la fuerza: no puede haber dos portadas en la misma
-- técnica, y la de Destapadores ya tiene la suya. El orden se les suma al
-- último que haya allí, para que caigan detrás y no se mezclen.
with destino as (
  select s.id
  from nyx.subcategorias s
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'destapadores' and s.nombre_es = 'Impresión láser'
  limit 1
),
origen as (
  select s.id
  from nyx.subcategorias s
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'kitchen-dining' and s.nombre_es = 'Impresión láser'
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
where f.subcategoria_id = (select id from origen)
  and (select id from destino) is not null;

-- --------------------------------------------------------------------- 2 ---
-- Y ahora sí, la categoría entera.
delete from nyx.categorias where slug = 'kitchen-dining';

-- --------------------------------------------------------------- Revisión ---
-- 1) «Cocina y mesa» ya no está: esta consulta tiene que salir vacía.
select slug, nombre_es from nyx.categorias where slug = 'kitchen-dining';

-- 2) Las seis fotos de láser, juntas en Destapadores.
select c.nombre_es as categoria, s.nombre_es as tecnica, f.orden, f.es_portada, f.url
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where s.nombre_es = 'Impresión láser'
order by c.nombre_es, f.orden;

-- 3) Ningún producto se quedó huérfano por esto.
select count(*) as productos_sin_categoria
from nyx.productos
where categoria_id is null;
