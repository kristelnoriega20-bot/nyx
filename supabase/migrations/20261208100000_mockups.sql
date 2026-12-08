-- NO pegar a mano en el SQL Editor: usa supabase/mockups.sql.
-- ===========================================================================
-- Estudio de diseño — mockups
--
-- Un mockup es una FOTO de un producto más un rectángulo que dice dónde se
-- imprime. Lo pidió NYX: el estudio solo sabía trabajar con modelos 3D y
-- conseguir un .glb por producto es caro y lento, así que el estudio enseñaba
-- una camiseta y nada más. Con una foto se cubren las tazas, los termos, las
-- gorras y los llaveros, porque NYX ya les hace fotos.
--
-- El rectángulo va en PORCENTAJE de la foto y no en píxeles, por lo mismo que
-- el resto del estudio: la misma fila sirve para una foto de 800 px y para una
-- de 3000, y cambiar la foto por otra mejor no obliga a recolocar nada.
--
-- La espalda es opcional y casi siempre falta: una taza no tiene reverso.
-- Cuando imagen_trasera_url es null, el estudio esconde las pestañas de cara.
--
-- UNA TABLA Y NADA MÁS
--
-- No se toca nyx.disenos. Cuál era el mockup ya viaja dentro de `documento`,
-- igual que el modelo 3D, y el estudio lo lee de ahí para retomar el diseño.
-- Añadir una columna obligaría a cambiar guardar_diseno(), y como en Postgres
-- «create or replace» con un parámetro de más NO reemplaza sino que crea una
-- segunda versión, quedarían dos funciones con el mismo nombre y las llamadas
-- que ya hace la web se volverían ambiguas. No vale la pena por una columna
-- que hoy no lee nadie.
-- ===========================================================================

create table if not exists nyx.mockups (
  id                   uuid primary key default gen_random_uuid(),
  nombre               text not null,
  producto_id          uuid references nyx.productos (id) on delete set null,

  -- Cara frontal: obligatoria. Un mockup sin foto no se puede enseñar.
  imagen_url           text not null,
  zona_x               numeric(6, 3) not null default 30,
  zona_y               numeric(6, 3) not null default 28,
  zona_ancho           numeric(6, 3) not null default 40,
  zona_alto            numeric(6, 3) not null default 40,

  -- Cara trasera: opcional. Las medidas tienen valor siempre, para no tener
  -- que distinguir «sin espalda» de «espalda a medio rellenar»: lo que decide
  -- si hay espalda es solo que imagen_trasera_url no sea null.
  imagen_trasera_url   text,
  zona_trasera_x       numeric(6, 3) not null default 30,
  zona_trasera_y       numeric(6, 3) not null default 28,
  zona_trasera_ancho   numeric(6, 3) not null default 40,
  zona_trasera_alto    numeric(6, 3) not null default 40,

  visible              boolean not null default true,
  orden                integer not null default 0,
  creado_en            timestamptz not null default now(),
  actualizado_en       timestamptz not null default now(),

  -- El rectángulo tiene que caber dentro de la foto y tener un tamaño con el
  -- que se pueda volver a agarrar. Se comprueba aquí y no solo en el panel
  -- porque una fila torcida deja el estudio pintando fuera de la foto, y eso
  -- se ve en la web antes de que nadie mire la base.
  constraint mockups_zona_cabe check (
    zona_ancho >= 4 and zona_alto >= 4
    and zona_x >= 0 and zona_y >= 0
    and zona_x + zona_ancho <= 100
    and zona_y + zona_alto  <= 100
  ),
  constraint mockups_zona_trasera_cabe check (
    zona_trasera_ancho >= 4 and zona_trasera_alto >= 4
    and zona_trasera_x >= 0 and zona_trasera_y >= 0
    and zona_trasera_x + zona_trasera_ancho <= 100
    and zona_trasera_y + zona_trasera_alto  <= 100
  )
);

create index if not exists mockups_visible_idx  on nyx.mockups (visible, orden);
create index if not exists mockups_producto_idx on nyx.mockups (producto_id);

drop trigger if exists mockups_actualizado_en on nyx.mockups;
create trigger mockups_actualizado_en
  before update on nyx.mockups
  for each row execute function nyx.tocar_actualizado_en();

-- ---------------------------------------------------------------------------
-- RLS — igual que modelos_3d: el público ve los visibles, el staff gestiona.
-- ---------------------------------------------------------------------------

alter table nyx.mockups enable row level security;

drop policy if exists "mockups: lectura pública de los visibles" on nyx.mockups;
create policy "mockups: lectura pública de los visibles"
  on nyx.mockups for select
  using (visible or nyx.es_staff());

drop policy if exists "mockups: el staff gestiona" on nyx.mockups;
create policy "mockups: el staff gestiona"
  on nyx.mockups for all
  using (nyx.es_staff())
  with check (nyx.es_staff());
