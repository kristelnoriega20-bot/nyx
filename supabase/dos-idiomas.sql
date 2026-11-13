-- ===========================================================================
-- NYX — la web vuelve a estar en dos idiomas
--
-- PEGA ESTE ARCHIVO ENTERO EN EL SQL EDITOR DE SUPABASE Y EJECÚTALO.
-- SE PUEDE REPETIR: la parte que mueve textos se ejecuta UNA SOLA VEZ aunque
-- lo lances diez veces, así que no hay forma de pisar lo que escribas después
-- desde el panel.
--
-- EJECÚTALO CUANTO ANTES, y antes de ponerte a escribir en el panel.
--
-- ---------------------------------------------------------------------------
-- POR QUÉ HACE FALTA
--
-- La base guarda cada texto dos veces: nombre_es y nombre_en, y así en cinco
-- tablas. Cuando la web se quedó solo en inglés, `un-solo-idioma.sql` movió el
-- inglés a la columna _es —que es la que el panel escribía— y las _en se
-- quedaron ahí, sin que nadie las leyera, con lo que hubiera.
--
-- Ahora la web vuelve a servirse en los dos idiomas y cada columna recupera su
-- significado: _en es el inglés y _es es el español. Así que hay que poner el
-- inglés donde le toca y dejar la columna del español libre para el español.
--
-- QUÉ HACE, EN ESTE ORDEN
--
--   1. Copia a las columnas _en lo que hoy está escrito en las _es, que es el
--      inglés que NYX mantiene desde el panel. Esto pisa lo que hubiera en las
--      _en, que estaba viejo y nadie leía.
--   2. Escribe el español de lo que ya existe: categorías, técnicas,
--      productos, preguntas frecuentes y los textos de la portada.
--   3. Pone en inglés las cuatro técnicas que estaban escritas en español y se
--      veían así en la web inglesa (Vinilo, los tres de llaveros 3D).
--
-- LO QUE NO HACE: inventar. Lo que no esté aquí abajo se queda con el inglés
-- en las dos columnas, y la web en español lo enseñará en inglés hasta que lo
-- escribas desde el panel. Eso NO deja huecos: donde falta el español se
-- enseña el inglés.
--
-- DESPUÉS DE EJECUTARLO, entra en /es y mira la portada: si el titular pone
-- «Todo lo que imagines, personalizado», funcionó.
-- ===========================================================================

set search_path to nyx, public;

-- ---------------------------------------------------------------------------
-- 0. La marca que hace que esto se pueda repetir sin estropear nada
--
-- Sin esto, ejecutarlo dos veces copiaría el español encima del inglés la
-- segunda vez y se perdería el inglés. Con la marca, la segunda vez no hace
-- nada.
-- ---------------------------------------------------------------------------

create table if not exists nyx.migraciones (
  clave text primary key,
  cuando timestamptz not null default now()
);

-- Con seguridad por filas y sin ninguna regla que permita leerla, esta tabla
-- no sale por la API pública: no tiene nada secreto, pero una tabla nueva
-- visible desde fuera es una puerta que nadie pidió abrir. El editor SQL
-- entra igual, porque se ejecuta como dueño de la base.
alter table nyx.migraciones enable row level security;

do $migracion$
begin

if exists (select 1 from nyx.migraciones where clave = 'dos-idiomas') then
  raise notice 'dos-idiomas ya se ejecutó. No se toca nada.';
  return;
end if;

-- ---------------------------------------------------------------------------
-- 1. El inglés, a su columna
-- ---------------------------------------------------------------------------

update nyx.categorias set
  nombre_en      = nombre_es,
  descripcion_en = descripcion_es;

update nyx.subcategorias set
  nombre_en      = nombre_es,
  descripcion_en = descripcion_es;

update nyx.productos set
  nombre_en      = nombre_es,
  descripcion_en = descripcion_es;

update nyx.faq set
  pregunta_en  = pregunta_es,
  respuesta_en = respuesta_es;

update nyx.contenido_campos set
  valor_en = valor_es;

-- ---------------------------------------------------------------------------
-- 2. Las cuatro técnicas que estaban escritas en español
--
-- Se veían en español en la web inglesa, que es lo que llevaban haciendo
-- desde que se escribieron. Aquí el inglés se escribe de verdad y el español
-- se queda como estaba.
-- ---------------------------------------------------------------------------

update nyx.subcategorias s set nombre_en = d.en
from (values
  ('Vinilo',                        'Vinyl'),
  ('Llaveros 3D porta teléfono',    '3D phone-stand keychains'),
  ('Llaveros 3D con redes sociales','3D social media keychains'),
  ('Llaveros 3D empresariales',     '3D corporate keychains')
) as d(es, en)
where btrim(s.nombre_es) = d.es;

-- ---------------------------------------------------------------------------
-- 3. Las categorías, en español
-- ---------------------------------------------------------------------------

update nyx.categorias c set nombre_es = d.es
from (values
  ('sudaderas-con-capucha',      'Sudaderas con capucha'),
  ('camisas',                    'Camisetas'),
  ('termos-y-botellas',          'Termos y botellas'),
  ('tazas',                      'Tazas'),
  ('gorras',                     'Gorras'),
  ('cobijas',                    'Cobijas'),
  ('llaveros-qr',                'Llaveros QR'),
  ('libretas-y-kits',            'Regalos para empresas'),
  ('mostrador-unas',             'Exhibidores de uñas 3D'),
  ('letreros-3d-redes-sociales', 'Letreros'),
  ('almohadas',                  'Almohadas'),
  ('destapadores',               'Destapadores'),
  ('my-3d-corner',               'My 3D Corner')
) as d(slug, es)
where c.slug = d.slug;

-- ---------------------------------------------------------------------------
-- 4. Las técnicas, en español
--
-- Se emparejan por el nombre en inglés, que es lo que hay escrito hoy. Las
-- que no estén en esta lista se quedan en inglés y se traducen desde el panel.
-- ---------------------------------------------------------------------------

update nyx.subcategorias s set nombre_es = d.es
from (values
  ('DTF printing',                  'Impresión DTF'),
  ('Sublimation',                   'Sublimación'),
  ('Embroidery',                    'Bordado'),
  ('Laser engraving',               'Grabado láser'),
  ('3D printing',                   'Impresión 3D'),
  ('3D nail displays',              'Exhibidores de uñas 3D'),
  ('3D social media signs',         'Letreros 3D de redes sociales'),
  ('3D clickers',                   'Clickers 3D'),
  ('3D keychains',                  'Llaveros 3D'),
  ('3D accessories',                'Accesorios 3D'),
  ('3D Nail Display Holder',        'Soporte exhibidor de uñas 3D'),
  ('QR keychains',                  'Llaveros QR'),
  ('Bottle opener with logo',       'Destapador con logo'),
  ('Laser-engraved opener magnets', 'Imanes destapadores grabados a láser'),
  ('Sublimated wine tumblers',      'Copas térmicas sublimadas'),
  ('Vinyl',                         'Vinil'),
  ('NFC',                           'NFC'),
  ('Acrylic signs',                 'Letreros en acrílico')
) as d(en, es)
where btrim(s.nombre_en) = d.en;

-- ---------------------------------------------------------------------------
-- 5. Los productos, en español
-- ---------------------------------------------------------------------------

update nyx.productos p set nombre_es = d.es
from (values
  ('botella-pixel-500',        'Botella Pixel 500 ml'),
  ('taza-ceramica-con-nombre', 'Taza de cerámica con nombre'),
  ('gorra-bordada',            'Gorra bordada'),
  ('pulsera-de-silicona',      'Manilla de silicona'),
  ('clickers-3d',              'Clickers 3D'),
  ('termo-signature-750',      'Termo Signature 750 ml'),
  ('camisa-oversize-nyx',      'Camiseta oversize NYX'),
  ('buzo-con-capucha',         'Sudadera con capucha'),
  ('libreta-ejecutiva-a5',     'Libreta ejecutiva A5')
) as d(slug, es)
where p.slug = d.slug;

-- ---------------------------------------------------------------------------
-- 6. Las preguntas frecuentes, en español
--
-- La pregunta se traduce siempre. La RESPUESTA solo si sigue siendo la que se
-- sembró: si NYX la reescribió desde el panel, traducir la versión vieja sería
-- publicar en español algo que ya no es verdad. Esas se quedan en inglés hasta
-- que se escriban a mano, que es lo honesto.
-- ---------------------------------------------------------------------------

update nyx.faq f set
  pregunta_es  = d.pes,
  respuesta_es = case when btrim(f.respuesta_en) = d.ren then d.res else f.respuesta_es end
from (values
  ('How long does an order take?',
   '3 to 7 business days depending on quantity and complexity. Ready-to-ship items can be picked up the same day.',
   '¿Cuánto tarda un pedido?',
   'Entre 3 y 7 días hábiles según la cantidad y la complejidad. Los productos de entrega inmediata se retiran el mismo día.'),
  ('What is the minimum quantity?',
   'No minimum for individual products. Corporate orders with exclusive artwork start at 10 units.',
   '¿Cuál es la cantidad mínima?',
   'No hay mínimo para productos individuales. Los pedidos de empresa con diseño exclusivo empiezan en 10 unidades.'),
  ('Can I send my own design?',
   'Yes. PNG, JPG, PDF, AI or SVG. High resolution or vectors recommended.',
   '¿Puedo enviar mi propio diseño?',
   'Sí. PNG, JPG, PDF, AI o SVG. Recomendamos alta resolución o vectores.'),
  ('Do you handle corporate orders?',
   'Yes — corporate kits, uniforms, awards and event items with a dedicated quote.',
   '¿Hacen pedidos para empresas?',
   'Sí: kits corporativos, uniformes, reconocimientos y artículos para eventos, con cotización dedicada.'),
  ('Do you deliver or ship?',
   'Scheduled local delivery and nationwide courier shipping. The cost is confirmed in the quote.',
   '¿Hacen entregas o envíos?',
   'Entregas locales coordinadas y envíos a todo el país por mensajería. El costo se confirma en la cotización.'),
  ('How is the price confirmed?',
   'Website prices are for reference; NYX confirms the final amount by quantity, material and finish.',
   '¿Cómo se confirma el precio?',
   'Los precios de la web son de referencia; NYX confirma el valor final según cantidad, material y acabado.'),
  ('Which payment methods do you accept?',
   'Bank transfer and cash on pickup. We do not process online payments at this stage.',
   '¿Qué métodos de pago aceptan?',
   'Transferencia bancaria y efectivo al retirar. Por ahora no procesamos pagos en línea.')
) as d(pen, ren, pes, res)
where btrim(f.pregunta_en) = d.pen;

-- La primera la reescribió NYX desde el panel, así que no cuadra con la
-- sembrada y se traduce aparte.
update nyx.faq set
  respuesta_es = 'Los pedidos personalizados se entregan entre 3 y 7 días hábiles según la cantidad y la complejidad.'
where btrim(respuesta_en) =
  'Personalized orders are delivered in 3 to 7 business days depending on quantity and complexity.';

-- ---------------------------------------------------------------------------
-- 7. Los textos de la portada, en español
--
-- Se emparejan por la clave del campo y la de su bloque, que no cambian nunca
-- aunque se reescriba el texto.
-- ---------------------------------------------------------------------------

update nyx.contenido_campos c set valor_es = d.es
from (values
  ('portada', 'etiqueta',       'NYX Creations'),
  ('portada', 'titular',        'Todo lo que imagines,'),
  ('portada', 'titularEnfasis', 'personalizado'),

  ('como-funciona', 'paso-01',         'Elige tu producto'),
  ('como-funciona', 'paso-01-detalle', 'Explora el catálogo por categoría y elige el artículo que quieres personalizar.'),
  ('como-funciona', 'paso-02',         'Carga tu logotipo o diseño'),
  ('como-funciona', 'paso-02-detalle', 'PNG, JPG, PDF, AI o SVG. Revisamos la resolución antes de producir.'),
  ('como-funciona', 'paso-03',         'Indica cantidad, colores y detalles'),
  ('como-funciona', 'paso-03-detalle', 'Tallas, colores, ubicación del logotipo y la fecha en la que lo necesitas.'),
  ('como-funciona', 'paso-04',         'Recibe la confirmación de NYX'),
  ('como-funciona', 'paso-04-detalle', 'Respondemos con el precio final y el tiempo de entrega en menos de 24 horas hábiles.'),

  ('empresas', 'titular',   'Personalizamos la identidad de tu empresa'),
  ('empresas', 'parrafo',   'Creamos productos corporativos personalizados para fortalecer tu marca, reconocer a tu equipo o destacar en cada evento.'),
  ('empresas', 'etiquetas', 'Uniformes, Kits de bienvenida, Eventos, Reconocimientos, Merchandising'),

  ('nosotros', 'titular',       'Detalle, oficio y renacimiento'),
  ('nosotros', 'parrafo',       'NYX nació del oficio de la sublimación: convertir una idea en un objeto que se usa, se regala y se recuerda. Trabajamos con materiales seleccionados, control de color y revisión pieza por pieza antes de entregar.'),
  ('nosotros', 'cifra1',        '6 años'),
  ('nosotros', 'cifra1Detalle', 'de experiencia'),
  ('nosotros', 'cifra2',        '1 a 1'),
  ('nosotros', 'cifra2Detalle', 'revisión de diseño')
) as d(bloque, clave, es)
join nyx.contenido_bloques b on b.clave = d.bloque
where c.bloque_id = b.id and c.clave = d.clave;

-- ---------------------------------------------------------------------------
-- 8. Dejar constancia de que ya está hecho
-- ---------------------------------------------------------------------------

insert into nyx.migraciones (clave) values ('dos-idiomas');

end
$migracion$;

-- ---------------------------------------------------------------------------
-- 9. Avisar a la API
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 10. Qué queda por traducir a mano desde el panel
--
-- Lo que salga aquí tiene el mismo texto en los dos idiomas, es decir, se verá
-- en inglés también en la web en español. No está roto: es lo que falta por
-- escribir. Si la lista sale vacía, no queda nada.
-- ---------------------------------------------------------------------------

select 'categoría' as donde, nombre_en as texto
from nyx.categorias
where btrim(coalesce(nombre_es, '')) = btrim(coalesce(nombre_en, ''))

union all
select 'técnica', s.nombre_en
from nyx.subcategorias s
where btrim(coalesce(s.nombre_es, '')) = btrim(coalesce(s.nombre_en, ''))

union all
select 'producto', p.nombre_en
from nyx.productos p
where btrim(coalesce(p.nombre_es, '')) = btrim(coalesce(p.nombre_en, ''))

union all
select 'pregunta', f.pregunta_en
from nyx.faq f
where btrim(coalesce(f.respuesta_es, '')) = btrim(coalesce(f.respuesta_en, ''))

order by 1, 2;
