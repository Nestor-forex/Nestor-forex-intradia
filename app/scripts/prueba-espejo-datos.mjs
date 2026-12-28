// Comprobaciones del espejo de los datos en Storage (la opción B, 2026-12-25),
// sin internet. Ver `lib/espejo-datos.mjs`.
//
//   node scripts/prueba-espejo-datos.mjs
//
// Es GEMELO.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { CARPETAS_ESPEJO, archivosAEspejar, md5, rutaStorage, tipoDe } from './lib/espejo-datos.mjs'
import { APPS_DATOS, CARPETA_DATOS, respuestaDeError, rutaDato } from '../src/lib/datosRuta.js'
import { APP } from '../src/lib/identidad.js'

let mal = 0
const ok = (cond, que) => {
  console.log(`${cond ? '✓' : '✗'} ${que}`)
  if (!cond) mal++
}
const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
const lanza = (f) => {
  try {
    f()
    return false
  } catch {
    return true
  }
}

console.log('1 · Qué se copia')
{
  const l = archivosAEspejar([
    'estado/barrido.json',
    'historial/senales.jsonl',
    'historial/resultados.jsonl',
    'spreads/2026-12-01.jsonl',
    'README.md',
    'estado/.gitkeep',
    'estado/sub/raro.json',
    'otra/cosa.json',
  ])
  ok(JSON.stringify(l) === JSON.stringify(['estado/barrido.json', 'historial/resultados.jsonl', 'historial/senales.jsonl']), `solo los .json y .jsonl de estado/ e historial/ (${JSON.stringify(l)})`)
  ok(JSON.stringify(CARPETAS_ESPEJO) === JSON.stringify(['estado', 'historial']), 'las dos carpetas que lee la app')
  ok(tipoDe('a.json') === 'application/json' && tipoDe('a.jsonl') === 'application/x-ndjson' && tipoDe('a.md') === null, 'cada archivo con su tipo, y lo demás no se copia')
}

console.log('\n2 · A dónde va')
{
  ok(rutaStorage('swing', 'estado/barrido.json') === 'datos/swing/estado/barrido.json', 'cada app en su carpeta de Storage')
  ok(rutaStorage('intradia', './historial/senales.jsonl') === 'datos/intradia/historial/senales.jsonl', 'sin el ./ del principio')
  ok(lanza(() => rutaStorage('otra', 'estado/x.json')), 'una app inventada no copia nada')
  ok(lanza(() => rutaStorage('swing', '../curso/swing/videos/x.mp4')) && lanza(() => rutaStorage('swing', '')), 'una ruta con .. o vacía no copia nada (no se puede pisar el curso)')
  ok(md5(Buffer.from('hola')) === createHash('md5').update('hola').digest('base64'), 'el md5 es el de Storage (base64): si coincide no se vuelve a subir')
}

console.log('\n3 · El programa')
{
  const p = leer('./espejar-datos.mjs')
  ok(!/firebaseStorageDownloadTokens/.test(p), 'los datos NO llevan «ficha de descarga»: solo se bajan con la sesión')
  ok(!/console\.log\([^)]*buf\.toString/.test(p) && !/console\.log\([^)]*readFileSync/.test(p), 'no imprime el contenido de ningún archivo (los registros son públicos)')
  ok(/from '\.\.\/src\/lib\/identidad\.js'/.test(p) && /rutaStorage\(APP,/.test(p), 'la app sale de identidad.js: cada repositorio copia solo lo suyo')
  ok(/--aplicar/.test(p) && /APLICAR \? 'COPIANDO' : 'solo mirar'/.test(p), 'sin --aplicar solo mira')
  ok(/no-store/.test(p), 'sin caché por el camino: un dato viejo se leería como de hoy')
}

console.log('\n4 · Las reglas de Storage')
// `storage.rules` vive solo en el repositorio de Swing (un proyecto de
// Firebase, unas solas reglas): en Intradía este bloque no tiene qué mirar.
if (!existsSync(new URL('../../storage.rules', import.meta.url))) {
  console.log('  (aquí no hay storage.rules: las reglas son las del repositorio de Swing)')
} else {
  const st = leer('../../storage.rules')
  const i = st.indexOf('match /datos/{app}/{ruta=**}')
  ok(i > -1, 'hay un bloque para los datos')
  const bloque = st.slice(i, st.indexOf('}', st.indexOf('allow', i)) + 1)
  ok(/allow get: if request\.auth != null/.test(bloque) && !/allow (write|create|update|delete|list)/.test(bloque), 'solo se leen, y con sesión; nadie escribe desde un teléfono')
  ok(/estado == 'aprobado'/.test(bloque) && /email_verified == true/.test(bloque), 'un miembro aprobado, o el administrador con el correo confirmado')
}

console.log('\n5 · El workflow copia después de CADA programa que escribe en la rama')
{
  const dir = new URL('../../.github/workflows/', import.meta.url)
  const archivos = readdirSync(dir).filter((f) => f.endsWith('.yml'))
  const wf = leer('../../.github/workflows/espejo-datos.yml')
  const lista = (wf.split('workflows:')[1] ?? '').split('types:')[0].split('\n').map((l) => l.replace(/^\s*-\s*/, '').trim()).filter(Boolean)
  // Los que escriben en `datos` y NO hace falta copiar, con su motivo.
  const FUERA = {
    'reporte-diario.yml': 'escribe estado/reporte.json, que la app no lee',
    'respaldo-historial.yml': 'escribe en la rama de respaldos, no en la de los datos',
  }
  const nombres = {}
  let escritores = 0
  for (const f of archivos) {
    const t = readFileSync(new URL(f, dir), 'utf8')
    const nombre = (t.match(/^name:\s*(.+)$/m) ?? [])[1]?.trim()
    nombres[nombre] = f
    if (!/repository: Nestor-forex\/nestor-forex-datos/.test(t) || !/git push/.test(t) || FUERA[f]) continue
    escritores++
    ok(lista.includes(nombre), `«${nombre}» (${f}) escribe en la rama y el espejo copia después`)
  }
  ok(escritores >= 5, `se encontraron los programas que escriben (${escritores}); si fueran 0, esta comprobación no miraría nada`)
  for (const n of lista) ok(Boolean(nombres[n]), `«${n}» existe como workflow (un nombre mal escrito no dispararía nunca)`)
  ok(/workflow_run:/.test(wf) && /types: \[completed\]/.test(wf), 'lo dispara GitHub al terminar cada programa')
  ok(!/^\s*schedule:/m.test(wf), 'sin crones: no puede llegar tarde ni hace falta el reloj de fuera')
  ok(/permissions:\s*\n\s*contents: read/.test(wf), 'solo lee el repositorio')
  ok(/FIREBASE_SERVICE_ACCOUNT: \$\{\{ secrets\.FIREBASE_SERVICE_ACCOUNT \}\}/.test(wf), 'lleva la llave de Firebase')
}

{
  console.log('\n— Parte 3: los datos viven en el repositorio PRIVADO, no en la rama pública —')
  // Lo que esto vigila: que un programa nuevo (o uno viejo copiado de antes)
  // vuelva a escribir en la rama `datos` del repositorio PÚBLICO. No fallaría
  // nada: escribiría datos a la vista de cualquiera, y la app ni se enteraría,
  // porque lee la copia de Storage que sale del repositorio privado.
  const REPO = 'Nestor-forex/nestor-forex-datos'
  const rama = APP
  const dir = new URL('../../.github/workflows/', import.meta.url)
  let traen = 0
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.yml'))) {
    const t = readFileSync(new URL(f, dir), 'utf8')
    ok(!/^\s*ref: datos\s*$/m.test(t), `${f}: no trae la rama pública \`datos\``)
    ok(!/(?:HEAD:|origin )(?:datos|respaldos)(?![\w-])/.test(t), `${f}: no escribe en las ramas públicas \`datos\` ni \`respaldos\``)
    if (!t.includes(`repository: ${REPO}`)) continue
    traen++
    ok(new RegExp(`repository: ${REPO}\\n\\s*ref: ${rama}\\n\\s*token: \\$\\{\\{ secrets\\.DATOS_TOKEN \\}\\}`).test(t), `${f}: trae la rama \`${rama}\` con la llave DATOS_TOKEN`)
    if (/git push/.test(t) && f !== 'respaldo-historial.yml') {
      ok(new RegExp(`origin ${rama}(?![\\w-])`).test(t) && new RegExp(`HEAD:${rama}(?![\\w-])`).test(t), `${f}: guarda en la rama \`${rama}\` y no en la de la otra app`)
      ok(/permissions:\s*\n\s*contents: read/.test(t), `${f}: ya no escribe en este repositorio, así que el token de Actions solo lee`)
    }
  }
  ok(traen >= 6, `se encontraron los programas que traen los datos (${traen}); si fueran 0, esto no miraría nada`)
  const resp = leer('../../.github/workflows/respaldo-historial.yml')
  ok(resp.includes(`github.com/${REPO}.git`) && new RegExp(`HEAD:respaldos-${rama}\\b`).test(resp), `las copias de seguridad van a \`respaldos-${rama}\` del repositorio privado`)
  ok(/DATOS_TOKEN: \$\{\{ secrets\.DATOS_TOKEN \}\}/.test(resp) && !/GITHUB_TOKEN/.test(resp), 'la copia usa la llave del repositorio privado, no la de este')
  // Los programas que LEEN los datos desde GitHub tampoco pueden volver a la
  // rama pública: dejó de actualizarse, así que darían datos viejos con cara de
  // buenos.
  const scripts = new URL('./', import.meta.url)
  for (const f of readdirSync(scripts).filter((x) => x.endsWith('.mjs'))) {
    const t = readFileSync(new URL(f, scripts), 'utf8').replace(/^\s*\/\/.*$/gm, '')
    ok(!/raw\.githubusercontent\.com\/Nestor-forex\/[^'"`\s]*\/datos\//i.test(t) && !/Nestor-forex(?:-intradia)?\/datos\//.test(t), `${f}: no lee la rama pública \`datos\``)
  }
  const priv = new URL('./lib/datos-privados.mjs', import.meta.url)
  if (existsSync(priv)) {
    const t = readFileSync(priv, 'utf8')
    ok(t.includes(`'${REPO}'`) && /swing: 'swing'/.test(t) && /intradia: 'intradia'/.test(t), 'los programas leen del repositorio privado, una rama por app')
    ok(!/raw\.githubusercontent/.test(t.replace(/^\s*\/\/.*$/gm, '')), 'y por la API de contenidos con la llave, no por raw.githubusercontent')
    const m = await import(priv.href)
    ok(m.urlDatoPrivado('intradia', 'estado/barrido.json') === `https://api.github.com/repos/${REPO}/contents/estado/barrido.json?ref=intradia`, 'cada app lee su propia rama')
    let malo = 0
    for (const [a, r] of [['otra', 'estado/x.json'], ['swing', '../x'], ['swing', '']]) {
      try { m.urlDatoPrivado(a, r) } catch { malo++ }
    }
    ok(malo === 3, 'una app desconocida, «..» o una ruta vacía no se piden')
    let sinLlave = ''
    try { await m.pedirDatoPrivado('swing', 'estado/barrido.json', { token: '' }) } catch (e) { sinLlave = e.message }
    ok(/DATOS_TOKEN/.test(sinLlave), 'sin la llave dice que falta, en vez de caer a la rama pública')
  }
  const puente = new URL('../../puente-mt5/bridge_mt5.py', import.meta.url)
  if (existsSync(puente)) {
    const t = readFileSync(puente, 'utf8')
    ok(/^REPO = "Nestor-forex\/nestor-forex-datos"$/m.test(t) && /^RAMA = "swing"$/m.test(t), 'el puente de MT5 escribe en la rama `swing` del repositorio privado')
  }
}

{
  console.log('\n— Parte 2: las apps leen de Storage, con sesión —')
  // La pantalla y el espejo tienen que nombrar el MISMO sitio: si se separaran,
  // la app pediría un archivo que el espejo nunca escribe y no fallaría nada
  // hasta abrirla (dirían «no se pudo bajar» para siempre).
  ok(CARPETA_DATOS === 'datos', 'la carpeta de la app es la del espejo')
  for (const a of APPS_DATOS) {
    for (const r of ['estado/barrido.json', 'historial/senales.jsonl', 'estado/mt5.json']) {
      ok(rutaDato(a, r) === rutaStorage(a, r), `${a} · ${r}: la app pide donde el espejo copia`)
    }
  }
  ok(lanza(() => rutaDato('otra', 'estado/x.json')), 'una app desconocida no se pide')
  ok(lanza(() => rutaDato('swing', '../x.json')), 'nadie se sale de su carpeta')
  ok(respuestaDeError({ code: 'storage/object-not-found' }).status === 404, 'sin archivo = 404, como antes (el historial lo trata como «todavía nada»)')
  ok(respuestaDeError({ code: 'storage/unauthorized' }).status === 403, 'sin permiso = 403')
  ok(respuestaDeError({ code: 'storage/retry-limit-exceeded' }).tiempo === true, 'tiempo agotado = tiempo')
  ok(respuestaDeError({ code: 'storage/otra-cosa' }).red === true, 'lo demás se trata como un fallo de red (TypeError), igual que fetch')
  ok(respuestaDeError(null).red === true, 'sin error legible, fallo de red, nunca un 200')

  const app = leer('../src/lib/datosApp.js').replace(/^\s*\/\/.*$/gm, '')
  ok(/getBytes/.test(app) && !/getDownloadURL|getBlob\(|getStream/.test(app), 'baja con getBytes y nunca con una dirección de descarga (una dirección sirve sin sesión)')
  ok(/esperarSesion\(\)/.test(app) && app.indexOf('await esperarSesion()') < app.indexOf('agotado(limiteMs)'), 'espera a que haya sesión y el reloj del límite empieza después')

  // Ningún lector de la app vuelve al repositorio público.
  const lib = new URL('../src/lib/', import.meta.url)
  let lectores = 0
  for (const f of readdirSync(lib)) {
    if (!/^use.*\.js$/.test(f)) continue
    const t = readFileSync(new URL(f, lib), 'utf8')
    const codigo = t.replace(/^\s*\/\/.*$/gm, '')
    ok(!/raw\.githubusercontent\.com/.test(codigo), `${f} no lee de la rama pública`)
    if (/pedirDato\(/.test(codigo)) lectores++
  }
  ok(lectores >= 8, `los lectores piden con pedirDato (${lectores}); si fueran 0, esta comprobación no miraría nada`)

  // El banco de grabación no tiene sesión: dobla `datosApp` y sirve los archivos.
  const vc = leer('./videos/vite.config.js')
  const dob = leer('./videos/dobles.js')
  ok(/'\/lib\/datosApp'/.test(vc), 'el banco de los videos dobla datosApp')
  ok(/export async function pedirDato/.test(dob), 'el doble tiene el mismo nombre')
}

if (mal) {
  console.log(`\n✗ ${mal} comprobaciones fallaron\n`)
  process.exit(1)
}
console.log('\n✓ todo bien\n')
