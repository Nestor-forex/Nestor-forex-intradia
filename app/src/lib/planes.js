// Los planes de suscripción (decididos por Néstor el 2026-12-14 y el
// 2026-12-15). GEMELO: igual en las dos apps, porque las dos comparten la
// colección `users` y una misma ficha tiene que leerse igual en las dos.
//
//   plataforma completa  24,99 USD  las dos apps · Asistente 8 al día
//   una sola app         16,99 USD  Swing o Intradía · Asistente 5 al día
//   prueba gratis        14 días    las dos apps · Asistente 2 al día, sin internet
//
// Los precios NO viven aquí: los cobra la pasarela, que todavía no existe. Aquí
// solo está lo que la app y el puente del Asistente necesitan saber de cada
// plan: qué apps abre y cuántas preguntas da.
//
// ⚠️ Las cifras de preguntas están también en `puente-qwen/worker.js`, que vive
// pegado en Cloudflare y no puede importar nada. `prueba-qwen.mjs` (Swing)
// falla si las dos copias se separan.

export const DIAS_PRUEBA = 14
// Los fundadores pagan menos para siempre (18,99 la completa, 12,99 una app).
// Se cierra a los 100.
export const FUNDADORES_MAX = 100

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
