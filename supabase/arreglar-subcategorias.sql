-- ===========================================================================
-- NYX — arreglar las subcategorías de una vez
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- Nada más. No hace falta ningún otro script antes ni después.
--
-- SE PUEDE REPETIR. No duplica ni borra nada.
--
-- Para qué es: el panel daba
--
--     Could not find a relationship between 'subcategorias'
--     and 'subcategoria_fotos' in the schema cache
--
-- porque faltaba la tabla de FOTOS de subcategoría. Este archivo crea lo que
-- falte, convierte los datos viejos, avisa a la API de que el esquema cambió y
-- al final enseña cómo quedó todo.
--
-- Da igual lo que se haya ejecutado antes: cada paso comprueba si hace falta.
-- Al terminar tiene que salir una tabla con tus categorías y sus
-- subcategorías. Si sale, el panel ya funciona.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Las dos tablas
--
-- "if not exists" en todo: si una ya está, se salta sin tocarla.
-- ---------------------------------------------------------------------------

create table if not exists nyx.subcategorias (
  id             uuid primary key default gen_random_uuid(),
  categoria_id   uuid not null references nyx.categorias (id) on delete cascade,
  nombre_es      text not null,
  nombre_en      text,
  descripcion_es text,
  descripcion_en text,
  orden          integer not null default 0,
  visible        boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  -- Dos subcategorías con el mismo nombre dentro de una categoría serían dos
  -- filtros idénticos que devuelven lo mismo.
  unique (categoria_id, nombre_es)
);

-- Por si la tabla se creó con una versión anterior a la que le faltaba alguna
-- columna. Si ya están todas, estas líneas no hacen nada.
alter table nyx.subcategorias
  add column if not exists nombre_en      text,
  add column if not exists descripcion_es text,
  add column if not exists descripcion_en text,
  add column if not exists orden          integer not null default 0,
  add column if not exists visible        boolean not null default true;

create index if not exists subcategorias_categoria_idx
  on nyx.subcategorias (categoria_id, orden);

drop trigger if exists subcategorias_actualizado_en on nyx.subcategorias;
create trigger subcategorias_actualizado_en
  before update on nyx.subcategorias
  for each row execute function nyx.tocar_actualizado_en();

-- Varias fotos por subcategoría. Esta es la que faltaba.
--
-- Una sola imagen no alcanza: de la sublimación en tazas hay media docena de
-- ejemplos que merece la pena ver, no uno.
create table if not exists nyx.subcategoria_fotos (
  id              uuid primary key default gen_random_uuid(),
  subcategoria_id uuid not null references nyx.subcategorias (id) on delete cascade,
  url             text not null,
  alt             text,
  orden           integer not null default 0,
  es_portada      boolean not null default false,
  creado_en       timestamptz not null default now()
);

create index if not exists subcategoria_fotos_subcategoria_idx
  on nyx.subcategoria_fotos (subcategoria_id, orden);

-- Una sola portada por subcategoría.
create unique index if not exists subcategoria_fotos_portada_idx
  on nyx.subcategoria_fotos (subcategoria_id) where es_portada;

-- ---------------------------------------------------------------------------
-- 2. Quién puede verlas y quién tocarlas
--
-- Mismo criterio que el resto del sitio: el público ve lo visible, el staff lo
-- gestiona todo. Sin esto las tablas quedan cerradas y la web no vería nada.
-- ---------------------------------------------------------------------------

alter table nyx.subcategorias      enable row level security;
alter table nyx.subcategoria_fotos enable row level security;

drop policy if exists "subcategorias: lectura pública de las visibles" on nyx.subcategorias;
create policy "subcategorias: lectura pública de las visibles"
  on nyx.subcategorias for select
  using (visible or nyx.es_staff());

drop policy if exists "subcategorias: el staff gestiona" on nyx.subcategorias;
create policy "subcategorias: el staff gestiona"
  on nyx.subcategorias for all
  using (nyx.es_staff())
  with check (nyx.es_staff());

drop policy if exists "subcategoria_fotos: lectura pública si la subcategoría es visible" on nyx.subcategoria_fotos;
create policy "subcategoria_fotos: lectura pública si la subcategoría es visible"
  on nyx.subcategoria_fotos for select
  using (
    nyx.es_staff()
    or exists (
      select 1 from nyx.subcategorias s
      where s.id = subcategoria_fotos.subcategoria_id and s.visible
    )
  );

drop policy if exists "subcategoria_fotos: el staff gestiona" on nyx.subcategoria_fotos;
create policy "subcategoria_fotos: el staff gestiona"
  on nyx.subcategoria_fotos for all
  using (nyx.es_staff())
  with check (nyx.es_staff());

-- ---------------------------------------------------------------------------
-- 3. Las técnicas viejas pasan a ser filas
--
-- Antes eran un campo de texto con comas dentro de la categoría:
-- "Sublimación, Impresión DTF, Bordado". El nombre en inglés se empareja por
-- POSICIÓN —la tercera con la tercera—, que es lo único que se puede hacer con
-- dos listas separadas por comas y funciona porque se escribieron en el mismo
-- orden. Si alguna no cuadra, se corrige desde el panel.
--
-- Va dentro de un DO porque la columna tecnicas_es puede no existir, y
-- nombrarla haría fallar el archivo entero antes de ejecutar una sola línea.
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
-- 4. La foto única pasa a ser la portada de la galería
--
-- Solo se mueve la de las subcategorías que todavía no tienen ninguna foto en
-- la tabla nueva. Es lo que hace que repetir el archivo no cree copias.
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
-- 5. Avisar a la API de que el esquema cambió
--
-- Supabase no lee el esquema de la base en cada consulta: trabaja con una
-- copia en memoria. Una tabla recién creada no está en esa copia, y hasta que
-- se recargue el panel responde "Could not find a relationship ... in the
-- schema cache", que parece un problema de permisos y no lo es. Este es el
-- paso que faltaba.
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 6. Cómo quedó
--
-- Si esta tabla sale con filas, el panel ya funciona. Las que salgan con 0
-- fotos se ven en la web solo con su nombre: se les suben desde
-- /panel/categorias, donde ya se pueden poner varias.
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
