// Los planes de suscripción (decididos por Néstor el 2026-12-14 y el
// 2026-12-15). GEMELO: igual en las dos apps, porque las dos comparten la
// colección `users` y una misma ficha tiene que leerse igual en las dos.
//
//   plataforma completa  24,99 USD  las dos apps · Asistente 8 al día
//   una sola app         16,99 USD  Swing o Intradía · Asistente 5 al día
//   prueba gratis         7 días    las dos apps · Asistente 2 al día, sin internet
//
// La prueba bajó de 14 a 7 días el 2026-12-15 (Néstor): la mitad de gasto si
// entran muchos a probar, y una semana tiene cinco días de mercado, que es lo
// que hace falta para ver si la app sirve en la rutina de cada uno.
//
// Los precios NO viven aquí: los cobra la pasarela, que todavía no existe. Aquí
// solo está lo que la app y el puente del Asistente necesitan saber de cada
// plan: qué apps abre y cuántas preguntas da.
//
// ⚠️ Las cifras de preguntas están también en `puente-qwen/worker.js`, que vive
// pegado en Cloudflare y no puede importar nada. `prueba-qwen.mjs` (Swing)
// falla si las dos copias se separan.

export const DIAS_PRUEBA = 7
// Los fundadores pagan menos para siempre (18,99 la completa, 12,99 una app).
// Se cierra a los 100.
export const FUNDADORES_MAX = 100
// Y además una semana más de uso (2026-12-15), UNA sola vez: se suma al
// marcarlo fundador, y quitar y volver a poner la marca no da otra.
export const DIAS_EXTRA_FUNDADOR = 7

export const PLANES = Object.freeze({
  completa: Object.freeze({ apps: Object.freeze(['swing', 'intradia']), consultas: 8, internet: true }),
  swing: Object.freeze({ apps: Object.freeze(['swing']), consultas: 5, internet: true }),
  intradia: Object.freeze({ apps: Object.freeze(['intradia']), consultas: 5, internet: true }),
  prueba: Object.freeze({ apps: Object.freeze(['swing', 'intradia']), consultas: 2, internet: false }),
})

// Los que Néstor elige en la pestaña Miembros. La prueba no está: se da con su
// propio botón, que pone también la fecha de fin (una prueba sin fecha no se
// acabaría nunca).
export const PLANES_ELEGIBLES = Object.freeze(['completa', 'swing', 'intradia'])

// ⚠️ UNA FICHA SIN `plan` ES LA PLATAFORMA COMPLETA. Son los miembros de antes
// de que existieran los planes: tenían las dos apps y no se les quita nada.
//
// ⚠️ PERO UN `plan` QUE NO SE RECONOCE NO ABRE NADA (devuelve `null`). Solo lo
// puede escribir el administrador, así que un valor raro es un error de
// escritura, y abrir de más regala el producto sin que nadie se entere,
// mientras que cerrar de más se nota: la persona escribe para quejarse.
export function planDe(ficha) {
  const p = ficha?.plan
  if (p === undefined || p === null || p === '') return 'completa'
  return Object.hasOwn(PLANES, p) ? p : null
}

/** ¿Esta ficha abre esta app? Solo con la cuenta aprobada. */
export function tieneAcceso(ficha, app) {
  if (ficha?.estado !== 'aprobado') return false
  const p = planDe(ficha)
  return p !== null && PLANES[p].apps.includes(app)
}

/** Las preguntas al Asistente al día. Un plan que no se reconoce, 0. */
export function consultasDe(ficha) {
  const p = planDe(ficha)
  return p === null ? 0 : PLANES[p].consultas
}

/** ¿Puede este plan pedirle al Asistente que busque en internet? */
export function internetPermitido(ficha) {
  const p = planDe(ficha)
  return p !== null && PLANES[p].internet
}

/** Cuántos fundadores hay ya (cuenten o no hoy con acceso: el puesto es suyo). */
export function contarFundadores(usuarios) {
  return (usuarios ?? []).filter((u) => u?.fundador === true).length
}

/** ¿Se puede marcar a uno más como fundador? Quitar la marca siempre se puede. */
export function quedanPuestosFundador(usuarios) {
  return contarFundadores(usuarios) < FUNDADORES_MAX
}

// ─────────────────────────────────────────────────────────────────────────
// EL NÚMERO DE SUSCRIPTOR (2026-12-15)
// ─────────────────────────────────────────────────────────────────────────
// Néstor: «que el primero que se suscriba tenga, además de su correo, un número
// que lo identifique». NF para la plataforma completa, NS para Swing y NI para
// Intradía, cada serie con su propio contador por orden de llegada.
//
// ⚠️ SE DA AL PAGAR, no en la prueba gratis (decisión suya): los números cuentan
// suscriptores de verdad. Y ⚠️ ES SUYO PARA SIEMPRE: si cambia de plan o se le
// vence y vuelve, conserva el mismo. Las reglas de Firestore impiden cambiarlo
// una vez puesto.
export const PREFIJOS_NUMERO = Object.freeze({ completa: 'NF', swing: 'NS', intradia: 'NI' })

/** 'NF' y 7 → 'NF0007'. Con más de 9.999 sigue creciendo: 'NF10000'. */
export function formatoNumero(prefijo, n) {
  if (!Object.values(PREFIJOS_NUMERO).includes(prefijo)) return null
  if (!Number.isInteger(n) || n < 1) return null
  return prefijo + String(n).padStart(4, '0')
}

/** El mismo patrón que exigen las reglas de Firestore. */
export function esNumeroValido(v) {
  return typeof v === 'string' && /^N[FSI][0-9]{4,}$/.test(v)
}

// ─────────────────────────────────────────────────────────────────────────
// CUÁNTOS HAY, ACTIVOS E INACTIVOS (2026-12-15)
// ─────────────────────────────────────────────────────────────────────────
// «Activo» es quien tiene acceso HOY (decisión de Néstor): aprobado, con un plan
// que se reconoce y con la fecha de vencimiento sin pasar (con el día de gracia
// del robot). Los de la prueba gratis y los pendientes se cuentan APARTE, para
// que el número de activos sea el de los que pagan. El administrador no cuenta.
//
// ⚠️ Un aprobado al que ya se le pasó la fecha cuenta como INACTIVO aunque el
// robot todavía no le haya cerrado la puerta esa noche: hoy ya no está al día.
// `diasVencido` lo calcula quien llama, para no meter aquí las fechas.
export function contarMiembros(usuarios, { adminEmail = '', diasVencido = () => null, diasGracia = 1 } = {}) {
  const admin = String(adminEmail || '').trim().toLowerCase()
  const c = {
    total: 0,
    activos: 0,
    porPlan: { completa: 0, swing: 0, intradia: 0 },
    prueba: 0,
    pendientes: 0,
    inactivos: 0,
    planInvalido: 0,
  }
  for (const u of usuarios ?? []) {
    if (!u) continue
    if (admin && String(u.email || '').trim().toLowerCase() === admin) continue
    c.total++
    if (u.estado === 'pendiente') {
      c.pendientes++
      continue
    }
    if (u.estado !== 'aprobado') {
      c.inactivos++
      continue
    }
    const vencido = diasVencido(u)
    if (typeof vencido === 'number' && vencido > diasGracia) {
      c.inactivos++
      continue
    }
    const p = planDe(u)
    if (p === null) c.planInvalido++
    else if (p === 'prueba') c.prueba++
    else {
      c.activos++
      c.porPlan[p]++
    }
  }
  return c
}
