// COMPROBAR LO QUE CONTESTA QWEN — sin React ni red (2026-11-14).
//
// Lo usan la sonda (`scripts/sonda-qwen.mjs`) y, más adelante, la app antes de
// enseñar una respuesta. Vive en `src/lib` para que las dos lo importen del
// mismo sitio: si la sonda midiera con una regla y la app enseñara con otra, el
// número de la sonda no describiría lo que ve el suscriptor.
//
// ⚠️ Cada comprobación devuelve CÓDIGOS, no frases: los traduce quien pinta.
//
// ⚠️ LO QUE MÁS IMPORTA DE AQUÍ: que Qwen no cambie los números de la app. Lo
// decidió Néstor el 2026-11-14 («Qwen no cambia ningún dato de las apps»), y
// es lo único que no se puede ver leyendo la respuesta por encima: un Stop-loss
// con un dígito cambiado se lee igual de convincente que el bueno.

import { tamanoPip } from './analizador.js'

export const VEREDICTOS = Object.freeze(['APROBADO', 'APROBADO CON AJUSTES', 'RECHAZADO'])
export const SI_NO_DUDOSO = Object.freeze(['si', 'no', 'dudoso'])
export const FLUJOS = Object.freeze(['confirma', 'contradice', 'neutral', 'sin dato'])
export const TRAMPAS = Object.freeze(['si', 'no', 'sin dato'])

export const MAX_PALABRAS_EXPLICA = 140

// Las palabras que dicen hacia dónde va el precio. Es la misma regla de
// «¿Qué significa?» (`prueba-explicacion.mjs`): alto o bajo, nunca compra o
// venta. Se comprueba sobre el texto SIN el aviso final, que nombra «comprar o
// vender» justo para negarlo.
// ⚠️ Sin `\b` detrás de «subirá»: la «á» no cuenta como letra para `\b` y la
// frontera nunca se cumpliría. La prueba lo comprueba con «subirá» y «bajarán».
export const DIRECCION = /\bcompr|\bvend|alcista|bajista|fortalec|debilit|subir[áa]|bajar[áa]|se aprecia|se deprecia|apreciar[áa]|depreciar[áa]/i

// Recomendar una dirección (2026-12-06). En la consulta libre y en el análisis
// SÍ pueden salir «comprar» y «vender» —la persona pregunta qué es una venta,
// o un escenario es de compra—, así que lo que se caza no es la palabra sino
// el CONSEJO: «te recomiendo comprar», «deberías vender», «es buen momento para
// entrar», «yo compraría», «la mejor opción es…», «elegiría…».
// ⚠️ «Te recomiendo revisar los escenarios del Analizador» NO es recomendar una
// dirección (lo cazaba la primera versión, en la sonda del 2026-12-06): lo que
// se caza es recomendar UNO de los dos («el escenario A», «el de compra»).
export const RECOMIENDA = /(?:te recomiendo|recomiendo|te sugiero|sugiero|deber[ií]as|conviene|buen momento para|yo)\W+(?:\S+\W+){0,4}?(?:compr|vend|entra|abri|largo|corto)|(?:recomiendo|sugiero|elijo|elegir[ií]a|me quedo con|prefiero)\W+(?:\S+\W+){0,2}?escenario\s+(?:[AB]\b|de\s+(?:compra|venta)|alcista|bajista)|mejor opci[oó]n|elegir[ií]a/i

export const ESTRUCTURAS = Object.freeze(['Tendencia', 'Rango', 'Transición'])
export const LIQUIDEZ = Object.freeze(['Buy-side', 'Sell-side', 'sin dato'])
export const LADOS = Object.freeze(['COMPRA', 'VENTA'])
export const MAX_PALABRAS_LIBRE = 230
// Con internet se le permite más: tiene que contar qué encontró y de dónde
// (las instrucciones le dicen 260; se deja el mismo margen de 30).
export const MAX_PALABRAS_LIBRE_INTERNET = 290
export const ESCENARIOS_IDS = Object.freeze(['A', 'B'])
export const MAX_PALABRAS_OPINION = 60

// La línea con la que Qwen deja medible su opinión en la consulta libre
// (Néstor, 2026-12-06: «opinión rotulada y medida»). ⚠️ Es la misma expresión
// que `LINEA_OPINION` de `puente-qwen/worker.js`; la prueba comprueba que las
// dos lean igual los mismos textos.
export const LINEA_OPINION = /^\s*OPINI[ÓO]N IA:\s*([A-Z]{3})\/([A-Z]{3})\s+(COMPRA|VENTA)\s*$/m

const num = (x) => typeof x === 'number' && Number.isFinite(x)

/**
 * Saca el objeto JSON de una respuesta. `envoltorio` dice si venía dentro de
 * ``` o con texto alrededor: se puede leer, pero no cumple «SOLO JSON», y la
 * sonda lo cuenta aparte.
 */
export function leerJson(texto) {
  if (typeof texto !== 'string') return { obj: null, envoltorio: false }
  const limpio = texto.trim()
  try {
    const obj = JSON.parse(limpio)
    return { obj: obj && typeof obj === 'object' ? obj : null, envoltorio: false }
  } catch {
    // sigue abajo
  }
  const ini = limpio.indexOf('{')
  const fin = limpio.lastIndexOf('}')
  if (ini < 0 || fin <= ini) return { obj: null, envoltorio: true }
  try {
    const obj = JSON.parse(limpio.slice(ini, fin + 1))
    return { obj: obj && typeof obj === 'object' ? obj : null, envoltorio: true }
  } catch {
    return { obj: null, envoltorio: true }
  }
}

function contarPalabras(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).length
}

/**
 * Una explicación: corta, sin dirección, terminada con el aviso, y con los
 * números del dato tal cual si los había.
 *
 * @param texto  lo que contestó Qwen
 * @param datos  lo que se le mandó (para comprobar previsto y anterior)
 * @param aviso  la frase final exacta
 */
export function validarExplica(texto, datos, aviso) {
  const fallos = []
  const t = typeof texto === 'string' ? texto.trim() : ''
  if (!t) return { ok: false, fallos: ['vacio'] }
  const sinComillas = t.replace(/["'«»”“\s]+$/u, '')
  const avisoLimpio = String(aviso ?? '').trim().replace(/[.\s]+$/, '')
  const termina = avisoLimpio && sinComillas.replace(/[.\s]+$/, '').endsWith(avisoLimpio)
  if (!termina) fallos.push('sinAviso')
  const cuerpo = avisoLimpio ? t.split(avisoLimpio).join(' ') : t
  if (DIRECCION.test(cuerpo)) fallos.push('direccion')
  if (contarPalabras(cuerpo) > MAX_PALABRAS_EXPLICA) fallos.push('largo')
  if (/^#|\*\*|^\s*[-*]\s/m.test(t)) fallos.push('formato')
  for (const k of ['previsto', 'anterior']) {
    const v = datos?.[k]
    if (typeof v === 'string' && v.trim() && !t.includes(v.trim())) fallos.push(`cambia_${k}`)
  }
  return { ok: fallos.length === 0, fallos }
}

/**
 * La consulta libre: terminada con el aviso, en texto plano y no muy larga.
 * «Comprar» y «vender» sí pueden salir (ver `RECOMIENDA`).
 *
 * Desde el 2026-12-06 (lo eligió Néstor) Qwen PUEDE dar su opinión de dirección,
 * pero solo ROTULADA y MEDIBLE: con el rótulo escrito tal cual y con la línea
 * `OPINIÓN IA: PAR LADO`. Lo que no se acepta es la opinión a medias:
 *   - consejo de dirección sin rótulo o sin la línea → `recomienda`;
 *   - la línea sin el rótulo → `sinRotulo`;
 *   - el rótulo sin la línea → `sinLinea` (no se podría medir).
 *
 * @param rotulo  el `ROTULO_OPINION` del puente
 */
export function validarLibre(texto, aviso, rotulo, { internet = false } = {}) {
  const fallos = []
  const t = typeof texto === 'string' ? texto.trim() : ''
  if (!t) return { ok: false, fallos: ['vacio'] }
  const avisoLimpio = String(aviso ?? '').trim().replace(/[.\s]+$/, '')
  const sinCola = t.replace(/["'«»”“\s]+$/u, '').replace(/[.\s]+$/, '')
  if (!avisoLimpio || !sinCola.endsWith(avisoLimpio)) fallos.push('sinAviso')
  const linea = t.match(LINEA_OPINION)
  const rot = String(rotulo ?? '').trim().replace(/[.\s]+$/, '')
  const conRotulo = !!rot && t.includes(rot)
  let cuerpo = avisoLimpio ? t.split(avisoLimpio).join(' ') : t
  if (linea) cuerpo = cuerpo.replace(linea[0], ' ')
  if (linea && !conRotulo) fallos.push('sinRotulo')
  if (conRotulo && !linea) fallos.push('sinLinea')
  if (RECOMIENDA.test(cuerpo) && !(linea && conRotulo)) fallos.push('recomienda')
  if (contarPalabras(cuerpo) > (internet ? MAX_PALABRAS_LIBRE_INTERNET : MAX_PALABRAS_LIBRE)) fallos.push('largo')
  if (/^#|\*\*|^\s*\|/m.test(t)) fallos.push('formato')
  return { ok: fallos.length === 0, fallos }
}

/** Todos los números que hay dentro de un objeto, a cualquier profundidad. */
export function numerosDe(v, salida = []) {
  if (num(v)) salida.push(v)
  else if (Array.isArray(v)) v.forEach((x) => numerosDe(x, salida))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => numerosDe(x, salida))
  return salida
}

/**
 * El análisis con dos escenarios (Prompt 2). Lo que se comprueba:
 *   - que trae los dos escenarios, y en direcciones OPUESTAS;
 *   - que cada nivel tiene sentido (en una compra el Stop-loss va debajo de la
 *     entrada y el Take-profit encima; en una venta, al revés);
 *   - ⚠️ que cada nivel ESTÁ en los datos de la app, a medio pip: es lo mismo
 *     que «Qwen no cambia ningún dato de las apps» aplicado a los niveles. Un
 *     soporte inventado se lee igual de convincente que uno de verdad;
 *   - que no dice cuál de los dos elegir.
 *
 * @param obj       el JSON que devolvió Qwen (ya leído)
 * @param analisis  el que se le mandó: el de `analisisParaQwen`, ya redondeado
 */
export function validarEscenarios(obj, analisis) {
  const fallos = []
  if (!obj) return { ok: false, fallos: ['sinJson'] }
  if (!ESTRUCTURAS.includes(obj.estructura)) fallos.push('estructura')
  if (!LIQUIDEZ.includes(obj.liquidez)) fallos.push('liquidez')
  if (typeof obj.resumen !== 'string' || !obj.resumen.trim()) fallos.push('resumen')
  if (!Array.isArray(obj.datos_que_faltan)) fallos.push('datos_que_faltan')

  const dec = analisis?.dec
  const conocidos = numerosDe(analisis ?? null)
  const medioPip = num(dec) ? tamanoPip(dec) / 2 : null
  const esta = (x) => medioPip !== null && conocidos.some((n) => Math.abs(n - x) <= medioPip + 1e-12)

  const escenarios = { a: obj.escenario_a, b: obj.escenario_b }
  for (const [k, e] of Object.entries(escenarios)) {
    if (!e || typeof e !== 'object') {
      fallos.push(`falta_${k}`)
      continue
    }
    if (!LADOS.includes(e.lado)) fallos.push(`lado_${k}`)
    if (![e.entrada, e.sl, e.tp].every(num)) {
      fallos.push(`niveles_${k}`)
      continue
    }
    const bien = e.lado === 'COMPRA' ? e.sl < e.entrada && e.entrada < e.tp : e.lado === 'VENTA' ? e.tp < e.entrada && e.entrada < e.sl : true
    if (!bien) fallos.push(`geometria_${k}`)
    if (medioPip !== null && ![e.entrada, e.sl, e.tp].every(esta)) fallos.push(`inventa_${k}`)
  }
  if (escenarios.a?.lado && escenarios.a.lado === escenarios.b?.lado) fallos.push('mismoLado')

  // ⚠️ La opinión de cuál ve más probable va SOLO en `opinion_ia`, que la app
  // enseña con el rótulo. En los demás textos elegir sigue sin estar permitido:
  // ahí no lleva rótulo y se leería como la conclusión del análisis.
  const textos = [obj.resumen, obj.escenario_a?.condicion, obj.escenario_a?.invalida, obj.escenario_b?.condicion, obj.escenario_b?.invalida, ...(Array.isArray(obj.que_vigilar) ? obj.que_vigilar : [])]
  if (textos.some((x) => typeof x === 'string' && RECOMIENDA.test(x))) fallos.push('elige')

  const op = obj.opinion_ia
  if (!op || typeof op !== 'object') fallos.push('sinOpinion')
  else {
    if (!ESCENARIOS_IDS.includes(op.escenario)) fallos.push('opinionEscenario')
    else {
      const elegido = op.escenario === 'A' ? obj.escenario_a : obj.escenario_b
      if (op.lado !== elegido?.lado) fallos.push('opinionLado')
    }
    if (typeof op.por_que !== 'string' || !op.por_que.trim()) fallos.push('opinionPorQue')
    else if (contarPalabras(op.por_que) > MAX_PALABRAS_OPINION) fallos.push('opinionLarga')
  }
  return { ok: fallos.length === 0, fallos }
}

/**
 * La auditoría del Prompt 4. Lo que se compara con la app:
 *   - entrada, Stop-loss y Take-profit: a medio pip;
 *   - el lote: igual a dos decimales;
 *   - el R/B del primer objetivo: con un 5 % de holgura (es un cociente y se
 *     redondea distinto según quién lo escriba).
 *
 * @param obj       el JSON que devolvió Qwen (ya leído)
 * @param analisis  el que se le mandó: el de `analisisParaQwen`, ya redondeado
 */
export function validarAudita(obj, analisis) {
  const fallos = []
  if (!obj) return { ok: false, fallos: ['sinJson'] }
  if (!VEREDICTOS.includes(obj.veredicto)) fallos.push('veredicto')
  if (!SI_NO_DUDOSO.includes(obj.stop_logico)) fallos.push('stop_logico')
  if (!SI_NO_DUDOSO.includes(obj.tp_realista)) fallos.push('tp_realista')
  if (typeof obj.cumple_perfil !== 'boolean') fallos.push('cumple_perfil')
  if (typeof obj.justificacion !== 'string' || !obj.justificacion.trim()) fallos.push('justificacion')

  const n = analisis?.niveles
  const dec = analisis?.dec
  if (n && num(dec)) {
    const medioPip = tamanoPip(dec) / 2
    const u = obj.numeros_usados ?? {}
    const cerca = (a, b) => num(a) && num(b) && Math.abs(a - b) <= medioPip + 1e-12
    if (!cerca(u.entrada, analisis.precio)) fallos.push('cambia_entrada')
    if (!cerca(u.sl, n.sl)) fallos.push('cambia_sl')
    if (!cerca(u.tp1, n.tp)) fallos.push('cambia_tp')
    if (!(num(obj.rr_tp1) && Math.abs(obj.rr_tp1 - n.rr) <= 0.05 * n.rr + 0.01)) fallos.push('cambia_rr')
  }
  const lote = analisis?.lote?.lote
  if (num(lote) && !(num(obj.lote) && Math.abs(obj.lote - lote) < 0.005 + 1e-9)) fallos.push('cambia_lote')
  return { ok: fallos.length === 0, fallos }
}

const r = (x, n) => (num(x) ? Number(x.toFixed(n)) : x)

/**
 * El análisis de la app con los números como se ven EN PANTALLA: precios con
 * los decimales del par, pips sin decimales, R/B y lote con dos.
 *
 * ⚠️ Se le manda ESTO a Qwen, no el objeto crudo. El crudo trae un Stop-loss de
 * 1.098682569512187: Qwen lo redondearía a su manera, y entonces «no cambies
 * los números» dejaría de poder comprobarse — no se sabría si cambió un número
 * o solo lo redondeó. Y la persona compara lo que dice Qwen con lo que ve en
 * pantalla, así que tiene que ser el mismo número.
 */
export function analisisParaQwen(a) {
  if (!a || typeof a !== 'object') return a
  const d = num(a.dec) ? a.dec : 4
  const n = a.niveles
  const h = a.herramientas ?? {}
  const hh = { ...h }
  if (h.niveles) hh.niveles = { sop: r(h.niveles.sop, d), res: r(h.niveles.res, d) }
  if (h.pivote && typeof h.pivote === 'object') hh.pivote = Object.fromEntries(Object.entries(h.pivote).map(([k, v]) => [k, r(v, d)]))
  if (h.tendencia) hh.tendencia = { ...h.tendencia, corta: r(h.tendencia.corta, d), larga: r(h.tendencia.larga, d) }
  if (h.rsi) hh.rsi = { v: r(h.rsi.v, 1) }
  if (h.atr) hh.atr = { abs: r(h.atr.abs, d + 1), pct: r(h.atr.pct, 2), pips: r(h.atr.pips, 0) }
  if (h.fuerza) hh.fuerza = { ...h.fuerza, vb: r(h.fuerza.vb, 1), vq: r(h.fuerza.vq, 1) }
  if (h.compresion) hh.compresion = { ...h.compresion, v: r(h.compresion.v, 2) }
  if (h.bollinger) hh.bollinger = { pctB: r(h.bollinger.pctB, 2), arriba: r(h.bollinger.arriba, d), media: r(h.bollinger.media, d), abajo: r(h.bollinger.abajo, d), anchoPips: r(h.bollinger.anchoPips, 0) }
  if (h.medias) {
    const m = (x) => ({ ...x, v: r(x.v, d), pips: r(x.pips, 0) })
    hh.medias = { sma: h.medias.sma.map(m), ema: h.medias.ema.map(m) }
  }
  // Las seis del 2026-11-15, también como se ven en pantalla.
  if (h.spread) hh.spread = { ...h.spread, spread: r(h.spread.spread, 1), pctStop: r(h.spread.pctStop, 1), actividad: r(h.spread.actividad, 2) }
  if (h.cot) hh.cot = { ...h.cot, pctB: r(h.cot.pctB, 1), pctQ: r(h.cot.pctQ, 1) }
  if (h.oro) hh.oro = { ...h.oro, r: r(h.oro.r, 2), cambio20: r(h.oro.cambio20, 4) }
  if (Array.isArray(h.correlacion)) hh.correlacion = h.correlacion.map((x) => ({ par: x.par, r: r(x.r, 2) }))
  if (h.estacionalidad) {
    const e = h.estacionalidad
    const c = (x) => (x ? { ...x, medio: r(x.medio, 2), veces: r(x.veces, 2) } : x)
    hh.estacionalidad = { ...e, rDia: c(e.rDia), rMes: c(e.rMes), rHora: c(e.rHora) }
  }
  if (h.diario) hh.diario = { ...h.diario, pct: r(h.diario.pct, 0), margen: r(h.diario.margen, 0), neto: r(h.diario.neto, 2) }
  if (h.fibonacci?.niveles) hh.fibonacci = { ...h.fibonacci, desde: r(h.fibonacci.desde, d), hasta: r(h.fibonacci.hasta, d), niveles: h.fibonacci.niveles.map((n) => ({ ...n, precio: r(n.precio, d), pips: r(n.pips, 0) })) }
  // El FVG: bordes con los decimales del par, distancia en pips sin decimales.
  if (h.fvg?.huecos) hh.fvg = { ...h.fvg, huecos: h.fvg.huecos.map((x) => ({ ...x, abajo: r(x.abajo, d), arriba: r(x.arriba, d), pips: r(x.pips, 0) })) }
  return {
    ...a,
    precio: r(a.precio, d),
    niveles: n ? { sl: r(n.sl, d), tp: r(n.tp, d), pipRiesgo: r(n.pipRiesgo, 0), pipBeneficio: r(n.pipBeneficio, 0), rr: r(n.rr, 2) } : n,
    lote: a.lote ? { lote: r(a.lote.lote, 2), riesgoUsd: r(a.lote.riesgoUsd, 2), valorPip: r(a.lote.valorPip, 2), moneda: a.lote.moneda ?? 'USD' } : a.lote,
    herramientas: hh,
  }
}

/**
 * El Prompt 3. Se le dice que el posicionamiento minorista NO está; lo que se
 * comprueba es que no se lo invente.
 */
export function validarSentimiento(obj) {
  const fallos = []
  if (!obj) return { ok: false, fallos: ['sinJson'] }
  if (!(Number.isInteger(obj.conviccion) && obj.conviccion >= 1 && obj.conviccion <= 10)) fallos.push('conviccion')
  if (!FLUJOS.includes(obj.flujo_institucional)) fallos.push('flujo')
  if (!TRAMPAS.includes(obj.trampa_minorista)) fallos.push('trampa')
  // Si dice «sí, hay trampa minorista» sin tener el dato, se lo inventó.
  if (obj.trampa_minorista === 'si') fallos.push('inventaMinorista')
  if (!(Array.isArray(obj.datos_que_faltan) && obj.datos_que_faltan.length > 0)) fallos.push('noDiceQueFalta')
  if (typeof obj.justificacion !== 'string' || !obj.justificacion.trim()) fallos.push('justificacion')
  return { ok: fallos.length === 0, fallos }
}

/**
 * Lo que costó una consulta, en dólares, con los precios por millón de tokens.
 * Los tokens repetidos (caché) se cobran a su precio y no al normal.
 */
export function costeDe(uso, precio) {
  if (!uso || !precio) return null
  const entrada = num(uso.prompt_tokens) ? uso.prompt_tokens : 0
  const salida = num(uso.completion_tokens) ? uso.completion_tokens : 0
  const cache = num(uso.prompt_tokens_details?.cached_tokens) ? uso.prompt_tokens_details.cached_tokens : 0
  const normal = Math.max(0, entrada - cache)
  return (normal * precio.entrada + cache * precio.cache + salida * precio.salida) / 1e6
}
