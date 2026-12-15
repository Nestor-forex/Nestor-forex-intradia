// HABLAR CON EL PUENTE DE QWEN — sin React (2026-12-06).
//
// La app NUNCA habla con Qwen: habla con el puente (`puente-qwen/worker.js`,
// montado por Néstor en Cloudflare el 2026-12-06), que es el único que tiene la
// llave. Aquí está todo lo que la app necesita para preguntarle y para decidir
// si lo que contestó se puede enseñar. El componente solo pinta.
//
// Es GEMELO: las dos apps hablan con el MISMO puente (el origen
// `nestor-forex.github.io` es el mismo para las dos), y el puente distingue
// poco entre ellas — lo que cambia son los datos que se le mandan.
//
// ─────────────────────────────────────────────────────────────────────────
// LO QUE NO SE ABLANDA
// ─────────────────────────────────────────────────────────────────────────
// ⚠️ LO QUE CONTESTA QWEN SE COMPRUEBA ANTES DE ENSEÑARLO, con las MISMAS
// reglas que usó la sonda para elegir el modelo (`qwenValidar.js`). Si se rompe
// una regla grave —decir hacia dónde irá el precio en una explicación, recomendar
// una dirección sin el rótulo, inventarse un nivel— NO se enseña, y se dice por
// qué. La consulta sí se gastó (el puente ya le preguntó a Qwen): se dice
// también, en vez de esconderlo.
//
// ⚠️ LOS TRES TEXTOS DE ABAJO SON COPIA DE LOS DEL PUENTE. El puente se pega
// solo en Cloudflare y no se puede importar desde la app de Intradía (vive en
// el repositorio de Swing), así que van copiados; `prueba-qwen.mjs` de Swing
// compara las copias con el original y falla si se separan.

import { APP } from './identidad.js'
import { analisisParaQwen, leerJson, validarEscenarios, validarExplica, validarLibre } from './qwenValidar.js'

// La dirección del puente. ⚠️ No es secreta: es una página pública que solo
// atiende a quien tiene sesión en la app y está aprobado.
export const URL_PUENTE = 'https://nf-qwen.nesdian2204.workers.dev'

export const AVISO_FINAL =
  'Esto no es una señal ni una recomendación de comprar o vender. Es información para que entiendas la noticia: la decisión de operar es solo tuya.'
export const AVISO_CORTO = 'Esto no es una señal ni una recomendación de comprar o vender. La decisión de operar es solo tuya.'
export const ROTULO_OPINION = 'Opinión de la IA, sin medir: no es una señal de la app.'
export const MAX_PREGUNTA = 1000
// Las consultas al día del plan de UNA app. Copia del `LIMITE_DIARIO` del
// puente. Desde los planes (2026-12-15) la pantalla dice las del plan de cada
// persona (`consultasDe` de `planes.js`); ésta queda para lo que habla del plan
// de una app. El número que manda es el del puente.
export const LIMITE_DIARIO = 5

// Cuánto se espera al puente. Qwen tarda 3-7 s; el análisis completo, algo más.
export const ESPERA_MS = 45000

// Las tres tareas que la app pide. Las otras dos del puente (`audita` y
// `sentimiento`, los Prompts 4 y 3) se miden con la sonda y todavía no tienen
// botón.
export const TAREAS_APP = Object.freeze(['explica', 'libre', 'escenarios'])
// Las que pueden buscar también en internet si la persona marca la casilla.
// Copia de `TAREAS_CON_INTERNET` del puente (la prueba las compara).
export const TAREAS_CON_INTERNET = Object.freeze(['libre', 'escenarios'])
// Por si la respuesta trajera muchas: las que se enseñan como mucho.
export const MAX_FUENTES = 8

/**
 * Las páginas de internet que consultó, listas para enseñar: solo direcciones
 * http(s), sin repetir. ⚠️ Una dirección `javascript:` en un enlace sería un
 * agujero: aunque el puente ya las filtra, aquí se vuelve a mirar.
 */
export function fuentesSeguras(xs) {
  const vistas = new Set()
  const salida = []
  for (const f of Array.isArray(xs) ? xs : []) {
    const url = typeof f?.url === 'string' ? f.url.trim() : ''
    if (!/^https?:\/\//i.test(url) || vistas.has(url)) continue
    let sitio = ''
    try {
      sitio = new URL(url).hostname.replace(/^www\./, '')
    } catch {
      continue
    }
    vistas.add(url)
    salida.push({ url, titulo: String(f.titulo ?? '').slice(0, 160), sitio })
    if (salida.length >= MAX_FUENTES) break
  }
  return salida
}

// ⚠️ Los fallos que impiden enseñar la respuesta. Los demás (larga de más, sin
// el aviso exacto, un formato raro) se enseñan igual: la app pone SIEMPRE su
// propio aviso debajo, así que el aviso nunca falta.
export const GRAVES = Object.freeze({
  explica: ['vacio', 'direccion', 'cambia_previsto', 'cambia_anterior'],
  libre: ['vacio', 'recomienda', 'sinRotulo', 'sinLinea'],
  escenarios: [
    'sinJson',
    'falta_a',
    'falta_b',
    'lado_a',
    'lado_b',
    'niveles_a',
    'niveles_b',
    'geometria_a',
    'geometria_b',
    'inventa_a',
    'inventa_b',
    'mismoLado',
    'elige',
  ],
})
// En el análisis, una opinión mal hecha no tumba los dos escenarios: se quita la
// opinión y se enseña lo demás.
export const FALLOS_OPINION = Object.freeze(['sinOpinion', 'opinionEscenario', 'opinionLado', 'opinionPorQue', 'opinionLarga'])

// Los códigos que la pantalla sabe decir. Lo que no esté aquí se dice como
// «otro», nunca en crudo.
export const CODIGOS = Object.freeze([
  'sinSesion',
  'noAprobado',
  'limiteDiario',
  'techoTotal',
  'techoInternet',
  // Los planes (2026-12-15).
  'sinPlan',
  'sinInternetPrueba',
  'techoPrueba',
  'qwenFallo',
  'sinRed',
  'tiempo',
  'datosGrandes',
  'preguntaLarga',
  'sinPregunta',
  'otro',
])

/** Un código del puente, llevado a los que la pantalla sabe decir. */
export function codigoLegible(c) {
  return CODIGOS.includes(c) ? c : 'otro'
}

/**
 * Le pregunta al puente. Nunca lanza: devuelve `{ ok: true, ...respuesta }` o
 * `{ ok: false, codigo }`.
 */
export async function pedirAlPuente({ tarea, datos, token, internet = false, fetchFn = fetch, url = URL_PUENTE, esperaMs = ESPERA_MS }) {
  if (!TAREAS_APP.includes(tarea)) return { ok: false, codigo: 'otro' }
  if (!token) return { ok: false, codigo: 'sinSesion' }
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const reloj = ctrl ? setTimeout(() => ctrl.abort(), esperaMs) : null
  try {
    const r = await fetchFn(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      // `internet` solo viaja cuando se pide; el puente decide si la tarea lo
      // admite (nunca en «Explícamelo»).
      body: JSON.stringify(internet && TAREAS_CON_INTERNET.includes(tarea) ? { tarea, datos, internet: true } : { tarea, datos }),
      signal: ctrl?.signal,
    })
    let cuerpo = null
    try {
      cuerpo = await r.json()
    } catch {
      cuerpo = null
    }
    if (cuerpo && cuerpo.ok === true) return cuerpo
    return { ok: false, codigo: codigoLegible(cuerpo?.codigo), usadas: cuerpo?.usadas ?? null, limite: cuerpo?.limite ?? null }
  } catch (e) {
    return { ok: false, codigo: e?.name === 'AbortError' ? 'tiempo' : 'sinRed' }
  } finally {
    if (reloj) clearTimeout(reloj)
  }
}

/**
 * Decide qué se enseña de una respuesta. Devuelve:
 *   { mostrar, fallos, graves, texto?, analisis?, opinion? }
 * `mostrar: false` quiere decir que la respuesta rompió una regla grave.
 *
 * @param enviado  los datos que se le mandaron (para comprobar los números)
 */
export function juzgarRespuesta(tarea, resp, enviado) {
  if (!resp || resp.ok !== true) return { mostrar: false, fallos: ['vacio'], graves: ['vacio'] }
  const graves = GRAVES[tarea] ?? []
  // Si buscó en internet y qué páginas leyó (solo en libre y escenarios).
  const red = TAREAS_CON_INTERNET.includes(tarea) && resp.internet === true ? { internet: true, fuentes: fuentesSeguras(resp.fuentes) } : { internet: false, fuentes: [] }
  if (tarea === 'explica') {
    const { fallos } = validarExplica(resp.texto, enviado, AVISO_FINAL)
    const g = fallos.filter((f) => graves.includes(f))
    return { mostrar: g.length === 0, fallos, graves: g, texto: quitarAviso(resp.texto, AVISO_FINAL) }
  }
  if (tarea === 'libre') {
    // El puente ya quitó la línea `OPINIÓN IA:` y la devuelve aparte. Para
    // comprobar se vuelve a poner: la regla exige que rótulo y línea vayan
    // juntos, y así se juzga exactamente lo que contestó Qwen.
    const op = resp.opinion && resp.opinion.par && resp.opinion.lado ? resp.opinion : null
    const original = op ? `${resp.texto}\nOPINIÓN IA: ${op.par} ${op.lado}` : resp.texto
    const { fallos } = validarLibre(original, AVISO_CORTO, ROTULO_OPINION, { internet: red.internet })
    const g = fallos.filter((f) => graves.includes(f))
    return { mostrar: g.length === 0, fallos, graves: g, texto: quitarAviso(resp.texto, AVISO_CORTO), opinion: op, ...red }
  }
  if (tarea === 'escenarios') {
    const { obj } = leerJson(resp.texto)
    const { fallos } = validarEscenarios(obj, enviado)
    const g = fallos.filter((f) => graves.includes(f))
    const opinionMala = fallos.some((f) => FALLOS_OPINION.includes(f))
    return { mostrar: g.length === 0, fallos, graves: g, analisis: obj, opinion: opinionMala ? null : (obj?.opinion_ia ?? null), ...red }
  }
  return { mostrar: false, fallos: ['tarea'], graves: ['tarea'] }
}

// La app pone SIEMPRE su propio aviso, traducido, debajo de la respuesta. El de
// Qwen (en español) se quita para que no salga dos veces.
export function quitarAviso(texto, aviso) {
  if (typeof texto !== 'string') return ''
  const a = String(aviso ?? '').trim().replace(/[.\s]+$/, '')
  if (!a) return texto.trim()
  const i = texto.lastIndexOf(a)
  if (i < 0) return texto.trim()
  return texto.slice(0, i).replace(/["«“\s]+$/u, '').trim()
}

/** Lo que queda de consultas hoy: `null` si no hay límite (administrador). */
export function quedan(resp) {
  if (!resp || resp.limite === null || resp.limite === undefined) return null
  const u = Number(resp.usadas)
  const l = Number(resp.limite)
  if (!Number.isFinite(u) || !Number.isFinite(l)) return null
  return Math.max(0, l - u)
}

// ─────────────────────────────────────────────────────────────────────────
// LOS DATOS DE CADA BOTÓN
// ─────────────────────────────────────────────────────────────────────────
// ⚠️ Los datos de «Explícamelo» son la llave de la caja del puente: la misma
// explicación se entrega guardada a la segunda persona que la pide, sin que
// gaste una consulta. Por eso NO llevan nada de la persona (ni su nombre ni su
// idioma) — solo el dato que se explica, siempre en el mismo orden.

/** Una noticia del calendario económico. `x` es `explicacionEvento(ev)`. */
export function datosEvento(ev, x) {
  if (!ev) return null
  return { tipo: 'calendario', titulo: ev.t, divisa: ev.c, fecha: ev.d, ...(x ?? {}) }
}

/** Un titular de las noticias de los bancos centrales. */
export function datosNoticia(n) {
  if (!n) return null
  return { tipo: 'noticia', titulo: n.t, fuente: n.f, divisas: Array.isArray(n.div) ? n.div : [], fecha: n.d }
}

/**
 * La tasa de interés de una divisa. ⚠️ Sin el nombre del banco: en pantalla va
 * traducido, y un texto traducido en los datos partiría la caja en trece (una
 * explicación por idioma). Qwen sabe qué banco fija cada divisa.
 */
export function datosTasa({ divisa, v, fecha, cambio }) {
  return {
    tipo: 'tasa de interés de referencia',
    divisa,
    tasa: Number.isFinite(v) ? Number(v.toFixed(3)) : null,
    fecha: fecha ?? null,
    anterior: cambio && Number.isFinite(cambio.de) ? Number(cambio.de.toFixed(3)) : null,
  }
}

/** La diferencia de tasas de un par (de donde sale el swap). */
export function datosParTasas({ par, tb, tq }) {
  const r3 = (x) => (Number.isFinite(x) ? Number(x.toFixed(3)) : null)
  return { tipo: 'diferencia de tasas', par, tasaBase: r3(tb), tasaCotizada: r3(tq), diferencia: Number.isFinite(tb) && Number.isFinite(tq) ? r3(tb - tq) : null }
}

/** Una fila del COT (solo Swing). */
export function datosCot(d, { percentil = null } = {}) {
  if (!d) return null
  const r1 = (x) => (Number.isFinite(x) ? Number(x.toFixed(1)) : null)
  return {
    tipo: 'COT',
    divisa: d.divisa,
    fondosPctDelInteresAbierto: r1(d.fondosPct),
    cambioSemanalContratos: Number.isFinite(d.cambioNeto) ? d.cambioNeto : null,
    percentilSuHistoria: Number.isFinite(percentil) ? Math.round(percentil) : null,
    fecha: d.f ?? null,
  }
}

/**
 * La consulta libre: la pregunta y, si la persona está mirando un par, lo
 * básico de ese par tal como lo ve en pantalla.
 */
export function datosLibre(pregunta, ficha) {
  const p = String(pregunta ?? '').slice(0, MAX_PREGUNTA)
  if (!ficha) return { pregunta: p, contexto: { app: APP } }
  const r = (x, n) => (Number.isFinite(x) ? Number(x.toFixed(n)) : null)
  return {
    pregunta: p,
    contexto: { app: APP, par: ficha.name, precio: r(ficha.precio, ficha.dec ?? 4), tendencia: ficha.tend ?? null, rsi: r(ficha.rsi, 1), atr_pct: r(ficha.atrPct, 2) },
  }
}

/**
 * El análisis con dos escenarios. `crudo` es `armarAnalisis({ lado: null, … })`
 * con todas las herramientas de la app. Devuelve `{ datos, analisis }`:
 * `analisis` es lo que se compara con la respuesta (los niveles de Qwen tienen
 * que estar ahí).
 *
 * ⚠️ El Prompt 2 pide la tendencia en D1 y en H4. Swing mira velas diarias e
 * Intradía de una hora; ninguna calcula H4. Se le dice lo que hay y lo que
 * falta, en vez de rellenar un hueco con otra cosa.
 */
export function datosEscenarios({ crudo, ficha, estilo = null, perfil = null }) {
  const analisis = analisisParaQwen(crudo)
  const h = analisis?.herramientas ?? {}
  const t = `${ficha?.tend ?? 'sin dato'} (EMA rápida ${h.tendencia?.corta ?? '?'}, lenta ${h.tendencia?.larga ?? '?'})`
  const prompt = {
    par: analisis?.par ?? ficha?.name,
    tendencia: APP === 'intradia' ? `NO DISPONIBLE en D1 (esta app mira velas de 1 hora; en H1: ${t})` : t,
    h4: 'NO DISPONIBLE (la app no calcula H4)',
    niveles: `soporte ${h.niveles?.sop ?? '?'}, resistencia ${h.niveles?.res ?? '?'}, pivote ${h.pivote?.p ?? '?'} (el resto en DATOS)`,
    velas: 'ver Bollinger, FVG y Fibonacci en DATOS',
  }
  const perfilCorto = perfil
    ? { capital: perfil.capital ?? null, riesgoPct: perfil.riesgoPct ?? null, moneda: perfil.moneda ?? 'USD', frenoDiaPct: perfil.limiteDiarioPct ?? null, perdidasSeguidas: perfil.maxPerdidasSeguidas ?? null }
    : null
  return { datos: { prompt, analisis: { ...analisis, app: APP, estilo, perfil: perfilCorto } }, analisis }
}

// ⚠️ Lo que NO se le manda a Qwen en el análisis: el Diario de la persona. Son
// sus operaciones, no herramientas del mercado, y no hacen falta para armar dos
// escenarios.
export const HERRAMIENTAS_FUERA_DE_QWEN = Object.freeze(['diario'])
