// Comprueba el recorrido de bienvenida (2026-12-02). Sin internet:
//
//     node scripts/prueba-recorrido.mjs
//
// GEMELO: es igual en las dos apps. Vigila lo que se rompería sin dar ningún
// error: una pantalla sin su texto (un `t()` sin clave sale en blanco), el aviso
// de que no son señales movido de sitio, el 150 escrito a mano, un destino que
// no existe en la app, el recorrido escrito y no enchufado, y la cabecera que
// vuelve a empujar el botón «Salir» fuera de la pantalla.

import { readFileSync } from 'node:fs'
import es from '../src/lib/i18n/textos/es.js'
import en from '../src/lib/i18n/textos/en.js'

let mal = 0
const comprobar = (bien, que) => {
  console.log(`  ${bien ? '✓' : '✗ MAL'} ${que}`)
  if (!bien) mal++
}
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8')
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

// localStorage de mentira, para poder probar lo que se guarda en el teléfono.
const guardado = new Map()
let rompeGuardar = false
globalThis.localStorage = {
  getItem: (k) => {
    if (rompeGuardar) throw new Error('bloqueado')
    return guardado.has(k) ? guardado.get(k) : null
  },
  setItem: (k, v) => {
    if (rompeGuardar) throw new Error('bloqueado')
    guardado.set(k, String(v))
  },
}

const R = await import('../src/lib/recorrido.js')
const { clave } = await import('../src/lib/identidad.js')

console.log('\n1. El orden de las pantallas')
comprobar(R.PASOS_RECORRIDO[0] === 'bienvenida', 'empieza por la bienvenida')
comprobar(R.PASOS_RECORRIDO[1] === 'noSenales', 'el aviso de que NO son señales va segundo, antes de enseñar ninguna pestaña')
comprobar(R.PASOS_RECORRIDO.length >= 4 && R.PASOS_RECORRIDO.length <= 8, `son pocas pantallas (${R.PASOS_RECORRIDO.length})`)

console.log('\n2. Cada pantalla tiene su texto en español')
const rec = es.recorrido || {}
for (const id of R.PASOS_RECORRIDO) {
  comprobar(rec[`${id}T`] != null, `recorrido.${id}T existe`)
  if (id !== 'pestanas') comprobar(rec[`${id}X`] != null, `recorrido.${id}X existe`)
}
for (const p of R.PESTANAS_RECORRIDO) {
  comprobar(rec[p.texto] != null, `recorrido.${p.texto} existe`)
  comprobar(es.nav?.[p.nav] != null, `nav.${p.nav} existe (el nombre de la pestaña se lee de ahí)`)
}
for (const d of R.DESTINOS_RECORRIDO) comprobar(rec[d.texto] != null, `recorrido.${d.texto} existe`)
for (const k of ['deTotal', 'saltar', 'atras', 'siguiente', 'terminar', 'verOtraVez']) comprobar(rec[k] != null, `recorrido.${k} existe`)

console.log('\n3. Las pestañas y los destinos existen de verdad en esta app')
const nav = leer('src/components/BottomNav.jsx')
for (const p of R.PESTANAS_RECORRIDO) comprobar(nav.includes(`clave: 'nav.${p.nav}'`), `la barra de abajo tiene «${p.nav}»`)
const app = leer('src/App.jsx')
for (const d of R.DESTINOS_RECORRIDO) comprobar(app.includes(`tab === '${d.tab}'`), `la app tiene la pestaña «${d.tab}» a la que lleva el recorrido`)

console.log('\n4. El listón de 150 se LEE, no se escribe')
const comp = leer('src/components/Recorrido.jsx')
const textoAviso = typeof rec.noSenalesX === 'function' ? rec.noSenalesX({ liston: 777 }) : ''
comprobar(textoAviso.includes('777'), 'el aviso pone el número que recibe')
comprobar(/import\s*\{[^}]*OPS_PARA_CREER[^}]*\}\s*from\s*'\.\.\/lib\/sombra'/.test(comp), 'la pantalla importa OPS_PARA_CREER de sombra.js')
comprobar(!/\b150\b/.test(sinComentarios(comp)), 'la pantalla no lleva el 150 escrito en el código')

console.log('\n5. No dice compra ni vende, ni recomienda nada')
const prohibido = /\b(compr|vend|buy\b|sell\b|recomend|recommend|te conviene|you should)/i
const textos = (dic) =>
  Object.entries(dic.recorrido || {}).map(([k, v]) => [k, typeof v === 'function' ? v({ n: 1, total: 6, app: 'APP', liston: 150, riesgo: 'R', barrido: 'B', pasos: 'P', curso: 'C' }) : v])
for (const [k, v] of [...textos(es), ...textos(en)]) {
  if (prohibido.test(v)) comprobar(false, `recorrido.${k} no dice compra/vende ni recomienda («${v.match(prohibido)[0]}»)`)
}
comprobar(true, 'revisados los textos en español e inglés')

console.log('\n6. Enchufado en la app y en el curso')
comprobar(/import Recorrido from '\.\/components\/Recorrido'/.test(app), 'App.jsx importa el recorrido')
comprobar(/<Recorrido[\s\S]{0,80}onCerrar=/.test(app), 'App.jsx lo pinta')
comprobar(/useState\(\(\) => !recorridoVisto\(\)\)/.test(app), 'sale solo si no se ha visto en este aparato')
// Desde el 2026-12-16 lleva además «y ya aceptó el aviso» en medio (ver
// `prueba-aceptacion.mjs`): por eso se mira la línea entera y no las dos
// condiciones pegadas.
comprobar(/perfilEstado === 'aprobado' &&[^\n]*verRecorrido &&/.test(app), 'solo para quien ya está aprobado')
comprobar(/<Curso\s+uid=[\s\S]{0,400}?onRecorrido=/.test(app), 'el curso recibe cómo volver a abrirlo')
const curso = leer('src/components/Curso.jsx')
comprobar(/recorrido\.verOtraVez/.test(curso), 'el curso tiene el botón de volver a ver la bienvenida')
comprobar(/marcarRecorrido\(\)/.test(comp), 'al cerrar se marca como visto')

console.log('\n7. Lo que se guarda en el teléfono')
guardado.clear()
comprobar(R.recorridoVisto() === false, 'sin nada guardado: no se ha visto (se enseña)')
comprobar(R.marcarRecorrido() === true && R.recorridoVisto() === true, 'al marcarlo, ya se ha visto')
comprobar(guardado.has(clave('recorrido_visto')), `se guarda con el prefijo de esta app (${clave('recorrido_visto')})`)
rompeGuardar = true
comprobar(R.recorridoVisto() === false, 'si el teléfono no deja leer: se enseña (ante la duda, se enseña)')
comprobar(R.marcarRecorrido() === false, 'si no deja guardar, no revienta')
rompeGuardar = false

console.log('\n8. La cabecera no empuja los botones fuera de la pantalla')
const cab = sinComentarios(leer('src/components/Header.jsx'))
comprobar(/minWidth:\s*0/.test(cab), 'el bloque del nombre puede encogerse (minWidth: 0)')
comprobar((cab.match(/textOverflow:\s*'ellipsis'/g) || []).length >= 1, 'el correo se recorta con puntos suspensivos')
comprobar(/flexShrink:\s*0/.test(cab), 'los botones no se encogen')

console.log(mal ? `\n✗ ${mal} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(mal ? 1 : 0)
