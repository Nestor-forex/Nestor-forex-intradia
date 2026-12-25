// EL SOPORTE (2026-12-15). Néstor: «debemos tener un lugar o espacio donde los
// suscriptores puedan comunicarse conmigo […] que se le conteste lo más pronto».
// Eligió las dos cosas: esta conversación dentro de la app y un correo aparte
// para quien no puede entrar.
//
// GEMELO: igual en las dos apps. Las dos escriben en la misma colección
// (`soporte/{uid}`), porque la persona es la misma y Néstor tiene que ver una
// sola bandeja; cada mensaje lleva `app` para saber desde cuál se escribió.
//
// Aquí solo están las cuentas, sin Firebase ni React: lo que se escribe, cómo
// se ordena la bandeja y cuántas conversaciones esperan respuesta.

// Lo que dice la pantalla que se tarda en contestar. Es una PROMESA a quien
// escribe, así que la pone Néstor y no se adorna: si cambia, cambia aquí.
export const HORAS_RESPUESTA = 24

// El correo de soporte para quien no puede entrar a la app (retirados, quien
// olvidó la contraseña, quien todavía no es suscriptor). Es un alias del buzón
// de Néstor en Zoho Mail, con el dominio propio (2026-12-24, probado en las
// dos direcciones). Si algún día se vacía, la pantalla deja de nombrarlo en vez
// de enseñar una dirección que no existe.
export const CORREO_SOPORTE = 'soporte@nestorforexdesk.com'

// Lo mismo que exigen las reglas de Firestore (`soporte/{uid}/mensajes`).
export const MAX_TEXTO = 2000
// Lo que se guarda en la ficha de la conversación para enseñarlo en la bandeja.
export const MAX_RESUMEN = 140

/** ¿Se puede mandar este texto? Devuelve el texto limpio o el motivo. */
export function revisarMensaje(texto) {
  const limpio = String(texto ?? '').trim()
  if (!limpio) return { ok: false, motivo: 'vacio' }
  if (limpio.length > MAX_TEXTO) return { ok: false, motivo: 'largo', max: MAX_TEXTO }
  return { ok: true, texto: limpio }
}

/** El trozo del mensaje que se ve en la bandeja (y en el aviso al celular). */
export function resumenDe(texto, max = MAX_RESUMEN) {
  const una = String(texto ?? '').replace(/\s+/g, ' ').trim()
  return una.length <= max ? una : una.slice(0, max - 1).trimEnd() + '…'
}

/** Un Timestamp de Firestore, una fecha o un número → milisegundos (0 si no se sabe). */
export function msDe(f) {
  if (!f) return 0
  if (typeof f === 'number') return Number.isFinite(f) ? f : 0
  if (typeof f.toMillis === 'function') return f.toMillis()
  if (typeof f.seconds === 'number') return f.seconds * 1000
  const t = Date.parse(f)
  return Number.isFinite(t) ? t : 0
}

/** Los mensajes de una conversación, del más viejo al más nuevo.
 *  Uno recién mandado todavía no trae hora del servidor: va al final. */
export function ordenarMensajes(mensajes) {
  return [...(mensajes ?? [])].sort((a, b) => (msDe(a.creado) || Infinity) - (msDe(b.creado) || Infinity))
}

/** La bandeja: primero las que esperan respuesta, y dentro de cada grupo la
 *  más reciente arriba. */
export function ordenarBandeja(conversaciones) {
  return [...(conversaciones ?? [])].sort((a, b) => {
    const pa = a?.pendiente === true ? 0 : 1
    const pb = b?.pendiente === true ? 0 : 1
    if (pa !== pb) return pa - pb
    return msDe(b?.ultimoEl) - msDe(a?.ultimoEl)
  })
}

/** Cuántas conversaciones esperan respuesta. */
export function contarPendientes(conversaciones) {
  return (conversaciones ?? []).filter((c) => c?.pendiente === true).length
}

// ─── El número de radicado (2026-12-24) ─────────────────────────────────────
// La Ley 2439 de 2024 (que reformó el literal g del artículo 50 de la Ley 1480)
// pide que cada petición, queja o reclamo reciba un NÚMERO DE RADICADO con su
// fecha y su hora, y una forma de seguirlo. Aquí:
//
// · Una SOLICITUD se abre cuando la persona escribe y no tiene ninguna abierta
//   (la primera vez, o después de que el administrador la marcó «atendida»).
//   Mientras sigue abierta, lo que escriba va a la misma solicitud: contestarle
//   no la cierra, la cierra «Marcar como atendida».
// · El número sale de un contador único (`contadores/pqr`) que se sube en la
//   MISMA transacción que escribe el mensaje, así que dos personas no pueden
//   recibir el mismo. Las reglas de Firestore lo comprueban.
// · La fecha y la hora las pone el servidor (`radicadoEl`), no el teléfono.
// · El año del número es el del servidor en UTC (las reglas lo exigen): una
//   solicitud del 31 de diciembre por la noche en Colombia ya lleva el año
//   siguiente. No cambia nada: lo que lo hace único es el número.
export const PREFIJO_RADICADO = 'PQR'

/** `PQR-2026-000012`, o null si los datos no sirven. */
export function formatoRadicado(n, anio) {
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(anio) || anio < 2000) return null
  return `${PREFIJO_RADICADO}-${anio}-${String(n).padStart(6, '0')}`
}

/** El radicado de una ficha de conversación, ya escrito (o null). */
export function radicadoDe(ficha) {
  return formatoRadicado(ficha?.radicadoN, ficha?.radicadoAnio)
}

/** ¿Lo que escriba ahora la persona abre una solicitud NUEVA? Sí si no hay
 *  ficha, si la que hay está cerrada, o si es de antes de los radicados. */
export function abreSolicitudNueva(ficha) {
  return !ficha || ficha.casoAbierto !== true || !Number.isInteger(ficha.radicadoN)
}

/** El número que toca, a partir del contador (vacío o roto cuenta como 0). */
export function siguienteRadicado(contador) {
  const n = contador?.n
  return (Number.isInteger(n) && n >= 0 ? n : 0) + 1
}

/** La ficha de la conversación cuando escribe la PERSONA. La hora la pone el
 *  servidor (quien llama pasa `serverTimestamp()` en `ahora`). Con `radicado`
 *  ({ n, anio }) abre una solicitud nueva; sin él, sigue en la que está abierta. */
export function fichaDeUsuario({ uid, email, app, texto, ahora, radicado = null }) {
  const ficha = {
    uid,
    email,
    app,
    ultimoDe: 'usuario',
    ultimoEl: ahora,
    ultimoTexto: resumenDe(texto),
    pendiente: true,
    avisoAdmin: true,
  }
  if (radicado) {
    ficha.radicadoN = radicado.n
    ficha.radicadoAnio = radicado.anio
    ficha.radicadoEl = ahora
    ficha.casoAbierto = true
  }
  return ficha
}

/** Lo que cambia cuando el administrador da la solicitud por ATENDIDA: deja de
 *  esperar respuesta y se cierra. Si la persona vuelve a escribir, abre otra. */
export function cambiosAlAtender() {
  return { pendiente: false, avisoAdmin: false, casoAbierto: false }
}

/** Lo que cambia en la ficha cuando CONTESTA el administrador. */
export function cambiosAlResponder({ texto, ahora }) {
  return {
    ultimoDe: 'admin',
    ultimoEl: ahora,
    ultimoTexto: resumenDe(texto),
    pendiente: false,
    avisoUsuario: true,
    avisoAdmin: false,
  }
}

/** Con qué se reconoce a la persona en la bandeja: su número de suscriptor si
 *  ya lo tiene, y su correo siempre. */
export function quienEs(conversacion, usuarios) {
  const ficha = (usuarios ?? []).find((u) => u?.uid === conversacion?.uid)
  return {
    numero: ficha?.numero || null,
    nombre: ficha?.nombre || null,
    email: conversacion?.email || ficha?.email || '',
    radicado: radicadoDe(conversacion),
  }
}
