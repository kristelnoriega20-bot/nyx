-- ===========================================================================
-- Otras palabras para el detalle del paso 01
-- ===========================================================================
--
-- Decía «Todo lo de abajo pasa ahí dentro. No hay que imaginarse nada.», y
-- justo encima el párrafo empezaba con «No hace falta que nos describas...».
-- Dos frases en negativo seguidas: sonaba a lista de cosas que no hay que
-- hacer, en vez de a instrucciones.
--
-- Ahora el detalle dice algo útil: por dónde se entra al estudio. El párrafo
-- de arriba va en el código, no en la base, y ya está publicado.
--
-- Es un solo texto. Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

update nyx.contenido_campos
set valor_es = 'Se abre desde el menú de arriba o con el botón dorado de esta sección.',
    valor_en = 'Open it from the top menu, or with the gold button in this section.'
where clave = 'paso-01-detalle'
  and bloque_id = (select id from nyx.contenido_bloques where clave = 'como-funciona');

-- --------------------------------------------------------------- Revisión ---
select t.clave, t.valor_es, t.valor_en
from nyx.contenido_campos t
join nyx.contenido_bloques b on b.id = t.bloque_id
where b.clave = 'como-funciona'
order by t.clave;
