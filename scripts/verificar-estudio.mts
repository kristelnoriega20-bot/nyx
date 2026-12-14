/**
 * Comprobaciones del estudio que no necesitan navegador.
 *
 *     npm run verificar:estudio
 *
 * Cubre el normalizador de diseños y el historial. Lo que toca canvas o WebGL
 * no se puede comprobar aquí; para eso hay que abrir el estudio con un .glb
 * real.
 */

import { normalizarDiseno, disenoVacio, type DisenoEstudio } from '../lib/estudio/tipos.ts'
import {
  aplicar,
  deshacer,
  iniciar,
  puedeDeshacer,
  puedeRehacer,
  rehacer,
  MAXIMO_PASOS,
} from '../lib/estudio/historial.ts'
import { POSICIONES } from '../lib/estudio/preajustes.ts'
import { CATALOGO, mockupDeCatalogo } from '../lib/estudio/catalogo.ts'
import { textos } from '../lib/textos.ts'
import {
  AGARRE_MINIMO,
  capaBajoElPunto,
  centroAlArrastrar,
  uvAPuntoDeDiseno,
  type CapaAgarrable,
} from '../lib/estudio/arrastre.ts'

let fallos = 0

function comprobar(descripcion: string, condicion: boolean, detalle = ''): void {
  if (condicion) {
    console.log(`  ok    ${descripcion}`)
  } else {
    fallos++
    console.log(`  FALLA ${descripcion}${detalle ? ` — ${detalle}` : ''}`)
  }
}

console.log('\nNormalizador de disenos')

comprobar('null devuelve un diseno vacio valido', normalizarDiseno(null).color === '#FFFFFF')
comprobar('una cadena no rompe nada', normalizarDiseno('basura').logos.length === 0)

// El caso que motiva el normalizador: un diseno guardado antes de que
// existieran ciertos campos.
const antiguo = {
  version: 1,
  color: '#0B0B0B',
  logos: [{ url: '/logo.png' }], // sin x, y, ancho, opacidad, z, vista
}
const recuperado = normalizarDiseno(antiguo)

comprobar('conserva lo que el usuario si guardo', recuperado.color === '#0B0B0B')
comprobar('el logo sobrevive', recuperado.logos.length === 1)
comprobar('el logo se centra por defecto', recuperado.logos[0].x === 50 && recuperado.logos[0].y === 50)
comprobar('el logo recibe un id', Boolean(recuperado.logos[0].id))
comprobar('la vista por defecto es frontal', recuperado.logos[0].vista === 'frontal')

// Migracion: los disenos guardados cuando cada cara tenia su propio color y su
// textura. NYX no confecciona -- aplica el diseno sobre una prenda ya hecha --
// asi que eso desaparecio. Lo que no puede desaparecer es el trabajo del
// cliente: el color de la cara frontal es el que estaba mirando al guardar.
const porCaras = normalizarDiseno({
  caras: {
    frontal: { color: '#3A5A8C', textura: { url: '/t.png', escala: 2 } },
    trasera: { color: '#8C2F2F' },
  },
  logos: [{ url: '/l.png' }],
})

comprobar('un diseno con color por cara recupera el frontal', porCaras.color === '#3A5A8C')
comprobar('y no se pierden sus logos', porCaras.logos.length === 1)
comprobar(
  'la textura antigua se descarta sin romper nada',
  !('textura' in (porCaras as unknown as Record<string, unknown>))
)

// Valores fuera de rango que reventarian el dibujo.
const corrupto = normalizarDiseno({
  logos: [{ url: '/l.png', x: -40, y: 400, ancho: 0, opacidad: -2 }],
})

// Una capa SI puede estar fuera de 0..100: se mide contra el recuadro
// imprimible y se puede llevar a cualquier parte de la foto, asi que por
// debajo del recuadro el porcentaje pasa de cien. El tope esta solo para que
// un numero absurdo no deje el diseno donde no se pueda rescatar.
comprobar(
  'una coordenada fuera del recuadro se respeta',
  corrupto.logos[0].x === -40 && corrupto.logos[0].y === 400
)

const disparatado = normalizarDiseno({
  logos: [{ url: '/l.png', x: -99999, y: 99999 }],
})

comprobar(
  'pero un disparate se acota',
  disparatado.logos[0].x === -1000 && disparatado.logos[0].y === 1000
)
comprobar('un ancho de 0 se corrige', corrupto.logos[0].ancho >= 1)
comprobar('una opacidad negativa se acota a 0', corrupto.logos[0].opacidad === 0)

console.log('')
console.log('Capas de texto')

// El caso que de verdad preocupa: un diseno guardado ANTES de que existieran
// los textos no trae la lista. Sin respaldo, el editor reventaria al
// recorrerla y el cliente perderia un trabajo que si habia guardado.
const sinTextos = normalizarDiseno({ color: '#fff', logos: [] })
comprobar('un diseno antiguo recibe la lista de textos', Array.isArray(sinTextos.textos))
comprobar('y llega vacia, no indefinida', sinTextos.textos.length === 0)

const conTexto = normalizarDiseno({
  textos: [
    { texto: 'NYX', fuente: 'impacto', x: 30, y: 40, tamano: 12, color: '#fff' },
    { texto: '   ' }, // solo espacios: no es un texto
    { fuente: 'sans' }, // sin contenido
    { texto: 'Fuera de rango', x: -50, y: 900, tamano: 999, opacidad: 4 },
  ],
})

comprobar('se descartan los textos vacios', conTexto.textos.length === 2)
comprobar('se conserva el contenido', conTexto.textos[0].texto === 'NYX')
comprobar('se conserva la tipografia', conTexto.textos[0].fuente === 'impacto')
comprobar('cada texto recibe un id', Boolean(conTexto.textos[0].id))
comprobar(
  'las coordenadas del texto tambien pueden salir del recuadro',
  conTexto.textos[1].x === -50 && conTexto.textos[1].y === 900
)
comprobar('el tamano se acota', conTexto.textos[1].tamano <= 60)
comprobar('la opacidad del texto se acota a 1', conTexto.textos[1].opacidad === 1)
comprobar('un texto sin fuente cae en la de por defecto', conTexto.textos[1].fuente === 'sans')

// Un texto larguisimo no debe poder inflar el documento guardado.
const textoLargo = normalizarDiseno({ textos: [{ texto: 'a'.repeat(5000) }] })
comprobar('el contenido se recorta', textoLargo.textos[0].texto.length === 200)

console.log('')
console.log('Historial')

const a = disenoVacio()
const b: DisenoEstudio = { ...a, color: '#111111' }
const c: DisenoEstudio = { ...a, color: '#222222' }

let h = iniciar(a)
comprobar('al empezar no se puede deshacer', !puedeDeshacer(h))

h = aplicar(h, b)
h = aplicar(h, c)
comprobar('dos ediciones apilan dos pasos', h.pasado.length === 2)

h = deshacer(h)
comprobar('deshacer vuelve al anterior', h.presente === b)
comprobar('y habilita rehacer', puedeRehacer(h))

h = rehacer(h)
comprobar('rehacer avanza otra vez', h.presente === c)

// Una edicion nueva despues de deshacer descarta la rama abandonada.
h = deshacer(h)
h = aplicar(h, a)
comprobar('editar tras deshacer limpia el futuro', !puedeRehacer(h))

// La razon de ser de `fusionar`: un arrastre de raton.
let arrastre = iniciar(a)
arrastre = aplicar(arrastre, b) // al soltar el logo se registra el punto de partida
const pasosAntes = arrastre.pasado.length
for (let i = 0; i < 40; i++) arrastre = aplicar(arrastre, c, true)

comprobar(
  '40 pasos de arrastre no generan 40 estados',
  arrastre.pasado.length === pasosAntes,
  `${arrastre.pasado.length} pasos`
)
comprobar('pero el resultado del arrastre si se conserva', arrastre.presente === c)
comprobar('y un solo deshacer vuelve antes del arrastre', deshacer(arrastre).presente === a)

// Tope de memoria.
let largo = iniciar(a)
for (let i = 0; i < MAXIMO_PASOS + 30; i++) largo = aplicar(largo, { ...a, modeloId: String(i) })

comprobar(
  `el historial se corta en ${MAXIMO_PASOS}`,
  largo.pasado.length === MAXIMO_PASOS,
  `${largo.pasado.length}`
)
comprobar(
  'se descartan los mas antiguos, no los recientes',
  largo.pasado[largo.pasado.length - 1].modeloId === String(MAXIMO_PASOS + 28)
)

// ---------------------------------------------------------------------------
// Donde se puede colocar una capa
//
// LAS MANGAS NO PUEDEN VOLVER. NYX las pidio quitar y las pidio quitar dos
// veces, asi que esto deja de depender de que alguien se acuerde. Caian en el
// borde de la silueta, donde la textura se proyecta de canto: el logo salia
// estirado y partido, y no se parecia a lo que se iba a imprimir.
//
// Se vigila por tres sitios -el id, el nombre y los rotulos de los dos
// idiomas- porque volver a añadirlas por cualquiera de ellos las pondria otra
// vez delante del cliente.
// ---------------------------------------------------------------------------

console.log('\nSitios donde colocar una capa')

{
  const DE_MANGA = /manga|sleeve/i

  const porId = POSICIONES.filter((p) => DE_MANGA.test(p.id))
  comprobar('ningun sitio es de manga, por su id', porId.length === 0, porId.map((p) => p.id).join(', '))

  const porNombre = POSICIONES.filter((p) => DE_MANGA.test(p.nombre))
  comprobar(
    'ni por su nombre',
    porNombre.length === 0,
    porNombre.map((p) => p.nombre).join(', ')
  )

  for (const idioma of ['es', 'en'] as const) {
    const rotulos = textos(idioma).estudio.posiciones
    const deManga = Object.entries(rotulos).filter(([, r]) => DE_MANGA.test(r))
    comprobar(
      `ni en los rotulos del ${idioma === 'es' ? 'espanol' : 'ingles'}`,
      deManga.length === 0,
      deManga.map(([, r]) => r).join(', ')
    )

    // Y lo otro que se cuela sin avisar: un sitio nuevo sin rotulo en un
    // idioma sale escrito en el otro, que es lo que NYX lleva semanas
    // persiguiendo por toda la web.
    const sinRotulo = POSICIONES.filter((p) => !rotulos[p.id])
    comprobar(
      `cada sitio tiene rotulo en ${idioma === 'es' ? 'espanol' : 'ingles'}`,
      sinRotulo.length === 0,
      sinRotulo.map((p) => p.id).join(', ')
    )
  }

  // Un sitio pegado al borde es justo lo que hacia inservibles las mangas: la
  // proyeccion llega ahi de canto. Nada deberia acercarse tanto.
  const alBorde = POSICIONES.filter((p) => p.x < 20 || p.x > 80)
  comprobar(
    'ninguno cae en el canto de la silueta',
    alBorde.length === 0,
    alBorde.map((p) => `${p.id} en x=${p.x}`).join(', ')
  )
}

// ---------------------------------------------------------------------------
// Arrastrar una capa sobre la prenda
//
// Es la parte del estudio que mas se puede comprobar aqui y menos a ojo: si la
// cuenta de UV a porcentaje esta mal, el logo sigue el dedo pero desplazado o
// en la cara contraria, y descubrirlo en pantalla cuesta una tarde.
// ---------------------------------------------------------------------------

console.log('\nDel dedo al diseno')

const cerca = (a: number, b: number) => Math.abs(a - b) < 0.001

// El atlas es frente|espalda: la U de [0, 0.5) cae en el frente.
const centroFrente = uvAPuntoDeDiseno(0.25, 0.5, 'proyeccion')
comprobar('media cara izquierda es el frente', centroFrente.vista === 'frontal')
comprobar(
  'y su centro es el centro de la cara',
  cerca(centroFrente.x, 50) && cerca(centroFrente.y, 50),
  `${centroFrente.x}, ${centroFrente.y}`
)

const centroEspalda = uvAPuntoDeDiseno(0.75, 0.5, 'proyeccion')
comprobar('media cara derecha es la espalda', centroEspalda.vista === 'trasera')
comprobar(
  'y tambien se mide sobre su propia cara',
  cerca(centroEspalda.x, 50) && cerca(centroEspalda.y, 50),
  `${centroEspalda.x}, ${centroEspalda.y}`
)

// La V se invierte porque la textura va con flipY = true. Si esto se rompe, el
// logo sube cuando el dedo baja, que es el fallo mas desconcertante de todos.
const arriba = uvAPuntoDeDiseno(0.25, 1, 'proyeccion')
const abajo = uvAPuntoDeDiseno(0.25, 0, 'proyeccion')
comprobar('la V alta es la parte de arriba de la prenda', cerca(arriba.y, 0), `${arriba.y}`)
comprobar('y la V baja es el bajo', cerca(abajo.y, 100), `${abajo.y}`)

// La vuelta exacta de lo que hace aplicarMapeo(): dado un punto de la silueta
// —su U planar de 0 a 1— esto tiene que devolver el mismo sitio del diseno en
// el que lo pintaria el compositor. La espalda sale reflejada, porque se mira
// desde el otro lado.
// El 1 se queda fuera a proposito: ahi las dos caras comparten la U = 0.5 —es
// la costura, el borde derecho de la silueta— y no hay forma de saber de que
// lado del paño es. Da igual: es el canto de la prenda, no el pecho.
let ida = true
for (const u of [0, 0.2, 0.5, 0.8]) {
  const frente = uvAPuntoDeDiseno(u * 0.5, 0.5, 'proyeccion')
  const espalda = uvAPuntoDeDiseno(1 - u * 0.5, 0.5, 'proyeccion')

  if (frente.vista !== 'frontal' || !cerca(frente.x, u * 100)) ida = false
  if (espalda.vista !== 'trasera' || !cerca(espalda.x, (1 - u) * 100)) ida = false
}
comprobar('deshace la proyeccion de aplicarMapeo en las dos caras', ida)

const costura = uvAPuntoDeDiseno(0.5, 0.5, 'proyeccion')
comprobar(
  'la costura cae en el borde de una cara, no en medio de ninguna',
  cerca(costura.x, 0) || cerca(costura.x, 100),
  `${costura.vista} ${costura.x}`
)

// Con las UVs del archivo no hay atlas: componerCara pinta el frente en todo
// el mapa y la textura va sin voltear.
const original = uvAPuntoDeDiseno(0.75, 0.25, 'original')
comprobar(
  'con mapeo original no hay espalda y la V no se invierte',
  original.vista === 'frontal' && cerca(original.x, 75) && cerca(original.y, 25),
  `${original.vista} ${original.x}, ${original.y}`
)

console.log('\nQue capa agarra el dedo')

const capa = (parcial: Partial<CapaAgarrable>): CapaAgarrable => ({
  id: 'a',
  vista: 'frontal',
  x: 50,
  y: 50,
  ancho: 20,
  alto: 10,
  rotacion: 0,
  z: 0,
  ...parcial,
})

const unLogo = [capa({})]

comprobar(
  'el centro del logo lo agarra',
  capaBajoElPunto(unLogo, { vista: 'frontal', x: 50, y: 50 })?.id === 'a'
)
comprobar(
  'un punto dentro de la caja tambien',
  capaBajoElPunto(unLogo, { vista: 'frontal', x: 58, y: 53 })?.id === 'a'
)
comprobar(
  'fuera de la caja no agarra nada',
  capaBajoElPunto(unLogo, { vista: 'frontal', x: 50, y: 70 }) === null
)
comprobar(
  'y la tela de la otra cara tampoco',
  capaBajoElPunto(unLogo, { vista: 'trasera', x: 50, y: 50 }) === null
)

// Lo que hace que esto se pueda usar con el dedo: un logo de pecho mide 14% y
// uno pequeno menos. Sin zona minima, en un movil no se le acierta.
const diminuto = [capa({ ancho: 3, alto: 3 })]
comprobar(
  `un logo de 3% responde en ${AGARRE_MINIMO}%`,
  capaBajoElPunto(diminuto, { vista: 'frontal', x: 54, y: 54 })?.id === 'a'
)
comprobar(
  'pero no en toda la prenda',
  capaBajoElPunto(diminuto, { vista: 'frontal', x: 70, y: 50 }) === null
)

// Dos capas solapadas: se agarra la de arriba, igual que al pintar.
const apiladas = [capa({ id: 'abajo', z: 0 }), capa({ id: 'arriba', z: 3 })]
comprobar(
  'con dos solapadas se agarra la de encima',
  capaBajoElPunto(apiladas, { vista: 'frontal', x: 50, y: 50 })?.id === 'arriba'
)

// Un texto girado responde donde se ve, no donde estaria sin girar.
const girada = [capa({ rotacion: 90, ancho: 40, alto: 10 })]
comprobar(
  'girada 90 grados, el lado largo pasa a ser el vertical',
  capaBajoElPunto(girada, { vista: 'frontal', x: 50, y: 65 })?.id === 'a'
)
comprobar(
  'y el que era largo deja de responder',
  capaBajoElPunto(girada, { vista: 'frontal', x: 65, y: 50 }) === null
)

// El agarre guarda la diferencia con el centro para que la capa no salte al
// tocarla: es la diferencia entre mover un logo y verlo brincar.
const sinSalto = centroAlArrastrar({ vista: 'frontal', x: 60, y: 40 }, { dx: -10, dy: 10 })
comprobar(
  'arrastrar mantiene el punto por el que se agarro',
  cerca(sinSalto.x, 50) && cerca(sinSalto.y, 50),
  `${sinSalto.x}, ${sinSalto.y}`
)

const fuera = centroAlArrastrar({ vista: 'frontal', x: 98, y: 3 }, { dx: 20, dy: -20 })
comprobar(
  'y no deja la capa fuera de la cara',
  cerca(fuera.x, 100) && cerca(fuera.y, 0),
  `${fuera.x}, ${fuera.y}`
)

// ---------------------------------------------------------------------------
// La espalda de los productos del catálogo
//
// Lo que se comprueba aquí es que no quede una cara a medias: un producto con
// foto de atrás pero sin área, o un área de atrás que cae fuera de la foto,
// enseña las pestañas de cara y luego pinta el logo donde no hay producto.
// ---------------------------------------------------------------------------

console.log('')
console.log('La espalda del catalogo')

const dentroDeLaFoto = (z: { x: number; y: number; ancho: number; alto: number }) =>
  z.x >= 0 && z.y >= 0 && z.ancho > 0 && z.alto > 0 && z.x + z.ancho <= 100 && z.y + z.alto <= 100

for (const producto of CATALOGO) {
  for (const area of producto.areas) {
    comprobar(`${producto.id}: el area «${area.id}» cae dentro de la foto`, dentroDeLaFoto(area.zona))
  }

  const atras = producto.trasera
  if (!atras) {
    // Sin foto de atrás no puede haber pestañas: el mockup tiene que salir sin
    // trasera, o el cliente pulsaría «Detrás» y vería el frente otra vez.
    comprobar(
      `${producto.id}: sin foto de atras, el mockup no tiene trasera`,
      mockupDeCatalogo(producto, producto.foto, null).trasera === null
    )
    continue
  }

  comprobar(`${producto.id}: la foto de atras es un .webp del estudio`, /^\/estudio\/.+\.webp$/.test(atras.foto))
  comprobar(`${producto.id}: la foto de atras no es la de delante`, atras.foto !== producto.foto)
  comprobar(`${producto.id}: la espalda trae al menos un area`, atras.areas.length > 0)

  for (const area of atras.areas) {
    comprobar(`${producto.id}: el area «${area.id}» de atras cae dentro de la foto`, dentroDeLaFoto(area.zona))
    comprobar(
      `${producto.id}: «${area.id}» tiene nombre en los dos idiomas`,
      Boolean(textos('es').estudio.areas[area.id]) && Boolean(textos('en').estudio.areas[area.id])
    )
  }

  // El mockup que sale de aquí es lo que ve el lienzo. Con foto de atrás tiene
  // que traer las dos caras, y cada una con SU zona: si las dos compartieran
  // zona, el logo de la espalda saldría colocado como el de delante.
  const m = mockupDeCatalogo(producto, 'frente.webp', null, 'atras.webp', null)
  comprobar(`${producto.id}: el mockup trae las dos caras`, m.trasera !== null)
  comprobar(`${producto.id}: cada cara con su foto`, m.frontal.imagenUrl === 'frente.webp' && m.trasera?.imagenUrl === 'atras.webp')
  comprobar(
    `${producto.id}: la zona de atras es la suya`,
    JSON.stringify(m.trasera?.zona) === JSON.stringify(atras.areas[0].zona)
  )

  // Sin foto teñida todavía —los primeros milisegundos— se usa la foto en
  // blanco en vez de dejar la espalda vacía.
  const sinTenir = mockupDeCatalogo(producto, producto.foto, null, null, null)
  comprobar(
    `${producto.id}: mientras se tiñe, la espalda usa su foto en blanco`,
    sinTenir.trasera?.imagenUrl === atras.foto
  )
}

// La taza y el termo son cilindros: su espalda es la misma foto espejada, así
// que su zona tiene que ser el reflejo exacta de la de delante. Si una se
// toca y la otra no, el logo del reverso sale descentrado respecto al frente.
for (const id of ['taza', 'termo']) {
  const producto = CATALOGO.find((p) => p.id === id)!
  const frente = producto.areas[0].zona
  const reverso = producto.trasera!.areas[0].zona
  comprobar(
    `${id}: la zona del reverso es el reflejo de la de delante`,
    reverso.x === 100 - (frente.x + frente.ancho) &&
      reverso.y === frente.y &&
      reverso.ancho === frente.ancho &&
      reverso.alto === frente.alto,
    JSON.stringify(reverso)
  )
}

console.log('')
console.log(fallos === 0 ? 'Todo correcto.' : `${fallos} comprobacion(es) fallidas.`)
process.exit(fallos === 0 ? 0 : 1)
