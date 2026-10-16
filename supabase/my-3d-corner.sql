-- ===========================================================================
-- NYX — la sección «My 3D Corner»
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR. No duplica nada.
--
-- Crea la categoría con sus cuatro subcategorías y sus textos. Es lo mismo que
-- se puede hacer a mano desde /panel/categorias; va en un archivo porque son
-- nueve textos y a mano se escapa alguno.
--
-- EL NOMBRE SE QUEDA EN INGLÉS EN LOS DOS IDIOMAS. «My 3D Corner» es un nombre
-- propio, como lo sería una marca: traducirlo a «Mi rincón 3D» en la versión
-- española lo convertiría en otra cosa. Las subcategorías sí van traducidas,
-- porque describen lo que hay dentro y ahí lo que importa es entenderlo.
--
-- Las fotos NO se ponen aquí: no hay ninguna de impresión 3D en la carpeta de
-- assets. Se suben desde /panel/categorias cuando las tengas, y hasta entonces
-- la tarjeta sale con el nombre dentro en vez de un recuadro vacío.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. La categoría
--
-- El orden 17 la deja al final de la fila de la portada. Se cambia desde el
-- panel si quieres que salga antes.
-- ---------------------------------------------------------------------------

insert into nyx.categorias
  (slug, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
values (
  'my-3d-corner',
  'My 3D Corner',
  'My 3D Corner',
  'Un rincón lleno de creatividad, accesorios originales y pequeños detalles impresos en 3D.',
  'A corner full of creativity, original accessories and small details printed in 3D.',
  17,
  true
)
on conflict (slug) do update
  set nombre_es      = excluded.nombre_es,
      nombre_en      = excluded.nombre_en,
      -- La descripción sí se pisa: si ejecutas esto es porque quieres este
      -- texto. La FOTO no se toca, que es lo que se sube a mano.
      descripcion_es = excluded.descripcion_es,
      descripcion_en = excluded.descripcion_en,
      visible        = true;

-- ---------------------------------------------------------------------------
-- 2. Las cuatro subcategorías
--
-- El nombre es además la clave con la que se filtra: coincide con
-- productos.tecnica. Así que al crear un producto de esta sección, ponle como
-- técnica exactamente «Clickers 3D», «Llaveros 3D», etc., y aparecerá al
-- pulsar esa subcategoría.
-- ---------------------------------------------------------------------------

insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden)
select c.id, v.es, v.en, v.des_es, v.des_en, v.orden
from nyx.categorias c
cross join (values
  ('Clickers 3D', '3D clickers',
   'Piezas para girar, pulsar y encajar entre los dedos. Impresas de una pieza, ya articuladas: salen de la impresora listas para usar.',
   'Pieces to spin, click and fidget with. Printed in one go, already articulated: they come off the printer ready to use.',
   1),

  ('Llaveros 3D', '3D keychains',
   'Con un nombre, una figura o la forma que se te ocurra. Sin molde, así que una sola unidad sale igual de bien que cincuenta.',
   'With a name, a figure or whatever shape you come up with. No mold needed, so a single unit works as well as fifty.',
   2),

  ('Accesorios 3D', '3D accessories',
   'Soportes, organizadores y piezas de uso diario hechas a medida. Lo que no se encuentra en una tienda porque solo te sirve a ti.',
   'Stands, organizers and everyday pieces made to measure. The things no shop carries because only you need them.',
   3),

  ('Figuras y Coleccionables', 'Figures & collectibles',
   'Figuras para regalar o para exponer, en el tamaño y el color que quieras. Se pintan a mano si hace falta.',
   'Figures to give away or to display, in the size and color you want. Hand-painted if needed.',
   4)
) as v(es, en, des_es, des_en, orden)
where c.slug = 'my-3d-corner'
on conflict (categoria_id, nombre_es) do update
  set nombre_en      = excluded.nombre_en,
      descripcion_es = excluded.descripcion_es,
      descripcion_en = excluded.descripcion_en,
      orden          = excluded.orden;

-- ---------------------------------------------------------------------------
-- 3. Avisar a la API
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. Cómo quedó
-- ---------------------------------------------------------------------------

select c.nombre_es as "categoría",
       s.nombre_es as "subcategoría",
       s.nombre_en as "en inglés",
       case when coalesce(btrim(c.imagen_portada), '') = '' then 'FALTA' else 'ok' end as "foto de la categoría",
       count(f.id) as "fotos de la subcategoría"
from nyx.categorias c
left join nyx.subcategorias s on s.categoria_id = c.id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
where c.slug = 'my-3d-corner'
group by c.nombre_es, c.imagen_portada, s.orden, s.nombre_es, s.nombre_en
order by s.orden;
