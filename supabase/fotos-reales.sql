-- ===========================================================================
-- NYX — poner las fotos de trabajos reales en el catálogo y en las categorías
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR: borra y vuelve a poner, nunca duplica.
--
-- QUÉ ARREGLA
--
-- En public/assets/prod hay 60 fotos de trabajos de verdad y el sitio solo
-- usaba 17. Las 8 categorías que tenían foto usaban TODAS una que ya sale en
-- la página principal, así que la fila de categorías repetía lo del hero y lo
-- del mosaico. Y los productos del catálogo seguían con las fotos de muestra.
--
-- Este archivo reparte 26 fotos que no se usaban en ningún sitio:
--
--   · Cambia las fotos de los 7 productos del catálogo. Eso cambia también
--     "Productos destacados", que son los primeros productos visibles.
--   · Pone portada a 8 categorías, todas con fotos que NO están en la portada.
--   · Llena las subcategorías con sus fotos y les escribe la descripción en
--     español y en inglés, que es lo que se lee al abrir una categoría.
--
-- DESPUÉS DE ESTO NO QUEDA NINGUNA CATEGORÍA SIN FOTO.
--
-- Las ocho que no tenían ninguna imagen posible en la carpeta —Llaveros QR,
-- Pulseras, Bolsos, Invitaciones, Grabado láser, Letreros acrílicos, Productos
-- NFC e Impresión 3D— se eliminaron desde el panel, así que las ocho que
-- quedan son exactamente las ocho que este archivo cubre.
--
-- Lo único que sigue sin foto a propósito es la Libreta ejecutiva A5
-- (NYX-007): ahí va la foto de un producto DTF que pondrás tú.
--
-- La Pulsera de silicona (NYX-008) se queda sin foto y sin categoría, porque
-- Pulseras ya no existe. Si no piensas venderla, bórrala desde el panel.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. Las fotos de los productos del catálogo
--
-- Se borran las que hay y se ponen las nuevas. Borrar primero es lo que hace
-- que el archivo se pueda repetir sin acumular fotos, y de paso cumple el
-- "quita las que están": ninguna de las de muestra sobrevive.
--
-- La primera de cada producto es la portada: es la que sale en la tarjeta del
-- catálogo y en productos destacados.
-- ---------------------------------------------------------------------------

-- SOLO las que empiezan por /assets/, que son las que vinieron en los scripts
-- de muestra. Las que subas tú desde el panel viven en el bucket y su url
-- empieza por https://, así que no las toca: borrar tu trabajo para "dejarlo
-- limpio" sería mucho peor que dejar una foto de más.
delete from nyx.producto_fotos
where url like '/assets/%'
  and producto_id in (
    select id from nyx.productos
    where sku in ('NYX-001','NYX-002','NYX-003','NYX-004','NYX-005','NYX-006','NYX-008')
  );

-- Se apagan las portadas que queden antes de insertar. El índice único no
-- admite dos portadas en el mismo producto, y si sobrevivió una foto tuya
-- marcada como portada, el insert de abajo fallaría entero.
update nyx.producto_fotos set es_portada = false
where producto_id in (
  select id from nyx.productos
  where sku in ('NYX-001','NYX-002','NYX-003','NYX-004','NYX-005','NYX-006','NYX-008')
);

insert into nyx.producto_fotos (producto_id, url, orden, es_portada)
select p.id, f.url, f.orden, f.orden = 1
from (values
  -- Camisa oversize: camisetas negras con DTF, pedido completo embolsado.
  ('NYX-001', '/assets/prod/p015.jpg', 1),
  ('NYX-001', '/assets/prod/p011.jpg', 2),
  ('NYX-001', '/assets/prod/p056.jpg', 3),

  -- Buzo con capucha: los blanco y negro primero, que son los más limpios.
  ('NYX-002', '/assets/prod/p055.jpg', 1),
  ('NYX-002', '/assets/prod/p006.jpg', 2),
  ('NYX-002', '/assets/prod/p026.jpg', 3),

  -- Termo Signature: vasos térmicos de boda.
  ('NYX-003', '/assets/prod/p035.jpg', 1),
  ('NYX-003', '/assets/prod/p038.jpg', 2),

  -- Botella pixel: la botella infantil con nombre.
  ('NYX-004', '/assets/prod/p042.jpg', 1),

  -- Taza cerámica con nombre: las tres tazas sublimadas.
  ('NYX-005', '/assets/prod/p043.jpg', 1),
  ('NYX-005', '/assets/prod/p045.jpg', 2),
  ('NYX-005', '/assets/prod/p039.jpg', 3),

  -- Gorra bordada: las cuatro de colores, y el primer plano del bordado.
  ('NYX-006', '/assets/prod/p023.jpg', 1),
  ('NYX-006', '/assets/prod/p024.jpg', 2),
  ('NYX-006', '/assets/prod/p010.jpg', 3)
) as f(sku, url, orden)
join nyx.productos p on p.sku = f.sku;

-- ---------------------------------------------------------------------------
-- 2. La portada de cada categoría
--
-- Esta es la fila "Encuentra lo que deseas personalizar" de la página
-- principal. Hasta ahora sus 8 fotos eran las MISMAS que ya salen más arriba
-- en el hero y en el mosaico, así que la página se repetía a sí misma.
--
-- Todas las de abajo son fotos que no aparecen en ninguna otra parte del
-- sitio. Esto SÍ pisa lo que haya: es el objetivo del archivo.
-- ---------------------------------------------------------------------------

update nyx.categorias set imagen_portada = v.url
from (values
  ('camisas',           '/assets/prod/p015.jpg'),  -- camisetas negras DTF
  ('buzos',             '/assets/prod/p055.jpg'),  -- buzos blanco y negro
  ('termos-y-botellas', '/assets/prod/p035.jpg'),  -- vasos térmicos de boda
  ('tazas',             '/assets/prod/p043.jpg'),  -- taza de fotos
  ('gorras',            '/assets/prod/p023.jpg'),  -- cuatro gorras bordadas
  ('cobijas',           '/assets/prod/p036.jpg'),  -- cobija de fotos
  ('llaveros',          '/assets/prod/p038.jpg'),  -- termo con llavero a juego
  ('libretas-y-kits',   '/assets/prod/p004.jpg')   -- kit corporativo bordado
) as v(slug, url)
where nyx.categorias.slug = v.slug;

-- ---------------------------------------------------------------------------
-- 3. Las subcategorías: su descripción y sus fotos
--
-- La descripción es lo que se lee en la tarjeta al abrir la categoría, y lo
-- que explica la técnica a quien no sabe qué es DTF. Van en los dos idiomas.
-- ---------------------------------------------------------------------------

update nyx.subcategorias set
  descripcion_es = v.es,
  descripcion_en = v.en
from (values
  ('camisas', 'Impresión DTF',
   'Tinta sobre film que se prensa en la tela. Aguanta cualquier color de prenda y permite degradados y fotos sin perder detalle.',
   'Ink on film pressed into the fabric. Works on any garment color and holds gradients and photographs without losing detail.'),

  ('buzos', 'Impresión DTF',
   'El diseño completo en el pecho o en la espalda, con colores sólidos sobre tela oscura. Lo habitual en uniformes de empresa.',
   'The full design on the chest or back, with solid colors on dark fabric. The usual choice for company uniforms.'),

  ('buzos', 'Vinil',
   'Vinilo recortado y termofijado. Para textos, números y logotipos de una o dos tintas, con un acabado liso y muy resistente.',
   'Cut vinyl, heat-pressed. For text, numbers and one or two-color logos, with a smooth, very durable finish.'),

  ('termos-y-botellas', 'Sublimación',
   'El diseño se funde con el recubrimiento del termo: no es una pegatina, no se despega ni se raya con el uso.',
   'The design fuses into the tumbler coating: it is not a sticker, it never peels and does not scratch with use.'),

  ('termos-y-botellas', 'Grabado láser',
   'El láser marca el metal directamente. Sin tinta y sin relieve, es el acabado que no se borra nunca.',
   'The laser marks the metal directly. No ink, no raised layer: the finish that never wears off.'),

  ('tazas', 'Sublimación',
   'Fotos, nombres y frases en cerámica, apta para microondas y lavavajillas. El regalo que más piden.',
   'Photos, names and phrases on ceramic, microwave and dishwasher safe. The gift we are asked for most.'),

  ('gorras', 'Sublimación',
   'Color completo sobre gorra clara. Para diseños con fotos o degradados que el bordado no puede reproducir.',
   'Full color on light caps. For photographic or gradient designs that embroidery cannot reproduce.'),

  ('gorras', 'Impresión DTF',
   'El logotipo impreso y prensado al frente. Más barato que el bordado en pedidos pequeños y sin mínimo de puntadas.',
   'The logo printed and pressed on the front. Cheaper than embroidery on small runs, with no stitch minimum.'),

  ('gorras', 'Bordado',
   'Hilo cosido a la gorra. Es el acabado de siempre: aguanta lavados, no se despega y se nota al tacto.',
   'Thread stitched into the cap. The classic finish: it survives washing, never peels and you can feel it.'),

  ('cobijas', 'Sublimación',
   'Cobijas y cojines con fotos. Se imprime la tela entera, así que la imagen llega hasta el borde.',
   'Blankets and cushions with photos. The whole fabric is printed, so the image runs edge to edge.'),

  ('llaveros', 'Impresión 3D',
   'Piezas impresas desde cero, en el color y la forma que haga falta. Para figuras y llaveros que no existen en catálogo.',
   'Pieces printed from scratch, in whatever color and shape is needed. For figures and keychains no catalog carries.'),

  ('pulseras', 'Impresión 3D',
   'Pulseras hechas a medida, con nombre o relieve propio. Sin molde, así que una sola unidad también sale a cuenta.',
   'Custom-made wristbands with a name or a raised design. No mold required, so a single unit is still worth it.'),

  ('letreros-acrilicos', 'Grabado láser',
   'Acrílico cortado y grabado a medida. Para rótulos, señalética y placas que tienen que durar a la intemperie.',
   'Acrylic cut and engraved to size. For signs, wayfinding and plaques that have to survive outdoors.'),

  ('libretas-y-kits', 'Impresión DTF',
   'Kits completos con el mismo logotipo en cada pieza: buzo, chaqueta, polo y gorra del mismo pedido.',
   'Complete kits with the same logo on every piece: hoodie, jacket, polo and cap from the same order.')
) as v(slug, tecnica, es, en)
where nyx.subcategorias.nombre_es = v.tecnica
  and nyx.subcategorias.categoria_id = (select id from nyx.categorias where slug = v.slug);

-- Las fotos. Igual que arriba, y con el mismo cuidado: solo se van las de
-- /assets/, nunca las que hayas subido tú.
delete from nyx.subcategoria_fotos where url like '/assets/%';

-- Se apaga la portada SOLO en las diez subcategorías que van a recibir foto
-- aquí abajo. El índice único no admite dos portadas en la misma
-- subcategoría, así que si sobrevivió una foto tuya marcada como portada el
-- insert fallaría entero.
--
-- Antes esta línea no llevaba WHERE y apagaba la portada de TODAS, incluidas
-- las que este archivo no toca. La web seguía enseñando una foto —cae a la
-- del primer orden— pero no la que hubieras marcado tú, y eso es perder
-- trabajo sin avisar.
update nyx.subcategoria_fotos set es_portada = false
where subcategoria_id in (
  select s.id
  from (values
    ('camisas',           'Impresión DTF'),
    ('buzos',             'Impresión DTF'),
    ('buzos',             'Vinil'),
    ('termos-y-botellas', 'Sublimación'),
    ('tazas',             'Sublimación'),
    ('gorras',            'Sublimación'),
    ('gorras',            'Impresión DTF'),
    ('gorras',            'Bordado'),
    ('cobijas',           'Sublimación'),
    ('libretas-y-kits',   'Impresión DTF')
  ) as v(slug, tecnica)
  join nyx.categorias c on c.slug = v.slug
  join nyx.subcategorias s on s.categoria_id = c.id and s.nombre_es = v.tecnica
);

insert into nyx.subcategoria_fotos (subcategoria_id, url, orden, es_portada)
select s.id, v.url, v.orden, v.orden = 1
from (values
  ('camisas',           'Impresión DTF', '/assets/prod/p015.jpg', 1),
  ('camisas',           'Impresión DTF', '/assets/prod/p052.jpg', 2),
  ('camisas',           'Impresión DTF', '/assets/prod/p056.jpg', 3),
  ('camisas',           'Impresión DTF', '/assets/prod/p011.jpg', 4),

  ('buzos',             'Impresión DTF', '/assets/prod/p026.jpg', 1),
  ('buzos',             'Impresión DTF', '/assets/prod/p006.jpg', 2),
  ('buzos',             'Impresión DTF', '/assets/prod/p029.jpg', 3),

  ('buzos',             'Vinil',         '/assets/prod/p055.jpg', 1),

  ('termos-y-botellas', 'Sublimación',   '/assets/prod/p035.jpg', 1),
  ('termos-y-botellas', 'Sublimación',   '/assets/prod/p038.jpg', 2),
  ('termos-y-botellas', 'Sublimación',   '/assets/prod/p042.jpg', 3),

  ('tazas',             'Sublimación',   '/assets/prod/p043.jpg', 1),
  ('tazas',             'Sublimación',   '/assets/prod/p045.jpg', 2),
  ('tazas',             'Sublimación',   '/assets/prod/p039.jpg', 3),
  ('tazas',             'Sublimación',   '/assets/prod/p033.jpg', 4),
  ('tazas',             'Sublimación',   '/assets/prod/p040.jpg', 5),

  ('gorras',            'Sublimación',   '/assets/prod/p020.jpg', 1),
  ('gorras',            'Impresión DTF', '/assets/prod/p059.jpg', 1),
  ('gorras',            'Bordado',       '/assets/prod/p023.jpg', 1),
  ('gorras',            'Bordado',       '/assets/prod/p024.jpg', 2),
  ('gorras',            'Bordado',       '/assets/prod/p010.jpg', 3),

  ('cobijas',           'Sublimación',   '/assets/prod/p036.jpg', 1),
  ('cobijas',           'Sublimación',   '/assets/prod/p037.jpg', 2),

  ('libretas-y-kits',   'Impresión DTF', '/assets/prod/p004.jpg', 1),
  ('libretas-y-kits',   'Impresión DTF', '/assets/prod/p013.jpg', 2),
  ('libretas-y-kits',   'Impresión DTF', '/assets/prod/p047.jpg', 3)
) as v(slug, tecnica, url, orden)
join nyx.categorias c on c.slug = v.slug
join nyx.subcategorias s
  on s.categoria_id = c.id and s.nombre_es = v.tecnica;

-- ---------------------------------------------------------------------------
-- 3b. Rescatar las subcategorías que se quedaron sin portada
--
-- Una versión anterior de este archivo apagaba la portada de TODAS las
-- subcategorías y no solo de las que rellena, así que las que no toca pudieron
-- quedarse con fotos y ninguna marcada. No se rompe nada —la web cae a la
-- primera por orden— pero el panel no enseña la insignia y "Hacer portada" es
-- la única forma de recuperarlo a mano, una por una.
--
-- Esto asciende la primera foto de cada subcategoría que tenga fotos y ninguna
-- portada. Si ya está bien, no hace nada.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f set es_portada = true
where f.id = (
  select f2.id
  from nyx.subcategoria_fotos f2
  where f2.subcategoria_id = f.subcategoria_id
  order by f2.orden, f2.creado_en
  limit 1
)
and not exists (
  select 1 from nyx.subcategoria_fotos f3
  where f3.subcategoria_id = f.subcategoria_id and f3.es_portada
);

-- ---------------------------------------------------------------------------
-- 4. Avisar a la API de que algo cambió
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 5. Cómo quedó
--
-- La primera tabla dice qué categorías siguen sin foto: son las que hay que
-- fotografiar y subir desde /panel/categorias.
-- ---------------------------------------------------------------------------

select c.nombre_es as "categoría",
       case when coalesce(btrim(c.imagen_portada), '') = '' then 'FALTA FOTO' else 'ok' end as portada,
       count(distinct s.id) as subcategorias,
       count(f.id) as "fotos de subcategoría"
from nyx.categorias c
left join nyx.subcategorias s on s.categoria_id = c.id
left join nyx.subcategoria_fotos f on f.subcategoria_id = s.id
group by c.orden, c.nombre_es, c.imagen_portada
order by c.orden;
