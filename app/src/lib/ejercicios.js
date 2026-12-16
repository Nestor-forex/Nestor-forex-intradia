// Los ejercicios del curso con los datos de HOY (2026-12-16). Sin React.
//
// Lo pidió el plan («con los datos actuales del par X, ¿dónde colocarías tu
// stop basado en el ATR? Ingrésalo aquí») y lo eligió Néstor el 2026-12-16.
// Cuatro lecciones llevan un ejercicio: la persona elige un par, la app le
// enseña los números de hoy de ese par, la persona hace la cuenta y la app le
// dice si le salió.
//
// ⚠️ LAS CUENTAS SON LAS DE LA APP, no unas nuevas. El Stop-loss de 1,5 ATR es
// el método «a cada lado» del Analizador (`ATR_REVERSION` en swing, `ATR_STOP`
// en intradía), el lote sale de `calcularLote` (la calculadora), el spread de
// la foto del puente de MT5 o de la MISMA tabla con la que el banco de pruebas
// descuenta el coste, y el acierto para no perder de `aciertoDeEquilibrio` (el
// laboratorio). Una cuenta propia aquí podría dar otro número que la pantalla
// de al lado, sin que nada fallara.
//
// ⚠️ NINGÚN EJERCICIO TIENE DIRECCIÓN. Se pregunta a cuántos pips queda el
// Stop-loss, no dónde ponerlo para comprar o vender: la dirección la elige
// siempre la persona, también en el curso.
//
// ⚠️ NO HAY NOTA Y NO SE GUARDA NADA. El curso no tiene ranking (ver
// `curso.js`): el ejercicio sirve para comprobar que la cuenta se entendió.
//
// ⚠️ EL CONTENIDO VA EN ESPAÑOL, como las lecciones. Los botones y rótulos, en
// los 13 idiomas (`ejer.*`).
//
// Este archivo es GEMELO.

import { tamanoPip } from './analizador.js'
import { calcularLote, LOTE_MINIMO } from './calc.js'
import { aciertoDeEquilibrio } from './laboratorio.js'
import * as MC from './marketCalc.js'
import { leerPerfil } from './perfilRiesgo.js'
import { MONEDA_POR_DEFECTO, esMonedaCuenta } from './monedaCuenta.js'
import { EDAD_MAX_MT5_MIN } from './precioVivo.js'
import { spreadDe as spreadDeTabla } from '../../scripts/lib/costes.mjs'

// El método «1,5 ATR a cada lado» del Analizador. Cada app exporta el suyo.
export const ATR_EJERCICIO = MC.ATR_REVERSION ?? MC.ATR_STOP

// El par con el que arranca el ejercicio. La persona lo cambia.
export const PAR_INICIAL = 'EUR/USD'

// Si la persona no ha llenado su perfil de riesgo, se usa éste.
// ⚠️ No es el de la lección (1.000 USD): con 1.000 y el Stop-loss de un día
// normal de la app de swing (~100 pips) el lote sale por debajo de 0,01, y el
// ejercicio arrancaría siempre en el caso raro. Lo vio el navegador.
export const PERFIL_EJEMPLO = Object.freeze({ capital: 5000, riesgoPct: 1 })

const num = (x) => typeof x === 'number' && Number.isFinite(x)
const r1 = (x) => Math.round(x * 10) / 10
const fmt = (n, d = 1) => (num(n) ? n.toFixed(d).replace('.', ',') : '—')
// Un entero con punto de miles, como se escribe en español: 5.000.
const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/**
 * Lee lo que escribió la persona. Acepta coma o punto decimal y espacios.
 * `null` si no es un número: no se compara nada con un texto que no se entiende.
 */
export function leerNumero(texto) {
  if (typeof texto !== 'string') return null
  const limpio = texto.trim().replace(/\s/g, '').replace('%', '').replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(limpio) && !/^-?\.\d+$/.test(limpio)) return null
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

/**
 * Los números de HOY de un par, ya listos para los cuatro ejercicios.
 *
 * `null` si falta el precio o el ATR: sin ellos no hay ejercicio, y nunca se
 * inventa un número para que lo haya.
 *
 * El spread: el de la foto del puente si es reciente (`EDAD_MAX_MT5_MIN`); si
 * no, el de la tabla del banco de pruebas, y se dice cuál es (`fuenteSpread`).
 */
export function datosDelPar(ficha, { tasas = null, mt5 = null, perfil = null, ahora = new Date() } = {}) {
  if (!ficha || !num(ficha.precio) || !num(ficha.atr) || ficha.atr <= 0) return null
  const pip = tamanoPip(ficha.dec)
  const atrPips = ficha.atr / pip
  const stopPips = r1(ATR_EJERCICIO * atrPips)
  if (!(stopPips > 0)) return null

  // El spread
  let spread = null
  let fuenteSpread = null
  const q = mt5?.quotes?.[ficha.name]
  const ms = typeof mt5?.actualizadoEl === 'string' ? new Date(mt5.actualizadoEl).getTime() : NaN
  const minutos = Number.isFinite(ms) ? (ahora.getTime() - ms) / 60000 : null
  if (q && num(q.spread) && q.spread > 0 && minutos != null && minutos <= EDAD_MAX_MT5_MIN) {
    spread = q.spread
    fuenteSpread = 'mt5'
  } else {
    try {
      const s = spreadDeTabla(ficha.name)
      if (num(s) && s > 0) {
        spread = s
        fuenteSpread = 'tabla'
      }
    } catch {
      // un par sin fila en la tabla se queda sin spread
    }
  }

  // El otro extremo del rango de 20 velas: el más lejano del precio. No es una
  // dirección: es la distancia más larga que el precio recorrió en ese rango.
  const lejos = [ficha.sop, ficha.res].filter(num).map((x) => Math.abs(x - ficha.precio) / pip)
  const extremoPips = lejos.length ? r1(Math.max(...lejos)) : null

  // El perfil: el de la persona si está completo, si no el de ejemplo.
  const p = leerPerfil(perfil)
  const propio = num(p.capital) && p.capital > 0 && num(p.riesgoPct) && p.riesgoPct > 0
  const moneda = propio && esMonedaCuenta(p.moneda) ? p.moneda : MONEDA_POR_DEFECTO

  return {
    par: ficha.name,
    dec: ficha.dec,
    precio: ficha.precio,
    atrPips: r1(atrPips),
    stopPips,
    spread,
    fuenteSpread,
    extremoPips: extremoPips && extremoPips > 0 ? extremoPips : null,
    capital: propio ? p.capital : PERFIL_EJEMPLO.capital,
    riesgoPct: propio ? p.riesgoPct : PERFIL_EJEMPLO.riesgoPct,
    moneda,
    perfilPropio: propio,
    tasas,
  }
}

// Los cuatro ejercicios. Cada uno:
//   leccion   — la lección donde aparece (ids de `curso/es.js`)
//   datos(d)  — qué números de hoy se enseñan, como [rótulo, valor]
//   pregunta(d), unidad, pista(d)
//   respuesta(d) → { valor, tolerancia, texto } o null si con esos datos no sale
//   porque(d, r) — la cuenta hecha, para enseñarla después de contestar
//   noDice    — lo que el ejercicio NO dice
export const EJERCICIOS = Object.freeze([
  {
    id: 'stop',
    leccion: 'm5-2',
    titulo: 'A cuántos pips queda el Stop-loss',
    datos: (d) => [
      ['Precio', fmt(d.precio, d.dec)],
      ['ATR de hoy', `${fmt(d.atrPips)} pips`],
    ],
    pregunta: () => `Con el método «${fmt(ATR_EJERCICIO)} ATR a cada lado» del Analizador, ¿a cuántos pips del precio queda el Stop-loss?`,
    unidad: 'pips',
    pista: () => `Multiplica el ATR por ${fmt(ATR_EJERCICIO)}.`,
    respuesta: (d) => ({ valor: d.stopPips, tolerancia: Math.max(1, d.stopPips * 0.03), texto: `${fmt(d.stopPips)} pips` }),
    porque: (d) => `${fmt(d.atrPips)} pips × ${fmt(ATR_EJERCICIO)} = ${fmt(d.stopPips)} pips. Por debajo de eso, el movimiento normal de una vela de este par podría tocar el Stop-loss.`,
    noDice: 'El Stop-loss a esa distancia no dice hacia dónde irá el precio: solo deja fuera el ruido normal del par.',
  },
  {
    id: 'lote',
    leccion: 'm2-3',
    titulo: 'Qué lote usar con ese Stop-loss',
    datos: (d) => [
      ['Capital', `${miles(d.capital)} ${d.moneda}${d.perfilPropio ? '' : ' (ejemplo)'}`],
      ['Riesgo por operación', `${fmt(d.riesgoPct)} %`],
      [`Stop-loss (${fmt(ATR_EJERCICIO)} ATR)`, `${fmt(d.stopPips)} pips`],
    ],
    pregunta: (d) => `¿Qué lote arriesga el ${fmt(d.riesgoPct)} % de tu capital con el Stop-loss a ${fmt(d.stopPips)} pips en ${d.par}? Escríbelo con dos decimales.`,
    unidad: 'lotes',
    pista: (d) => `Primero cuánto arriesgas en ${d.moneda}; después divide entre los pips del Stop-loss y lo que vale un pip por lote.`,
    respuesta: (d) => {
      const r = calcularLote({ capital: d.capital, riesgoPct: d.riesgoPct, pips: d.stopPips, par: d.par, tasas: d.tasas || {}, moneda: d.moneda })
      if (!r.ok) return null
      if (r.bajoMinimo) return { valor: r.lote, tolerancia: LOTE_MINIMO, texto: `menos de ${fmt(LOTE_MINIMO, 2)}`, bajoMinimo: true, calc: r }
      return { valor: r.lote, tolerancia: 0.0101, texto: `${fmt(r.lote, 2)} lotes`, calc: r }
    },
    porque: (d, r) => {
      const c = r.calc
      const base = `Arriesgas ${fmt(c.riesgoUsd, 2)} ${d.moneda}. Un pip de ${d.par} vale ${fmt(c.pip, 2)} ${d.moneda} por lote. ${fmt(c.riesgoUsd, 2)} ÷ (${fmt(d.stopPips)} × ${fmt(c.pip, 2)}) = ${fmt(c.lote, 4)} lotes.`
      return r.bajoMinimo
        ? `${base} Eso es menos de ${fmt(LOTE_MINIMO, 2)}, el lote más pequeño que suele dejar abrir un bróker: con ${fmt(LOTE_MINIMO, 2)} arriesgarías ${fmt(c.riesgoMinimoUsd, 2)} ${d.moneda}, más de lo que querías.`
        : base
    },
    noDice: 'Un lote bien calculado no hace ganar la operación: hace que, si se pierde, se pierda lo que decidiste.',
  },
  {
    id: 'coste',
    leccion: 'm6-3',
    titulo: 'Cuánto pesa el spread de hoy',
    datos: (d) => [
      ['Spread', `${fmt(d.spread)} pips${d.fuenteSpread === 'mt5' ? ' (cuenta real del desarrollador)' : ' (estimado)'}`],
      [`Stop-loss (${fmt(ATR_EJERCICIO)} ATR)`, `${fmt(d.stopPips)} pips`],
    ],
    pregunta: () => '¿Qué porcentaje del Stop-loss se lleva el spread?',
    unidad: '%',
    pista: () => 'Divide el spread entre el Stop-loss y multiplica por 100.',
    respuesta: (d) => {
      if (!num(d.spread)) return null
      const v = (d.spread / d.stopPips) * 100
      return { valor: v, tolerancia: Math.max(0.2, v * 0.1), texto: `${fmt(v)} %` }
    },
    porque: (d, r) => {
      const empate = ((1 + r.valor / 100) / 2) * 100
      return `${fmt(d.spread)} ÷ ${fmt(d.stopPips)} × 100 = ${fmt(r.valor)} %. Con el Stop-loss y el Take-profit a la misma distancia, ese coste sube el acierto que hace falta para empatar del 50 % al ${fmt(empate)} %.`
    },
    noDice: 'Que el coste pese poco no hace buena una operación: solo hace que entrar no la ponga cuesta arriba. Y alejar el Stop-loss para que pese menos también hace perder más cuando se toca.',
  },
  {
    id: 'equilibrio',
    leccion: 'm11-1',
    titulo: 'Qué acierto hace falta para no perder',
    datos: (d) => [
      [`Stop-loss (${fmt(ATR_EJERCICIO)} ATR)`, `${fmt(d.stopPips)} pips`],
      ['Take-profit en el extremo de 20 velas más lejano', `${fmt(d.extremoPips)} pips`],
    ],
    pregunta: () => 'Con esos dos niveles, ¿qué porcentaje de acierto hace falta para no perder (sin contar costes)?',
    unidad: '%',
    pista: () => 'Primero el R/B: Take-profit ÷ Stop-loss. Después 1 ÷ (1 + R/B), en porcentaje.',
    respuesta: (d) => {
      if (!num(d.extremoPips)) return null
      const rb = d.extremoPips / d.stopPips
      const v = aciertoDeEquilibrio(rb)
      return { valor: v, tolerancia: 2, texto: `${v} %`, rb }
    },
    porque: (d, r) => `R/B = ${fmt(d.extremoPips)} ÷ ${fmt(d.stopPips)} = 1:${fmt(r.rb, 2)}. Acierto para no perder = 1 ÷ (1 + ${fmt(r.rb, 2)}) = ${r.valor} %. Con el spread y el swap, un poco más.`,
    noDice: 'Saber qué acierto hace falta no dice si se va a conseguir. Un Take-profit lejano pide menos acierto, pero también se alcanza menos veces.',
  },
])

/** El ejercicio de una lección, o null si no tiene. */
export function ejercicioDe(idLeccion) {
  return EJERCICIOS.find((e) => e.leccion === idLeccion) || null
}

/**
 * Compara lo que escribió la persona con la cuenta de la app.
 *  'vacio'  — no escribió nada
 *  'nolee'  — no es un número
 *  'bien'   — dentro de la tolerancia
 *  'lejos'  — fuera
 *  'sinDato'— con los datos de hoy ese ejercicio no sale
 *
 * ⚠️ Con un lote por debajo del mínimo, «bien» es cualquier respuesta entre 0
 * y 0,01: la lección es justo que ese lote no se puede abrir.
 */
export function comprobar(ejercicio, datos, texto) {
  if (!ejercicio || !datos) return { estado: 'sinDato' }
  const r = ejercicio.respuesta(datos)
  if (!r) return { estado: 'sinDato' }
  if (typeof texto !== 'string' || !texto.trim()) return { estado: 'vacio', respuesta: r }
  const n = leerNumero(texto)
  if (n == null) return { estado: 'nolee', respuesta: r }
  const ok = r.bajoMinimo ? n >= 0 && n <= LOTE_MINIMO + 1e-9 : Math.abs(n - r.valor) <= r.tolerancia + 1e-9
  return { estado: ok ? 'bien' : 'lejos', respuesta: r, escrito: n }
}
