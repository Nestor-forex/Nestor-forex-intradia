// Comprueba los planes de suscripción (`src/lib/planes.js`). GEMELO.
// Sin internet: `node scripts/prueba-planes.mjs`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  DIAS_PRUEBA,
  FUNDADORES_MAX,
  PLANES,
  PLANES_ELEGIBLES,
  consultasDe,
  contarFundadores,
  internetPermitido,
  planDe,
  quedanPuestosFundador,
  tieneAcceso,
} from '../src/lib/planes.js'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (r) => readFileSync(join(raiz, r), 'utf8')
let fallos = 0
const ok = (c, m) => {
  console.log(`${c ? '✓' : '✗'} ${m}`)
  if (!c) fallos++
}

console.log('— 1. Lo que decidió Néstor (2026-12-14 y 2026-12-15) —')
ok(PLANES.completa.consultas === 8, 'la plataforma completa trae 8 preguntas al Asistente')
ok(PLANES.swing.consultas === 5 && PLANES.intradia.consultas === 5, 'una sola app trae 5')
ok(PLANES.prueba.consultas === 2, 'la prueba gratis trae 2')
ok(PLANES.prueba.internet === false, 'la prueba gratis NO busca en internet')
ok(PLANES.completa.internet && PLANES.swing.internet && PLANES.intradia.internet, 'los planes de pago sí')
ok(DIAS_PRUEBA === 14, 'la prueba dura 14 días')
ok(FUNDADORES_MAX === 100, 'fundadores: los 100 primeros')
ok(!PLANES_ELEGIBLES.includes('prueba'), 'la prueba no se elige en la lista: tiene su botón, que pone la fecha de fin')

console.log('— 2. Qué app abre cada plan —')
const ap = (plan, estado = 'aprobado') => ({ estado, ...(plan === undefined ? {} : { plan }) })
ok(tieneAcceso(ap('completa'), 'swing') && tieneAcceso(ap('completa'), 'intradia'), 'la completa abre las dos')
ok(tieneAcceso(ap('swing'), 'swing') && !tieneAcceso(ap('swing'), 'intradia'), 'Swing solo abre Swing')
ok(tieneAcceso(ap('intradia'), 'intradia') && !tieneAcceso(ap('intradia'), 'swing'), 'Intradía solo abre Intradía')
ok(tieneAcceso(ap('prueba'), 'swing') && tieneAcceso(ap('prueba'), 'intradia'), 'la prueba abre las dos')
ok(!tieneAcceso(ap('completa', 'pendiente'), 'swing'), 'sin aprobar no abre nada, tenga el plan que tenga')
ok(!tieneAcceso(ap('completa', 'retirado'), 'swing'), 'retirado no abre nada')
ok(!tieneAcceso(null, 'swing'), 'sin ficha no abre nada')

console.log('— 3. Los de antes y los valores raros —')
ok(planDe({ estado: 'aprobado' }) === 'completa', 'una ficha SIN plan es la completa (los miembros de antes no pierden nada)')
ok(planDe({ plan: null }) === 'completa' && planDe({ plan: '' }) === 'completa', 'null o vacío también')
ok(tieneAcceso(ap(undefined), 'swing') && tieneAcceso(ap(undefined), 'intradia'), 'y abre las dos')
ok(planDe({ plan: 'premium' }) === null, 'un plan que no se reconoce NO es ninguno')
ok(!tieneAcceso(ap('premium'), 'swing') && !tieneAcceso(ap('premium'), 'intradia'), 'y no abre nada (abrir de más regala el producto)')
ok(planDe({ plan: 'toString' }) === null && planDe({ plan: '__proto__' }) === null, 'los nombres heredados de los objetos no cuentan como planes')
ok(consultasDe(ap('premium')) === 0, 'y no da preguntas al Asistente')
ok(!internetPermitido(ap('premium')), 'ni internet')
ok(consultasDe(ap(undefined)) === 8, 'una ficha sin plan da las 8 de la completa')

console.log('— 4. Los fundadores —')
const gente = (n) => Array.from({ length: n }, () => ({ fundador: true }))
ok(contarFundadores([{ fundador: true }, { fundador: false }, {}, null]) === 1, 'solo cuenta `fundador: true`')
ok(contarFundadores([{ fundador: 'true' }]) === 0, 'un texto no cuenta como marca')
ok(quedanPuestosFundador(gente(99)), 'con 99 queda un puesto')
ok(!quedanPuestosFundador(gente(100)), 'con 100 se cierra')

console.log('— 5. Cableado —')
const auth = leer('src/lib/useAuthUser.js')
ok(/tieneAcceso\(perfil, APP\)/.test(auth), 'la entrada de la app pregunta por el plan de ESTA app')
ok(/'sinPlan'/.test(auth), 'y tiene su estado propio cuando el plan es de la otra app')
const app = leer('src/App.jsx')
ok(/perfilEstado === 'sinPlan'/.test(app) && /<SinPlan/.test(app), 'App.jsx enseña la pantalla de «tu plan no incluye esta app»')
const mt = leer('src/components/MiembrosTab.jsx')
ok(/PLANES_ELEGIBLES/.test(mt) && /onDarPrueba/.test(mt) && /onFundador/.test(mt), 'la pestaña Miembros deja elegir plan, dar la prueba y marcar fundador')
const um = leer('src/lib/useMembers.js')
ok(/extender\(null, hoyUTC\(\), DIAS_PRUEBA\)/.test(um), 'la prueba se da CON fecha de fin (14 días)')
const reglas = leer('../firestore.rules')
ok(/'completa', 'swing', 'intradia', 'prueba'/.test(reglas), 'las reglas de Firestore solo aceptan los cuatro planes')

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
