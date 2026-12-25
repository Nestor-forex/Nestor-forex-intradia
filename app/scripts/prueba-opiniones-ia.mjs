// Comprobaciones de la medición de las opiniones de la IA (2026-12-06), sin
// internet. Ver `src/lib/opinionesIA.js`.
//
//   node scripts/prueba-opiniones-ia.mjs
//
// Es GEMELO.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  CAMPOS_OPINION,
  METODO_OPINION,
  TAREAS_OPINION,
  cifras,
  fichaOpinion,
  idOpinion,
  opinionDeRespuesta,
  TOLERANCIA_SIMETRIA,
  nivelesSimetricos,
  resumenOpiniones,
} from '../src/lib/opinionesIA.js'
import { resolverPractica } from '../src/lib/practica.js'

const aqui = dirname(fileURLToPath(import.meta.url))
const leer = (r) => readFileSync(join(aqui, '..', r), 'utf8')
let mal = 0
const ok = (cond, que) => {
  console.log(`${cond ? '✓' : '✗'} ${que}`)
  if (!cond) mal++
}

// Una ficha del Analizador como la que arma `fichaAnalisis`, con los niveles
// de la vara neutra (1,5 ATR a cada lado).
const ficha = (name, precio, atr) => ({
  name,
  precio,
  atr,
  niveles: {
    simetrica: {
      COMPRA: { sl: precio - 1.5 * atr, tp: precio + 1.5 * atr },
      VENTA: { sl: precio + 1.5 * atr, tp: precio - 1.5 * atr },
    },
  },
})
const FICHAS = [ficha('EUR/USD', 1.1, 0.006), ficha('USD/JPY', 150, 0.9)]

console.log('\n1 · Qué se anota')
{
  const f = fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: '2026-12-06', modelo: 'qwen/qwen4-max', version: 'v3 · 2026-12-06' })
  ok(f?.op, 'una opinión válida da una ficha')
  ok(f.op.metodo === METODO_OPINION && METODO_OPINION === 'simetrica', 'se mide con la vara neutra (simetrica), no con los niveles del escenario')
  ok(Math.abs(f.op.sl - (1.1 - 0.009)) < 1e-12 && Math.abs(f.op.tp - (1.1 + 0.009)) < 1e-12, 'Stop-loss y Take-profit a 1,5 ATR del precio')
  ok(f.op.entrada === 1.1, 'la entrada es el precio de la ficha')
  const claves = Object.keys(f.op).sort()
  const esperadas = CAMPOS_OPINION.filter((k) => k !== 'creado').sort()
  ok(JSON.stringify(claves) === JSON.stringify(esperadas), 'la ficha lleva exactamente los campos de CAMPOS_OPINION (menos creado, que lo pone el servidor)')

  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'GBP/NZD', lado: 'VENTA' }, fichas: FICHAS, vela: '2026-12-06' })?.motivo === 'otroPar', 'un par que no está en la app NO se anota: «otroPar»')
  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: null })?.motivo === 'sinVela', 'sin vela no se anota: «sinVela»')
  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: [{ name: 'EUR/USD', precio: 1.1 }], vela: 'x' })?.motivo === 'sinNiveles', 'sin ATR no se inventan niveles: «sinNiveles»')
  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'ARRIBA' }, fichas: FICHAS, vela: 'x' })?.motivo === 'sinOpinion', 'un lado raro no se anota')
  ok(fichaOpinion({ app: 'swing', tarea: 'explica', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: 'x' }) === null, '«Explícamelo» no da opiniones: no se anota nada')
  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'eur/usd', lado: 'VENTA' }, fichas: FICHAS, vela: 'x' })?.op?.par === 'EUR/USD', 'el par se pasa a mayúsculas antes de buscarlo')
  ok(JSON.stringify(TAREAS_OPINION) === JSON.stringify(['libre', 'escenarios']), 'solo se miden la pregunta libre y los dos escenarios')
}

console.log('\n2 · Solo lo que la persona vio')
{
  const resp = { mostrar: true, opinion: { par: 'EUR/USD', lado: 'COMPRA' } }
  ok(opinionDeRespuesta('libre', resp, 'USD/JPY')?.par === 'EUR/USD', 'en la libre el par sale de la opinión')
  ok(opinionDeRespuesta('escenarios', { mostrar: true, opinion: { escenario: 'B', lado: 'VENTA' } }, 'USD/JPY')?.par === 'USD/JPY', 'en los escenarios el par es el del Analizador')
  ok(opinionDeRespuesta('libre', { ...resp, mostrar: false }, null) === null, 'una respuesta escondida por romper una regla NO se anota')
  ok(opinionDeRespuesta('escenarios', { mostrar: true, opinion: null }, 'EUR/USD') === null, 'una opinión quitada por estar mal hecha NO se anota')
}

console.log('\n3 · Una persona, una opinión por par, lado y vela')
{
  const a = idOpinion({ app: 'intradia', par: 'EUR/USD', lado: 'COMPRA', vela: '2026-12-06 14:00:00' })
  ok(a === 'intradia_EURUSD_COMPRA_20261206140000', `el identificador junta app, par, lado y vela (${a})`)
  ok(a !== idOpinion({ app: 'intradia', par: 'EUR/USD', lado: 'VENTA', vela: '2026-12-06 14:00:00' }), 'el lado contrario es otra opinión')
  ok(a !== idOpinion({ app: 'intradia', par: 'EUR/USD', lado: 'COMPRA', vela: '2026-12-06 15:00:00' }), 'otra vela es otra opinión')
  ok(/^[A-Za-z0-9_]+$/.test(a), 'el identificador no lleva barras ni espacios (es un nombre de documento)')
}

console.log('\n4 · Se resuelven con las MISMAS reglas que la práctica')
{
  const op = { ...fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: '2026-12-01', modelo: 'm', version: 'v' }).op, creado: '2026-12-01T12:00:00Z' }
  const velas = { fechas: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'], altos: [1.101, 1.105, 1.12, 1.1], bajos: [1.099, 1.096, 1.1, 1.09] }
  const d = resolverPractica(op, velas, { periodoMs: 86_400_000 })
  ok(d.estado === 'ganada' && d.vela === '2026-12-03' && Math.abs(d.r - 1) < 1e-9, 'llega al Take-profit el día 3: acertó, +1 R')
  const ambos = { ...velas, altos: [1.101, 1.12, 1.1, 1.1], bajos: [1.099, 1.08, 1.1, 1.1] }
  ok(resolverPractica(op, ambos, { periodoMs: 86_400_000 }).estado === 'perdida', 'una vela que toca los dos niveles cuenta como FALLADA')
}

console.log('\n5 · El resumen')
{
  // Niveles de la vara 1:1, como los anota la app.
  const V = { entrada: 1.1, sl: 1.09, tp: 1.11 }
  const ops = [
    { ...V, app: 'swing', tarea: 'libre', estado: 'ganada', r: 1, version: 'v3', par: 'EUR/USD', lado: 'COMPRA', vela: 'a', creado: '2026-12-01T00:00:00Z', uid: 'SECRETO' },
    { ...V, app: 'swing', tarea: 'escenarios', estado: 'perdida', r: -1, version: 'v3', par: 'USD/JPY', lado: 'VENTA', vela: 'b', creado: '2026-12-02T00:00:00Z' },
    { ...V, app: 'swing', tarea: 'libre', estado: 'perdida', r: -1, version: 'v4', par: 'EUR/USD', lado: 'VENTA', vela: 'c', creado: '2026-12-03T00:00:00Z' },
    { ...V, app: 'swing', tarea: 'libre', par: 'EUR/USD', lado: 'COMPRA', vela: 'd', creado: '2026-12-04T00:00:00Z' },
    { ...V, app: 'swing', tarea: 'libre', estado: 'caducada', par: 'EUR/USD', lado: 'COMPRA', vela: 'e', creado: '2026-11-30T00:00:00Z' },
    { ...V, app: 'intradia', tarea: 'libre', estado: 'ganada', r: 1, par: 'EUR/USD', lado: 'COMPRA', vela: 'f', creado: '2026-12-05T00:00:00Z' },
  ]
  const r = resumenOpiniones(ops, 'swing')
  ok(r.anotadas === 5 && r.abiertas === 1 && r.ganadas === 1 && r.perdidas === 2 && r.descartadas === 1, 'cuenta anotadas, abiertas, acertadas, falladas y sin resultado de ESA app')
  ok(r.sumaR === -1, 'el resultado en R suma +1 −1 −1')
  ok(r.porTarea.libre.ganadas === 1 && r.porTarea.libre.perdidas === 1 && r.porTarea.escenarios.perdidas === 1, 'separa la pregunta libre de los escenarios')
  ok(r.porVersion.v3.ganadas === 1 && r.porVersion.v4.perdidas === 1, 'cada versión de las instrucciones se cuenta aparte')
  ok(r.recientes[0].vela === 'd' && r.recientes[0].estado === 'abierta', 'las recientes van de la más nueva a la más vieja, y una abierta dice «abierta»')
  ok(!JSON.stringify(r).includes('SECRETO') && !JSON.stringify(r).includes('uid'), 'el resumen NO dice de quién es cada opinión')
  const c = cifras(r)
  ok(c.resueltas === 3 && c.acierto === 33 && c.margen === 57 && c.empatar === 50, `cifras: 3 resueltas, 33 % ±57, hace falta 50 % (${JSON.stringify(c)})`)
  ok(cifras({ ganadas: 0, perdidas: 0 }).acierto === null && cifras({ ganadas: 0, perdidas: 0 }).margen === null, 'sin resueltas el acierto y el margen son «no lo sé», nunca 0')
  ok(resumenOpiniones(ops, 'intradia').anotadas === 1, 'las de la otra app no se mezclan')
}

console.log('\n6 · Las reglas de Firestore y la pantalla')
{
  const reglas = leer('../firestore.rules')
  const bloque = reglas.slice(reglas.indexOf('match /opinionesIA/{opId}'), reglas.indexOf('match /opinionesIA/{opId}') + 2500)
  ok(bloque.length > 100, 'las reglas tienen el bloque de las opiniones')
  const lista = (re) => (bloque.match(re)?.[1] ?? '').split(',').map((x) => x.trim().replace(/'/g, '')).sort()
  ok(JSON.stringify(lista(/hasOnly\(\[([^\]]+)\]\)/)) === JSON.stringify([...CAMPOS_OPINION].sort()), 'los campos que dejan crear las reglas son exactamente CAMPOS_OPINION')
  ok(!/allow (update|delete|write)/.test(bloque.split('match /laboratorio')[0].split('// EL LABORATORIO')[0]), 'las opiniones NO se pueden cambiar ni borrar desde el teléfono')
  ok(/creado == request\.time/.test(bloque), '`creado` tiene que ser la hora del servidor')
  ok(/match \/publico\/opinionesIA \{\s*allow read: if request\.auth != null;\s*\}/.test(reglas), 'el resumen público lo lee cualquiera con sesión y nadie lo escribe desde el teléfono')

  const qa = leer('src/components/QwenAnalizador.jsx')
  ok(/anotarOpinion\(/.test(qa) && /fichaOpinion\(/.test(qa) && /opinionDeRespuesta\(/.test(qa), 'el Analizador de Qwen anota la opinión al llegar la respuesta')
  const at = leer('src/components/AnalizadorTab.jsx')
  ok(/<QwenAnalizador[\s\S]{0,80}fichas=\{fichas\}[\s\S]{0,40}vela=\{vela\}[\s\S]{0,40}uid=\{uid\}/.test(at), 'el Analizador le pasa las fichas, la vela y el uid')
  // Desde el 2026-12-07 vive en «Experimentos», con todo lo que está en pruebas.
  const ht = leer('src/components/ExperimentosTab.jsx')
  ok(/<OpinionesIA \/>/.test(ht), 'la tarjeta de las opiniones está en Experimentos')
  const op = leer('src/components/OpinionesIA.jsx')
  ok(op.indexOf("t('opIA.aviso')") > -1 && op.indexOf("t('opIA.aviso')") < op.indexOf('{cuerpo}'), 'el aviso va ANTES de cualquier número')
  ok(/<AvisoSombra ops=\{c\.resueltas\} \/>/.test(op), 'lleva el aviso de cuántas faltan para las 150')
}

console.log('\n7 · Con internet y sin internet, cada una aparte (2026-12-07)')
{
  const sin = fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: '2026-12-07' })
  const con = fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: '2026-12-07', internet: true })
  ok(sin.op.internet === false && con.op.internet === true, 'la ficha dice siempre si buscó en internet (true o false, nunca vacío)')
  ok(idOpinion(con.op) === idOpinion(sin.op) + '_web', 'con internet es otro documento: la misma opinión con y sin internet no se pisa')
  ok(fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: 'x', internet: 'si' }).op.internet === false, 'solo `true` cuenta como internet')
  const V = { entrada: 1.1, sl: 1.09, tp: 1.11 }
  const ops = [
    { ...V, app: 'swing', tarea: 'libre', internet: true, estado: 'ganada', r: 1 },
    { ...V, app: 'swing', tarea: 'libre', internet: true, estado: 'perdida', r: -1 },
    { ...V, app: 'swing', tarea: 'escenarios', internet: false, estado: 'ganada', r: 1 },
    { ...V, app: 'swing', tarea: 'libre', estado: 'perdida', r: -1 },
  ]
  const r = resumenOpiniones(ops, 'swing')
  ok(r.porInternet.con.ganadas === 1 && r.porInternet.con.perdidas === 1, 'el resumen cuenta aparte las de internet')
  ok(r.porInternet.sin.ganadas === 1 && r.porInternet.sin.perdidas === 1, 'y las de antes (sin el campo) cuentan como «sin internet»')
  const qa = readFileSync(join(aqui, '../src/components/QwenAnalizador.jsx'), 'utf8')
  ok(/internet: r\.juicio\?\.internet === true/.test(qa), 'la pantalla anota internet según lo que dijo el PUENTE, no según la casilla')
  const oi = readFileSync(join(aqui, '../src/components/OpinionesIA.jsx'), 'utf8')
  ok(/porInternet/.test(oi), 'la tarjeta del Historial enseña con internet y sin internet')
}

console.log('\n8 · La vara 1:1 de verdad: nadie infla el acierto a mano (2026-12-25)')
{
  ok(TOLERANCIA_SIMETRIA === 0.05, 'el margen por el redondeo es del 5 %')
  ok(nivelesSimetricos({ entrada: 1.1, sl: 1.09, tp: 1.11 }), 'Stop-loss y Take-profit a la misma distancia: vale')
  ok(nivelesSimetricos({ entrada: 1.1, sl: 1.11, tp: 1.09 }), 'y en una venta también')
  ok(!nivelesSimetricos({ entrada: 1.1, sl: 1.0, tp: 1.1001 }), 'un Take-profit a un pip con el Stop-loss a mil NO vale')
  ok(!nivelesSimetricos({ entrada: 1.1, sl: 1.1, tp: 1.1 }) && !nivelesSimetricos({ entrada: 1.1 }) && !nivelesSimetricos(null), 'sin distancia o sin números, tampoco')
  const real = fichaOpinion({ app: 'swing', tarea: 'libre', opinion: { par: 'EUR/USD', lado: 'COMPRA' }, fichas: FICHAS, vela: '2026-12-07' })
  ok(nivelesSimetricos(real.op), 'lo que anota la propia app pasa la comprobación')
  const tramposa = { app: 'swing', tarea: 'libre', estado: 'ganada', r: 0.001, par: 'EUR/USD', lado: 'COMPRA', vela: 'z', entrada: 1.1, sl: 1.0, tp: 1.1001 }
  const r = resumenOpiniones([tramposa], 'swing')
  ok(r.ganadas === 0 && r.descartadas === 1 && r.recientes.length === 0, 'una opinión con los lados desiguales no cuenta ni sale en las recientes')
  const reglas = leer('../firestore.rules')
  const bloque = reglas.slice(reglas.indexOf('match /opinionesIA/{opId}'), reglas.indexOf('// EL LABORATORIO'))
  ok(/<= 0\.05 \* math\.abs\(request\.resource\.data\.tp - request\.resource\.data\.entrada\)/.test(bloque), 'las reglas exigen el mismo 5 % al crearla')
  ok(/opId == request\.resource\.data\.app \+ '_'/.test(bloque) && /\? '_web' : ''/.test(bloque), 'y que el nombre del documento sea el de `idOpinion`')
}

if (mal) {
  console.log(`\n✗ ${mal} comprobaciones fallaron\n`)
  process.exit(1)
}
console.log('\n✓ todo bien\n')
