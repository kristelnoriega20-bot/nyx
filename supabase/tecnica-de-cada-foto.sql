-- ===========================================================================
-- NYX — que cada foto diga con qué está hecha
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- Nada más. No hace falta ningún otro script antes ni después.
--
-- SE PUEDE REPETIR. No duplica ni borra nada.
--
-- PARA QUÉ ES. Una sección de la web se llama como una técnica —«Impresión
-- DTF»— y durante un tiempo eso bastaba, porque dentro solo había trabajos de
-- esa. En «Regalos para empresas» dejó de ser verdad: entre nueve fotos hay
-- cinco de cajas y kits armados y una de letreros impresos en 3D, y la
-- galería estaba diciendo que las nueve eran DTF.
--
-- Partirlas en tres secciones era una salida, pero reparte el trabajo de un
-- mismo cliente en tres sitios. Así que la sección sigue entera: cada foto
-- lleva escrito lo suyo, en la web sale su rótulo encima, y el título de la
-- sección pasa a nombrarlas todas.
--
-- QUÉ TOCA. Añade una columna a las fotos de subcategoría y escribe la
-- técnica de seis de ellas. Las otras tres se quedan en blanco, que quiere
-- decir «la de la sección»: son DTF de verdad.
--
-- POR QUÉ EN INGLÉS. La técnica se guarda en una sola columna, igual que la
-- del producto, y la web la traduce al leer. Guardada en inglés, la web
-- española enseña «Kits y cajas de regalo» e «Impresión 3D» ella sola.
--
-- Al final sale una tabla con las nueve fotos y su técnica. Si sale, ya está.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 1. La columna
--
-- Nula de serie y nula se queda en casi todas: lo normal es que una foto sea
-- de la técnica que da nombre a su sección, y obligar a repetirla en cada una
-- sería llenar la base de lo mismo.
-- ---------------------------------------------------------------------------

alter table nyx.subcategoria_fotos
  add column if not exists tecnica text;

comment on column nyx.subcategoria_fotos.tecnica is
  'Con qué está hecho ESTE trabajo, cuando no es la técnica que da nombre a su subcategoría. Nulo = la de la sección.';

-- ---------------------------------------------------------------------------
-- 2. Las seis de «Regalos para empresas» que no son DTF
--
-- Se reconocen por el nombre del archivo en el bucket, que es único y no
-- cambia aunque la foto se reordene:
--
--   556eaa91  las cajas rojas con las etiquetas de Navidad
--   fa805148  las mochilas y termos con los nombres «Marcos» y «Jason»
--   71b2fbbf  la caja rosada de Camila Lima
--   92549e36  la caja azul con la libreta, el bolígrafo y el vaso
--   0964b6bf  la caja blanca con moño, la taza y el angelito
--   e2c96a69  los letreros y llaveros de ElectriAuto
--
-- La búsqueda se limita a las subcategorías de ESTA categoría: si alguno de
-- esos archivos se usara también en otra, el de allí no se toca.
-- ---------------------------------------------------------------------------

update nyx.subcategoria_fotos f
set tecnica = m.tecnica
from (values
  ('556eaa91-ab20-4d0b-9750-b033c028dd79', 'Gift sets & boxes'),
  ('fa805148-446a-4624-a205-6ea27b30b16c', 'Gift sets & boxes'),
  ('71b2fbbf-f2e5-4aa1-8574-06dff5ea7881', 'Gift sets & boxes'),
  ('92549e36-7943-4c13-b247-a5066024d096', 'Gift sets & boxes'),
  ('0964b6bf-d83c-49c5-afdf-a2076ab7e133', 'Gift sets & boxes'),
  ('e2c96a69-1ed3-43e2-b0c7-30fbda0d23d1', '3D printing')
) as m (archivo, tecnica)
where f.url like '%' || m.archivo || '%'
  and f.subcategoria_id in (
    select s.id
    from nyx.subcategorias s
    join nyx.categorias c on c.id = s.categoria_id
    where c.slug = 'libretas-y-kits'
  );

-- ---------------------------------------------------------------------------
-- 3. Avisar a la API de que el esquema cambió
--
-- Supabase habla con la base a través de PostgREST, que guarda una copia del
-- esquema en memoria. Una columna recién creada no está en esa copia, y hasta
-- que se recargue el panel responde que no existe, que parece un fallo del
-- código y no lo es.
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. Cómo quedó
--
-- Seis con técnica escrita y tres en blanco, que son las de DTF de verdad.
-- ---------------------------------------------------------------------------

select
  s.nombre_es                            as "Sección",
  f.orden                                as "Nº",
  coalesce(f.tecnica, '— la de la sección —') as "Técnica de la foto",
  right(f.url, 24)                       as "Archivo"
from nyx.subcategoria_fotos f
join nyx.subcategorias s on s.id = f.subcategoria_id
join nyx.categorias c on c.id = s.categoria_id
where c.slug = 'libretas-y-kits'
order by s.orden, f.es_portada desc, f.orden;
