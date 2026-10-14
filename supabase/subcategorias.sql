-- ===========================================================================
-- NYX — pasar las subcategorías viejas a la tabla nueva
--
-- Cómo se usa:
--   1. Pega supabase/instalacion-completa.sql y ejecútalo. Es re-ejecutable:
--      crea lo que falte (aquí, la tabla de FOTOS de subcategoría) y no toca
--      nada de lo que ya exista ni borra datos.
--   2. Pega este archivo y ejecútalo.
--   3. Entra en /panel/categorias: cada categoría tiene su bloque de
--      subcategorías, y cada subcategoría acepta VARIAS fotos.
--   4. La tabla del final dice a cuáles les falta foto o texto.
--
-- SE PUEDE REPETIR. No duplica nada.
--
-- QUÉ HACE
--
-- Solo mueve datos; la tabla la crea la migración
-- 20261014100000_subcategorias.sql, que viaja dentro de
-- instalacion-completa.sql. Dos conversiones:
--
--   · categorias.tecnicas_es / tecnicas_en, que era un campo de texto con
--     comas, se convierte en una fila por técnica.
--   · subcategorias.imagen, que admitía UNA sola foto, pasa a ser la portada
--     dentro de subcategoria_fotos, que admite todas las que haga falta.
--
-- Las dos columnas viejas se quedan donde están y nadie las lee. Se dejan por
-- si hay que repetir la conversión, y se pueden borrar más adelante cuando
-- todo esté comprobado:
--
--     alter table nyx.categorias    drop column tecnicas_es, drop column tecnicas_en;
--     alter table nyx.subcategorias drop column imagen;
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. El campo de texto con comas se convierte en filas
--
-- El nombre en inglés se empareja por POSICIÓN: la tercera de tecnicas_es con
-- la tercera de tecnicas_en. Es lo único que se puede hacer con dos listas
-- separadas por comas, y funciona porque se escribieron en el mismo orden. Si
-- alguna no cuadra, se corrige desde el panel.
--
-- Va dentro de un DO con dynamic SQL porque tecnicas_es puede no existir: en
-- una base recién instalada esa columna nunca estuvo, y nombrarla haría fallar
-- el script entero antes de ejecutar una sola línea.
-- ---------------------------------------------------------------------------

do $tecnicas$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'nyx'
      and table_name = 'categorias'
      and column_name = 'tecnicas_es'
  ) then
    raise notice 'categorias.tecnicas_es no existe: nada que convertir.';
    return;
  end if;

  execute $convierte$
    insert into nyx.subcategorias (categoria_id, nombre_es, nombre_en, orden)
    select
      c.id,
      btrim(es.nombre),
      btrim(en.nombre),
      es.posicion
    from nyx.categorias c
    cross join lateral unnest(string_to_array(coalesce(c.tecnicas_es, ''), ','))
      with ordinality as es(nombre, posicion)
    left join lateral (
      select nombre, posicion
      from unnest(string_to_array(coalesce(c.tecnicas_en, ''), ','))
        with ordinality as x(nombre, posicion)
    ) en on en.posicion = es.posicion
    where btrim(es.nombre) <> ''
    on conflict (categoria_id, nombre_es) do nothing
  $convierte$;
end $tecnicas$;

-- ---------------------------------------------------------------------------
-- 2. La foto única pasa a ser la portada de la galería
--
-- Solo se mueve la de las subcategorías que todavía no tienen ninguna foto en
-- la tabla nueva. Es lo que hace que repetir el script no cree copias: a la
-- segunda pasada ya hay fotos y no entra ninguna.
-- ---------------------------------------------------------------------------

do $foto$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'nyx'
      and table_name = 'subcategorias'
      and column_name = 'imagen'
  ) then
    raise notice 'subcategorias.imagen no existe: las fotos ya viven en subcategoria_fotos.';
    return;
  end if;

  execute $mueve$
    insert into nyx.subcategoria_fotos (subcategoria_id, url, orden, es_portada)
    select s.id, btrim(s.imagen), 1, true
    from nyx.subcategorias s
    where coalesce(btrim(s.imagen), '') <> ''
      and not exists (
        select 1 from nyx.subcategoria_fotos f where f.subcategoria_id = s.id
      )
  $mueve$;
end $foto$;

-- ---------------------------------------------------------------------------
-- 3. Avisar a la API de que el esquema cambió
--
-- Supabase no lee el esquema de la base en cada consulta: trabaja con una copia
-- en memoria. Una tabla recién creada no está en esa copia, y hasta que se
-- recargue el panel responde "Could not find a relationship ... in the schema
-- cache", que parece un problema de permisos y no lo es.
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. Qué falta
--
-- Las que salgan sin foto se ven en la web solo con su nombre. Se completan
-- desde /panel/categorias, donde ya se pueden subir varias.
-- ---------------------------------------------------------------------------

select c.nombre_es as "categoría",
       s.nombre_es as "subcategoría",
       coalesce(s.nombre_en, '—') as "en inglés",
       count(f.id) as fotos,
       case when coalesce(btrim(s.descripcion_es), '') = '' then 'FALTA' else 'ok' end as texto
from nyx.subcategorias s
join nyx.categorias c on c.id = s.categoria_id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
group by c.orden, c.nombre_es, s.orden, s.nombre_es, s.nombre_en, s.descripcion_es
order by c.orden, s.orden;
