// LA MEDICIÓN DE LAS OPINIONES DE LA IA (2026-12-06).
//
// Néstor eligió, por `AskUserQuestion`, que Qwen pueda dar su opinión sobre la
// dirección de un par «rotulada y medida»: con el rótulo delante (es la opinión
// de una IA, sin medir, y no una señal de la app) y ANOTADA para saber si sirve
// de algo. Y la medición de Qwen va A LA VISTA, no en la sombra (decisión del
// 2026-11-14, `notas/qwen-conversacion.md`).
//
// Este archivo decide QUÉ se anota y CÓMO se cuenta. No habla con Firebase:
// así lo usan igual la app (para anotar) y el robot que las resuelve (para
// publicar el resumen), y se prueba sin red.
//
// ─────────────────────────────────────────────────────────────────────────
// LAS DECISIONES QUE NO HAY QUE ABLANDAR
// ─────────────────────────────────────────────────────────────────────────
// ⚠️ TODAS SE MIDEN CON LA MISMA VARA: Stop-loss y Take-profit a 1,5 ATR del
// precio (`simetrica`, la vara neutra de todo el proyecto). NO con los niveles
// del escenario que eligió Qwen: cada escenario trae su geometría, y comparar un
// 1:3 con un 1:0,8 por su acierto no dice nada (ver «Acertar no es lo mismo que
// ganar», lección m11-1). Con la vara neutra la pregunta es una sola: ¿acertó la
// dirección más de la mitad de las veces?
//
// ⚠️ SE ANOTA SOLO LO QUE LA PERSONA VIO. Si la app escondió la respuesta por
// romper una regla, o quitó la opinión por estar mal hecha, no se anota: esa
// opinión no le llegó a nadie.
//
// ⚠️ UNA PERSONA, UNA OPINIÓN POR PAR, LADO Y VELA. Preguntar diez veces lo
// mismo en la misma vela no son diez opiniones: el identificador del documento
// lo impide (ver `idOpinion`).
//
// ⚠️ LO QUE NO SE PUEDE MEDIR NO SE INVENTA. Si el par de la opinión no está en
// esta app, o falta el precio, el ATR o la fecha de la vela, se dice por qué y
// no se anota nada.
//
// ⚠️ EL RESULTADO LO ESCRIBE SOLO EL ROBOT (`resolver-practica.mjs`), con las
// MISMAS reglas que el modo práctica (`resolverPractica`): solo cuentan las
// velas que empiezan después de anotarla, y una vela que toca los dos niveles
// cuenta como fallada.
//
// Es GEMELO.

import { nivelesDe } from './analizador.js'
import { margen } from './diagnostico.js'
import { nivelesCoherentes } from './practica.js'

export const TAREAS_OPINION = Object.freeze(['libre', 'escenarios'])
export const METODO_OPINION = 'simetrica'
export const LADOS_OPINION = Object.freeze(['COMPRA', 'VENTA'])

// Los campos que se guardan. Las reglas de Firestore exigen exactamente éstos
// (la prueba falla si se separan). `creado` lo pone el servidor.
// `internet` (2026-12-07): si la persona marcó «Buscar también en internet».
// Lo que opina CON internet se cuenta aparte de lo que opina SIN él, para que
// se puedan comparar las dos. Las de antes no lo traen: cuentan como «sin».
export const CAMPOS_OPINION = Object.freeze(['app', 'par', 'lado', 'entrada', 'sl', 'tp', 'vela', 'metodo', 'tarea', 'internet', 'modelo', 'version', 'creado'])
export const MODELO_MAX = 60
export const VERSION_MAX = 40

// Cuántas opiniones recientes se publican en el resumen, sin decir de quién.
export const MAX_RECIENTES = 15

const num = (x) => typeof x === 'number' && Number.isFinite(x)

// ⚠️ LA VARA ES 1:1, Y SE COMPRUEBA AL CONTAR (revisión de seguridad,
// 2026-12-25). La app anota siempre el Stop-loss y el Take-profit a la misma
// distancia del precio. Pero un miembro podría escribir una «opinión» a mano,
// hablando con Firestore, con el Take-profit a un pip y el Stop-loss a mil: la
// ganaría casi siempre e inflaría el acierto que ven todos. Por eso una
// opinión cuyos dos lados no miden lo mismo (con un 5 % de margen por el
// redondeo) no se cuenta. Las reglas de Firestore exigen lo mismo al crearla,
// con el mismo 5 %: `prueba-opiniones-ia.mjs` falla si se separan.
export const TOLERANCIA_SIMETRIA = 0.05

/** `true` si el Stop-loss y el Take-profit están a la misma distancia del precio. */
export function nivelesSimetricos(op) {
  if (!op || ![op.entrada, op.sl, op.tp].every(num)) return false
  const aTp = Math.abs(op.tp - op.entrada)
  const aSl = Math.abs(op.sl - op.entrada)
  if (!(aTp > 0) || !(aSl > 0)) return false
  return Math.abs(aTp - aSl) <= TOLERANCIA_SIMETRIA * aTp
}

/**
 * El identificador del documento: el mismo par, lado y vela da el mismo
 * documento, y las reglas no dejan sobrescribirlo. Así una opinión repetida no
 * se cuenta dos veces.
 */
export function idOpinion({ app, par, lado, vela, internet = false }) {
  const p = String(par ?? '').replace(/[^A-Z]/g, '')
  const v = String(vela ?? '').replace(/[^0-9]/g, '')
  // Con internet es otra medición: lleva su propio documento, para que la
  // misma opinión con y sin internet no se pisen.
  return `${app}_${p}_${lado}_${v}${internet === true ? '_web' : ''}`
}

/**
 * La ficha que se guarda, o el motivo por el que no se puede medir.
 *
 * @param app      'swing' | 'intradia'
 * @param tarea    'libre' | 'escenarios'
 * @param opinion  { par, lado } (en los escenarios, el par es el del Analizador)
 * @param fichas   las fichas del Analizador de esta app (precio, ATR, niveles)
 * @param vela     la fecha de la última vela del barrido (`mercado.ultima`)
 * @param modelo   el modelo que contestó, y `version` la de las instrucciones
 *
 * @returns { op } | { motivo: 'sinOpinion'|'otroPar'|'sinNiveles'|'sinVela' } | null
 */
export function fichaOpinion({ app, tarea, opinion, fichas, vela, modelo, version, internet = false }) {
  if (!TAREAS_OPINION.includes(tarea)) return null
  const par = typeof opinion?.par === 'string' ? opinion.par.trim().toUpperCase() : null
  const lado = opinion?.lado
  if (!par || !LADOS_OPINION.includes(lado)) return { motivo: 'sinOpinion' }
  const ficha = (fichas ?? []).find((f) => f?.name === par)
  if (!ficha) return { motivo: 'otroPar' }
  if (typeof vela !== 'string' || !vela || vela.length > 25) return { motivo: 'sinVela' }
  const n = nivelesDe(ficha, lado, METODO_OPINION)
  if (!n || !num(ficha.precio) || !nivelesCoherentes(lado, ficha.precio, n.sl, n.tp)) return { motivo: 'sinNiveles' }
  return {
    op: {
      app,
      par,
      lado,
      entrada: ficha.precio,
      sl: n.sl,
      tp: n.tp,
      vela,
      metodo: METODO_OPINION,
      tarea,
      internet: internet === true,
      modelo: String(modelo || 'desconocido').slice(0, MODELO_MAX),
      version: String(version || 'desconocida').slice(0, VERSION_MAX),
    },
  }
}

/** La opinión de una respuesta de Qwen ya juzgada, en la forma `{ par, lado }`. */
export function opinionDeRespuesta(tarea, juicio, parDelAnalizador) {
  if (!juicio?.mostrar || !juicio.opinion) return null
  if (tarea === 'libre') return juicio.opinion.par && juicio.opinion.lado ? { par: juicio.opinion.par, lado: juicio.opinion.lado } : null
  if (tarea === 'escenarios') return parDelAnalizador && juicio.opinion.lado ? { par: parDelAnalizador, lado: juicio.opinion.lado } : null
  return null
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

const vacio = () => ({ ganadas: 0, perdidas: 0 })

/**
 * El resumen de UNA app, para publicarlo. No lleva de quién es cada opinión.
 *
 * ⚠️ El acierto solo cuenta ganadas y falladas: una caducada o una no válida
 * no dice nada de si la IA acertó. Y el resultado va en «R» (unidades de
 * riesgo) SIN spread ni swap; la pantalla lo dice.
 */
export function resumenOpiniones(ops, app) {
  const mias = (ops ?? []).filter((o) => o && o.app === app && TAREAS_OPINION.includes(o.tarea))
  const r = {
    anotadas: mias.length,
    abiertas: 0,
    ganadas: 0,
    perdidas: 0,
    descartadas: 0,
    sumaR: 0,
    porTarea: { libre: vacio(), escenarios: vacio() },
    porInternet: { con: vacio(), sin: vacio() },
    porVersion: {},
    recientes: [],
  }
  for (const o of mias) {
    if (!nivelesSimetricos(o)) {
      r.descartadas++
      continue
    }
    if (!o.estado) {
      r.abiertas++
      continue
    }
    if (o.estado === 'ganada' || o.estado === 'perdida') {
      const k = o.estado === 'ganada' ? 'ganadas' : 'perdidas'
      r[k]++
      r.porTarea[o.tarea][k]++
      r.porInternet[o.internet === true ? 'con' : 'sin'][k]++
      const v = String(o.version || 'desconocida')
      r.porVersion[v] = r.porVersion[v] ?? vacio()
      r.porVersion[v][k]++
      r.sumaR += num(o.r) ? o.r : o.estado === 'ganada' ? 1 : -1
    } else {
      r.descartadas++
    }
  }
  r.sumaR = Math.round(r.sumaR * 100) / 100
  r.recientes = mias
    .filter(nivelesSimetricos)
    .sort((a, b) => (msDe(b.creado) ?? 0) - (msDe(a.creado) ?? 0))
    .slice(0, MAX_RECIENTES)
    .map((o) => ({ par: o.par, lado: o.lado, tarea: o.tarea, internet: o.internet === true, vela: o.vela, estado: o.estado || 'abierta' }))
  return r
}

/** Lo que enseña la pantalla: acierto, su margen y cuántas resueltas. */
export function cifras(res) {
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
