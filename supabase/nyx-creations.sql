-- ===========================================================================
-- NYX — la etiqueta de la portada pasa a decir «NYX Creations»
--
-- PEGA ESTE ARCHIVO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR.
--
-- Es la línea pequeña que va encima del titular grande de la página de
-- inicio. Decía «NYX sublimation», que se quedó de cuando el negocio era solo
-- sublimación.
--
-- El valor vive en la base, así que cambiarlo en el código no basta: lo que
-- se ve sale de aquí. También se puede cambiar a mano en /panel/inicio → «The
-- first thing you see», que es exactamente el mismo campo.
-- ===========================================================================

set search_path to nyx, public;

update nyx.contenido_campos set
  valor_es = 'NYX Creations',
  valor_en = 'NYX Creations'
where clave = 'etiqueta'
  and bloque_id = (select id from nyx.contenido_bloques where clave = 'portada');

notify pgrst, 'reload schema';

-- Cómo quedó. Si no devuelve ninguna fila, el bloque «portada» todavía no
-- está cargado: ejecuta antes supabase/contenido-inicial.sql.
select b.clave as bloque, c.clave as campo, c.valor_es as "lo que se ve"
from nyx.contenido_campos c
join nyx.contenido_bloques b on b.id = c.bloque_id
where b.clave = 'portada' and c.clave = 'etiqueta';
