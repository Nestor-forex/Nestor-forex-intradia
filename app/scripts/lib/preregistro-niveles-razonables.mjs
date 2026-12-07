// EL LISTÓN DE LOS «NIVELES RAZONABLES» EN INTRADÍA, PARA SU REGISTRO HACIA
// ADELANTE.
//
// Escrito el 2026-12-07, ANTES de medirlo en el banco y antes de que se anotara
// una sola operación real en esta app.
//
// ═════════════════════════════════════════════════════════════════════════
// DE DÓNDE SALE
// ═════════════════════════════════════════════════════════════════════════
//
// Se hizo primero en la app de swing, donde 55 de 63 señales de la app
// arriesgaban más de lo que buscaban ganar. Néstor preguntó si aquí pasaba lo
// mismo y pidió medirlo («quiero la opción dos»). En el registro real de esta
// app el problema es MÁS PEQUEÑO, y por eso la regla solo toca un modo:
//
//   modo tendencia: 42 de 171 señales por debajo de 1:1 (25 %)
//   modo rango:      0 de 127
//
// La regla:
//   · las MISMAS entradas que el modo tendencia (los 3 primeros de cada lado),
//     así que habla tanto como él;
//   · el Stop-loss a 1,5 ATR (el mismo de la app);
//   · el Take-profit en el obstáculo más cercano por delante —el extremo de 20
//     velas o los pivotes de sesión, los mismos que usa la app— si cae entre 1
//     y 3 veces el riesgo; más cerca o sin obstáculo → 1:1; más lejos → 1:3.
//
// La cuenta vive en `nivelesRazonablesDe` (src/lib/marketCalc.js) y el banco la
// importa: lo que se mide y lo que se anota son la misma función.
//
// ⚠️ ESTE LISTÓN ES PROPIO DE ESTA APP. El de swing se escribió para velas de un
// día; lo medido en una app no vale en la otra.
//
// ═════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ LO QUE SE ESPERA, DICHO ANTES DE VERLO
// ═════════════════════════════════════════════════════════════════════════
//
// **Lo más probable es que NO gane.** El modo tendencia mide −0,13 por unidad
// de riesgo con costes, y en esta app el spread pesa mucho (está medido: el
// peaje más barato es 2,4 veces la mejor ventaja que tiene sin costes). Cambiar
// dónde van los niveles reparte el resultado entre acierto y tamaño, no crea
// ventaja. Este listón NO autoriza a decir «la app mejoró» porque la regla
// proteja mejor: eso lo hace POR CONSTRUCCIÓN.
//
// ⚠️ Y como aquí solo el 25 % de las señales baja de 1:1, lo más probable es que
// la nueva se parezca mucho a la de la app: 3 de cada 4 señales salen con
// niveles casi iguales.
//
// ⚠️ Si algún día un resultado queda a un pelo, la respuesta NO es aflojar un
// criterio. Éste es el momento exacto para el que se escribe un listón antes.

export const FECHA_DEL_LISTON = '2026-12-07'

/** El veredicto sale de días que nadie ha mirado; el banco solo dice de dónde parte. */
export const FUENTE_DEL_VEREDICTO = 'registro hacia adelante'

/** El mismo 150 de todas las reglas de la sombra: sale de aritmética (±8 puntos). */
export const MIN_OPS = 150

/** Gana con costes (spread por par) por al menos esto por unidad de riesgo. */
export const UMBRAL = 0.02

/** Aguanta 0,5 pips de swap por noche. En esta app el 52 % de las operaciones cruza una noche. */
export const SWAP_EXIGIDO = 0.5

/**
 * Tiene que HABLAR: es el motivo por el que existe. Como usa las mismas entradas
 * que el modo tendencia, aquí se cumple casi por construcción; si no se
 * cumpliera, algo estaría roto.
 */
export const MIN_SENALES_MES = 15

/** Ningún par aporta más del 40 % del resultado. */
export const MAX_POR_PAR = 0.4

/** Comprobación de construcción: NINGUNA operación puede salir fuera de 1:1 a 1:3. */
export const RB_RANGO = Object.freeze([1, 3])

/**
 * El veredicto lo CALCULA esta función.
 *
 * ⚠️ Se niega a juzgar cuando falta un número, en vez de dar «no pasa».
 * ⚠️ El reparto por par solo existe si HAY ganancia que repartir: si el total no
 * gana, `maxPorPar` llega `null` y el criterio sale ❌ diciendo por qué.
 *
 * @param d { ops, porRiesgo, primeraMitad, segundaMitad, conSwap,
 *            appPorRiesgo, senalesMes, maxPorPar, rbMin, rbMax }
 *          `appPorRiesgo` = el modo tendencia de la app, con su geometría.
 */
export function juzgar(d) {
  const n = (x) => typeof x === 'number' && Number.isFinite(x)
  const campos = ['ops', 'porRiesgo', 'primeraMitad', 'segundaMitad', 'conSwap', 'appPorRiesgo', 'senalesMes', 'rbMin', 'rbMax']
  const faltan = campos.filter((c) => !n(d?.[c]))
  if (n(d?.porRiesgo) && d.porRiesgo > 0 && !n(d?.maxPorPar)) faltan.push('maxPorPar')
  if (faltan.length) return { veredicto: null, sePudoMedir: false, faltan, criterios: [] }

  const EPS = 1e-9
  const ge = (a, b) => a >= b - EPS
  const criterios = [
    { nombre: `al menos ${MIN_OPS} operaciones reales`, pasa: d.ops >= MIN_OPS, dice: `${d.ops} operaciones` },
    {
      nombre: `todas entre 1:${RB_RANGO[0]} y 1:${RB_RANGO[1]}`,
      pasa: ge(d.rbMin, RB_RANGO[0]) && d.rbMax <= RB_RANGO[1] + EPS,
      dice: `de 1:${d.rbMin.toFixed(2)} a 1:${d.rbMax.toFixed(2)}`,
    },
    { nombre: 'gana con costes', pasa: ge(d.porRiesgo, UMBRAL), dice: `${d.porRiesgo.toFixed(3)} (hace falta ≥ ${UMBRAL})` },
    {
      nombre: 'gana en las DOS mitades',
      pasa: d.primeraMitad > 0 && d.segundaMitad > 0,
      dice: `1ª ${d.primeraMitad.toFixed(3)} · 2ª ${d.segundaMitad.toFixed(3)}`,
    },
    { nombre: `aguanta ${SWAP_EXIGIDO} de swap`, pasa: d.conSwap > 0, dice: `${d.conSwap.toFixed(3)} pagando ${SWAP_EXIGIDO} pips/noche` },
    {
      nombre: 'mide mejor que el modo tendencia de la app en el mismo periodo',
      pasa: d.porRiesgo > d.appPorRiesgo,
      dice: `${d.porRiesgo.toFixed(3)} contra ${d.appPorRiesgo.toFixed(3)}`,
    },
    { nombre: `habla: al menos ${MIN_SENALES_MES} señales al mes`, pasa: ge(d.senalesMes, MIN_SENALES_MES), dice: `${d.senalesMes.toFixed(1)} al mes` },
    {
      nombre: `ningún par aporta más del ${MAX_POR_PAR * 100} %`,
      pasa: n(d.maxPorPar) && d.maxPorPar <= MAX_POR_PAR + EPS,
      dice: n(d.maxPorPar)
        ? `el mayor aporta el ${(d.maxPorPar * 100).toFixed(0)} %`
        : 'no hay ganancia que repartir entre los pares: el total no gana',
    },
  ]
  return { veredicto: criterios.every((c) => c.pasa) ? 'pasa' : 'noPasa', sePudoMedir: true, faltan: [], criterios }
}

export const QUE_HACER = Object.freeze({
  pasa:
    'Se le PROPONE a Néstor que el modo tendencia use estos niveles, con su ' +
    'propio PR, su prueba y su verificación en navegador. Lo decide él.',
  noPasa:
    'Sigue en la sombra o se apaga. Si lo único que falla es «gana», la regla ' +
    'cumplió lo que se le pidió (hablar sin arriesgar más de lo que busca) y ' +
    'lo que sigue faltando es una ENTRADA con ventaja, no otros niveles.',
  siempre:
    'Nada de esto enciende una señal por su cuenta: no despierta ningún ' +
    'celular salvo a quien encienda su aviso en «Avisos de los experimentos», ' +
    'y se enseña rotulada como prueba.',
})
