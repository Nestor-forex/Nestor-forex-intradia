// EL AGENTE DE IA QUE DECIDE SOLO — «la Alpha Arena honesta» (2026-12-07).
//
// Néstor leyó lo que Qwen contó de sus competencias (Alpha Arena, octubre de
// 2025; Universidad de Hong Kong, abril de 2026) y pidió probarlo aquí. Cada
// día el Asistente Nestor recibe los datos de la app —los mismos para todos los
// días— y decide SOLO en qué pares entraría y hacia dónde, o que en ninguno.
// Se anota y se resuelve solo.
//
// ─────────────────────────────────────────────────────────────────────────
// LO QUE LO HACE DISTINTO DE AQUELLAS COMPETENCIAS
// ─────────────────────────────────────────────────────────────────────────
// Alpha Arena duró 17 días: una auditoría independiente calculó que ninguno de
// los seis modelos se distinguía de la suerte (el ganador, t = 0,54). Aquí el
// registro sigue hasta que su número signifique algo, con la misma regla que
// todo lo demás del proyecto: hasta las 150 operaciones (`OPS_PARA_CREER`) el
// porcentaje no vale.
//
// ─────────────────────────────────────────────────────────────────────────
// LAS DECISIONES QUE NO HAY QUE ABLANDAR
// ─────────────────────────────────────────────────────────────────────────
// ⚠️ LA IA ELIGE EL PAR Y EL LADO, NO LOS NIVELES. Todas sus operaciones se
// miden con la vara neutra (Stop-loss y Take-profit a 1,5 ATR del precio),
// igual que las opiniones de la IA. Si eligiera los niveles, un 1:3 y un 1:0,8
// no se podrían comparar por su acierto.
//
// ⚠️ SIN INTERNET, y los mismos datos cada día. Así sus resultados se pueden
// comparar entre días: si un día acierta más, es la IA y no lo que leyó.
//
// ⚠️ «NINGUNA» ES UNA DECISIÓN Y SE ANOTA. Un día que la IA decide no operar se
// guarda igual que uno con operaciones. Si solo se anotaran los días con
// operaciones, el registro no diría cuántas veces prefirió quedarse fuera.
//
// ⚠️ UNA RESPUESTA MAL HECHA NO SE ARREGLA: se anota como no válida y ese día
// no tiene operaciones. Rellenar lo que falta sería decidir por la IA.
//
// ⚠️ ES UN EXPERIMENTO, NO UNA SEÑAL. No despierta ningún celular, no entra en
// las listas de señales y la tarjeta lo dice antes de cualquier número.
//
// Este archivo no habla con Firebase ni con la IA: así lo usan igual el
// programa que pregunta, el robot que resuelve y la tarjeta, y se prueba sin
// red. Es GEMELO.

import { margen } from './diagnostico.js'

export const APPS_AGENTE = Object.freeze(['swing', 'intradia'])
export const LADOS_AGENTE = Object.freeze(['COMPRA', 'VENTA'])

/** Cuántas operaciones puede abrir como mucho en un día. */
export const MAX_OPERACIONES = 3

/**
 * A cuántos ATR del precio van el Stop-loss y el Take-profit (la vara neutra).
 * Es el mismo 1,5 de las dos apps (`ATR_REVERSION` en Swing, `ATR_STOP` en
 * Intradía); `prueba-agente-ia.mjs` lo compara con el de Swing.
 */
export const ATR_VARA = 1.5
export const METODO_AGENTE = 'simetrica'

export const MOTIVO_MAX = 300
export const RESUMEN_MAX = 600
export const MAX_RECIENTES = 20

const num = (x) => typeof x === 'number' && Number.isFinite(x)
const redondear = (x, d) => (num(x) ? Number(x.toFixed(d)) : null)

/**
 * La tabla que se le da a la IA, sacada del barrido PUBLICADO de cada app.
 * Solo números de la app: nada traducido, nada de la persona, nada de internet.
 *
 * Los nombres de los campos son los de cada app (`e20`/`e50` en Swing,
 * `e9`/`e21` en Intradía; `atrPct` o `atrPctH`): aquí se ponen con un nombre
 * común para que las instrucciones sean las mismas.
 */
export function tablaParaAgente(barrido, app) {
  if (!barrido || !Array.isArray(barrido.pares) || !barrido.pares.length) return null
  const rapida = app === 'intradia' ? 'e9' : 'e20'
  const lenta = app === 'intradia' ? 'e21' : 'e50'
  const pares = []
  for (const p of barrido.pares) {
    const d = num(p.dec) ? p.dec + 1 : 5
    if (!p?.name || !num(p.c) || !num(p.atrAbs)) continue
    pares.push({
      par: p.name,
      precio: redondear(p.c, d),
      tendencia: p.tend ?? null,
      rsi: redondear(p.rsiV, 1),
      atrPct: redondear(p.atrPct ?? p.atrPctH, 3),
      dif: redondear(p.dif, 2),
      emaRapida: redondear(p[rapida], d),
      emaLenta: redondear(p[lenta], d),
      maximo20: redondear(p.hi20, d),
      minimo20: redondear(p.lo20, d),
      compresion: redondear(p.compresion, 2),
    })
  }
  if (!pares.length) return null
  const divisas = {}
  for (const [k, v] of Object.entries(barrido.esc ?? {})) if (num(v)) divisas[k] = redondear(v, 1)
  return {
    app,
    vela: typeof barrido.ultima === 'string' ? barrido.ultima : null,
    velas: app === 'intradia' ? 'de una hora' : 'diarias',
    medias: app === 'intradia' ? 'EMA 9 y EMA 21' : 'EMA 20 y EMA 50',
    fuerzaDivisas: divisas,
    pares,
  }
}

/**
 * Comprueba la respuesta de la IA. ⚠️ No arregla nada: si una operación está
 * mal (par que no existe, lado raro, repetida) la respuesta entera es no
 * válida. Quedarse con las que están bien sería decidir por la IA.
 *
 * @returns { valida, operaciones, resumen, error }
 */
export function validarDecision(obj, paresValidos) {
  const malo = (error) => ({ valida: false, operaciones: [], resumen: '', error })
  if (!obj || typeof obj !== 'object') return malo('noEsJson')
  const ops = obj.operaciones
  if (!Array.isArray(ops)) return malo('sinOperaciones')
  if (ops.length > MAX_OPERACIONES) return malo('demasiadas')
  const validos = new Set(paresValidos ?? [])
  const vistos = new Set()
  const salida = []
  for (const o of ops) {
    const par = typeof o?.par === 'string' ? o.par.trim().toUpperCase() : null
    if (!par || !validos.has(par)) return malo('parDesconocido')
    if (!LADOS_AGENTE.includes(o?.lado)) return malo('ladoRaro')
    if (vistos.has(par)) return malo('repetida')
    vistos.add(par)
    salida.push({ par, lado: o.lado, motivo: typeof o.motivo === 'string' ? o.motivo.slice(0, MOTIVO_MAX) : '' })
  }
  const resumen = typeof obj.resumen === 'string' ? obj.resumen.slice(0, RESUMEN_MAX) : ''
  return { valida: true, operaciones: salida, resumen, error: null }
}

/** El identificador de una operación: misma app, par, lado y vela → mismo documento. */
export function idOperacionAgente({ app, par, lado, vela }) {
  const p = String(par ?? '').replace(/[^A-Z]/g, '')
  const v = String(vela ?? '').replace(/[^0-9]/g, '')
  return `${app}_${p}_${lado}_${v}`
}

/**
 * El identificador del DÍA: una decisión por app y día (en UTC). Es lo que
 * impide que dos disparos del mismo día decidan dos veces.
 */
export function idDiaAgente(app, ahoraMs = Date.now()) {
  return `${app}_${new Date(ahoraMs).toISOString().slice(0, 10)}`
}

/**
 * La operación que se guarda para una decisión. Los niveles los pone la app
 * (vara neutra), no la IA.
 */
export function fichaOperacionAgente({ app, decision, barrido, modelo, version }) {
  const p = (barrido?.pares ?? []).find((x) => x?.name === decision?.par)
  const vela = typeof barrido?.ultima === 'string' ? barrido.ultima : null
  if (!p || !num(p.c) || !num(p.atrAbs) || !(p.atrAbs > 0) || !vela) return null
  const compra = decision.lado === 'COMPRA'
  const d = num(p.dec) ? p.dec + 2 : 6
  const dist = ATR_VARA * p.atrAbs
  return {
    app,
    par: p.name,
    lado: decision.lado,
    entrada: redondear(p.c, d),
    sl: redondear(compra ? p.c - dist : p.c + dist, d),
    tp: redondear(compra ? p.c + dist : p.c - dist, d),
    vela,
    metodo: METODO_AGENTE,
    motivo: decision.motivo ?? '',
    modelo: String(modelo || 'desconocido').slice(0, 60),
    version: String(version || 'desconocida').slice(0, 40),
  }
}

function msDe(x) {
  if (num(x)) return x
  if (typeof x === 'string') {
    const ms = Date.parse(x)
    return Number.isFinite(ms) ? ms : null
  }
  if (x && typeof x.toMillis === 'function') return x.toMillis()
  if (x && num(x.seconds)) return x.seconds * 1000
  return null
}

/**
 * El resumen PÚBLICO de UNA app: cuántos días decidió, cuántos no operó,
 * cuántas operaciones ganó y perdió. ⚠️ El acierto solo cuenta ganadas y
 * perdidas, y el resultado va en «R» SIN spread ni swap; la tarjeta lo dice.
 */
export function resumenAgente(ops, dias, app) {
  const misOps = (ops ?? []).filter((o) => o?.app === app)
  const misDias = (dias ?? []).filter((d) => d?.app === app)
  const r = {
    dias: misDias.length,
    diasSinOperar: misDias.filter((d) => d.valida === true && d.n === 0).length,
    diasNoValidos: misDias.filter((d) => d.valida !== true).length,
    anotadas: misOps.length,
    abiertas: 0,
    ganadas: 0,
    perdidas: 0,
    descartadas: 0,
    sumaR: 0,
    porLado: { COMPRA: { ganadas: 0, perdidas: 0 }, VENTA: { ganadas: 0, perdidas: 0 } },
    recientes: [],
    ultimoDia: null,
  }
  for (const o of misOps) {
    if (!o.estado) {
      r.abiertas++
      continue
    }
    if (o.estado === 'ganada' || o.estado === 'perdida') {
      const k = o.estado === 'ganada' ? 'ganadas' : 'perdidas'
      r[k]++
      if (r.porLado[o.lado]) r.porLado[o.lado][k]++
      r.sumaR += num(o.r) ? o.r : o.estado === 'ganada' ? 1 : -1
    } else {
      r.descartadas++
    }
  }
  r.sumaR = Math.round(r.sumaR * 100) / 100
  r.recientes = misOps
    .slice()
    .sort((a, b) => (msDe(b.creado) ?? 0) - (msDe(a.creado) ?? 0))
    .slice(0, MAX_RECIENTES)
    .map((o) => ({ par: o.par, lado: o.lado, vela: o.vela, estado: o.estado || 'abierta', motivo: o.motivo || '' }))
  const ultimo = misDias.slice().sort((a, b) => (msDe(b.creado) ?? 0) - (msDe(a.creado) ?? 0))[0]
  if (ultimo) {
    r.ultimoDia = {
      dia: ultimo.dia ?? null,
      vela: ultimo.vela ?? null,
      n: num(ultimo.n) ? ultimo.n : 0,
      valida: ultimo.valida === true,
      resumen: typeof ultimo.resumen === 'string' ? ultimo.resumen : '',
    }
  }
  return r
}

/** Lo que enseña la tarjeta: acierto, su margen, cuántas resueltas y el empate. */
export function cifrasAgente(res) {
  if (!res || !num(res.ganadas) || !num(res.perdidas)) return null
  const resueltas = res.ganadas + res.perdidas
  return {
    resueltas,
    acierto: resueltas ? Math.round((res.ganadas / resueltas) * 100) : null,
    margen: margen(resueltas),
    // Con la vara 1:1, para no perder hay que acertar más de la mitad.
    empatar: 50,
  }
}
