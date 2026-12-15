-- ===========================================================================
-- NYX — la camiseta de frente y espalda en «Personalizar con NYX es simple»
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
--
-- SE PUEDE REPETIR. La segunda vez no cambia nada.
--
-- POR QUÉ HACE FALTA ESTO. La foto de esa sección no sale del código: hay una
-- fila en la base que dice cuál es, y esa fila gana siempre. Se cambió el
-- código para que la nueva foto fuera la de serie, y no se movió nada,
-- precisamente porque la de serie solo se usa cuando la base no dice nada.
--
-- La foto nueva ya está subida con el sitio, así que aquí solo hay que
-- apuntar a ella.
--
-- POR QUÉ LA FOTO VA LIMPIA. La pastilla dorada de «vista previa», el
-- recuadro de puntos y el letrero «tu logotipo aquí» NO son parte de la foto:
-- los dibuja la web encima, y los dibuja en el idioma de quien mira. Una foto
-- que los trajera pintados dentro los enseñaría dos veces, y en la web
-- inglesa los enseñaría en español.
--
-- Al final sale una fila con la foto que queda puesta.
-- ===========================================================================

set search_path to nyx, public;

update nyx.contenido_media m
set
  url = '/assets/tee-frente-espalda.jpeg',
  alt = 'Vista previa de un logotipo sobre camiseta, de frente y de espalda'
from nyx.contenido_bloques b
where b.id = m.bloque_id
  and b.clave = 'como-funciona'
  and m.clave = 'proceso-muestra';

-- ---------------------------------------------------------------------------
-- Comprobación
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select b.clave as bloque, m.clave, m.url, m.alt
from nyx.contenido_media m
join nyx.contenido_bloques b on b.id = m.bloque_id
where b.clave = 'como-funciona';
