// Comprueba los planes de suscripción (`src/lib/planes.js`). GEMELO.
// Sin internet: `node scripts/prueba-planes.mjs`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  DIAS_EXTRA_FUNDADOR,
  DIAS_PRUEBA,
  FUNDADORES_MAX,
  PREFIJOS_NUMERO,
  contarMiembros,
  esNumeroValido,
  formatoNumero,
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
ok(DIAS_PRUEBA === 7, 'la prueba dura 7 días (bajó de 14 el 2026-12-15)')
ok(DIAS_EXTRA_FUNDADOR === 7, 'los fundadores reciben una semana más de uso')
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
ok(/extender\(null, hoyUTC\(\), DIAS_PRUEBA\)/.test(um), 'la prueba se da CON fecha de fin')
const reglas = leer('../firestore.rules')
ok(/'completa', 'swing', 'intradia', 'prueba'/.test(reglas), 'las reglas de Firestore solo aceptan los cuatro planes')

ok(/semanaExtra !== true/.test(um) && /DIAS_EXTRA_FUNDADOR/.test(um), 'la semana extra del fundador se da UNA sola vez')
ok(/runTransaction/.test(um) && /contadores', 'suscriptores'/.test(um), 'el número sale de un contador, dentro de una transacción')
ok(/!ficha\.numero/.test(um), 'y solo si todavía no tiene número (lo conserva para siempre)')
ok(/numero\.matches\('\^N\[FSI\]\[0-9\]\{4,\}\$'\)/.test(reglas), 'las reglas exigen la forma del número')
ok(/request\.resource\.data\.numero == resource\.data\.numero/.test(reglas), 'y que una vez puesto no cambie')
ok(/match \/contadores\/suscriptores/.test(reglas), 'el contador solo lo toca el administrador')
ok(/contarMiembros/.test(mt) && /miembros\.conteo\./.test(mt), 'Miembros enseña cuántos hay, activos e inactivos')
ok(/u\.numero/.test(mt), 'y el número de cada uno')

console.log('— 6. El número de suscriptor —')
ok(PREFIJOS_NUMERO.completa === 'NF' && PREFIJOS_NUMERO.swing === 'NS' && PREFIJOS_NUMERO.intradia === 'NI', 'NF completa, NS Swing, NI Intradía (los que pidió Néstor)')
ok(!('prueba' in PREFIJOS_NUMERO), 'la prueba gratis no da número')
ok(formatoNumero('NF', 1) === 'NF0001' && formatoNumero('NS', 42) === 'NS0042', 'cuatro cifras: NF0001, NS0042')
ok(formatoNumero('NI', 12345) === 'NI12345', 'pasado 9999 sigue creciendo')
ok(formatoNumero('NX', 1) === null && formatoNumero('NF', 0) === null && formatoNumero('NF', 1.5) === null, 'nada raro sale como número')
ok(esNumeroValido('NF0001') && !esNumeroValido('NF001') && !esNumeroValido('nf0001') && !esNumeroValido(1), 'la misma forma que exigen las reglas')

console.log('— 7. Cuántos hay —')
const lista = [
  { email: 'admin@x.com', estado: 'aprobado' },
  { email: 'a@x.com', estado: 'aprobado', plan: 'completa' },
  { email: 'b@x.com', estado: 'aprobado', plan: 'swing' },
  { email: 'c@x.com', estado: 'aprobado' },
  { email: 'd@x.com', estado: 'aprobado', plan: 'prueba' },
  { email: 'e@x.com', estado: 'pendiente' },
  { email: 'f@x.com', estado: 'retirado', plan: 'intradia' },
  { email: 'g@x.com', estado: 'aprobado', plan: 'intradia', vencido: 5 },
  { email: 'h@x.com', estado: 'aprobado', plan: 'premium' },
]
const c = contarMiembros(lista, { adminEmail: 'ADMIN@x.com ', diasVencido: (u) => u.vencido ?? null, diasGracia: 1 })
ok(c.total === 8, 'el administrador no cuenta')
ok(c.activos === 3 && c.porPlan.completa === 2 && c.porPlan.swing === 1 && c.porPlan.intradia === 0, 'activos por plan (una ficha sin plan es la completa)')
ok(c.prueba === 1, 'la prueba gratis va aparte')
ok(c.pendientes === 1, 'los pendientes van aparte')
ok(c.inactivos === 2, 'inactivos: retirados y aprobados con la fecha ya pasada')
ok(c.planInvalido === 1, 'un plan que no se reconoce se cuenta aparte, no como activo')
ok(contarMiembros([{ estado: 'aprobado', plan: 'swing' }], { diasVencido: () => 1, diasGracia: 1 }).activos === 1, 'dentro del día de gracia sigue activo')

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
