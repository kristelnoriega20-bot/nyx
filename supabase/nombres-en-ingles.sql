-- ===========================================================================
-- NYX — traducir al inglés los nombres que quedaron en español
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR: solo cambia lo que coincide exactamente.
--
-- un-solo-idioma.sql movió el inglés que YA EXISTÍA a la columna que lee la
-- web. Las categorías creadas desde el panel nunca tuvieron inglés, así que se
-- quedaron como estaban: «Sudaderas con capucha», «Mostrador 3D», «Letreros»,
-- «Almohadas», «Destapadores» y sus subcategorías.
--
-- Esto les pone el nombre en inglés. Solo toca los que nombra la tabla de
-- abajo, letra por letra: lo que no esté escrito aquí no se mueve.
--
-- ATENCIÓN AL PASO 3, QUE ES EL QUE EVITA UN DESASTRE SILENCIOSO. El vínculo
-- entre un producto y su subcategoría es el NOMBRE: productos.tecnica guarda
-- «Sublimación» y la subcategoría se llama «Sublimación». Si se renombra la
-- subcategoría y no el producto, el producto deja de salir al filtrar y nadie
-- se entera. Por eso las dos cosas se cambian a la vez.
--
-- Si algún nombre no te convence, cámbialo luego desde /panel/categorias: ahí
-- mandas tú.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Categorías
-- ---------------------------------------------------------------------------

update nyx.categorias set nombre_es = v.en
from (values
  ('Sudaderas con capucha', 'Hooded sweatshirts'),
  ('Mostrador 3D',          '3D nail displays'),
  ('Letreros',              'Signs'),
  ('Almohadas',             'Pillows'),
  ('Destapadores',          'Bottle openers'),
  ('Camisetas',             'T-shirts'),
  ('Buzos',                 'Hoodies'),
  ('Termos y botellas',     'Tumblers & bottles'),
  ('Tazas',                 'Mugs'),
  ('Gorras',                'Caps'),
  ('Cobijas',               'Blankets'),
  ('Llaveros',              'Keychains'),
  ('Llaveros QR',           'QR keychains'),
  ('Pulseras',              'Wristbands'),
  ('Bolsos',                'Bags'),
  ('Invitaciones',          'Invitations'),
  ('Grabado láser',         'Laser engraving'),
  ('Letreros acrílicos',    'Acrylic signs'),
  ('Productos NFC',         'NFC products'),
  ('Impresión 3D',          '3D printing'),
  ('Regalos corporativos',  'Corporate gifts'),
  ('Libretas y kits',       'Corporate gifts')
) as v(es, en)
where btrim(nyx.categorias.nombre_es) = v.es;

-- ---------------------------------------------------------------------------
-- 2. Subcategorías
-- ---------------------------------------------------------------------------

update nyx.subcategorias set nombre_es = v.en
from (values
  ('Sublimación',               'Sublimation'),
  ('Impresión DTF',             'DTF printing'),
  ('DTF',                       'DTF printing'),
  ('Bordado',                   'Embroidery'),
  ('Grabado láser',             'Laser engraving'),
  ('Impresión 3D',              '3D printing'),
  ('Vinil',                     'Vinyl'),
  ('Acrílico',                  'Acrylic'),
  ('Mostrador uñas 3D',         '3D nail displays'),
  ('Letreros 3D redes sociales', '3D social media signs'),
  ('Destapador con logo',       'Bottle opener with logo'),
  -- Con y sin tilde: en el panel se escribio de las dos formas.
  ('Imanes destapadores grabado laser', 'Laser-engraved opener magnets'),
  ('Imanes destapadores grabado láser', 'Laser-engraved opener magnets'),
  ('Vasos para vino sublimación', 'Sublimated wine tumblers'),
  ('Vasos para vino sublimacion', 'Sublimated wine tumblers')
) as v(es, en)
where btrim(nyx.subcategorias.nombre_es) = v.es;

-- ---------------------------------------------------------------------------
-- 3. La técnica de cada producto, con los MISMOS nombres
--
-- Este paso no es opcional. Si la subcategoría pasa a llamarse «Sublimation»
-- y el producto sigue diciendo «Sublimación», al pulsar la subcategoría en la
-- web no aparece: el filtro busca por nombre y ya no coinciden. No da ningún
-- error, simplemente la lista sale vacía.
-- ---------------------------------------------------------------------------

update nyx.productos set tecnica = v.en
from (values
  ('Sublimación',               'Sublimation'),
  ('Impresión DTF',             'DTF printing'),
  ('DTF',                       'DTF printing'),
  ('Bordado',                   'Embroidery'),
  ('Grabado láser',             'Laser engraving'),
  ('Impresión 3D',              '3D printing'),
  ('Vinil',                     'Vinyl'),
  ('Acrílico',                  'Acrylic'),
  ('Mostrador uñas 3D',         '3D nail displays'),
  ('Letreros 3D redes sociales', '3D social media signs'),
  ('Destapador con logo',       'Bottle opener with logo'),
  -- Con y sin tilde: en el panel se escribio de las dos formas.
  ('Imanes destapadores grabado laser', 'Laser-engraved opener magnets'),
  ('Imanes destapadores grabado láser', 'Laser-engraved opener magnets'),
  ('Vasos para vino sublimación', 'Sublimated wine tumblers'),
  ('Vasos para vino sublimacion', 'Sublimated wine tumblers')
) as v(es, en)
where btrim(nyx.productos.tecnica) = v.es;

-- ---------------------------------------------------------------------------
-- 4. Avisar a la API
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 5. Qué sigue en español
--
-- Busca tildes, eñes y signos de apertura en todo lo que la web enseña. Lo
-- que salga aquí hay que reescribirlo desde el panel: son textos que escribiste
-- tú y que yo no puedo adivinar.
--
-- Si la lista sale vacía, no queda nada en español.
-- ---------------------------------------------------------------------------

with sospechoso as (
  select 'categoría'     as donde, nombre_es      as texto from nyx.categorias
  union all
  select 'categoría · descripción', descripcion_es from nyx.categorias
  union all
  select 'subcategoría',  nombre_es               from nyx.subcategorias
  union all
  select 'subcategoría · descripción', descripcion_es from nyx.subcategorias
  union all
  select 'producto',      nombre_es               from nyx.productos
  union all
  select 'producto · descripción', descripcion_es  from nyx.productos
  union all
  select 'producto · técnica', tecnica            from nyx.productos
  union all
  select 'pregunta',      pregunta_es             from nyx.faq
  union all
  select 'respuesta',     respuesta_es            from nyx.faq
  union all
  select 'texto de la portada', valor_es          from nyx.contenido_campos
)
select donde, texto
from sospechoso
where coalesce(btrim(texto), '') <> ''
  and texto ~ '[áéíóúüñÁÉÍÓÚÑ¿¡]'
order by donde, texto;
