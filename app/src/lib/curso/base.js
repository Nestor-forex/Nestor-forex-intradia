// Las piezas que comparten TODAS las lecciones del curso: lo que se importa del
// código de la app y los números de ejemplo que se calculan con él
// (2026-12-18, la caja fuerte A).
//
// Vivían arriba de `es.js`. Se separaron cuando las lecciones de PAGO se fueron
// al repositorio privado `nestor-forex-curso`: esas lecciones usan estas mismas
// piezas, y si cada lado tuviera su copia, una lección gratis y una de pago
// podrían decir dos números distintos sin que nada fallara.
//
// ⚠️ AQUÍ NO VA NINGÚN TEXTO DE UNA LECCIÓN. Solo números y cuentas.
//
// Este archivo es GEMELO.

import { OPS_PARA_CREER } from '../sombra.js'
import { SUGERIDO, frenoEnDolares, operacionesHastaElFreno } from '../perfilRiesgo.js'
import { PERIODOS_MEDIAS, PERIODO_ATR, PERIODO_RSI, PESOS_FUERZA, RSI_MAX, TENDENCIA_MIN, UMBRALES_COMPRESION, UMBRAL_FUERZA, VELAS_ATRAS_COMPRESION, VENTANAS_FUERZA } from '../marketCalc.js'
// Lo que solo existe en UNA de las dos apps (el modo rango y la distancia del
// Stop-loss) se lee por aquí: un nombre que la otra app no exporta sale
// `undefined` en vez de romper la importación.
import * as MC from '../marketCalc.js'
import { UMBRAL_NEUTRO } from '../tasas.js'
import { spreadDe } from '../../../scripts/lib/costes.mjs'
import { HORAS_VISTA } from '../calendario.js'
import { APP } from '../identidad.js'
import { COJIN_ESTRUCTURA, MAX_PLANTILLAS, RR_AVISO } from '../analizador.js'
import { HERRAMIENTAS_DE_ESTILO } from '../estilo.js'
import { MAX_ABIERTAS, costesPractica } from '../practica.js'
import { aciertoDeEquilibrio } from '../laboratorio.js'
import { leerOperaciones, quitarRepetidas } from '../importarOperaciones.js'
import { MINIMO_PARA_ENSEÑAR, diagnostico, margen, resumir } from '../diagnostico.js'
import { MEDICION } from '../medicion.js'

// La medición de la app con la vara neutra (Stop-loss y Take-profit a la misma
// distancia), que es la que separa «acierta la dirección» de «gana dinero».
// En la app de swing el campo se llama `porRiesgo`; en la de intradía,
// `porRiesgoConSpread`. Las dos llevan el spread descontado.
export const NEUTRA = MEDICION.neutra ?? {}
export const POR_R_NEUTRA_NUM = NEUTRA.porRiesgo ?? NEUTRA.porRiesgoConSpread
export const POR_R_NEUTRA = Number.isFinite(POR_R_NEUTRA_NUM)
  ? (POR_R_NEUTRA_NUM < 0 ? '−' : '+') + Math.abs(POR_R_NEUTRA_NUM).toFixed(2).replace('.', ',')
  : 'un resultado negativo'

export const L = OPS_PARA_CREER

// El ejemplo del módulo 3 se calcula con las MISMAS funciones que usa «Tu freno
// de hoy», con los frenos que la app propone. Si alguien cambia lo sugerido, la
// lección cambia sola.
export const PERFIL_EJEMPLO = Object.freeze({ capital: 1000, riesgoPct: 1, ...SUGERIDO })
export const FRENO_USD = frenoEnDolares(PERFIL_EJEMPLO)
export const OPS_FRENO = operacionesHastaElFreno(PERFIL_EJEMPLO)
export const fmt = (n) => String(n).replace('.', ',')
// m2-3: el ejemplo de «acertaste más y perdiste». Se calcula, no se escribe:
// la prueba comprueba que con este número salen más aciertos que fallos y aun
// así un resultado negativo.
export const ACIERTOS_LOTE = 6

// Módulo 4: la fuerza se calcula con las ventanas y los pesos que usa ESTA app
// (velas diarias en swing, de una hora en intradía). Se leen de `marketCalc.js`.
export const VELA = APP === 'swing' ? 'día' : 'hora'
export const VELAS = APP === 'swing' ? 'días' : 'horas'
export const VENT = VENTANAS_FUERZA.map((k) => `${k} ${k === 1 ? VELA : VELAS}`)
export const PCT = PESOS_FUERZA.map((w) => `${Math.round(w * 100)} %`)
export const UMBRAL = fmt(UMBRAL_FUERZA)

// Módulo 5: las medias que ESTA app usa para la tendencia, y su RSI y su ATR.
export const EMA_C = PERIODOS_MEDIAS.ema[0]
export const EMA_L = PERIODOS_MEDIAS.ema[1]
export const SWING = APP === 'swing'
export const CORTES = UMBRALES_COMPRESION

// Módulo 6: los spreads salen de la MISMA tabla con la que el banco de pruebas
// descuenta el coste (`scripts/lib/costes.mjs`), y la banda del swap de
// `tasas.js`. Si cambian allí, la lección cambia sola.
export const SP_MAYOR = spreadDe('EUR/USD')
export const SP_CRUCE = spreadDe('NZD/CHF')
export const pct1 = (x) => fmt((x * 100).toFixed(1))
// Con stop y objetivo a la misma distancia, un coste c (en fracción del stop)
// se paga al ganar y al perder: p·(1 − c) = (1 − p)·(1 + c) → p = (1 + c) / 2.
export const aciertoParaEmpatar = (spreadPips, stopPips) => (1 + spreadPips / stopPips) / 2
export const STOP_SW = 120
export const STOP_ID = 30
export const SP_EJ = 2

// Módulo 8: la correlación solo la calcula la app de swing (`correlacion.js`
// no existe en intradía, y por eso no se puede importar desde aquí, que es
// gemelo). Los dos números van escritos, y `prueba-curso.mjs` los compara con
// `correlacion.js` donde el archivo existe.
export const CORREL_ALTA_TXT = 0.7
export const VENTANA_CORREL_TXT = 60

// Módulo 9. Los números del Analizador se LEEN del código: el método «1,5 ATR
// a cada lado» usa `ATR_REVERSION` en swing y `ATR_STOP` en intradía (las dos
// valen 1,5 hoy, y se leen las dos con `MC` porque cada app exporta la suya).
export const ATR_SIMETRICO = MC.ATR_REVERSION ?? MC.ATR_STOP
export const N_TENDENCIAS = HERRAMIENTAS_DE_ESTILO.tendencias.length
export const N_RANGOS = HERRAMIENTAS_DE_ESTILO.rangos.length

// Módulo 10. ⚠️ El 5 de la insignia va escrito: `insignias.js` importa
// `curso.js`, que importa este archivo, así que importarlo de allí haría un
// círculo. `prueba-curso.mjs` lo compara con `META.practica`.
export const INSIGNIA_PRACTICA_TXT = 5
// El ejemplo del módulo 10 se CALCULA con `costesPractica`, la misma cuenta
// que la tarjeta: una compra de EUR/USD con 30 pips de Stop-loss y 45 de
// Take-profit (1:1,5) que ganó, con la entrada de Twelve Data (spread 1,2
// pips) y 0,6 pips de swap en contra por noche. Abierta un lunes y resuelta en
// la vela del martes: dos noches. Solo es aritmética, no un resultado medido.
export const EJEMPLO_PRACTICA = Object.freeze({
  app: APP, par: 'EUR/USD', lado: 'COMPRA', entrada: 1.1, sl: 1.097, tp: 1.1045,
  estado: 'ganada', r: 1.5, fuente: 'twelve', spread: 1.2, swap: -0.6, swap3: 3, riesgoUsd: 10,
  creado: Date.parse('2026-11-16T10:00:00Z'),
  velaResuelta: APP === 'swing' ? '2026-11-17' : '2026-11-17 23:00:00',
})
export const C10 = costesPractica(EJEMPLO_PRACTICA)
export const r2 = (x) => fmt(Math.abs(x).toFixed(2))
export const MARGEN_5 = margen(INSIGNIA_PRACTICA_TXT)
export const REVISA = APP === 'swing'
  ? 'La revisa cada 15 minutos con las velas diarias que publica el barrido de esta app, que se actualiza dos veces al día: una operación puede tardar unas horas en aparecer resuelta aunque ya haya tocado el nivel.'
  : 'La revisa cada 15 minutos con las velas de una hora que publica el barrido de esta app, que se actualiza cada hora.'

// Módulo 11. El acierto que hace falta para no perder sale de
// `aciertoDeEquilibrio` (el mismo que enseña el laboratorio), y el margen de
// `margen()`. Los dos casos con fecha son de esta memoria y lo dicen.
export const EQ = (rb) => aciertoDeEquilibrio(rb)
export const M25 = margen(25)
export const M150 = margen(L)
export const solapan = (a, ma, b, mb) => Math.abs(a - b) <= ma + mb

// Módulo 12: los ejemplos se calculan con las MISMAS funciones que usa la app
// al importar del bróker y al partir el Diario en grupos. Son operaciones de
// EJEMPLO, no de nadie.
export const CSV_EJEMPLO = 'Ticket,Symbol,Type,Volume,Close time,Profit,Swap,Commission\n1001,EURUSD,buy,0.03,2026.11.10 15:00,40.00,-3.20,-1.50\n'
export const IMP = leerOperaciones(CSV_EJEMPLO, ['EUR/USD']).operaciones[0]
export const IMP_NETO = IMP.pl
export const IMP_REPETIDAS = quitarRepetidas([IMP], [IMP]).length
export const din = (n) => (n >= 0 ? '+' : '−') + fmt(Math.abs(n).toFixed(2))

// 20 operaciones de ejemplo: 8 en cruces (5 ganadas) y 12 con dólar (6
// ganadas). Lo que importa es el ± de cada grupo, no los números.
export const opEj = (par, dir, pl) => ({ par, dir, pl, lote: 0.03, estado: 'cerrada' })
export const EJEMPLO_GRUPOS = Object.freeze([
  ...['EUR/CHF', 'GBP/JPY', 'EUR/CAD', 'EUR/CHF', 'GBP/JPY', 'EUR/CAD', 'EUR/CHF', 'GBP/JPY'].map((par, i) => opEj(par, i % 2 ? 'Venta' : 'Compra', i < 5 ? 10 : -10)),
  ...['EUR/USD', 'USD/JPY', 'EUR/USD', 'EUR/USD', 'AUD/USD', 'EUR/USD', 'EUR/USD', 'USD/CAD', 'EUR/USD', 'EUR/USD', 'USD/JPY', 'EUR/USD'].map((par, i) => opEj(par, i % 3 ? 'Compra' : 'Venta', i < 6 ? 10 : -10)),
])
export const DG = diagnostico(EJEMPLO_GRUPOS)
export const G_CRU = DG.tipoDePar.find((g) => g.clave === 'cruces')
export const G_DOL = DG.tipoDePar.find((g) => g.clave === 'dolar')
export const G_EURUSD = DG.pares.find((g) => g.clave === 'EUR/USD')
export const pct0 = (x) => Math.round(x)
export const GRUPOS_SE_TOCAN = Math.abs(pct0(G_CRU.pct) - pct0(G_DOL.pct)) <= G_CRU.margen + G_DOL.margen

// 10 operaciones de ejemplo: 7 ganan poco y 3 pierden mucho.
export const EJEMPLO_ACIERTO = Object.freeze([...Array(7).fill(10), ...Array(3).fill(-30)].map((pl) => opEj('EUR/USD', 'Compra', pl)))
export const RA = resumir(EJEMPLO_ACIERTO)

// Lo que se importa arriba también se reexporta: las lecciones de
// `es.js` (gratis) y las de pago del repositorio privado lo usan tal cual.
export { OPS_PARA_CREER, SUGERIDO, frenoEnDolares, operacionesHastaElFreno, PERIODOS_MEDIAS, PERIODO_ATR, PERIODO_RSI, PESOS_FUERZA, RSI_MAX, TENDENCIA_MIN, UMBRALES_COMPRESION, UMBRAL_FUERZA, VELAS_ATRAS_COMPRESION, VENTANAS_FUERZA, UMBRAL_NEUTRO, spreadDe, HORAS_VISTA, APP, COJIN_ESTRUCTURA, MAX_PLANTILLAS, RR_AVISO, HERRAMIENTAS_DE_ESTILO, MAX_ABIERTAS, costesPractica, aciertoDeEquilibrio, leerOperaciones, quitarRepetidas, MINIMO_PARA_ENSEÑAR, diagnostico, margen, resumir, MEDICION, MC }
