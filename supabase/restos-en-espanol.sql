-- ===========================================================================
-- NYX — los nombres en español que se escaparon
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR: solo cambia lo que coincide exactamente.
--
-- POR QUÉ FALTABAN
--
-- El repaso anterior buscaba lo que quedaba en español mirando las tildes,
-- las eñes y los signos de apertura. «Vinilo» no tiene ninguna de las tres,
-- así que pasó el filtro y sigue saliendo en la página de camisetas.
--
-- Aquí van los que se escriben igual en los dos idiomas salvo por la palabra
-- entera. Abajo, en el paso 4, hay una lista COMPLETA de lo que la web enseña
-- para que la leas tú: es lo único que encuentra lo que yo no puedo adivinar.
--
-- ATENCIÓN AL PASO 2, QUE ES EL QUE EVITA UN DESASTRE SILENCIOSO. El vínculo
-- entre un producto y su técnica es el NOMBRE. Si se renombra la subcategoría
-- a «Vinyl» y el producto sigue diciendo «Vinilo», el producto deja de salir
-- al pulsar esa técnica y nadie se entera: no hay error, la lista sale vacía.
-- Por eso las dos cosas se cambian a la vez.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Las subcategorías
--
-- El `not exists` evita el choque: si en una categoría ya existen «Vinilo» y
-- «Vinyl» a la vez, renombrar daría error de nombre repetido. En ese caso se
-- deja como está y se arregla a mano desde /panel/categorias, que es donde se
-- puede decidir cuál de las dos se queda con las fotos.
-- ---------------------------------------------------------------------------

update nyx.subcategorias s set nombre_es = v.en
from (values
  ('Vinilo',          'Vinyl'),
  ('Vinil',           'Vinyl'),
  ('Sublimacion',     'Sublimation'),
  ('Bordado',         'Embroidery'),
  ('Acrilico',        'Acrylic'),
  ('Impresion 3D',    '3D printing'),
  ('Impresion DTF',   'DTF printing'),
  ('Grabado laser',   'Laser engraving'),
  ('Letreros',        'Signs'),
  ('Uñas',            'Nails'),
  ('Unas',            'Nails'),
  ('Llaveros QR',     'QR keychains'),
  ('Llaveros 3D',     '3D keychains'),
  ('Accesorios 3D',   '3D accessories'),
  ('Figuras y Coleccionables', 'Figures & collectibles')
) as v(es, en)
where btrim(s.nombre_es) = v.es
  and not exists (
    select 1 from nyx.subcategorias otra
    where otra.categoria_id = s.categoria_id
      and btrim(otra.nombre_es) = v.en
  );

-- ---------------------------------------------------------------------------
-- 2. La técnica de cada producto, con los MISMOS nombres
--
-- Este paso no es opcional. Lee el aviso de arriba.
-- ---------------------------------------------------------------------------

update nyx.productos set tecnica = v.en
from (values
  ('Vinilo',          'Vinyl'),
  ('Vinil',           'Vinyl'),
  ('Sublimacion',     'Sublimation'),
  ('Bordado',         'Embroidery'),
  ('Acrilico',        'Acrylic'),
  ('Impresion 3D',    '3D printing'),
  ('Impresion DTF',   'DTF printing'),
  ('Grabado laser',   'Laser engraving'),
  ('Letreros',        'Signs'),
  ('Uñas',            'Nails'),
  ('Unas',            'Nails'),
  ('Llaveros QR',     'QR keychains'),
  ('Llaveros 3D',     '3D keychains'),
  ('Accesorios 3D',   '3D accessories'),
  ('Figuras y Coleccionables', 'Figures & collectibles')
) as v(es, en)
where btrim(nyx.productos.tecnica) = v.es;

-- ---------------------------------------------------------------------------
-- 3. Avisar a la API
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. TODO lo que la web enseña, para leerlo
--
-- Sin filtros ni adivinanzas: la lista entera de categorías, sus técnicas y si
-- tienen descripción. Lo que veas en español se cambia desde /panel/categorias.
--
-- La columna «descripción» importa tanto como el idioma: una técnica sin
-- descripción sale en la web como un nombre suelto al lado de otra que sí la
-- tiene, y la fila se ve coja.
-- ---------------------------------------------------------------------------

select c.orden,
       c.nombre_es as "categoría",
       s.nombre_es as "técnica",
       case when coalesce(btrim(s.descripcion_es), '') = '' then 'FALTA' else 'ok' end
         as "descripción",
       (select count(*) from nyx.subcategoria_fotos f where f.subcategoria_id = s.id)
         as "fotos"
from nyx.categorias c
left join nyx.subcategorias s on s.categoria_id = c.id
order by c.orden, s.orden;
