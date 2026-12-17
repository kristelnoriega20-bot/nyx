-- ---------------------------------------------------------------------------
-- EL TERMO DE COLORES NO ES GRABADO LÁSER
--
-- En «Termos y botellas» salía una sección «Impresión láser» con un solo
-- producto dentro: el termo amarillo y azul con el dibujo impreso. Ese termo
-- no está grabado, está impreso a todo color, así que estaba anunciando una
-- técnica que no es la suya: quien entrara al láser por ahí veía un trabajo
-- que el láser no sabe hacer.
--
-- Se queda en su categoría de siempre y pasa a «Sublimation», que es como se
-- hace de verdad. La sección de láser de esa categoría sigue en pie con sus
-- fotos de termos grabados; lo único que sale de ahí es este producto.
--
-- El nombre de la técnica se guarda en inglés, igual que el resto: la web
-- española lo enseña como «Sublimación» ella sola.
-- ---------------------------------------------------------------------------

update nyx.productos
set tecnica = 'Sublimation',
    actualizado_en = now()
where slug = 'botella-pixel-500';

-- Para verlo: tiene que decir Sublimation.
select slug, nombre_es, tecnica
from nyx.productos
where slug = 'botella-pixel-500';
