-- ===========================================================================
-- La foto que faltaba, y una descripción que no hable solo de cocina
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
-- Y DE PASO, EL TEXTO. La categoría se quedó con la descripción de «Cocina y
-- mesa», que hablaba de la cocina y la mesa cuando dentro ya hay termos,
-- destapadores y cajas de regalo. El nuevo nombra los materiales en vez de
-- las habitaciones, así que vale para todo lo que salga del láser.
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

-- --------------------------------------------------------------------- 3 ---
-- LA DESCRIPCIÓN YA NO HABLA SOLO DE COCINA.
--
-- La categoría heredó el texto de «Cocina y mesa» —«haz tuya tu cocina y tu
-- mesa»— y ahora dentro hay termos, destapadores y cajas de regalo, que de
-- cocina no tienen nada. El texto nuevo nombra los materiales en vez de las
-- habitaciones, así que vale para todo lo que salga del láser.
update nyx.categorias
set descripcion_es = 'Grabado a láser sobre madera, mármol, acero y vidrio: tablas, cajas, termos, destapadores y regalos de empresa con un nombre, unas iniciales o un logotipo. El láser marca la superficie misma, sin tinta, así que no se despinta ni se despega con el uso.',
    descripcion_en = 'Laser engraving on wood, marble, steel and glass: boards, boxes, tumblers, openers and corporate gifts marked with a name, a set of initials or a logo. The laser marks the surface itself, with no ink, so nothing fades or peels off.',
    actualizado_en = now()
where slug = 'impresion-laser';

-- --------------------------------------------------------------------- 4 ---
-- Y el texto de la sección de dentro, que decía lo mismo con otras palabras:
-- «tablas, posavasos y cajas... en la madera».
update nyx.subcategorias s
set descripcion_es = 'Un nombre, unas iniciales o un logotipo grabados en madera, mármol, acero o vidrio. Sirve igual para un regalo que para el uso de todos los días.',
    descripcion_en = 'A name, a set of initials or a logo engraved on wood, marble, steel or glass. Just as good as a gift as it is for everyday use.',
    actualizado_en = now()
from nyx.categorias c
where c.id = s.categoria_id
  and c.slug = 'impresion-laser'
  and (s.nombre_es ilike '%láser%' or s.nombre_es ilike '%laser%');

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

-- 3) Y el texto nuevo, que ya no nombra la cocina.
select descripcion_es, descripcion_en
from nyx.categorias
where slug = 'impresion-laser';
