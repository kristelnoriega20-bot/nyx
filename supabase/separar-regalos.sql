-- ===========================================================================
-- NYX — separar lo que no es DTF en «Regalos para empresas»
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- Nada más. No hace falta ningún otro script antes ni después.
--
-- SE PUEDE REPETIR. Si ya se ejecutó, no duplica ni borra nada.
--
-- PARA QUÉ ES. En «Regalos para empresas» había nueve fotos colgando de
-- «Impresión DTF», y esa galería dice con qué técnica está hecho cada
-- trabajo. Seis de esas nueve no son DTF: cinco son cajas y kits armados, y
-- una son los letreros y llaveros de ElectriAuto, que son impresión 3D.
--
-- Este archivo crea los dos grupos que faltan y pasa cada foto al suyo. Las
-- fotos no se tocan ni se vuelven a subir: lo único que cambia es de qué
-- grupo cuelgan.
--
-- CÓMO QUEDA:
--
--   Impresión DTF ............ 3 fotos (las que sí son DTF)
--   Kits y cajas de regalo ... 5 fotos
--   Impresión 3D ............. 1 foto
--
-- Al final sale una tabla con el recuento. Si dice eso, ya está.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Los dos grupos nuevos
--
-- Van al final de los que ya hay. «on conflict do nothing» por si alguno ya
-- se creó a mano desde el panel: entonces este paso no hace nada y el resto
-- del archivo sigue funcionando igual.
-- ---------------------------------------------------------------------------

insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select
  c.id,
  'Kits y cajas de regalo',
  'Gift sets & boxes',
  'Armamos el regalo completo: la caja, lo que va dentro y el nombre de cada persona. Termo, libreta, bolígrafo o lo que haga falta, todo con la misma marca y listo para entregar.',
  'We put the whole gift together: the box, what goes inside and each person''s name. Tumbler, notebook, pen or whatever it takes, all carrying the same brand and ready to hand out.',
  coalesce((select max(s.orden) from nyx.subcategorias s where s.categoria_id = c.id), 0) + 1,
  true
from nyx.categorias c
where c.slug = 'libretas-y-kits'
on conflict (categoria_id, nombre_es) do nothing;

insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select
  c.id,
  'Impresión 3D',
  '3D printing',
  'La pieza se construye capa por capa, a partir de un archivo o de una idea que nos cuentes. No hay molde que pagar, así que una sola sale igual de bien que cincuenta, y una forma que nadie vende puede existir.',
  'We build the piece layer by layer, from a file or from an idea you describe. There is no mold to pay for, so a single unit is as doable as fifty and a shape nobody sells can still exist.',
  coalesce((select max(s.orden) from nyx.subcategorias s where s.categoria_id = c.id), 0) + 1,
  true
from nyx.categorias c
where c.slug = 'libretas-y-kits'
on conflict (categoria_id, nombre_es) do nothing;

-- Si el grupo ya existía sin traducir o sin texto, se le pone lo que falta.
-- Lo que ya tenga escrito no se toca: puede haberlo cambiado alguien a mano.
update nyx.subcategorias s
set
  nombre_en = coalesce(nullif(btrim(s.nombre_en), ''), 'Gift sets & boxes'),
  descripcion_es = coalesce(nullif(btrim(s.descripcion_es), ''),
    'Armamos el regalo completo: la caja, lo que va dentro y el nombre de cada persona. Termo, libreta, bolígrafo o lo que haga falta, todo con la misma marca y listo para entregar.'),
  descripcion_en = coalesce(nullif(btrim(s.descripcion_en), ''),
    'We put the whole gift together: the box, what goes inside and each person''s name. Tumbler, notebook, pen or whatever it takes, all carrying the same brand and ready to hand out.')
from nyx.categorias c
where c.id = s.categoria_id
  and c.slug = 'libretas-y-kits'
  and s.nombre_es = 'Kits y cajas de regalo';

update nyx.subcategorias s
set
  nombre_en = coalesce(nullif(btrim(s.nombre_en), ''), '3D printing'),
  descripcion_es = coalesce(nullif(btrim(s.descripcion_es), ''),
    'La pieza se construye capa por capa, a partir de un archivo o de una idea que nos cuentes. No hay molde que pagar, así que una sola sale igual de bien que cincuenta, y una forma que nadie vende puede existir.'),
  descripcion_en = coalesce(nullif(btrim(s.descripcion_en), ''),
    'We build the piece layer by layer, from a file or from an idea you describe. There is no mold to pay for, so a single unit is as doable as fifty and a shape nobody sells can still exist.')
from nyx.categorias c
where c.id = s.categoria_id
  and c.slug = 'libretas-y-kits'
  and s.nombre_es = 'Impresión 3D';

-- ---------------------------------------------------------------------------
-- 2. Las cinco fotos de cajas y kits
--
-- Se reconocen por el nombre del archivo en el bucket, que es único y no
-- cambia aunque la foto se reordene. Son, en el orden en que se veían:
--
--   556eaa91  las cajas rojas con las etiquetas de Navidad
--   fa805148  las mochilas y termos con los nombres «Marcos» y «Jason»
--   71b2fbbf  la caja rosada de Camila Lima
--   92549e36  la caja azul con la libreta, el bolígrafo y el vaso
--   0964b6bf  la caja blanca con moño, la taza y el angelito
--
-- La búsqueda se limita a las subcategorías de ESTA categoría: si alguno de
-- esos archivos se usara también en otra, el de allí no se mueve.
--
-- es_portada se apaga en todas y el paso 4 decide: así nunca hay dos
-- portadas a la vez, que es lo único que el índice único no admite.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f
set
  subcategoria_id = (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug = 'libretas-y-kits' and s.nombre_es = 'Kits y cajas de regalo'
  ),
  orden = m.puesto,
  es_portada = false
from (values
  ('556eaa91-ab20-4d0b-9750-b033c028dd79', 1),
  ('fa805148-446a-4624-a205-6ea27b30b16c', 2),
  ('71b2fbbf-f2e5-4aa1-8574-06dff5ea7881', 3),
  ('92549e36-7943-4c13-b247-a5066024d096', 4),
  ('0964b6bf-d83c-49c5-afdf-a2076ab7e133', 5)
) as m (archivo, puesto)
where f.url like '%' || m.archivo || '%'
  and f.subcategoria_id in (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug = 'libretas-y-kits'
  );

-- ---------------------------------------------------------------------------
-- 3. La foto de impresión 3D
--
--   e2c96a69  los letreros y llaveros de ElectriAuto
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f
set
  subcategoria_id = (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug = 'libretas-y-kits' and s.nombre_es = 'Impresión 3D'
  ),
  orden = 1,
  es_portada = false
where f.url like '%e2c96a69-1ed3-43e2-b0c7-30fbda0d23d1%'
  and f.subcategoria_id in (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug = 'libretas-y-kits'
  );

-- ---------------------------------------------------------------------------
-- 4. Que ningún grupo se quede con fotos y sin portada
--
-- La portada es la que sale en la tarjeta de la categoría. Un grupo con
-- fotos pero sin ninguna marcada enseña la tarjeta vacía. Aquí asciende la
-- primera de cada grupo que se haya quedado sin ella, sea cual sea el grupo:
-- también arregla el de DTF si lo que se movió era su portada.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f
set es_portada = true
where f.id in (
  select distinct on (f2.subcategoria_id) f2.id
  from nyx.subcategoria_fotos f2
  join nyx.subcategorias s on s.id = f2.subcategoria_id
  join nyx.categorias c on c.id = s.categoria_id
  where c.slug = 'libretas-y-kits'
    and not exists (
      select 1
      from nyx.subcategoria_fotos f3
      where f3.subcategoria_id = f2.subcategoria_id
        and f3.es_portada
    )
  order by f2.subcategoria_id, f2.orden, f2.creado_en
);

-- ---------------------------------------------------------------------------
-- 5. Cómo quedó
--
-- Tiene que salir: Impresión DTF 3, Kits y cajas de regalo 5, Impresión 3D 1.
-- ---------------------------------------------------------------------------

select
  s.orden                                           as "Orden",
  s.nombre_es                                       as "Grupo",
  s.nombre_en                                       as "En inglés",
  count(f.id)                                       as "Fotos",
  count(f.id) filter (where f.es_portada)           as "Portadas",
  case when s.descripcion_es is null then 'falta' else 'sí' end as "Texto"
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
where c.slug = 'libretas-y-kits'
group by s.id, s.orden, s.nombre_es, s.nombre_en, s.descripcion_es
order by s.orden;
