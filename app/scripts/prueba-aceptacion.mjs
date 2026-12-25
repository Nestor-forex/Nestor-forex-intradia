// Comprueba el aviso que se acepta al entrar (2026-12-16). Sin internet:
//
//     node scripts/prueba-aceptacion.mjs
//
// GEMELO: es igual en las dos apps. Vigila lo que se rompería sin dar ningún
// error: un aviso que se da por aceptado sin estarlo, un punto sin texto (un
// `t()` sin clave sale en blanco), el 150 escrito a mano, una pantalla que se
// puede saltar, un botón que se enciende sin la casilla, el recorrido que sale
// antes del aviso, y unas reglas que dejarían escribirse otra fecha.

import { readFileSync } from 'node:fs'
import es from '../src/lib/i18n/textos/es.js'
import { PUNTOS_AVISO, VERSION_AVISO, avisoAceptado, fechaAceptacion } from '../src/lib/aceptacion.js'

let mal = 0
const comprobar = (bien, que) => {
  console.log(`  ${bien ? '✓' : '✗ MAL'} ${que}`)
  if (!bien) mal++
}
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8')
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

console.log('\n1. ¿Cuándo cuenta como aceptado? Ante la duda, NO')
comprobar(/^\d{4}-\d{2}-\d{2}$/.test(VERSION_AVISO), `la versión es una fecha (${VERSION_AVISO})`)
comprobar(avisoAceptado({ aviso: { version: VERSION_AVISO } }) === true, 'con la versión de hoy, sí')
comprobar(avisoAceptado({ aviso: { version: '2000-01-01' } }) === false, 'con otra versión, no (se vuelve a pedir)')
comprobar(avisoAceptado({}) === false, 'una ficha sin aviso, no')
comprobar(avisoAceptado(null) === false, 'sin ficha, no')
comprobar(avisoAceptado({ aviso: true }) === false, 'con basura dentro, no')
comprobar(avisoAceptado({ aviso: VERSION_AVISO }) === false, 'con la versión suelta (sin el objeto), no')

console.log('\n2. La fecha: la del servidor, o nada')
const d = new Date('2026-12-16T15:00:00Z')
comprobar(fechaAceptacion({ aviso: { el: { toDate: () => d } } })?.getTime() === d.getTime(), 'lee un Timestamp de Firestore')
comprobar(fechaAceptacion({ aviso: { el: { seconds: d.getTime() / 1000 } } })?.getTime() === d.getTime(), 'lee uno ya plano (seconds)')
comprobar(fechaAceptacion({ aviso: { version: VERSION_AVISO } }) === null, 'sin hora, null (nunca una fecha inventada)')
comprobar(fechaAceptacion({ aviso: { el: 'ayer' } }) === null, 'con texto, null')

console.log('\n3. Los textos existen (un `t()` sin clave sale en blanco)')
const claves = [...PUNTOS_AVISO, 'titulo', 'intro', 'casilla', 'boton', 'salir', 'guardando', 'error', 'nota', 'miembroSi', 'miembroNo']
for (const k of claves) comprobar(es.acepta?.[k] != null, `acepta.${k}`)
const exp = es.acepta.experimentos({ liston: 999 })
comprobar(exp.includes('999'), 'el listón entra por el hueco, no escrito a mano')
comprobar(!/\bcuando\b/i.test(exp), 'dice «mientras», nunca «cuando» un experimento pase (no promete)')
comprobar(!/garantiz/i.test(JSON.stringify(Object.values(es.acepta).map((v) => (typeof v === 'function' ? v({ app: 'X', liston: 1 }) : v)))), 'no usa «garantiza» (ni en lo que niega)')

console.log('\n3b. La autorización de enviar los datos a otros países (2026-12-25)')
comprobar(VERSION_AVISO >= '2026-12-25', 'la versión se subió al añadir la autorización (todos la vuelven a aceptar)')
comprobar(PUNTOS_AVISO.includes('datos'), 'el aviso tiene el punto `datos`')
comprobar(/autorizo/i.test(es.acepta.datos) && /Estados Unidos/.test(es.acepta.datos) && /otros países/.test(es.acepta.datos), 'el punto dice que autoriza, y a dónde (Estados Unidos y otros países)')
comprobar(/inteligencia artificial/.test(es.acepta.datos) && /nombre ni mi correo/.test(es.acepta.datos), 'nombra al proveedor de IA (sin su nombre) y dice que al Asistente no van el nombre ni el correo')
comprobar(/autorizo/i.test(es.acepta.casilla), 'la casilla misma dice «autorizo»: la autorización es expresa, no se da por leída')
const QUIEN = /qwen|alibaba|openrouter|deepseek|openai|anthropic/i
comprobar(!QUIEN.test(es.acepta.datos + es.acepta.casilla), 'no nombra la empresa del modelo de IA')

console.log('\n4. La pantalla: no se salta y el botón espera a la casilla')
const pantalla = sinComentarios(leer('src/components/AceptarAviso.jsx'))
comprobar(/type="checkbox"/.test(pantalla), 'tiene una casilla')
comprobar(/disabled=\{!marcada/.test(pantalla), 'el botón está apagado mientras no se marca')
comprobar(!/Escape/.test(pantalla), 'Escape no la cierra')
comprobar(!/saltar/i.test(pantalla), 'no hay botón de «Saltar»')
comprobar(/OPS_PARA_CREER/.test(pantalla) && !/\b150\b/.test(pantalla), 'el listón se lee de sombra.js, no está escrito')
comprobar(/PUNTOS_AVISO\.map/.test(pantalla), 'pinta todos los puntos de la lista')
comprobar(/sinPermiso/.test(pantalla) && /onAceptadoLocal/.test(pantalla), 'si faltan las reglas, deja entrar esta vez en vez de dejar fuera a todos')

console.log('\n5. Enchufado, y ANTES que el recorrido')
const app = sinComentarios(leer('src/App.jsx'))
const iAviso = app.indexOf('<AceptarAviso')
const iRec = app.indexOf('<Recorrido')
comprobar(iAviso > 0, 'App.jsx pinta el aviso')
comprobar(iAviso > 0 && iRec > iAviso, 'el aviso va antes que el recorrido')
const lineaRec = app.slice(app.lastIndexOf('{authUser', iRec), iRec)
comprobar(/avisoAceptado\(perfil\)/.test(lineaRec), 'el recorrido solo sale con el aviso aceptado')
const lineaAviso = app.slice(app.lastIndexOf('{authUser', iAviso), iAviso)
comprobar(/perfilEstado === 'aprobado'/.test(lineaAviso) && /!avisoAceptado\(perfil\)/.test(lineaAviso), 'el aviso sale a quien está aprobado y no lo ha aceptado')
const miembros = sinComentarios(leer('src/components/MiembrosTab.jsx'))
comprobar(/fechaAceptacion\(u\)/.test(miembros), 'Miembros enseña la fecha en que cada uno lo aceptó')

console.log('\n6. Las reglas de Firestore')
const reglas = leer('../firestore.rules')
comprobar(/'aviso'\]\)/.test(reglas), '`aviso` está en la lista de lo que la persona puede escribir')
comprobar(/aviso\.el == request\.time/.test(reglas), 'la hora tiene que ser la del servidor')
comprobar(/aviso\.keys\(\)\.hasOnly\(\['version', 'el'\]\)/.test(reglas), 'solo la versión y la hora, nada más')
const guardar = sinComentarios(leer('src/lib/useAceptarAviso.js'))
comprobar(/serverTimestamp\(\)/.test(guardar), 'la app guarda la hora del servidor (la única que las reglas aceptan)')

console.log('\n7. Los videos no lo enseñan (si no, taparía la pantalla en todos)')
const dobles = leer('scripts/videos/dobles.js')
comprobar(/\{ aviso: \{ version: VERSION_AVISO \} \}/.test(dobles), 'el usuario de ejemplo ya lo aceptó (salvo con ?aviso=pendiente)')

console.log(mal ? `\n✗ ${mal} comprobaciones fallan` : '\n✓ todo bien')
process.exit(mal ? 1 : 0)
