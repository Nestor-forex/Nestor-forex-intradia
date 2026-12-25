// Comprobaciones del espejo de los datos en Storage (la opción B, 2026-12-25),
// sin internet. Ver `lib/espejo-datos.mjs`.
//
//   node scripts/prueba-espejo-datos.mjs
//
// Es GEMELO.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { CARPETAS_ESPEJO, archivosAEspejar, md5, rutaStorage, tipoDe } from './lib/espejo-datos.mjs'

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
    'respaldo-historial.yml': 'escribe en la rama `respaldos`, no en `datos`',
  }
  const nombres = {}
  let escritores = 0
  for (const f of archivos) {
    const t = readFileSync(new URL(f, dir), 'utf8')
    const nombre = (t.match(/^name:\s*(.+)$/m) ?? [])[1]?.trim()
    nombres[nombre] = f
    if (!/ref: datos/.test(t) || !/git push/.test(t) || FUERA[f]) continue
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

if (mal) {
  console.log(`\n✗ ${mal} comprobaciones fallaron\n`)
  process.exit(1)
}
console.log('\n✓ todo bien\n')
