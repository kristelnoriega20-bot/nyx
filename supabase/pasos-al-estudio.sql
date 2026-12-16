-- ===========================================================================
-- «Personalizar con NYX es simple»: sin foto, y empezando por el estudio
-- ===========================================================================
--
-- Dos cosas, las dos en la base y por eso aquí:
--
-- 1. LOS CUATRO PASOS. El primero ya no es «elige tu producto» sino «ve al
--    estudio de diseño», y los demás corren un puesto. El que decía «indica
--    cantidad, colores y detalles» no se pierde: los colores se eligen ahora
--    en el paso 2, y la cantidad y la fecha pasaron al detalle del paso 4,
--    que es cuando NYX responde.
--
-- 2. LA FOTO DE LA CAMISETA, fuera. La web ya no la pinta. Mientras la fila
--    siga en la base no hace daño, pero tampoco sirve a nadie, y el panel ya
--    no enseña dónde cambiarla: si se quedara, sería una foto invisible.
--
-- Los textos se buscan por su casilla (`clave`), no por lo que dicen, así que
-- esto funciona aunque alguno ya se hubiera retocado desde el panel.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
update nyx.contenido_campos t
set valor_es = v.es,
    valor_en = v.en,
    etiqueta = v.etiqueta
from (values
  ('paso-01',         'Paso 1 · título',
   'Ve al estudio de diseño',
   'Go to the design studio'),
  ('paso-01-detalle', 'Paso 1 · detalle',
   'Ahí ves tu idea puesta sobre el producto antes de pedirlo.',
   'That is where you see your idea on the product before you order it.'),
  ('paso-02',         'Paso 2 · título',
   'Elige tu producto',
   'Choose your product'),
  ('paso-02-detalle', 'Paso 2 · detalle',
   'Camiseta, gorra, taza o termo, en el color que quieras.',
   'T-shirt, cap, mug or tumbler, in the color you want.'),
  ('paso-03',         'Paso 3 · título',
   'Carga tu logotipo o diseño',
   'Upload your logo or design'),
  ('paso-03-detalle', 'Paso 3 · detalle',
   'PNG, JPG, PDF, AI o SVG. Revisamos la resolución antes de producir.',
   'PNG, JPG, PDF, AI or SVG. We check the resolution before producing.'),
  ('paso-04',         'Paso 4 · título',
   'Recibe la confirmación de NYX',
   'Get NYX confirmation'),
  ('paso-04-detalle', 'Paso 4 · detalle',
   'Nos dices cantidad, tallas y fecha, y respondemos con el precio final en menos de 24 horas hábiles.',
   'Tell us quantity, sizes and the date, and we reply with the final price within 24 business hours.')
) as v(clave, etiqueta, es, en)
where t.clave = v.clave
  and t.bloque_id = (select id from nyx.contenido_bloques where clave = 'como-funciona');

-- --------------------------------------------------------------------- 2 ---
delete from nyx.contenido_media m
using nyx.contenido_bloques b
where m.bloque_id = b.id
  and b.clave = 'como-funciona';

-- Y la nota que el panel enseña debajo del título de la sección, que todavía
-- prometía «una foto de muestra con el logotipo encima».
update nyx.contenido_bloques
set nota = 'Solo texto: los cuatro pasos. Esta sección ya no lleva foto.'
where clave = 'como-funciona';

-- --------------------------------------------------------------- Revisión ---
-- Lo que tiene que salir: los ocho textos nuevos y ninguna foto.
select t.clave, t.valor_es, t.valor_en
from nyx.contenido_campos t
join nyx.contenido_bloques b on b.id = t.bloque_id
where b.clave = 'como-funciona'
order by t.clave;

select count(*) as fotos_que_quedan
from nyx.contenido_media m
join nyx.contenido_bloques b on b.id = m.bloque_id
where b.clave = 'como-funciona';
