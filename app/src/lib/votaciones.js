// Las votaciones de mejoras que cuestan dinero (2026-12-24). Las cuentas
// puras, sin React ni Firebase, para poder probarlas.
//
// Lo que decidió Néstor:
//   · una mejora que NO cuesta dinero llega a todos, sin pagar más. No se vota;
//   · un COMPLEMENTO (una mejora que se puede dar a cada persona por separado)
//     lo tiene y lo paga solo quien lo quiere. Votar «La quiero» es apuntarse;
//   · ⚠️ NINGUNA MEJORA LE SUBE LA MENSUALIDAD A QUIEN NO LA PIDE (2026-12-24,
//     Néstor: «no quiero que nadie se retire así no esté de acuerdo»). Nadie
//     tiene que irse por quedar en el lado que perdió una votación;
//   · un COMPLEMENTO se hace solo si lo piden al menos `minimo` personas, para
//     cubrir su costo. Si no se llega, no se hace y nadie paga nada;
//   · una mejora GENERAL (cambia lo que ven todos y no se puede separar) nunca
//     le sube el precio a quien ya está suscrito. Se paga de una de tres
//     formas (`FORMAS_PAGO`): la paga el desarrollador, solo la pagan quienes
//     entren después (los de hoy conservan su precio), o se espera a tener
//     suficientes suscriptores. Su votación decide QUÉ SE HACE PRIMERO, no
//     quién paga;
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
export const FORMAS_PAGO = ['desarrollador', 'nuevos', 'espera']
export const MAX_MINIMO = 1000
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

const minimoValido = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_MINIMO

/**
 * ¿Se puede abrir esta votación? Devuelve { ok, motivo }.
 *   · complemento: precio > 0, el de fundador nunca más alto, y un mínimo de
 *     personas para hacerla;
 *   · general: una forma de pago. Solo «nuevos» lleva precio (lo que pagarán
 *     quienes entren después); las otras dos, 0. El de fundador es siempre 0:
 *     ningún suscriptor de hoy paga más por una mejora general.
 */
export function revisarVotacion({ titulo, que, noHace, clase, precioMes, precioFundador, minimo, pago }) {
  const tit = typeof titulo === 'string' ? titulo.trim() : ''
  if (!tit || tit.length > MAX_TITULO_VOT) return { ok: false, motivo: 'titulo' }
  for (const t of [que, noHace]) {
    const x = typeof t === 'string' ? t.trim() : ''
    if (!x || x.length > MAX_TEXTO_VOT) return { ok: false, motivo: 'texto' }
  }
  if (!CLASES_VOTACION.includes(clase)) return { ok: false, motivo: 'clase' }
  if (clase === 'complemento') {
    if (!precioValido(precioMes) || precioMes <= 0) return { ok: false, motivo: 'precio' }
    // El de fundador es mínimo: nunca más que el normal.
    if (!precioValido(precioFundador) || precioFundador > precioMes) return { ok: false, motivo: 'precioFundador' }
    if (!minimoValido(minimo)) return { ok: false, motivo: 'minimo' }
    return { ok: true }
  }
  if (!FORMAS_PAGO.includes(pago)) return { ok: false, motivo: 'pago' }
  if (pago === 'nuevos' && (!precioValido(precioMes) || precioMes <= 0)) return { ok: false, motivo: 'precio' }
  return { ok: true }
}

/** El documento que se guarda. `avisar` lo apaga el robot al mandar el aviso. */
export function fichaVotacion({ titulo, que, noHace, clase, precioMes, precioFundador, minimo, pago }) {
  const base = { titulo: titulo.trim(), que: que.trim(), noHace: noHace.trim(), clase, abierta: true, avisar: true }
  if (clase === 'complemento') return { ...base, precioMes, precioFundador, minimo }
  return { ...base, pago, precioMes: pago === 'nuevos' ? precioMes : 0, precioFundador: 0 }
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
 * Lo que dice el resultado.
 *   · complemento: se hace si se apuntaron al menos `minimo`. Si no, no se hace
 *     y nadie paga nada;
 *   · general: más de la mitad de quienes votaron la quiere → va primero en la
 *     lista de mejoras. Un empate no basta. NUNCA cambia lo que paga nadie.
 */
export function resultadoVotacion(v, cuenta) {
  if (v?.clase === 'complemento') {
    const minimo = minimoValido(v.minimo) ? v.minimo : null
    return { tipo: 'complemento', interesados: cuenta.si, minimo, seHace: minimo != null && cuenta.si >= minimo }
  }
  return { tipo: 'general', prioridad: cuenta.total > 0 && cuenta.si > cuenta.no }
}
