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

-- SE BUSCA POR LA FOTO, NO POR EL NOMBRE DE LA CASILLA.
--
-- La primera versión pedía el bloque «como-funciona» y la casilla
-- «proceso-muestra», que es como están escritos en el archivo de instalación.
-- No cambió nada, así que o no se ejecutó o esos nombres no son los que hay.
--
-- Esto busca la fila por la foto que tiene puesta hoy, «tee-max.jpeg», que es
-- la que se ve en la web y por tanto no es una suposición. Esa foto solo está
-- en esta casilla; la que lleva el mismo nombre en la ficha de un producto
-- vive en otra tabla y no se toca.
update nyx.contenido_media
set
  url = '/assets/tee-frente-espalda.jpeg',
  alt = 'Vista previa de un logotipo sobre camiseta, de frente y de espalda'
where url like '%tee-max%';

-- ---------------------------------------------------------------------------
-- Comprobación
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

select b.clave as bloque, m.clave, m.url
from nyx.contenido_media m
join nyx.contenido_bloques b on b.id = m.bloque_id
where b.clave = 'como-funciona' or m.url like '%tee-%'
order by b.clave, m.orden;
