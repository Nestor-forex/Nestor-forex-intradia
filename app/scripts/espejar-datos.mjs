// El espejo de la rama `datos` en Storage (la opción B, 2026-12-25). Ver
// `lib/espejo-datos.mjs` para el porqué.
//
//   node scripts/espejar-datos.mjs --dir ../datos             (solo mirar)
//   node scripts/espejar-datos.mjs --dir ../datos --aplicar   (copiar)
//   node scripts/espejar-datos.mjs --cors --aplicar           (deja al navegador leerlos)
//
// Necesita FIREBASE_SERVICE_ACCOUNT. Copia solo lo que cambió: si el md5 del
// archivo es el mismo que el de Storage, no lo vuelve a subir.
//
// ⚠️ No imprime el contenido de ningún archivo: los registros de Actions de un
// repositorio público los puede leer cualquiera, y lo que se está cerrando es
// justo ese contenido.
//
// Es GEMELO: la app sale de `identidad.js`.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { leerCuentaDeServicio, pedirToken } from './lib/firestore-rest.mjs'
import { archivosAEspejar, md5, rutaStorage, tipoDe } from './lib/espejo-datos.mjs'
import { APP } from '../src/lib/identidad.js'

const AMBITO_ESCRIBIR = 'https://www.googleapis.com/auth/devstorage.read_write'
const AMBITO_ALMACEN = 'https://www.googleapis.com/auth/devstorage.full_control'
const APLICAR = process.argv.includes('--aplicar')

// Las direcciones desde donde el navegador puede leer los datos: las dos apps
// publicadas y el servidor de pruebas local. Nada más.
export const ORIGENES_CORS = Object.freeze(['https://nestor-forex.github.io', 'http://localhost:5173', 'http://localhost:4173'])

function argumento(nombre) {
  const i = process.argv.indexOf(nombre)
  return i > -1 ? process.argv[i + 1] : null
}

function almacen() {
  const m = readFileSync(new URL('../.env.production', import.meta.url), 'utf8').match(/^VITE_FIREBASE_STORAGE_BUCKET=(.+)$/m)
  return m ? m[1].trim() : null
}

function listar(dir) {
  const salida = []
  for (const carpeta of readdirSync(dir, { withFileTypes: true })) {
    if (!carpeta.isDirectory() || carpeta.name.startsWith('.')) continue
    for (const a of readdirSync(join(dir, carpeta.name), { withFileTypes: true })) {
      if (a.isFile()) salida.push(`${carpeta.name}/${a.name}`)
    }
  }
  return salida
}

async function copiar(token, bucket, ruta, buf, tipo) {
  const enc = encodeURIComponent(ruta)
  const cab = { authorization: `Bearer ${token}` }
  const ya = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${enc}`, { headers: cab })
  if (ya.ok) {
    const hay = await ya.json()
    // Igual de contenido pero sin «no-store» (una copia de antes) se vuelve a subir.
    if (hay.md5Hash === md5(buf) && hay.cacheControl === 'no-store') return 'igual'
  } else if (ya.status !== 404) {
    throw new Error(`no se pudo mirar ${ruta} (${ya.status})`)
  }
  if (!APLICAR) return 'copiaría'
  // Sin «ficha de descarga» a propósito (ver la cabecera del lib). Y que nadie
  // lo guarde en caché por el camino: un dato viejo se leería como de hoy.
  // Los metadatos van EN la subida (multipart), no en un PATCH aparte: así es
  // una sola escritura y basta con el permiso de crear objetos. Un PATCH
  // posterior dio 403 en producción (2026-12-25).
  const meta = JSON.stringify({ name: ruta, contentType: tipo, cacheControl: 'no-store' })
  const corte = `espejo${md5(buf).replace(/[^A-Za-z0-9]/g, '')}`
  const cuerpo = Buffer.concat([
    Buffer.from(`--${corte}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${corte}\r\ncontent-type: ${tipo}\r\n\r\n`),
    buf,
    Buffer.from(`\r\n--${corte}--\r\n`),
  ])
  const r = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=multipart`, {
    method: 'POST',
    headers: { ...cab, 'content-type': `multipart/related; boundary=${corte}` },
    body: cuerpo,
  })
  if (!r.ok) throw new Error(`no se pudo copiar ${ruta} (${r.status}): ${(await r.text()).slice(0, 200)}`)
  const hecho = await r.json()
  if (hecho.cacheControl !== 'no-store') throw new Error(`${ruta} se copió sin «no-store»: no sigo`)
  return 'copiado'
}

async function ponerCors(cuenta, bucket) {
  const token = await pedirToken(cuenta, AMBITO_ALMACEN)
  const cors = [{ origin: [...ORIGENES_CORS], method: ['GET'], responseHeader: ['Content-Type', 'Authorization'], maxAgeSeconds: 3600 }]
  console.log(`Orígenes que podrán leer: ${ORIGENES_CORS.join(' · ')}`)
  if (!APLICAR) {
    console.log('MODO: solo mirar (sin --aplicar no se cambia nada).')
    return
  }
  const r = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}?fields=cors`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ cors }),
  })
  if (!r.ok) throw new Error(`no se pudo poner el CORS (${r.status}): ${(await r.text()).slice(0, 300)}`)
  console.log('✓ CORS puesto: el navegador ya puede leer los datos con la sesión del miembro.')
}

async function main() {
  const cuenta = leerCuentaDeServicio()
  if (!cuenta) throw new Error('falta el secreto FIREBASE_SERVICE_ACCOUNT')
  const bucket = almacen()
  if (!bucket) throw new Error('no encuentro VITE_FIREBASE_STORAGE_BUCKET en .env.production')

  if (process.argv.includes('--cors')) return ponerCors(cuenta, bucket)

  const dir = argumento('--dir')
  if (!dir || !existsSync(dir)) throw new Error('falta --dir con la rama `datos` descargada')
  const archivos = archivosAEspejar(listar(resolve(dir)))
  console.log(`Espejo de los datos de ${APP} → Storage ${bucket}/datos/${APP}/ · ${APLICAR ? 'COPIANDO' : 'solo mirar'}`)
  if (!archivos.length) throw new Error('la rama no trae ningún archivo que copiar: algo va mal, no sigo')

  const token = await pedirToken(cuenta, AMBITO_ESCRIBIR)
  const cuenta_ = { igual: 0, copiado: 0, copiaría: 0 }
  for (const a of archivos) {
    const buf = readFileSync(join(dir, a))
    const estado = await copiar(token, bucket, rutaStorage(APP, a), buf, tipoDe(a))
    cuenta_[estado]++
    if (estado !== 'igual') console.log(`  ${estado === 'copiado' ? '↑' : '·'} ${a} (${(buf.length / 1024).toFixed(1)} KB)`)
  }
  console.log(`✓ ${archivos.length} archivos: ${cuenta_.copiado} copiados, ${cuenta_.igual} iguales${APLICAR ? '' : `, ${cuenta_['copiaría']} se copiarían`}.`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`✗ ${e.message}`)
    process.exit(1)
  })
}
