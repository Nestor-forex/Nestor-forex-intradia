// Las votaciones de mejoras que cuestan dinero (2026-12-24). Las cuentas
// puras, sin React ni Firebase, para poder probarlas.
//
// Lo que decidió Néstor:
//   · una mejora que NO cuesta dinero llega a todos, sin pagar más. No se vota;
//   · un COMPLEMENTO (una mejora que se puede dar a cada persona por separado)
//     lo tiene y lo paga solo quien lo quiere. Votar «La quiero» es apuntarse;
//   · una mejora GENERAL (cambia lo que ven todos y no se puede separar) se
//     aplica si la mayoría de quienes votan está de acuerdo, y quien no quiera
//     pagar más puede cancelar sin penalidad;
//   · los FUNDADORES reciben todas las mejoras. El aumento, que es mínimo, solo
//     se les cobra si lo aceptan (si votan «La quiero»);
//   · al explicar una mejora se dice qué hace y qué NO hace. Nunca se promete
//     que haga ganar más: sería engañoso.
//
// Votan los miembros aprobados con un plan de pago (fundadores incluidos).
// Quien está en la prueba gratis la ve, pero no vota.
//
// ⚠️ Los límites están DOS veces: aquí y en `firestore.rules`.
// `prueba-votaciones.mjs` falla si se separan.

export const CLASES_VOTACION = ['complemento', 'general']
export const VOTOS = ['si', 'no']
export const MAX_TITULO_VOT = 120
export const MAX_TEXTO_VOT = 1200
export const MAX_PRECIO_VOT = 100

// Los planes que votan. ⚠️ Una ficha sin plan es la completa (los miembros de
// antes de los planes), igual que en `planes.js` y en las reglas.
const PLANES_QUE_VOTAN = ['completa', 'swing', 'intradia']

/** ¿Esta ficha puede votar? */
export function puedeVotar(perfil) {
  return perfil?.estado === 'aprobado' && PLANES_QUE_VOTAN.includes(perfil?.plan ?? 'completa')
}

const precioValido = (p) => typeof p === 'number' && Number.isFinite(p) && p >= 0 && p <= MAX_PRECIO_VOT && Math.round(p * 100) === p * 100

/** ¿Se puede abrir esta votación? Devuelve { ok, motivo }. */
export function revisarVotacion({ titulo, que, noHace, clase, precioMes, precioFundador }) {
  const tit = typeof titulo === 'string' ? titulo.trim() : ''
  if (!tit || tit.length > MAX_TITULO_VOT) return { ok: false, motivo: 'titulo' }
  for (const t of [que, noHace]) {
    const x = typeof t === 'string' ? t.trim() : ''
    if (!x || x.length > MAX_TEXTO_VOT) return { ok: false, motivo: 'texto' }
  }
  if (!CLASES_VOTACION.includes(clase)) return { ok: false, motivo: 'clase' }
  if (!precioValido(precioMes) || precioMes <= 0) return { ok: false, motivo: 'precio' }
  // El de fundador es mínimo: nunca más que el normal.
  if (!precioValido(precioFundador) || precioFundador > precioMes) return { ok: false, motivo: 'precioFundador' }
  return { ok: true }
}

/** El documento que se guarda. `avisar` lo apaga el robot al mandar el aviso. */
export function fichaVotacion({ titulo, que, noHace, clase, precioMes, precioFundador }) {
  return { titulo: titulo.trim(), que: que.trim(), noHace: noHace.trim(), clase, precioMes, precioFundador, abierta: true, avisar: true }
}

/** Cuántos la quieren y cuántos no. Un voto raro no cuenta. */
export function contarVotos(votos) {
  let si = 0
  let no = 0
  for (const v of votos ?? []) {
    if (v?.voto === 'si') si++
    else if (v?.voto === 'no') no++
  }
  return { si, no, total: si + no }
}

/**
 * Lo que dice el resultado. Un complemento no se «aprueba»: lo tiene quien lo
 * quiere. Una mejora general se aplica si más de la mitad de quienes votaron la
 * quiere; un empate no basta.
 */
export function resultadoVotacion(clase, cuenta) {
  if (clase === 'complemento') return { tipo: 'complemento', interesados: cuenta.si }
  return { tipo: 'general', aprobada: cuenta.total > 0 && cuenta.si > cuenta.no }
}
