-- ===========================================================================
-- NYX — dos subcategorías más en «My 3D Corner»: Nails y QR keychains
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR: si ya existen, solo les refresca el texto.
--
-- NO ejecutes otra vez supabase/my-3d-corner.sql para esto. Ese archivo se
-- escribió cuando la base era bilingüe y reconoce las subcategorías por su
-- nombre en español («Llaveros 3D»); desde un-solo-idioma.sql el nombre que
-- manda es el inglés («3D keychains»), así que al repetirlo no las encontraría
-- y crearía cuatro duplicadas. Este archivo ya habla en inglés.
--
-- El nombre es además el filtro: productos.tecnica tiene que decir exactamente
-- «Nails» o «QR keychains» para que el producto salga al pulsar la
-- subcategoría. Lo avisa también el panel donde se edita.
--
-- Las fotos se suben desde /panel/categorias. Hasta entonces la tarjeta sale
-- con el nombre dentro, que avisa de que falta.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Las dos subcategorías
--
-- Van en los puestos 5 y 6, detrás de las cuatro que ya estaban. El orden se
-- cambia desde el panel.
-- ---------------------------------------------------------------------------

insert into nyx.subcategorias
  (categoria_id, nombre_es, nombre_en, descripcion_es, descripcion_en, orden, visible)
select c.id, v.nombre, v.nombre, v.descripcion, v.descripcion, v.orden, true
from nyx.categorias c
cross join (values
  ('Nails',
   'Press-on nail sets printed in 3D, in the shape, length and finish you pick. Reusable, and no two sets have to look alike.',
   5),

  ('QR keychains',
   'A keychain with a QR code built in. A phone camera opens whatever you point it at: a menu, a profile, a playlist, your contact details.',
   6)
) as v(nombre, descripcion, orden)
where c.slug = 'my-3d-corner'
on conflict (categoria_id, nombre_es) do update
  set nombre_en      = excluded.nombre_en,
      descripcion_es = excluded.descripcion_es,
      descripcion_en = excluded.descripcion_en,
      orden          = excluded.orden,
      visible        = true;

-- ---------------------------------------------------------------------------
-- 2. Avisar a la API
--
-- Supabase no lee el esquema en cada consulta: trabaja con una copia. Esto le
-- dice que vuelva a mirar.
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 3. Cómo quedó
--
-- Tienen que salir seis filas. Si no sale ninguna, la categoría «My 3D Corner»
-- no está: ejecuta antes supabase/my-3d-corner.sql.
-- ---------------------------------------------------------------------------

select s.orden,
       s.nombre_es as "subcategoría",
       count(distinct f.id) as "fotos",
       count(distinct p.id) as "productos"
from nyx.categorias c
join nyx.subcategorias s on s.categoria_id = c.id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
left join nyx.productos p on p.categoria_id = c.id and btrim(p.tecnica) = btrim(s.nombre_es)
where c.slug = 'my-3d-corner'
group by s.orden, s.nombre_es
order by s.orden;
