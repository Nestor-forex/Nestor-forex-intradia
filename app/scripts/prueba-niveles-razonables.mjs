// Comprobaciones de los «niveles razonables» de Intradía (2026-12-07), sin
// internet.
//
// Lo que vigila, y por qué:
//   1. que el R/B salga SIEMPRE entre 1:1 y 1:3 — es la promesa entera de la
//      regla; si se rompe, el experimento mide otra cosa con el mismo nombre;
//   2. que use los obstáculos de ESTA app (extremo de 20 velas y pivotes);
//   3. que el banco de pruebas y la app usen la MISMA cuenta;
//   4. que lleve las MISMAS entradas que el modo tendencia, en su propia lista;
//   5. que el vigía la anote como sombra y nunca la avise como señal de la app;
//   6. que el listón se niegue a juzgar con datos que faltan.

import {
  computarBarrido,
  derivarVista,
  nivelesRazonablesDe,
  obstaculosDe,
  RB_MAX_RAZONABLE,
  RB_MIN_RAZONABLE,
  RIESGO_ATR_RAZONABLE,
  ATR_STOP,
} from '../src/lib/marketCalc.js'
import { razonable } from './lib/geometrias.mjs'
import { juzgar, MIN_OPS, RB_RANGO } from './lib/preregistro-niveles-razonables.mjs'
import { esSombra } from './lib/vigia-nucleo.mjs'
import { claveDeSenal } from '../src/lib/experimentosAviso.js'
import { REGLAS_SOMBRA } from '../src/lib/senalesSombra.js'
import { resumir } from '../src/lib/historialCalc.js'
import { readFileSync } from 'node:fs'

let bien = 0
let mal = 0
const ok = (cond, txt) => {
  if (cond) {
    bien++
    console.log('  ✓ ' + txt)
  } else {
    mal++
    console.log('  ✗ ' + txt)
  }
}
const casi = (a, b) => Math.abs(a - b) < 1e-9
const rbDe = ({ sl, tp }, precio) => Math.abs(tp - precio) / Math.abs(precio - sl)

console.log('\n1. El Stop-loss va al mismo 1,5 ATR de la app')
{
  ok(RIESGO_ATR_RAZONABLE === ATR_STOP, 'RIESGO_ATR_RAZONABLE es ATR_STOP, no una copia')
  const n = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.203] }, true)
  ok(casi(1.2 - n.sl, 1.5 * 0.001), 'compra: stop 1,5 ATR por debajo')
  const v = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.197] }, false)
  ok(casi(v.sl - 1.2, 1.5 * 0.001), 'venta: stop 1,5 ATR por encima')
}

console.log('\n2. El objetivo es el obstáculo más cercano, si cae entre 1:1 y 1:3')
{
  // riesgo 0,0015. Obstáculos a 0,003 (2×) y 0,005 (3,3×): manda el más cercano.
  const n = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.205, 1.203] }, true)
  ok(casi(n.tp, 1.203), 'compra: el objetivo es el obstáculo más cercano')
  ok(casi(rbDe(n, 1.2), 2), '…y el R/B sale 1:2')
  const cerca = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.201] }, true)
  ok(casi(rbDe(cerca, 1.2), RB_MIN_RAZONABLE), 'un obstáculo más cerca que el riesgo se lleva a 1:1 (la app daría 1:0,67)')
  const lejos = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.21] }, true)
  ok(casi(rbDe(lejos, 1.2), RB_MAX_RAZONABLE), 'uno más lejos que 3 riesgos se lleva a 1:3')
  const nada = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.19, undefined, NaN] }, true)
  ok(casi(rbDe(nada, 1.2), 1), 'sin obstáculo por delante sale 1:1, nunca 1:3')
  const v = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.197, 1.195] }, false)
  ok(casi(v.tp, 1.197), 'venta: el obstáculo de abajo más cercano')
}

console.log('\n3. Los obstáculos son los de ESTA app: el extremo de 20 velas y los pivotes')
{
  const p = { hi20: 1, lo20: 2, pivots: { r1: 3, r2: 4, s1: 5, s2: 6 } }
  ok(obstaculosDe(p, true).join() === '1,3,4', 'compra: máximo de 20 velas, R1 y R2')
  ok(obstaculosDe(p, false).join() === '2,5,6', 'venta: mínimo de 20 velas, S1 y S2')
  ok(obstaculosDe({ hi20: 1 }, true).length === 3, 'un barrido viejo sin pivotes no revienta')
}

console.log('\n4. El R/B NUNCA sale de 1:1 a 1:3, en miles de casos al azar')
{
  let fuera = 0
  let semilla = 7
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 5000; i++) {
    const precio = 0.5 + azar() * 150
    const atr = precio * (0.0005 + azar() * 0.005)
    const d = () => (azar() - 0.5) * 10 * atr
    const compra = azar() < 0.5
    const n = nivelesRazonablesDe({ precio, atr, niveles: [precio + d(), precio + d(), precio + d()] }, compra)
    const rb = rbDe(n, precio)
    if (!(rb >= RB_RANGO[0] - 1e-9 && rb <= RB_RANGO[1] + 1e-9)) fuera++
    if (compra ? !(n.sl < precio && n.tp > precio) : !(n.sl > precio && n.tp < precio)) fuera++
  }
  ok(fuera === 0, `5.000 casos: ninguno fuera de 1:1-1:3 ni con el stop del lado equivocado (fuera: ${fuera})`)
}

console.log('\n5. Sin ATR no se inventa nada')
{
  ok(nivelesRazonablesDe({ precio: 1.2, atr: 0 }, true) === null, 'ATR 0 → null')
  ok(nivelesRazonablesDe({ precio: 1.2, atr: NaN }, true) === null, 'ATR roto → null')
  ok(nivelesRazonablesDe({ precio: undefined, atr: 0.01 }, true) === null, 'sin precio → null')
}

console.log('\n6. El banco usa la MISMA cuenta que la app')
{
  const crudo = { precio: 1.2, atrAbs: 0.001, res: 1.205, sup: 1.19, pivots: { r1: 1.203, r2: 1.208, s1: 1.197, s2: 1.193 } }
  const a = razonable(crudo, true)
  const b = nivelesRazonablesDe({ precio: 1.2, atr: 0.001, niveles: [1.205, 1.203, 1.208] }, true)
  ok(casi(a.sl, b.sl) && casi(a.tp, b.tp), 'geometrias.razonable == nivelesRazonablesDe (res y pivotes)')
  const geo = readFileSync(new URL('./lib/geometrias.mjs', import.meta.url), 'utf8')
  ok(/import \{ nivelesRazonablesDe[^}]*\} from '\.\.\/\.\.\/src\/lib\/marketCalc\.js'/.test(geo), 'geometrias.mjs la IMPORTA, no la copia')
}

console.log('\n7. El experimento lleva las MISMAS entradas que el modo tendencia, en su propia lista')
{
  // El mismo mercado inventado de prueba-barrido-publicado: ondas con su fase,
  // para que el RSI respire y salgan setups de verdad.
  const CCY = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'NZD', 'CAD']
  const BASE = { USD: 1, EUR: 0.92, GBP: 0.79, JPY: 150, CHF: 0.88, AUD: 1.52, NZD: 1.64, CAD: 1.36 }
  const DERIVA = { USD: 0, EUR: -0.00008, GBP: 0.00006, JPY: 0.024, CHF: 0.00004, AUD: -0.00012, NZD: 0.0001, CAD: -0.00006 }
  const FASE = { USD: 0, EUR: 0.7, GBP: 1.9, JPY: 3.1, CHF: 4.4, AUD: 5.2, NZD: 2.5, CAD: 6.0 }
  const barras = []
  const rates = {}
  const rangos = {}
  for (let i = 0; i < 400; i++) {
    const t = `2026-07-${String(1 + Math.floor(i / 24)).padStart(2, '0')} ${String(i % 24).padStart(2, '0')}:00:00`
    barras.push(t)
    const fila = {}
    const fr = {}
    for (const c of CCY) {
      const v = BASE[c] * (1 + DERIVA[c] * i + 0.008 * Math.sin(i / 19 + FASE[c]) + 0.0015 * Math.sin(i / 2.7 + FASE[c]))
      fila[c] = v
      fr[c] = { h: v * 1.0012, l: v * 0.9988 }
    }
    rates[t] = fila
    rangos[t] = fr
  }
  const data = computarBarrido(barras, rates, rangos)
  const t = (k) => k
  // Varios umbrales para tener casos con señales de tendencia.
  let probado = false
  for (const thr of [0.5, 0.3, 0.2, 0.1, 0.05]) {
    const v = derivarVista(data, { thr, topN: 3, t })
    const tend = v.setups.filter((s) => s.tipo === 'tendencia')
    if (!tend.length) continue
    probado = true
    const raz = v.setupsRazonables
    ok(Array.isArray(raz) && raz.length === tend.length, `umbral ${thr}: tantas razonables como señales de tendencia (${raz.length} / ${tend.length})`)
    const clave = (s) => s.name + '|' + s.lado
    ok(raz.map(clave).sort().join() === tend.map(clave).sort().join(), '…con los mismos pares y lados')
    ok(raz.every((s) => s.tipo === 'razonable'), '…todas con tipo «razonable»')
    ok(!v.setups.some((s) => s.tipo === 'razonable'), '…y NINGUNA dentro de `setups` (no se proponen)')
    ok(raz.every((s) => s.crudo.rr >= 1 - 1e-9 && s.crudo.rr <= 3 + 1e-9), '…todas con R/B entre 1:1 y 1:3')
    ok(raz.every((s) => s.rrOk === true && !s.rr.includes('rbBajo')), '…sin el aviso de «R/B bajo» (el 1:1 es deliberado)')
    ok(raz.every((s) => s.crudo.pivots && Number.isFinite(s.crudo.pivots.r1)), '…y llevan los pivotes en el crudo para el banco')
    break
  }
  ok(probado, 'el mercado inventado dio al menos una señal de tendencia (si no, esta prueba no prueba nada)')
}

console.log('\n8. Se anota en la SOMBRA y nunca se avisa como señal de la app')
{
  ok(esSombra({ tipo: 'razonable' }), 'el vigía la marca como sombra')
  ok(claveDeSenal({ tipo: 'razonable' }) === 'razonable', 'su aviso es su propio interruptor, no el de tendencia')
  ok(REGLAS_SOMBRA.includes('razonable'), 'sale en «Lo que señalaron las reglas en pruebas»')
  const vigia = readFileSync(new URL('./vigia.mjs', import.meta.url), 'utf8')
  ok(/compararConAnterior\(\[\.\.\.vista\.setups, \.\.\.vista\.setupsRazonables\]/.test(vigia), 'el vigía la lee (sin eso su historial no crece y no da error)')
  const r = resumir([
    { tipo: 'retroceso', sombra: true, resultado: 'ganada', pips: 10 },
    { tipo: 'razonable', sombra: true, resultado: 'perdida', pips: -5 },
    { tipo: 'razonable', sombra: true, resultado: 'ganada', pips: 8 },
    { tipo: 'tendencia', resultado: 'ganada', pips: 3 },
  ])
  ok(r.razonable.total === 2 && r.retroceso.total === 1, 'cada regla de sombra se cuenta por su lado')
  ok(r.todas.total === 1, 'y ninguna se suma a los números de la app')
}

console.log('\n9. El listón se niega a juzgar con datos que faltan')
{
  const r = juzgar({ ops: 200 })
  ok(r.veredicto === null && r.sePudoMedir === false && r.faltan.length > 0, 'faltan campos → no hay veredicto (no «no pasa»)')
  const base = {
    ops: MIN_OPS, porRiesgo: 0.05, primeraMitad: 0.04, segundaMitad: 0.06, conSwap: 0.02,
    appPorRiesgo: -0.13, senalesMes: 30, maxPorPar: 0.2, rbMin: 1, rbMax: 3,
  }
  ok(juzgar(base).veredicto === 'pasa', 'un caso que cumple todo pasa')
  ok(juzgar({ ...base, rbMax: 3.2 }).veredicto === 'noPasa', 'una operación fuera de 1:3 lo tumba')
  ok(juzgar({ ...base, ops: MIN_OPS - 1 }).veredicto === 'noPasa', `con menos de ${MIN_OPS} operaciones no pasa`)
  ok(juzgar({ ...base, segundaMitad: -0.01 }).veredicto === 'noPasa', 'perder en una mitad lo tumba')
  const pierde = juzgar({ ...base, porRiesgo: -0.03, maxPorPar: null })
  ok(pierde.sePudoMedir && pierde.veredicto === 'noPasa', 'si el total pierde, se juzga sin el reparto por par y no pasa')
  const sinReparto = juzgar({ ...base, maxPorPar: null })
  ok(!sinReparto.sePudoMedir && sinReparto.faltan.includes('maxPorPar'), 'si el total gana y falta el reparto, no se juzga')
}

console.log(`\n${mal ? '✗' : '✓'} ${bien} bien · ${mal} MAL\n`)
process.exit(mal ? 1 : 0)
