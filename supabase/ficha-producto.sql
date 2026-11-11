-- ===========================================================================
-- NYX — materiales y personalización en la ficha del producto
--
-- QUÉ AÑADE
--
-- Dos campos de texto al producto:
--
--   · materiales       — de qué está hecho. "Algodón 100%, 180 g."
--   · personalizacion  — qué se le puede cambiar. "Tu logo delante y detrás.
--                        Tallas de la S a la XXL."
--
-- Salen en la ficha, cada uno en su fila, SOLO si están escritos. Vacíos, no
-- se pinta nada: una ficha que dice "Materiales: —" queda peor que una que no
-- lo menciona.
--
-- POR QUÉ NO LOS ESCRIBE ESTE ARCHIVO
--
-- Porque no me los sé. Inventar que una taza es de cerámica de 11 onzas es
-- escribir una promesa que alguien va a reclamar. Los campos se crean vacíos y
-- se rellenan desde /panel/catalogo, producto por producto.
--
-- CÓMO SE USA
--
--   1. Supabase → SQL Editor → pega este archivo → Run.
--   2. Entra en /panel/catalogo, abre un producto y verás los dos campos
--      nuevos debajo de la descripción.
--   3. La tabla del final dice a qué productos les falta.
--
-- SE PUEDE REPETIR. "add column if not exists" no toca lo que ya exista, y no
-- borra nada.
--
-- EL SITIO FUNCIONA IGUAL SI NO LO EJECUTAS. La web pide las columnas con un
-- asterisco: si no están, la ficha simplemente no enseña esas dos filas.
-- ===========================================================================

set search_path to nyx, public;

alter table nyx.productos add column if not exists materiales      text;
alter table nyx.productos add column if not exists personalizacion text;

comment on column nyx.productos.materiales is
  'De qué está hecho el producto. Se enseña en la ficha si no está vacío.';
comment on column nyx.productos.personalizacion is
  'Qué se le puede personalizar. Se enseña en la ficha si no está vacío.';

-- La API tiene que enterarse de que hay columnas nuevas, o el panel seguirá
-- diciendo que no existen hasta que a alguien se le ocurra reiniciar algo.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Cómo quedó: qué productos tienen ficha completa y cuáles no
-- ---------------------------------------------------------------------------

select p.sku                                                  as "código",
       p.nombre_es                                            as "producto",
       case when coalesce(btrim(p.descripcion_es), '') = ''
            then '— FALTA —' else 'ok' end                    as "descripción",
       case when coalesce(btrim(p.materiales), '') = ''
            then '— FALTA —' else 'ok' end                    as "materiales",
       case when coalesce(btrim(p.personalizacion), '') = ''
            then '— FALTA —' else 'ok' end                    as "personalización",
       case when coalesce(btrim(p.tecnica), '') = ''
            then '— FALTA —' else p.tecnica end               as "técnica",
       count(distinct f.id)                                   as "fotos"
from nyx.productos p
left join nyx.producto_fotos f on f.producto_id = p.id
where p.visible
group by p.sku, p.nombre_es, p.descripcion_es, p.materiales, p.personalizacion, p.tecnica
order by p.nombre_es;
