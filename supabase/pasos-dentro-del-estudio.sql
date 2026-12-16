-- ===========================================================================
-- Los cuatro pasos, contados como un solo recorrido dentro del estudio
-- ===========================================================================
--
-- El anterior (pasos-al-estudio.sql) se contradecía: el paso 01 mandaba al
-- estudio de diseño y los otros tres sonaban a otro sitio —«elige tu
-- producto», «carga tu logotipo»—, cuando esas tres cosas pasan DENTRO del
-- estudio, en esa misma pantalla.
--
-- Ahora el 01 es la puerta y del 02 al 04 es lo que se hace al otro lado:
-- eliges el producto y el color, pones el logotipo encima y lo colocas, y
-- cotizas ESE mismo diseño sin tener que volver a describirlo.
--
-- Este archivo sustituye al anterior. Pegarlo encima no hace daño aunque el
-- otro ya se haya pegado: los textos se buscan por su casilla (`clave`) y se
-- reescriben enteros.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

update nyx.contenido_campos t
set valor_es = v.es,
    valor_en = v.en,
    etiqueta = v.etiqueta
from (values
  ('paso-01',         'Paso 1 · título',
   'Ve al estudio de diseño',
   'Go to the design studio'),
  ('paso-01-detalle', 'Paso 1 · detalle',
   'Todo lo de abajo pasa ahí dentro. No hay que imaginarse nada.',
   'Everything below happens in there. Nothing left to imagine.'),
  ('paso-02',         'Paso 2 · título',
   'Elige el producto y su color',
   'Choose the product and its color'),
  ('paso-02-detalle', 'Paso 2 · detalle',
   'Allí mismo: camiseta, gorra, taza o termo, en el color que quieras.',
   'Right there in the studio: t-shirt, cap, mug or tumbler, in the color you want.'),
  ('paso-03',         'Paso 3 · título',
   'Carga tu logotipo y colócalo',
   'Upload your logo and place it'),
  ('paso-03-detalle', 'Paso 3 · detalle',
   'Lo mueves sobre el producto hasta que quede como lo quieres. PNG, JPG, PDF, AI o SVG.',
   'Move it over the product until it looks the way you want. PNG, JPG, PDF, AI or SVG.'),
  ('paso-04',         'Paso 4 · título',
   'Cotiza ese mismo diseño',
   'Quote that same design'),
  ('paso-04-detalle', 'Paso 4 · detalle',
   'Nos lo envías desde el estudio y respondemos con el precio final en menos de 24 horas hábiles.',
   'Send it to us from the studio and we reply with the final price within 24 business hours.')
) as v(clave, etiqueta, es, en)
where t.clave = v.clave
  and t.bloque_id = (select id from nyx.contenido_bloques where clave = 'como-funciona');

-- --------------------------------------------------------------- Revisión ---
select t.clave, t.valor_es, t.valor_en
from nyx.contenido_campos t
join nyx.contenido_bloques b on b.id = t.bloque_id
where b.clave = 'como-funciona'
order by t.clave;
