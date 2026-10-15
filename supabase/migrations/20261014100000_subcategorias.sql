-- NO pegar a mano en el SQL Editor: usa supabase/instalacion-completa.sql.
-- ---------------------------------------------------------------------------
-- Subcategorías: con qué se hace lo de cada categoría
--
-- Sublimación en tazas, bordado en gorras, grabado láser en termos. Antes era
-- un campo de texto con comas dentro de la categoría ("Sublimación, DTF,
-- Bordado"); servía para pintarlas y para filtrar, pero no para darles fotos
-- ni descripción, y una lista separada por comas no puede tener una imagen por
-- elemento.
--
-- EL ENLACE CON LOS PRODUCTOS ES EL NOMBRE. productos.tecnica guarda "Bordado"
-- y la subcategoría se llama "Bordado". Es lo que permite que la dirección se
-- lea (?tecnica=Bordado) y que no haya que tocar los productos. A cambio,
-- renombrar una subcategoría deja sin agrupar a los suyos hasta que se les
-- cambie la técnica: el panel lo avisa donde se edita.
--
-- La conversión de los datos que ya había está en supabase/subcategorias.sql.
-- ---------------------------------------------------------------------------

create table nyx.subcategorias (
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

create index subcategorias_categoria_idx on nyx.subcategorias (categoria_id, orden);

create trigger subcategorias_actualizado_en
  before update on nyx.subcategorias
  for each row execute function nyx.tocar_actualizado_en();

-- Varias fotos por subcategoría, igual que los productos.
--
-- Una sola imagen no alcanza: quien administra el sitio quiere enseñar VARIOS
-- ejemplos de sublimación en tazas, no uno. La portada es la que sale en la
-- tarjeta de la categoría; las demás se ven al entrar en la subcategoría.
create table nyx.subcategoria_fotos (
  id              uuid primary key default gen_random_uuid(),
  subcategoria_id uuid not null references nyx.subcategorias (id) on delete cascade,
  url             text not null,
  alt             text,
  orden           integer not null default 0,
  es_portada      boolean not null default false,
  creado_en       timestamptz not null default now()
);

create index subcategoria_fotos_subcategoria_idx
  on nyx.subcategoria_fotos (subcategoria_id, orden);

-- Una sola portada por subcategoría.
create unique index subcategoria_fotos_portada_idx
  on nyx.subcategoria_fotos (subcategoria_id) where es_portada;

-- ---------------------------------------------------------------------------
-- Quién puede verlas y quién tocarlas
--
-- Mismo criterio que categorías y fotos de producto: el público ve lo visible,
-- el staff lo gestiona todo. Sin esto las tablas quedan cerradas y la web no
-- vería ninguna subcategoría.
-- ---------------------------------------------------------------------------

alter table nyx.subcategorias     enable row level security;
alter table nyx.subcategoria_fotos enable row level security;

create policy "subcategorias: lectura pública de las visibles"
  on nyx.subcategorias for select
  using (visible or nyx.es_staff());

create policy "subcategorias: el staff gestiona"
  on nyx.subcategorias for all
  using (nyx.es_staff())
  with check (nyx.es_staff());

create policy "subcategoria_fotos: lectura pública si la subcategoría es visible"
  on nyx.subcategoria_fotos for select
  using (
    nyx.es_staff()
    or exists (
      select 1 from nyx.subcategorias s
      where s.id = subcategoria_fotos.subcategoria_id and s.visible
    )
  );

create policy "subcategoria_fotos: el staff gestiona"
  on nyx.subcategoria_fotos for all
  using (nyx.es_staff())
  with check (nyx.es_staff());
