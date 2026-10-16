-- NO pegar a mano en el SQL Editor: usa supabase/instalacion-completa.sql.
-- ---------------------------------------------------------------------------
-- Elegir a mano los productos destacados de la portada
--
-- Hasta ahora los seis destacados se elegían solos: se cogía uno por técnica
-- —sublimación, DTF, grabado láser, bordado, impresión 3D— para que la portada
-- enseñara todo lo que NYX sabe hacer. Está bien como punto de partida, pero
-- deja fuera la decisión de quién administra el sitio: si hay un trabajo del
-- que se está orgulloso, no había forma de ponerlo delante.
--
-- `destacado` se marca desde /panel/inicio. Mientras no haya ninguno marcado,
-- el reparto automático sigue funcionando: una portada vacía por no haber
-- tocado una casilla nueva sería peor que una elegida por el código.
-- ---------------------------------------------------------------------------

alter table nyx.productos
  add column if not exists destacado boolean not null default false;

-- Solo interesan los marcados, que son unos pocos de muchos.
create index productos_destacado_idx
  on nyx.productos (orden) where destacado;
