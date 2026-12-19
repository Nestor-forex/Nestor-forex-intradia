// Prepara las lecciones de PAGO de ESTA app para subirlas a Firebase
// (2026-12-18, la caja fuerte A).
//
//     node scripts/evaluar-curso.mjs <salida.json>
//
// Necesita `src/lib/curso/pago.js`, que NO está en este repositorio: lo copia
// el workflow «Publicar el curso cerrado» desde el repositorio privado
// `nestor-forex-curso`. Se evalúa con el código de ESTA app (sus números, su
// `APP`), igual que las lecciones gratis.
//
// ⚠️ NO IMPRIME NINGÚN TEXTO DE UNA LECCIÓN. Los registros de GitHub Actions de
// un repositorio público los ve cualquiera: aquí solo salen ids y cuentas.
//
// Comprueba antes de escribir, y si algo no cuadra no escribe nada:
//  - cada lección marcada `pago: true` en `es.js` tiene su cuerpo, y no sobra
//    ninguno;
//  - el título del cuerpo es el mismo que el de `es.js`;
//  - el cuerpo pasa por JSON sin perder nada (ni funciones ni `undefined`);
//  - ninguna lección gratis está en el archivo de pago.
//
// Este archivo es GEMELO.

import { existsSync, writeFileSync } from 'node:fs'
import { APP } from '../src/lib/identidad.js'
import { LECCIONES, GRATIS, PRUEBA_EXTRA, VIDEOS_PUBLICOS, esPago, videoDePrueba } from '../src/lib/curso.js'
import { herramientasDe } from '../src/lib/curso/herramientas.js'

const salida = process.argv[2]
const rutaPago = new URL('../src/lib/curso/pago.js', import.meta.url)

function falla(msg) {
  console.error(`✗ ${msg}`)
  process.exit(1)
}

/** Las rutas de un valor que no sobreviven a JSON (funciones, undefined, NaN…). */
export function noSobreviven(x, ruta = '') {
  if (x === undefined || typeof x === 'function' || typeof x === 'symbol' || typeof x === 'bigint') return [ruta || '(raíz)']
  if (typeof x === 'number' && !Number.isFinite(x)) return [ruta || '(raíz)']
  if (Array.isArray(x)) return x.flatMap((v, i) => noSobreviven(v, `${ruta}[${i}]`))
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => noSobreviven(v, ruta ? `${ruta}.${k}` : k))
  return []
}

async function main() {
  if (!salida) falla('falta la ruta del archivo de salida')
  if (!existsSync(rutaPago)) falla('no está src/lib/curso/pago.js (lo copia el workflow desde el repositorio privado)')

  const { LECCIONES_PAGO } = await import(rutaPago)
  const marcadas = Object.keys(LECCIONES).filter(esPago)
  const traidas = Object.keys(LECCIONES_PAGO ?? {})

  const faltan = marcadas.filter((id) => !traidas.includes(id))
  const sobran = traidas.filter((id) => !marcadas.includes(id))
  if (faltan.length) falla(`faltan en pago.js: ${faltan.join(', ')}`)
  if (sobran.length) falla(`pago.js trae lecciones que es.js no marca como de pago: ${sobran.join(', ')}`)
  const gratisEnPago = traidas.filter((id) => GRATIS.includes(id))
  if (gratisEnPago.length) falla(`pago.js trae lecciones GRATIS: ${gratisEnPago.join(', ')}`)

  for (const id of traidas) {
    if (LECCIONES_PAGO[id].titulo !== LECCIONES[id].titulo) falla(`${id}: el título no coincide con el de es.js`)
    const malos = noSobreviven(LECCIONES_PAGO[id])
    if (malos.length) falla(`${id}: no se puede guardar tal cual (${malos.slice(0, 3).join(', ')})`)
    for (const campo of ['objetivo', 'explicacion', 'noDice', 'hazlo', 'preguntas']) {
      if (LECCIONES_PAGO[id][campo] == null) falla(`${id}: le falta «${campo}»`)
    }
  }

  // Los videos que tienen que estar CERRADOS en Storage: los de las lecciones
  // de pago y los de las herramientas de esta app.
  const videosCerrados = [
    ...traidas.map((id) => LECCIONES_PAGO[id].video?.archivo),
    ...herramientasDe(APP).map((h) => h.video?.archivo),
  ].filter(Boolean)
  const cerradosPublicos = videosCerrados.filter((v) => VIDEOS_PUBLICOS.includes(v))
  if (cerradosPublicos.length) falla(`videos que serían a la vez públicos y cerrados: ${cerradosPublicos.join(', ')}`)

  // Desde el 2026-12-19, en DOS partes (`curso.js`, `PRUEBA_EXTRA`): las que
  // también se abren en la prueba gratis van a `cursoPrueba/{app}` y sus
  // videos (con los de las herramientas) a `cursoPrueba/{app}/videos/`; las
  // demás, a `curso/{app}`, que solo lee quien tiene un plan de pago.
  const deLaPrueba = traidas.filter((id) => PRUEBA_EXTRA.includes(id))
  const soloPago = traidas.filter((id) => !PRUEBA_EXTRA.includes(id))
  const faltanPrueba = PRUEBA_EXTRA.filter((id) => !traidas.includes(id))
  if (faltanPrueba.length) falla(`lecciones de la prueba que no están en pago.js: ${faltanPrueba.join(', ')}`)
  const unicos = [...new Set(videosCerrados)]
  const json = JSON.stringify(Object.fromEntries(soloPago.map((id) => [id, LECCIONES_PAGO[id]])))
  const jsonPrueba = JSON.stringify(Object.fromEntries(deLaPrueba.map((id) => [id, LECCIONES_PAGO[id]])))
  writeFileSync(salida, JSON.stringify({
    app: APP,
    lecciones: soloPago.length,
    json,
    leccionesPrueba: deLaPrueba.length,
    jsonPrueba,
    videosCerrados: unicos.filter((v) => !videoDePrueba(v)),
    videosPrueba: unicos.filter((v) => videoDePrueba(v)),
    videosPublicos: VIDEOS_PUBLICOS,
  }))
  console.log(`✓ ${APP}: ${soloPago.length} lecciones solo de pago (${Math.round(json.length / 1024)} KB) · ${deLaPrueba.length} también en la prueba · ${unicos.length} videos cerrados`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => falla(e.message))
}
