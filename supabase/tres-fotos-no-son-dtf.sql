-- ===========================================================================
-- Tres fotos de «Regalos para empresas» que no son de impresión DTF
-- ===========================================================================
--
-- En esa categoría hay una sola sección, llamada «Impresión DTF», y dentro
-- conviven varias técnicas. Cada foto lleva escrito de cuál es, y la web ya
-- usa eso para que «Servicios → Impresión DTF» enseñe solo las de DTF.
--
-- Estas tres estaban marcadas como DTF y no lo son:
--
--   bb66e101…  La caja negra de Navidad con el termo de «Dr. Rubin», la
--              libreta y la pluma. Es un kit armado, no una camiseta.
--   997480cc…  El conjunto negro de BPM Music Club: gorra, buzo y tote.
--   e3f934b3…  La cuadrícula blanca que dice «Your Design Here» en cada
--              pieza.
--
-- Pasan a «Kits y cajas de regalo», que es la técnica de las otras cinco de
-- esa sección: las tres son un conjunto de piezas, no una prenda estampada.
--
-- NO SE BORRA NINGUNA. Siguen en la página de Regalos para empresas, con su
-- rótulo nuevo. Lo único que cambia es que dejan de contestar cuando alguien
-- pulsa «Impresión DTF» para ver camisetas.
--
-- El nombre se copia de una foto que ya está bien marcada, en vez de
-- escribirlo a mano: así queda escrito igual que las demás, en el idioma en
-- que estén guardadas, y la web no tiene que adivinar que son la misma.
--
-- Pegar entero en Supabase → SQL Editor → Run.
-- ===========================================================================

update nyx.subcategoria_fotos
set tecnica = coalesce(
  (
    select f.tecnica
    from nyx.subcategoria_fotos f
    where f.url like '%556eaa91%'
      and coalesce(f.tecnica, '') <> ''
    limit 1
  ),
  'Gift sets & boxes'
)
where url like '%bb66e101%'
   or url like '%997480cc%'
   or url like '%e3f934b3%';

-- --------------------------------------------------------------- Revisión ---
-- Las nueve fotos de esa sección con su técnica. Lo que tiene que salir:
-- ninguna de DTF, ocho de «Kits y cajas de regalo» y una de 3D.
select f.orden, coalesce(f.tecnica, '(sin técnica)') as tecnica, f.url
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where c.slug = 'libretas-y-kits'
order by f.orden;
