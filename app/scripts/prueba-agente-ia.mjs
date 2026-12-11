// Prueba del agente de IA que decide solo (2026-12-07). Sin internet ni llave:
//
//     node scripts/prueba-agente-ia.mjs
//
// Lo que se comprueba son las formas en que esto puede mentir sin fallar:
//   1. que una respuesta mal hecha se «arregle» quedándose con lo que valga
//      (sería decidir por la IA);
//   2. que la IA ponga los niveles en vez de la app (un 1:3 y un 1:0,8 no se
//      comparan por su acierto);
//   3. que un día sin operar no se cuente, o que se decida dos veces el mismo
//      día;
//   4. que el resumen cuente como acierto una caducada;
//   5. que la tarjeta exista y no esté enchufada, o le falten sus textos.
//
// Es GEMELO: lo que es solo de Swing (el programa que pregunta, el robot) se
// comprueba solo si el archivo existe.

import { existsSync, readFileSync } from 'node:fs'
import {
  ATR_VARA,
  MAX_OPERACIONES,
  cifrasAgente,
  fichaOperacionAgente,
  idDiaAgente,
  idOperacionAgente,
  resumenAgente,
  tablaParaAgente,
  validarDecision,
} from '../src/lib/agenteIA.js'
import * as MC from '../src/lib/marketCalc.js'
import { OPS_PARA_CREER } from '../src/lib/sombra.js'
import es from '../src/lib/i18n/textos/es.js'

let fallos = 0
const comprobar = (que, bien) => {
  console.log(`${bien ? '  OK  ' : '  MAL '} ${que}`)
  if (!bien) fallos++
}
const cerca = (a, b, tol = 1e-9) => a != null && Math.abs(a - b) <= tol
const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

const barrido = {
  ultima: '2026-12-04',
  generadoEl: '2026-12-05T01:50:08.130Z',
  esc: { USD: 10, EUR: 3.29, CHF: 0 },
  pares: [
    { name: 'EUR/USD', c: 1.08307, atrAbs: 0.0064, dec: 4, tend: 'Bajista', rsiV: 26.74, atrPct: 0.59, dif: -1.72, e20: 1.0962, e50: 1.111, hi20: 1.125, lo20: 1.079, compresion: 0.96 },
    { name: 'USD/CHF', c: 0.9, atrAbs: 0.005, dec: 4, tend: 'Alcista', rsiV: 60, atrPct: 0.5, dif: 2.1 },
  ],
}

console.log('\n1. La tabla que recibe la IA sale del barrido, sin inventar')
{
  const t = tablaParaAgente(barrido, 'swing')
  comprobar('trae los dos pares y la vela', t?.pares.length === 2 && t.vela === '2026-12-04')
  comprobar('Swing usa EMA 20 y 50', t.pares[0].emaRapida === 1.0962 && t.pares[0].emaLenta === 1.111)
  comprobar('un dato que no está sale null, no 0', t.pares[1].emaRapida === null && t.pares[1].compresion === null)
  const ti = tablaParaAgente({ ...barrido, pares: [{ name: 'EUR/USD', c: 1.08, atrAbs: 0.0008, e9: 1.081, e21: 1.082, atrPctH: 0.07 }] }, 'intradia')
  comprobar('Intradía usa EMA 9 y 21 y su ATR horario', ti.pares[0].emaRapida === 1.081 && ti.pares[0].atrPct === 0.07)
  comprobar('sin pares no hay tabla', tablaParaAgente({ pares: [] }, 'swing') === null)
  comprobar('la tabla no lleva nada traducido ni de la persona', !/uid|email|correo/i.test(JSON.stringify(t)))
}

console.log('\n2. Una respuesta mal hecha NO se arregla')
{
  const pares = ['EUR/USD', 'USD/CHF']
  const ok = validarDecision({ operaciones: [{ par: 'eur/usd', lado: 'VENTA', motivo: 'x' }], resumen: 'r' }, pares)
  comprobar('una buena pasa (y normaliza el par)', ok.valida && ok.operaciones[0].par === 'EUR/USD')
  comprobar('no operar es válido', validarDecision({ operaciones: [], resumen: 'nada' }, pares).valida === true)
  comprobar('sin JSON → no válida', validarDecision(null, pares).valida === false)
  comprobar('sin lista → no válida', validarDecision({ resumen: 'x' }, pares).valida === false)
  comprobar(`más de ${MAX_OPERACIONES} → no válida`, validarDecision({ operaciones: [1, 2, 3, 4].map(() => ({ par: 'EUR/USD', lado: 'COMPRA' })) }, pares).valida === false)
  const mezcla = validarDecision({ operaciones: [{ par: 'EUR/USD', lado: 'COMPRA' }, { par: 'XAU/USD', lado: 'COMPRA' }] }, pares)
  comprobar('⚠️ una buena y una mala → TODA no válida (no se queda con la buena)', mezcla.valida === false && mezcla.operaciones.length === 0)
  comprobar('un lado raro → no válida', validarDecision({ operaciones: [{ par: 'EUR/USD', lado: 'COMPRAR' }] }, pares).valida === false)
  comprobar('el mismo par dos veces → no válida', validarDecision({ operaciones: [{ par: 'EUR/USD', lado: 'COMPRA' }, { par: 'EUR/USD', lado: 'VENTA' }] }, pares).valida === false)
}

console.log('\n3. Los niveles los pone la app: la vara neutra')
{
  comprobar('1,5 ATR a cada lado', ATR_VARA === 1.5)
  const atrApp = MC.ATR_REVERSION ?? MC.ATR_STOP
  comprobar('es el mismo 1,5 de la vara neutra de esta app', atrApp === ATR_VARA)
  const f = fichaOperacionAgente({ app: 'swing', decision: { par: 'EUR/USD', lado: 'COMPRA', motivo: 'm' }, barrido, modelo: 'qwen/qwen4-max', version: 'v' })
  comprobar('compra: SL = precio − 1,5 ATR', cerca(f.sl, 1.08307 - 0.0096, 1e-6))
  comprobar('compra: TP = precio + 1,5 ATR (1:1)', cerca(f.tp - f.entrada, f.entrada - f.sl, 1e-6))
  const v = fichaOperacionAgente({ app: 'swing', decision: { par: 'EUR/USD', lado: 'VENTA' }, barrido })
  comprobar('venta: el espejo', v.sl > v.entrada && v.tp < v.entrada)
  comprobar('la vela es la del barrido', f.vela === '2026-12-04')
  comprobar('un par que no está → null, no niveles inventados', fichaOperacionAgente({ app: 'swing', decision: { par: 'GBP/USD', lado: 'COMPRA' }, barrido }) === null)
}

console.log('\n4. Una decisión por día, y una operación no se duplica')
{
  const ms = Date.parse('2026-12-07T13:10:00Z')
  comprobar('el día va en UTC', idDiaAgente('swing', ms) === 'swing_2026-12-07')
  comprobar('dos disparos el mismo día → el mismo documento', idDiaAgente('swing', ms) === idDiaAgente('swing', ms + 3 * 3_600_000))
  comprobar('la misma operación → el mismo documento', idOperacionAgente({ app: 'swing', par: 'EUR/USD', lado: 'COMPRA', vela: '2026-12-04' }) === 'swing_EURUSD_COMPRA_20261204')
}

console.log('\n5. El resumen')
{
  const ops = [
    { app: 'swing', par: 'EUR/USD', lado: 'COMPRA', estado: 'ganada', r: 1, creado: '2026-12-01T13:10:00Z' },
    { app: 'swing', par: 'USD/CHF', lado: 'VENTA', estado: 'perdida', r: -1, creado: '2026-12-02T13:10:00Z' },
    { app: 'swing', par: 'EUR/CHF', lado: 'VENTA', estado: 'caducada', creado: '2026-12-03T13:10:00Z' },
    { app: 'swing', par: 'EUR/USD', lado: 'VENTA', creado: '2026-12-04T13:10:00Z' },
    { app: 'intradia', par: 'EUR/USD', lado: 'COMPRA', estado: 'ganada', r: 1 },
  ]
  const dias = [
    { app: 'swing', n: 1, valida: true, creado: '2026-12-01T13:10:00Z' },
    { app: 'swing', n: 0, valida: true, creado: '2026-12-02T13:10:00Z' },
    { app: 'swing', n: 0, valida: false, creado: '2026-12-03T13:10:00Z', resumen: 'mal' },
  ]
  const r = resumenAgente(ops, dias, 'swing')
  comprobar('cuenta solo su app', r.anotadas === 4)
  comprobar('⚠️ los días sin operar se cuentan', r.dias === 3 && r.diasSinOperar === 1 && r.diasNoValidos === 1)
  comprobar('⚠️ una caducada NO cuenta como acierto ni fallo', r.ganadas === 1 && r.perdidas === 1 && r.descartadas === 1)
  comprobar('abiertas y R', r.abiertas === 1 && r.sumaR === 0)
  comprobar('el último día es el más reciente', r.ultimoDia.valida === false && r.ultimoDia.resumen === 'mal')
  const c = cifrasAgente(r)
  comprobar('acierto 50 % y para no perder > 50 %', c.acierto === 50 && c.empatar === 50 && c.resueltas === 2)
  comprobar('sin datos → null', cifrasAgente(null) === null)
  comprobar('el resumen no lleva de quién es nada', !/uid|ruta|email/.test(JSON.stringify(r)))
}

console.log('\n6. La tarjeta: enchufada, con su aviso primero y sus textos')
{
  const jsx = leer('../src/components/AgenteIA.jsx')
  comprobar('lee el resumen publicado', /useResumenAgente/.test(jsx))
  comprobar('⚠️ el aviso va ANTES del cuerpo', jsx.indexOf("t('agIA.aviso')") > 0 && jsx.indexOf("t('agIA.aviso')") < jsx.indexOf('{cuerpo}'))
  comprobar('lleva AvisoSombra (cuántas faltan para que signifique algo)', /<AvisoSombra/.test(jsx))
  comprobar('el acierto NO va de color', !/acierto[^\n]*color=/.test(jsx))
  // Desde el 2026-12-07 vive en «Experimentos», con todo lo que está en pruebas.
  const hist = leer('../src/components/ExperimentosTab.jsx')
  comprobar('está enchufada en Experimentos', /import AgenteIA from '\.\/AgenteIA'/.test(hist) && /<AgenteIA \/>/.test(hist))
  const claves = [...jsx.matchAll(/t\('agIA\.([a-zA-Z]+)'/g)].map((m) => m[1])
  comprobar('usa textos propios', claves.length >= 8)
  comprobar('todas sus claves existen en español', claves.every((k) => es.agIA?.[k] !== undefined))
  comprobar('el texto habla del listón por su número de verdad', OPS_PARA_CREER === 150)
  comprobar('el aviso dice que no es una señal', /no una señal/i.test(es.agIA?.aviso ?? ''))
  comprobar('no nombra el modelo ante el suscriptor', !/qwen/i.test(JSON.stringify(es.agIA)))
}

console.log('\n7. El resumen se puede leer (y nadie lo puede escribir desde un teléfono)')
{
  const reglas = leer('../../firestore.rules')
  comprobar('publico/agenteIA: solo leer', /match \/publico\/agenteIA \{\s*allow read: if request\.auth != null;\s*\}/.test(reglas))
  comprobar('las operaciones del agente no tienen regla (nadie las toca)', !/match \/agenteIA/.test(reglas) && !/match \/agenteIA_dias/.test(reglas))
}

if (existsSync(new URL('./agente-ia.mjs', import.meta.url))) {
  console.log('\n8. ⚠️ El programa que pregunta (solo Swing)')
  const g = leer('./agente-ia.mjs')
  comprobar('sin internet', !/internet: true/.test(g))
  comprobar('sin «pensar»', /pensar: false/.test(g))
  comprobar('el modelo es el elegido del puente', /MODELOS\[MODELO_ELEGIDO\]/.test(g))
  comprobar('⚠️ mira si el día ya está ANTES de preguntar', g.indexOf('diasHechos.has(idDia)') > 0 && g.indexOf('diasHechos.has(idDia)') < g.indexOf('preguntarQwen({'))
  comprobar('⚠️ no decide con un barrido viejo', /HORAS_MAX\[app\]/.test(g))
  comprobar('⚠️ guarda las operaciones ANTES que el día', g.indexOf('agenteIA/${idOperacionAgente') > 0 && g.indexOf('agenteIA/${idOperacionAgente') < g.indexOf('agenteIA_dias/${idDia}'))
  comprobar('lee lo que devuelve la IA de verdad (`contenido`)', /leerJson\(r\.contenido\)/.test(g) && !/r\.texto/.test(g))
  const ins = leer('./lib/agente-ia-instrucciones.mjs')
  comprobar('las instrucciones NO viven en el puente de los suscriptores', !/SISTEMA_AGENTE/.test(leer('../../puente-qwen/worker.js')))
  comprobar('las instrucciones dicen que no operar es válido', /No abrir ninguna operación es una respuesta válida/.test(ins))
  comprobar('las instrucciones leen el ATR de la vara y el máximo de operaciones', /\$\{ATR_VARA\}/.test(ins) && /\$\{MAX_OPERACIONES\}/.test(ins))
  const robot = leer('./resolver-practica.mjs')
  comprobar('el robot resuelve el agente con el mismo bucle', /resolverColeccionPlana\(\{ bd, coleccion: 'agenteIA'/.test(robot))
  comprobar('⚠️ no publica un resumen vacío encima del bueno', /APLICAR && diasAgente\.length/.test(robot))
}

console.log(`\n${fallos ? `✗ ${fallos} comprobaciones fallaron` : '✓ todo bien'}`)
process.exit(fallos ? 1 : 0)
