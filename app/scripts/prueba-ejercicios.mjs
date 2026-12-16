// Comprobaciones de los ejercicios del curso con los datos de hoy (2026-12-16).
// Sin internet. GEMELO: vale igual en las dos apps.
//
//   node scripts/prueba-ejercicios.mjs

import { readFileSync } from 'node:fs'
import { ATR_EJERCICIO, EJERCICIOS, PAR_INICIAL, PERFIL_EJEMPLO, comprobar, datosDelPar, ejercicioDe, leerNumero } from '../src/lib/ejercicios.js'
import { calcularLote } from '../src/lib/calc.js'
import { aciertoDeEquilibrio } from '../src/lib/laboratorio.js'
import { LECCIONES } from '../src/lib/curso.js'
import { spreadDe as spreadDeTabla } from './lib/costes.mjs'
import * as MC from '../src/lib/marketCalc.js'

let fallos = 0
const ok = (cond, msg) => {
  if (cond) console.log('  ✓', msg)
  else {
    fallos++
    console.log('  ✗ FALLA:', msg)
  }
}
const cerca = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol

const FICHA = Object.freeze({ name: 'EUR/USD', dec: 5, precio: 1.16, atr: 0.004, sop: 1.15, res: 1.18 })
const FICHA_JPY = Object.freeze({ name: 'USD/JPY', dec: 2, precio: 155, atr: 0.8, sop: 153, res: 156 })
const TASAS = Object.freeze({ USD: 1, EUR: 0.86, JPY: 155, GBP: 0.75, CHF: 0.8, CAD: 1.38, AUD: 1.52, NZD: 1.72 })
const AHORA = new Date('2026-12-16T15:00:00Z')

console.log('\n1. Los números de hoy salen de la ficha')
{
  const d = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA })
  ok(ATR_EJERCICIO === (MC.ATR_REVERSION ?? MC.ATR_STOP), 'el ATR del ejercicio es el del método «a cada lado» de ESTA app')
  ok(cerca(d.atrPips, 40), 'ATR de 0,0040 en EUR/USD son 40 pips')
  ok(cerca(d.stopPips, Math.round(ATR_EJERCICIO * 40 * 10) / 10), 'el Stop-loss es el ATR por el método del Analizador')
  ok(cerca(d.extremoPips, 200), 'el extremo de 20 velas más lejano del precio (1,18 está a 200 pips)')
  const j = datosDelPar(FICHA_JPY, { tasas: TASAS, ahora: AHORA })
  ok(cerca(j.atrPips, 80), 'en un par con yen el pip es 0,01 (ATR 0,80 = 80 pips)')
  ok(datosDelPar({ ...FICHA, atr: null }) === null, 'sin ATR no hay ejercicio: nunca un número inventado')
  ok(datosDelPar({ ...FICHA, precio: NaN }) === null, 'sin precio tampoco')
  ok(datosDelPar(null) === null, 'sin ficha, null')
}

console.log('\n2. El spread: el del puente si es reciente, si no el de la tabla, y se dice cuál')
{
  const fresco = { quotes: { 'EUR/USD': { spread: 0.7 } }, actualizadoEl: '2026-12-16T14:55:00Z' }
  const viejo = { quotes: { 'EUR/USD': { spread: 0.7 } }, actualizadoEl: '2026-12-16T10:00:00Z' }
  const a = datosDelPar(FICHA, { mt5: fresco, ahora: AHORA })
  ok(a.spread === 0.7 && a.fuenteSpread === 'mt5', 'foto de hace 5 minutos: el spread del puente')
  const b = datosDelPar(FICHA, { mt5: viejo, ahora: AHORA })
  ok(b.spread === spreadDeTabla('EUR/USD') && b.fuenteSpread === 'tabla', 'foto de hace 5 horas: el de la tabla del banco de pruebas')
  const c = datosDelPar(FICHA, { ahora: AHORA })
  ok(c.fuenteSpread === 'tabla', 'sin puente: la tabla, rotulada como estimada')
}

console.log('\n3. Leer lo que escribe la persona')
{
  ok(leerNumero('60') === 60, '«60»')
  ok(leerNumero('0,03') === 0.03, 'acepta coma decimal')
  ok(leerNumero(' 2.5 % ') === 2.5, 'acepta punto, espacios y el %')
  ok(leerNumero('abc') === null, 'un texto no es un número')
  ok(leerNumero('') === null && leerNumero(null) === null, 'vacío o nada: null, nunca 0')
  ok(leerNumero('1,2,3') === null, '«1,2,3» no se entiende y no se adivina')
}

console.log('\n4. Comprobar las respuestas')
{
  const ej = ejercicioDe('m5-2')
  const d = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA })
  ok(comprobar(ej, d, '').estado === 'vacio', 'sin escribir nada: «vacío»')
  ok(comprobar(ej, d, 'hola').estado === 'nolee', 'con letras: «no se lee»')
  ok(comprobar(ej, d, String(d.stopPips).replace('.', ',')).estado === 'bien', 'la respuesta exacta: bien')
  ok(comprobar(ej, d, String(d.stopPips + 0.8)).estado === 'bien', 'redondeada a menos de un pip: bien')
  ok(comprobar(ej, d, String(d.atrPips)).estado === 'lejos', 'el ATR sin multiplicar: no')
  ok(comprobar(ej, null, '60').estado === 'sinDato', 'sin datos: no compara nada')
}

console.log('\n5. El lote sale de la calculadora de la app')
{
  const ej = ejercicioDe('m2-3')
  const d = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA })
  ok(d.capital === PERFIL_EJEMPLO.capital && d.riesgoPct === PERFIL_EJEMPLO.riesgoPct && !d.perfilPropio, 'sin perfil: el del ejemplo de la lección, y se dice')
  const r = ej.respuesta(d)
  const c = calcularLote({ capital: PERFIL_EJEMPLO.capital, riesgoPct: PERFIL_EJEMPLO.riesgoPct, pips: d.stopPips, par: 'EUR/USD', tasas: TASAS })
  ok(cerca(r.valor, c.lote), 'el mismo número que `calcularLote`')
  ok(!r.bajoMinimo, 'con el perfil de ejemplo y un Stop-loss normal, el lote NO arranca por debajo del mínimo')
  ok(comprobar(ej, d, c.lote.toFixed(2)).estado === 'bien', 'escrito con dos decimales: bien')
  ok(comprobar(ej, d, (c.lote * 2).toFixed(2)).estado === 'lejos', 'el doble: no')
  const propio = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA, perfil: { capital: 5000, riesgoPct: 2, limiteDiarioPct: 3, maxPerdidasSeguidas: 3, moneda: 'EUR' } })
  ok(propio.perfilPropio && propio.capital === 5000 && propio.riesgoPct === 2 && propio.moneda === 'EUR', 'con perfil: el de la persona, en su moneda')
  const re = ej.respuesta(propio)
  const ce = calcularLote({ capital: 5000, riesgoPct: 2, pips: propio.stopPips, par: 'EUR/USD', tasas: TASAS, moneda: 'EUR' })
  ok(cerca(re.valor, ce.lote), 'en euros, el mismo número que la calculadora en euros')
  const chico = datosDelPar(FICHA_JPY, { tasas: TASAS, ahora: AHORA, perfil: { capital: 100, riesgoPct: 0.5, limiteDiarioPct: 3, maxPerdidasSeguidas: 3 } })
  const rc = ej.respuesta(chico)
  ok(rc && rc.bajoMinimo, 'capital pequeño y Stop-loss largo: el lote sale por debajo del mínimo')
  ok(comprobar(ej, chico, '0,01').estado === 'bien' && comprobar(ej, chico, '0').estado === 'bien' && comprobar(ej, chico, '0,015').estado === 'lejos', 'ahí vale cualquier respuesta de 0,01 o menos, y nada por encima')
  ok(/arriesgarías/.test(ej.porque(chico, rc)), 'y la explicación dice cuánto arriesgaría con 0,01')
}

console.log('\n6. El coste y el acierto para no perder')
{
  const d = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA })
  const coste = ejercicioDe('m6-3').respuesta(d)
  ok(cerca(coste.valor, (d.spread / d.stopPips) * 100), 'peso del spread = spread ÷ Stop-loss × 100')
  const eq = ejercicioDe('m11-1').respuesta(d)
  ok(eq.valor === aciertoDeEquilibrio(d.extremoPips / d.stopPips), 'el acierto para no perder es el del laboratorio')
  ok(ejercicioDe('m11-1').respuesta({ ...d, extremoPips: null }) === null, 'sin extremo de 20 velas: ese ejercicio no sale')
}

console.log('\n7. Las lecciones y las reglas del curso')
{
  ok(EJERCICIOS.length >= 4, 'hay ejercicios')
  for (const e of EJERCICIOS) ok(Boolean(LECCIONES[e.leccion]), `«${e.id}» va en una lección que existe (${e.leccion})`)
  ok(new Set(EJERCICIOS.map((e) => e.leccion)).size === EJERCICIOS.length, 'una lección, un ejercicio')
  ok(ejercicioDe('m0-1') === null, 'una lección sin ejercicio devuelve null')
  const d = datosDelPar(FICHA, { tasas: TASAS, ahora: AHORA })
  const textos = EJERCICIOS.flatMap((e) => {
    const r = e.respuesta(d)
    return [e.titulo, e.pregunta(d), e.pista(d), e.noDice, ...e.datos(d).flat(), r ? e.porque(d, r) : '']
  }).join(' ')
  for (const prohibido of [/\bcompr/i, /\bvend/i, /\bsubir/i, /\bbajar/i, /garantiz/i]) {
    ok(!prohibido.test(textos), `ningún ejercicio dice ${prohibido}: sin dirección`)
  }
  ok(EJERCICIOS.every((e) => typeof e.noDice === 'string' && e.noDice.length > 20), 'todos llevan «Lo que esto NO te dice»')
  ok(PAR_INICIAL === 'EUR/USD', 'arranca con EUR/USD')
}

console.log('\n8. Está enchufado en la pantalla')
{
  const curso = readFileSync(new URL('../src/components/Curso.jsx', import.meta.url), 'utf8')
  const comp = readFileSync(new URL('../src/components/EjercicioCurso.jsx', import.meta.url), 'utf8')
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  ok(/<EjercicioCurso\b/.test(curso), 'la lección pinta el ejercicio')
  ok(/onAnalizar=\{muestra \? null : onAnalizar\}/.test(curso), 'en la página web (muestra) no hay botón al Analizador')
  ok(/<Curso[\s\S]*?mercado=\{\{ fichas: mercado\.fichas, tasas: mercado\.ratesUSD, mt5 \}\}/.test(app), 'la app le pasa los datos de hoy al curso')
  ok(/<Curso[\s\S]*?onAnalizar=\{\(par\) =>[\s\S]*?lado: null/.test(app), 'el camino al Analizador lleva el par y NO una dirección')
  ok(!/var\(--(green|red)\)/.test(comp), 'la respuesta no se pinta de verde ni de rojo')
  ok(!/setDoc|updateDoc|addDoc/.test(comp), 'el ejercicio no guarda nada')
  const es = readFileSync(new URL('../src/lib/i18n/textos/es.js', import.meta.url), 'utf8')
  for (const k of [...comp.matchAll(/t\('(ejer\.[a-zA-Z]+)'/g)].map((m) => m[1].split('.')[1])) {
    ok(new RegExp(`\\n  ejer: \\{[\\s\\S]*?\\n    ${k}:`).test(es), `la clave ejer.${k} existe en español`)
  }
}

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
