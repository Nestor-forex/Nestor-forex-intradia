// LAS CUENTAS ABANDONADAS (2026-12-29).
//
// La Política de privacidad promete que una cuenta sin pago y sin uso durante
// 24 meses se borra con todos sus datos, avisando por correo 30 días antes
// (art. 13, num. 6 del Decreto 1377: la base de datos tiene que tener un plazo
// de vida). Néstor eligió la opción A: el AVISO lo manda él a mano desde el
// correo de soporte, y lo anota en la pestaña Miembros con «Avisado»; el robot
// (`scripts/borrar-abandonadas.mjs`, solo en Swing) borra únicamente lo que ya
// se avisó hace 30 días o más.
//
// Vive en `src/` porque lo usan LAS DOS mitades —la pestaña Miembros y el
// robot, que corre en Node— y una sola cuenta de fechas no puede separarse de
// sí misma. GEMELO: las dos apps comparten la colección `users`.
//
// ⚠️⚠️ BORRAR NO TIENE VUELTA ATRÁS. Por eso, ANTE LA DUDA, NO SE BORRA:
// - una ficha sin ninguna fecha que se pueda leer queda `protegida`;
// - una ficha APROBADA SIN `venceEl` queda `protegida`: es un acceso que Néstor
//   dio a mano sin fecha (como el robot de vencimientos, que tampoco la toca);
// - el administrador queda `protegido` siempre;
// - y nada pasa a `borrar` sin un aviso anotado DESPUÉS de la última actividad.
//   Si la persona volvió a entrar después del aviso, el aviso ya no vale.
//
// Los dos errores no cuestan lo mismo: no borrar a tiempo deja una cuenta vieja
// guardada unos días más; borrar de más le quita a alguien su diario para
// siempre.
//
// Todo va en UTC y en texto 'AAAA-MM-DD', como `vencimientos.js`.

/** Meses sin pago y sin entrar para que una cuenta se borre. */
export const MESES_ABANDONO = 24

/** Días de aviso antes de borrar. */
export const DIAS_AVISO = 30

const ISO = /^\d{4}-\d{2}-\d{2}$/

/**
 * Cualquier fecha de Firestore a 'AAAA-MM-DD' (UTC), o `null`.
 * Acepta un Timestamp del SDK (`toDate`), uno ya plano (`seconds`), una fecha,
 * el texto ISO que devuelve la API REST, o un día 'AAAA-MM-DD'.
 * Nunca inventa una fecha: lo que no se entiende es `null`.
 */
export function aDia(v) {
  if (v == null || v === '') return null
  let d = null
  if (typeof v === 'string') {
    if (ISO.test(v)) {
      d = new Date(`${v}T00:00:00Z`)
      if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return null
      return v
    }
    d = new Date(v)
  } else if (typeof v?.toDate === 'function') d = v.toDate()
  else if (typeof v?.seconds === 'number') d = new Date(v.seconds * 1000)
  else if (v instanceof Date) d = v
  if (!d || Number.isNaN(d.getTime())) return null
  return d.toISOString().slice(0, 10)
}

/** Suma meses de calendario a un día; el 31 que no existe cae en el último día del mes. */
export function sumarMeses(dia, meses) {
  const [a, m, d] = dia.split('-').map(Number)
  const total = (a * 12 + (m - 1)) + meses
  const anio = Math.floor(total / 12)
  const mes = total % 12
  const ultimo = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate()
  return new Date(Date.UTC(anio, mes, Math.min(d, ultimo))).toISOString().slice(0, 10)
}

/** Suma días a un día. */
export function sumarDias(dia, dias) {
  const t = new Date(`${dia}T00:00:00Z`).getTime() + dias * 86_400_000
  return new Date(t).toISOString().slice(0, 10)
}

/**
 * El último día en que la cuenta dio señales de vida, o `null`.
 * Cuenta la última visita, la fecha hasta la que tenía pagado (o la prueba),
 * el alta, el día que aceptó el aviso y los días en que abrió el tablero.
 */
export function ultimaActividad(ficha) {
  if (!ficha || typeof ficha !== 'object') return null
  const dias = [
    aDia(ficha.ultimaVisita),
    aDia(ficha.venceEl),
    aDia(ficha.creado),
    aDia(ficha.aviso?.el),
    ...(Array.isArray(ficha.diasTablero) ? ficha.diasTablero.map(aDia) : []),
  ].filter(Boolean)
  if (!dias.length) return null
  return dias.sort().at(-1)
}

/**
 * En qué punto está una cuenta.
 *
 * Devuelve `{ estado, ultima, avisarDesde, borrarDesde, avisoEl, motivo }`:
 * - `protegida` — no se toca nunca (motivo: `admin`, `manual` o `sinDato`);
 * - `activa` — todavía no le toca nada;
 * - `avisar` — ya pasó la fecha del aviso y nadie lo ha mandado;
 * - `avisada` — avisada, esperando los 30 días;
 * - `borrar` — avisada hace 30 días o más y con los 24 meses cumplidos.
 */
export function estadoAbandono(ficha, hoy, adminEmail = '') {
  const email = String(ficha?.email ?? '').trim().toLowerCase()
  const admin = String(adminEmail ?? '').trim().toLowerCase()
  if (admin && email === admin) return { estado: 'protegida', motivo: 'admin' }
  if (ficha?.estado === 'aprobado' && !aDia(ficha?.venceEl)) return { estado: 'protegida', motivo: 'manual' }

  const ultima = ultimaActividad(ficha)
  if (!ultima || !ISO.test(String(hoy ?? ''))) return { estado: 'protegida', motivo: 'sinDato' }

  const borrarDesde = sumarMeses(ultima, MESES_ABANDONO)
  const avisarDesde = sumarDias(borrarDesde, -DIAS_AVISO)
  const base = { ultima, avisarDesde, borrarDesde }
  if (hoy < avisarDesde) return { estado: 'activa', ...base }

  // El aviso solo vale si se anotó DESPUÉS de la última actividad.
  const avisoEl = aDia(ficha?.avisoBorrado)
  if (!avisoEl || avisoEl < ultima) return { estado: 'avisar', ...base }

  const listoEl = sumarDias(avisoEl, DIAS_AVISO)
  const borrarEl = listoEl > borrarDesde ? listoEl : borrarDesde
  if (hoy >= borrarEl) return { estado: 'borrar', ...base, avisoEl, borrarEl }
  return { estado: 'avisada', ...base, avisoEl, borrarEl }
}

/** Las cuentas que hay que mirar en la pestaña Miembros: por avisar y avisadas. */
export function cuentasPorBorrar(usuarios = [], hoy, adminEmail = '') {
  const salida = []
  for (const u of usuarios) {
    const e = estadoAbandono(u, hoy, adminEmail)
    if (e.estado === 'avisar' || e.estado === 'avisada' || e.estado === 'borrar') salida.push({ ...u, abandono: e })
  }
  const orden = { borrar: 0, avisar: 1, avisada: 2 }
  return salida.sort((a, b) => orden[a.abandono.estado] - orden[b.abandono.estado]
    || String(a.abandono.borrarDesde).localeCompare(String(b.abandono.borrarDesde)))
}

/** ¿Hay que escribir hoy la última visita? Una vez al día como mucho. */
export function tocaApuntarVisita(ficha, hoy) {
  if (!ficha || !ISO.test(String(hoy ?? ''))) return false
  return aDia(ficha.ultimaVisita) !== hoy
}

const fechaLarga = (dia) =>
  new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/**
 * El correo de aviso, listo para pegar desde el correo de soporte.
 *
 * ⚠️ VA EN ESPAÑOL, con la fecha en la que se borraría si se avisa hoy. La
 * pantalla va en el idioma del administrador; el correo es para el
 * suscriptor, y hoy los textos de soporte salen en español.
 */
export function textoAvisoBorrado({ nombre, borrarEl, correo = '' }) {
  const saludo = nombre ? `Hola ${nombre}:` : 'Hola:'
  return [
    `Asunto: Tu cuenta de Nestor Forex se borrará el ${fechaLarga(borrarEl)}`,
    '',
    saludo,
    '',
    `Hace más de ${MESES_ABANDONO / 12} años que no entras a Nestor Forex ni tienes una suscripción activa. Como dice nuestra Política de privacidad, el ${fechaLarga(borrarEl)} borraremos tu cuenta con todos sus datos: tu diario de operaciones, tu práctica, tus reglas y tus mensajes de soporte.`,
    '',
    'Si quieres conservarla, solo entra a la app antes de esa fecha con tu mismo correo. No tienes que pagar nada para que no se borre.',
    '',
    'Si prefieres que la borremos antes, responde a este correo.',
    '',
    'Un saludo,',
    `Néstor${correo ? ` — ${correo}` : ''}`,
  ].join('\n')
}
