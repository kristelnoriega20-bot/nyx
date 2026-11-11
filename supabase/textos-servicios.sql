-- ===========================================================================
-- NYX — el texto de cada servicio
--
-- QUÉ ARREGLA
--
-- Las técnicas de la web —DTF printing, Vinyl, Sublimation, Laser engraving,
-- Embroidery, 3D printing— no tienen ni una línea escrita. No es un descuido
-- de nadie: nacieron de convertir el campo «tecnicas_es», que era una lista de
-- nombres separados por comas, así que vinieron con nombre y sin texto.
--
-- Eso se nota en dos sitios muy visibles:
--
--   · La sección «Our services» de la portada enseña fotos de la técnica
--     abierta y nada más. Quien no sepa qué es la sublimación sigue sin
--     saberlo después de mirarla.
--   · En el catálogo, cada técnica es un bloque con su título y sus fotos.
--     Sin descripción, el bloque es un título encima de unas fotos.
--
-- Este archivo escribe ese texto. Después se edita desde /panel/categorias
-- como cualquier otro: lo de aquí es solo el punto de partida.
--
-- CÓMO SE USA
--
--   1. Supabase → SQL Editor → pega este archivo entero → Run.
--   2. Mira la tabla del final: dice qué técnica tiene texto y cuál no.
--   3. Si algo no es exacto —un material, un acabado, algo que NYX no hace
--      así—, se corrige en el panel. Manda lo que digas tú, no esto.
--
-- SE PUEDE REPETIR, Y NO PISA LO QUE HAYAS ESCRITO. Solo rellena las que están
-- vacías. La única excepción son los cuatro textos de My 3D Corner que están
-- en español de cuando la web era bilingüe: esos sí se cambian por su versión
-- en inglés, porque la web ya solo habla inglés.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Las técnicas del taller
--
-- Una técnica puede estar en varias categorías —DTF está en camisetas, buzos,
-- gorras y regalos— y aquí se escribe una vez para todas: el texto describe la
-- técnica, que es la misma se aplique sobre lo que se aplique.
--
-- Los nombres se buscan en inglés Y en español, porque hay bases donde todavía
-- están sin traducir. Si una no existe, esa fila no hace nada.
-- ---------------------------------------------------------------------------

update nyx.subcategorias s
set descripcion_es = v.texto,
    descripcion_en = coalesce(nullif(btrim(s.descripcion_en), ''), v.texto)
from (values
  (array['DTF printing', 'Impresión DTF', 'Impresion DTF', 'DTF'],
   'Your design is printed onto film and pressed into the fabric with heat. Full color and fine detail, on cotton, polyester or a blend — and one piece comes out as well as a hundred.'),

  (array['Vinyl', 'Vinil', 'Vinilo'],
   'The design is cut out of colored vinyl and heat-pressed onto the garment. Flat, solid color with a clean edge: it is what names, numbers and two-color logos ask for.'),

  (array['Sublimation', 'Sublimación', 'Sublimacion'],
   'The ink becomes part of the material instead of sitting on top of it, so there is nothing to feel with your finger and nothing that can peel. It needs a light-colored polyester or a coated surface, which is why it is the technique for mugs, tumblers and blankets.'),

  (array['Laser engraving', 'Grabado láser', 'Grabado laser'],
   'No ink at all: the laser marks the surface itself, so the design cannot fade or come off. On a steel tumbler it shows the metal underneath; on wood or leather it burns a shade darker.'),

  (array['Embroidery', 'Bordado'],
   'The design is stitched into the fabric with thread. It is what a cap or a polo asks for when the piece has to look like a uniform and feel like one.'),

  (array['3D printing', 'Impresión 3D', 'Impresion 3D'],
   'We build the piece layer by layer, from a file or from an idea you describe. There is no mold to pay for, so a single unit is as doable as fifty and a shape nobody sells can still exist.'),

  (array['Acrylic', 'Acrílico', 'Acrilico'],
   'Cut and engraved acrylic for signs, stands and keepsakes. It takes light well, so it is what a piece asks for when it has to be read across a room.'),

  (array['Signs', 'Letreros'],
   'Signs for a shop, an office or an event, in the size and material the place asks for. Tell us where it goes and we work back from there.')
) as v(nombres, texto)
where s.nombre_es = any(v.nombres)
  and coalesce(btrim(s.descripcion_es), '') = '';

-- ---------------------------------------------------------------------------
-- 2. My 3D Corner: los cuatro textos que quedaron en español
--
-- Se escribieron cuando la web era bilingüe y guardaba cada texto dos veces.
-- La web lee la columna _es, así que en una página que ya solo habla inglés
-- salen cuatro párrafos en español.
--
-- Solo se cambian si lo que hay es EXACTAMENTE el español original. Si lo has
-- reescrito, se queda lo tuyo.
-- ---------------------------------------------------------------------------

update nyx.subcategorias s
set descripcion_es = v.ingles
from (values
  ('Piezas para girar, pulsar y encajar entre los dedos. Impresas de una pieza, ya articuladas: salen de la impresora listas para usar.',
   'Pieces to spin, click and fidget with. Printed in one go, already articulated: they come off the printer ready to use.'),

  ('Con un nombre, una figura o la forma que se te ocurra. Sin molde, así que una sola unidad sale igual de bien que cincuenta.',
   'With a name, a figure or whatever shape you come up with. No mold needed, so a single unit works as well as fifty.'),

  ('Soportes, organizadores y piezas de uso diario hechas a medida. Lo que no se encuentra en una tienda porque solo te sirve a ti.',
   'Stands, organizers and everyday pieces made to measure. The things no shop carries because only you need them.'),

  ('Figuras para regalar o para exponer, en el tamaño y el color que quieras. Se pintan a mano si hace falta.',
   'Figures to give away or to display, in the size and color you want. Hand-painted if needed.')
) as v(espanol, ingles)
where btrim(s.descripcion_es) = v.espanol;

-- ---------------------------------------------------------------------------
-- 3. Avisar a la API para que lo vea enseguida
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. Cómo quedó
--
-- Una fila por técnica. «texto» dice si tiene descripción y «fotos» cuántas
-- tiene: las dos cosas son las que llenan el bloque de la técnica en el
-- catálogo y el panel de la portada.
-- ---------------------------------------------------------------------------

select c.nombre_es                                           as "categoría",
       s.nombre_es                                           as "técnica",
       case when coalesce(btrim(s.descripcion_es), '') = ''
            then '— FALTA —' else 'ok' end                   as "texto",
       count(distinct f.id)                                  as "fotos"
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
group by c.orden, c.nombre_es, s.orden, s.nombre_es, s.descripcion_es
order by c.orden, s.orden;
