// EL AVISO QUE SE ACEPTA AL ENTRAR (2026-12-16).
//
// Néstor lo pidió después de leer una recomendación sobre las plataformas de
// pago: que el aviso de que esto no es asesoría financiera ni una señal para
// copiar no se quede en una pantalla que se puede saltar, sino que cada persona
// lo ACEPTE con una casilla, una vez, y que quede guardado.
//
// ⚠️ SE GUARDA EN LA FICHA (`users/{uid}.aviso`), NO EN EL TELÉFONO. El
// recorrido de bienvenida vive en el teléfono porque es una ayuda; esto es un
// registro: tiene que valer en cualquier aparato y poder enseñarse si alguien
// (una plataforma de pago, por ejemplo) pregunta quién lo aceptó y cuándo. La
// hora la pone el servidor (`serverTimestamp`), y las reglas de Firestore no
// dejan escribir otra.
//
// ⚠️ LLEVA VERSIÓN. Si el texto cambia en algo que importa, se sube
// `VERSION_AVISO` y se vuelve a pedir a todos. Cambiar el texto sin subirla
// dejaría a la gente «aceptando» algo que no leyó.
//
// ⚠️ ANTE LA DUDA SE PIDE. Una ficha sin aviso, con otra versión o con algo
// raro dentro cuenta como NO aceptado: pedirlo de más es una pantalla con una
// casilla; no pedirlo deja a alguien dentro sin haber leído lo único que no se
// puede saltar.
//
// ⚠️ EL TEXTO NO PROMETE NADA SOBRE EL FUTURO. Dice «mientras un experimento no
// pase su listón», nunca «cuando pase»: van muchas familias medidas sin pasar.
//
// ⚠️ SUBIDA EL 2026-12-25 con el punto `datos`: la AUTORIZACIÓN EXPRESA de
// que los datos se guarden y procesen en otros países (Firebase, GitHub,
// Cloudflare y el proveedor del modelo de IA, que puede estar fuera de la lista
// de países con nivel adecuado de la SIC: art. 26, lit. a, Ley 1581 de 2012).
// La casilla lo nombra también: la autorización tiene que ser expresa, no algo
// que se da por leído. Al subir la versión, todos lo vuelven a aceptar una vez.
// ⚠️ No se nombra al proveedor del modelo (decisión de Néstor); la ley pide la
// finalidad y que hay transferencia, no el nombre de la empresa.
//
// GEMELO: igual en las dos apps. El listón se lee de `sombra.js`.

/** La versión del texto. Se sube cuando el texto cambia en algo que importa. */
export const VERSION_AVISO = '2026-12-25'

/** Los puntos del aviso, en orden. Cada uno es `acepta.<id>` en los diccionarios. */
export const PUNTOS_AVISO = Object.freeze(['info', 'experimentos', 'noDinero', 'riesgo', 'asistente', 'datos', 'decision'])

/** ¿Aceptó esta persona la versión de HOY del aviso? Ante la duda, no. */
export function avisoAceptado(ficha) {
  const a = ficha?.aviso
  return Boolean(a && typeof a === 'object' && a.version === VERSION_AVISO)
}

/**
 * La fecha en que se aceptó, o `null`. Sirve a la pestaña Miembros.
 * Acepta un Timestamp de Firestore (`toDate`), uno ya plano (`seconds`) o
 * una fecha. Cualquier otra cosa es `null`: nunca una fecha inventada.
 */
export function fechaAceptacion(ficha) {
  const el = ficha?.aviso?.el
  if (!el) return null
  let d = null
  if (typeof el.toDate === 'function') d = el.toDate()
  else if (typeof el.seconds === 'number') d = new Date(el.seconds * 1000)
  else if (el instanceof Date) d = el
  return d && !Number.isNaN(d.getTime()) ? d : null
}
