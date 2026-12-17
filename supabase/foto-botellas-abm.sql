-- ===========================================================================
-- El termo de colores deja su sitio a las botellas de A.B.M Remodeling
-- ===========================================================================
--
-- El producto «Termos» se enseñaba con el termo amarillo y azul del dibujo.
-- Esa foto era la que salía en la portada, en «Termos y botellas» y en la
-- página de sublimación: en los tres sitios a la vez, porque es la foto del
-- producto, no una foto de trabajo.
--
-- Pasa a enseñarse con las botellas blancas del logotipo de A.B.M
-- Remodeling: es el mismo trabajo —impresión a todo color sobre botella— y
-- se ve como un pedido de empresa de verdad.
--
-- La foto vieja se borra solo de este producto. No estaba en ninguna galería
-- de trabajos, así que no se pierde de ningún otro sitio.
--
-- La foto nueva vive en el proyecto, no en Supabase: ya está publicada en
-- /assets/sublimacion/, así que NO hay que subir nada.
--
-- SE PUEDE PEGAR DOS VECES: no duplica la foto.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

-- --------------------------------------------------------------------- 1 ---
-- Fuera la del termo de colores.
delete from nyx.producto_fotos f
using nyx.productos p
where p.id = f.producto_id
  and p.slug = 'botella-pixel-500'
  and f.url like '%p042%';

-- --------------------------------------------------------------------- 2 ---
-- Y ninguna otra se queda de portada, porque solo puede haber una y la va a
-- ocupar la nueva.
update nyx.producto_fotos f
set es_portada = false
from nyx.productos p
where p.id = f.producto_id
  and p.slug = 'botella-pixel-500'
  and f.es_portada;

-- --------------------------------------------------------------------- 3 ---
-- La nueva, de portada.
insert into nyx.producto_fotos (producto_id, url, alt, orden, es_portada)
select p.id,
       '/assets/sublimacion/botellas-abm.jpeg',
       'Botellas blancas con el logotipo de A.B.M Remodeling impreso a todo color',
       1,
       true
from nyx.productos p
where p.slug = 'botella-pixel-500'
  and not exists (
    select 1 from nyx.producto_fotos f
    where f.producto_id = p.id
      and f.url = '/assets/sublimacion/botellas-abm.jpeg'
  );

-- --------------------------------------------------------------- Revisión ---
-- Una sola fila, con la dirección de la foto nueva y es_portada en true.
select p.slug, p.nombre_es, f.url, f.orden, f.es_portada
from nyx.productos p
join nyx.producto_fotos f on f.producto_id = p.id
where p.slug = 'botella-pixel-500'
order by f.orden;
