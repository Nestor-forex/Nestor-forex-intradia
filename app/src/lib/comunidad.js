// La comunidad (2026-12-12): el muro de análisis de los miembros y las
// opiniones sobre la app (sugerencias, recomendaciones, felicitaciones y
// reseñas). Las cuentas puras, sin React ni Firebase, para poder probarlas.
//
// Lo que decidió Néstor por `AskUserQuestion`:
//   · el muro lo aprueba ÉL antes de que se vea nada, y la app además frena
//     los textos que parecen una operación para copiar;
//   · de quien escribe una opinión se muestra solo la firma que elija
//     (nombre, seudónimo o iniciales); el correo es privado y no sale nunca en
//     la página web, y solo se publica si la persona lo autoriza y él la
//     aprueba.
//
// ⚠️ Los límites están DOS veces: aquí y en `firestore.rules` (la app corre
// en el teléfono y se puede saltar; las reglas no). `prueba-comunidad.mjs`
// falla si se separan.

import { diasRestantes, esFechaISO, extender } from './vencimientos.js'

export const MAX_TEXTO_MURO = 1500
export const MAX_FIRMA = 60
export const MAX_TEXTO_OPINION = 1000
export const MAX_CORREO = 120
export const MAX_MOTIVO = 300

export const TIPOS_OPINION = ['sugerencia', 'recomendacion', 'felicitacion', 'resena']
export const APPS_COMUNIDAD = ['swing', 'intradia']

// Lo que SÍ se copia a la página web al publicar una opinión. Ni el correo ni
// el uid: el documento público lo puede leer cualquiera, sin sesión.
export const CAMPOS_PUBLICOS = ['firma', 'tipo', 'texto', 'estrellas', 'app']

const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Hacia dónde: comprar o vender, en español y en inglés.
const DIRECCION = /\b(compr\w*|vend\w*|buy\w*|sell\w*|long|short|largo|corto)\b/
// Los niveles de una operación.
const NIVEL = /\b(stop|sl|tp|take|objetivo|target|entrada|entry)\b/
// Un precio: 1.0850, 158,23, 0.6521. Un porcentaje como «70,5 %» también
// coincide, y está bien: con «compra» al lado, igual se lee como operación.
const PRECIO = /\b\d{1,4}[.,]\d{2,5}\b/
const ENLACE = /(https?:\/\/|www\.|\bt\.me\/|\bwa\.me\/|\b[a-z0-9-]+\.(com|net|org|io|me|co|app|xyz)\b)/

/**
 * ¿Se puede enviar este texto al muro? Devuelve { ok, motivo, max }.
 *
 * ⚠️ Frena lo que PARECE una operación para copiar: una dirección (comprar o
 * vender) junto a un nivel o un precio. Hablar de comprar sin niveles («¿qué
 * miran antes de comprar?») pasa: es análisis, no una señal. Igual lo revisa
 * el desarrollador antes de publicarlo, así que este filtro es para explicarle
 * al miembro el motivo al momento, no la única defensa.
 */
export function revisarPublicacion(texto) {
  const t = typeof texto === 'string' ? texto.trim() : ''
  if (!t) return { ok: false, motivo: 'vacio' }
  if (t.length > MAX_TEXTO_MURO) return { ok: false, motivo: 'largo', max: MAX_TEXTO_MURO }
  const n = sinTildes(t)
  if (ENLACE.test(n)) return { ok: false, motivo: 'enlace' }
  if (DIRECCION.test(n) && (NIVEL.test(n) || PRECIO.test(t))) return { ok: false, motivo: 'senal' }
  return { ok: true }
}

/** La firma visible: recortada, y `null` si no hay ninguna. */
export function firmaValida(firma) {
  const f = typeof firma === 'string' ? firma.trim() : ''
  if (!f || f.length > MAX_FIRMA) return null
  return f
}

/**
 * ¿Se puede enviar esta opinión? Devuelve { ok, motivo, max }.
 * El correo es opcional; si viene, tiene que parecer un correo.
 */
export function revisarOpinion({ tipo, firma, correo, texto, estrellas }) {
  if (!TIPOS_OPINION.includes(tipo)) return { ok: false, motivo: 'tipo' }
  if (!firmaValida(firma)) return { ok: false, motivo: 'firma' }
  const t = typeof texto === 'string' ? texto.trim() : ''
  if (!t) return { ok: false, motivo: 'vacio' }
  if (t.length > MAX_TEXTO_OPINION) return { ok: false, motivo: 'largo', max: MAX_TEXTO_OPINION }
  const c = typeof correo === 'string' ? correo.trim() : ''
  if (c && (c.length > MAX_CORREO || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c))) return { ok: false, motivo: 'correo' }
  if (estrellas != null && !(Number.isInteger(estrellas) && estrellas >= 1 && estrellas <= 5)) return { ok: false, motivo: 'estrellas' }
  return { ok: true }
}

/**
 * El documento que se guarda de una opinión. Lo vacío no se escribe (las
 * reglas solo aceptan los campos que trae, y `null` no es un correo).
 */
export function fichaOpinion({ uid, app, tipo, firma, correo, texto, estrellas, autoriza }) {
  const f = { uid, app, tipo, firma: firmaValida(firma), texto: texto.trim(), autoriza: autoriza === true }
  const c = typeof correo === 'string' ? correo.trim() : ''
  if (c) f.correo = c
  // La calificación vale en cualquier tipo desde el 2026-12-24: es lo que da
  // los días de regalo a quien está en la prueba.
  if (Number.isInteger(estrellas) && estrellas >= 1 && estrellas <= 5) f.estrellas = estrellas
  return f
}

/** Lo que se copia a la página web: solo `CAMPOS_PUBLICOS`. */
export function camposPublicos(opinion) {
  const p = {}
  for (const k of CAMPOS_PUBLICOS) if (opinion?.[k] != null) p[k] = opinion[k]
  return p
}

/** Los milisegundos de una fecha de Firestore, o 0 si todavía no llegó. */
export const msDe = (f) => (f?.toMillis ? f.toMillis() : 0)

// ── Los días de regalo por opinar (2026-12-24, decidido por Néstor) ─────────
//
// Quien está en la prueba gratis y deja una opinión CON CALIFICACIÓN recibe
// 2 días más, una sola vez. Los da el robot que corre cada 15 minutos
// (`scripts/bono-opinion.mjs`, solo en la app de Swing: las dos apps
// comparten las fichas).
//
// ⚠️ Cuenta IGUAL si la opinión es buena o mala: se paga por opinar, no por
// elogiar. Y la página web dice que hay opiniones de personas que recibieron
// este regalo. Las dos cosas las exige la honestidad y la ley de consumo.
export const DIAS_BONO_OPINION = 2

/** ¿Esta opinión da el regalo? Tiene que traer calificación y texto. */
export function cuentaParaBono(op) {
  return Number.isInteger(op?.estrellas) && op.estrellas >= 1 && op.estrellas <= 5 && typeof op?.texto === 'string' && op.texto.trim().length > 0
}

/** ¿Esta persona puede recibir el regalo (sin mirar sus opiniones)? */
export function puedeRecibirBono(ficha, hoy) {
  return ficha?.estado === 'aprobado'
    && ficha?.plan === 'prueba'
    && !ficha?.bonoOpinion
    && esFechaISO(ficha?.venceEl)
    // ⚠️ Solo a una prueba que todavía no venció: el regalo alarga la prueba,
    // no la reabre.
    && diasRestantes(ficha.venceEl, hoy) >= 0
}

/**
 * A quién darle el regalo hoy, y con qué fecha nueva. Devuelve
 * [{ ficha, venceEl }]. Ni lee ni escribe nada: eso lo hace el robot.
 */
export function bonosPorOpinion(fichas, opiniones, hoy) {
  const conCalificacion = new Set((opiniones ?? []).filter(cuentaParaBono).map((o) => o.uid))
  const r = []
  for (const f of fichas ?? []) {
    const uid = f?.id ?? f?.uid
    if (!uid || !conCalificacion.has(uid) || !puedeRecibirBono(f, hoy)) continue
    const venceEl = extender(f.venceEl, hoy, DIAS_BONO_OPINION)
    if (venceEl) r.push({ ficha: f, venceEl })
  }
  return r
}

/**
 * El promedio de las calificaciones para la página web (2026-12-24).
 *
 * ⚠️ Sale de TODAS las opiniones con calificación, no solo de las publicadas:
 * si saliera de las publicadas, el desarrollador elegiría qué cuenta y el
 * número dejaría de ser honesto. Solo números: ni nombres ni correos.
 * Sin ninguna calificación, `media` es null (nunca 0).
 */
export function resumenCalificaciones(opiniones) {
  const por = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let n = 0
  let suma = 0
  for (const o of opiniones ?? []) {
    const e = o?.estrellas
    if (!Number.isInteger(e) || e < 1 || e > 5) continue
    por[e]++
    n++
    suma += e
  }
  return { n, media: n ? Math.round((suma / n) * 10) / 10 : null, por }
}
