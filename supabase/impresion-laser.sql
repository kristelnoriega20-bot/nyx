-- ===========================================================================
-- «Impresión láser»: un solo nombre, tres categorías y siete fotos
-- ===========================================================================
--
-- QUÉ HACE, en orden:
--
-- 1. Renombra «Imanes destapadores grabados a láser» a «Impresión láser», que
--    es lo que NYX pidió que dijera el menú de servicios.
--
-- 2. Crea «Impresión láser» en COCINA Y MESA, que hasta hoy no tenía ninguna
--    técnica dada de alta y por eso salía como una página en blanco.
--
-- 3. Crea «Impresión láser» en TERMOS Y BOTELLAS. Ahí la sección «Grabado
--    láser» que se veía no era de verdad: la dibujaba el catálogo porque un
--    producto lleva esa técnica escrita, y por eso nunca aceptó fotos. Esta
--    sí existe y sí las acepta.
--
-- 4. Les cuelga las seis fotos nuevas: las dos cajas con monograma, el set de
--    whisky, las tres tablas de cocina y los tres termos grabados.
--
-- LAS TRES SE LLAMAN IGUAL A PROPÓSITO. El menú de servicios junta las
-- técnicas por su nombre, así que tres secciones llamadas «Impresión láser»
-- son UNA entrada en el menú con las fotos de las tres. Con tres nombres
-- distintos serían tres entradas para la misma máquina.
--
-- SE PUEDE PEGAR DOS VECES. Lo que ya existe no se duplica: las subcategorías
-- se reconocen por su nombre dentro de su categoría, y las fotos por su
-- dirección.
--
-- Las fotos viven en el proyecto, no en Supabase, así que NO hay que subir
-- ninguna: ya están publicadas en /assets/laser/.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
update nyx.subcategorias s
set nombre_es = 'Impresión láser',
    nombre_en = 'Laser engraving'
from nyx.categorias c
where s.categoria_id = c.id
  and c.slug = 'destapadores'
  and (
    s.nombre_es ilike '%imanes destapadores%'
    or s.nombre_en ilike '%opener magnets%'
    or s.nombre_es ilike '%grabado%l%ser%'
  );

-- ------------------------------------------------------------------ 2 y 3 ---
insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select c.id, v.es, v.en, v.des_es, v.des_en, v.orden, true
from (values
  ('kitchen-dining', 'Impresión láser', 'Laser engraving',
   'Tablas, posavasos y cajas con el apellido de la familia grabado en la madera. El láser quema la superficie, así que no se despinta ni se va con el lavado.',
   'Boards, coasters and boxes with the family name burned into the wood. The laser marks the surface itself, so it cannot fade or wash off.',
   1),
  ('termos-y-botellas', 'Impresión láser', 'Laser engraving',
   'El láser deja ver el acero que hay debajo del color. No lleva tinta, así que no se despega ni se borra con el uso.',
   'The laser reveals the steel under the color. No ink involved, so nothing can peel or rub off.',
   2)
) as v(slug, es, en, des_es, des_en, orden)
join nyx.categorias c on c.slug = v.slug
-- Sin ON CONFLICT a propósito: una comprobación a mano no tiene letra pequeña.
-- Si esa técnica ya existe en esa categoría, esta sentencia no la toca.
where not exists (
  select 1 from nyx.subcategorias s
  where s.categoria_id = c.id and s.nombre_es = v.es
);

-- Y si ya existía pero sin inglés o sin texto, se le completa lo que falte.
-- Nunca se pisa lo que NYX haya escrito: solo se rellenan los huecos.
update nyx.subcategorias s
set nombre_en      = coalesce(s.nombre_en, 'Laser engraving'),
    descripcion_es = coalesce(s.descripcion_es, v.des_es),
    descripcion_en = coalesce(s.descripcion_en, v.des_en)
from (values
  ('kitchen-dining',
   'Tablas, posavasos y cajas con el apellido de la familia grabado en la madera. El láser quema la superficie, así que no se despinta ni se va con el lavado.',
   'Boards, coasters and boxes with the family name burned into the wood. The laser marks the surface itself, so it cannot fade or wash off.'),
  ('termos-y-botellas',
   'El láser deja ver el acero que hay debajo del color. No lleva tinta, así que no se despega ni se borra con el uso.',
   'The laser reveals the steel under the color. No ink involved, so nothing can peel or rub off.')
) as v(slug, des_es, des_en)
join nyx.categorias c on c.slug = v.slug
where s.categoria_id = c.id
  and s.nombre_es = 'Impresión láser';

-- --------------------------------------------------------------------- 4 ---
-- La portada se marca solo si esa subcategoría todavía no tiene ninguna: el
-- índice único no admite dos, y si NYX ya eligió una, manda la suya.
insert into nyx.subcategoria_fotos (subcategoria_id, url, alt, orden, es_portada)
select s.id,
       v.url,
       v.alt,
       v.orden,
       v.orden = 1 and not exists (
         select 1 from nyx.subcategoria_fotos f
         where f.subcategoria_id = s.id and f.es_portada
       )
from (values
  ('kitchen-dining',    '/assets/laser/tabla-ramos-kitchen.jpeg',
   'Tabla de cortar de madera grabada a láser con el apellido de la familia', 1),
  ('kitchen-dining',    '/assets/laser/tabla-posavasos-gardner.jpeg',
   'Tabla de mármol y madera con cuatro posavasos a juego, grabados a láser', 2),
  ('kitchen-dining',    '/assets/laser/tabla-marmol-yozzo.jpeg',
   'Tabla de servir de mármol y madera grabada con el apellido de la familia', 3),
  ('kitchen-dining',    '/assets/laser/cajas-monograma.jpeg',
   'Dos cajas de madera grabadas a láser con un monograma coronado', 4),
  ('kitchen-dining',    '/assets/laser/set-whisky.jpeg',
   'Set de whisky en caja de madera, con los vasos grabados a láser', 5),
  ('termos-y-botellas', '/assets/laser/termos-grabados.jpeg',
   'Tres termos de acero grabados a láser con nombres y monogramas', 1)
) as v(slug, url, alt, orden)
join nyx.categorias c on c.slug = v.slug
join nyx.subcategorias s
  on s.categoria_id = c.id and s.nombre_es = 'Impresión láser'
where not exists (
  select 1 from nyx.subcategoria_fotos f
  where f.subcategoria_id = s.id and f.url = v.url
);

-- --------------------------------------------------------------- Revisión ---
-- Lo que tiene que salir: tres filas llamadas «Impresión láser», con 1, 5 y 1
-- fotos (destapadores, cocina y mesa, termos y botellas).
select c.nombre_es as categoria,
       s.nombre_es,
       s.nombre_en,
       count(f.id) as fotos
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
where s.nombre_es ilike '%l%ser%' or s.nombre_en ilike '%laser%'
group by c.nombre_es, s.nombre_es, s.nombre_en
order by c.nombre_es;
