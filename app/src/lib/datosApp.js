// Los datos de las apps, leídos de Firebase Storage con la sesión del miembro
// (2026-12-25, la opción B, parte 2).
//
// Hasta hoy cada lector bajaba su archivo de la rama `datos` del repositorio
// público (`raw.githubusercontent.com`), y eso lo podía leer cualquiera sin
// suscripción. Desde la parte 1 un programa copia esos mismos archivos a
// `datos/{app}/{ruta}` de Storage, y la regla de Storage solo deja leerlos a un
// miembro aprobado (o al administrador con el correo confirmado).
//
// ⚠️ SE BAJA CON `getBytes`, NUNCA CON UNA DIRECCIÓN DE DESCARGA. Una dirección
// de descarga lleva una ficha que sirve sin sesión: quien la copiara se la
// podría pasar a cualquiera. Con `getBytes` cada descarga lleva la sesión y la
// regla se mira cada vez. Por eso el almacén necesita CORS (lo pone
// `scripts/espejar-datos.mjs --cors`), y por eso los archivos no llevan ficha.
//
// ⚠️ DEVUELVE ALGO QUE SE COMPORTA COMO `fetch`: un `Response` con su `ok`, su
// `status` y su `json()`; un fallo de red como `TypeError`; y el tiempo agotado
// como `TimeoutError`. Así cada lector solo cambia la línea que pide el archivo,
// y todo lo que ya sabían hacer con un fallo (la copia guardada, el aviso de
// «sin conexión», `clasificarFallo` del calendario) sigue igual.
//
// ⚠️ ESPERA A QUE HAYA SESIÓN, y el reloj del tiempo límite empieza DESPUÉS.
// Varios lectores arrancan con la app (antes de iniciar sesión): sin esperar,
// pedirían sin sesión, la regla diría que no y se quedarían con el error aunque
// la persona entrara un segundo después.
//
// Este archivo es GEMELO: la app de los datos la dice quien llama (Intradía lee
// también el puente de MT5 y las noticias de swing).

import { rutaDato, respuestaDeError } from './datosRuta.js'

// Firebase se carga al pedir el primer dato y no al cargar este archivo: las
// pruebas importan los lectores en Node, donde Firebase no se puede arrancar.
const firebase = () => import('./firebase.js')

export { rutaDato }

const LIMITE_POR_DEFECTO = 15_000

let esperando = null
async function esperarSesion() {
  const { auth } = await firebase()
  const { onAuthStateChanged } = await import('firebase/auth')
  if (!auth) return Promise.reject(new TypeError('Firebase no está configurado'))
  if (auth.currentUser) return Promise.resolve(auth.currentUser)
  esperando ??= new Promise((listo) => {
    const parar = onAuthStateChanged(auth, (u) => {
      if (!u) return
      parar()
      esperando = null
      listo(u)
    })
  })
  return esperando
}

function agotado(ms) {
  return new Promise((_, mal) => {
    setTimeout(() => mal(new DOMException(`sin respuesta en ${ms} ms`, 'TimeoutError')), ms)
  })
}

/**
 * Baja un archivo de los datos de una app.
 * @param {'swing'|'intradia'} appDatos de qué app son los datos
 * @param {string} ruta la misma que en la rama `datos` (p. ej. 'estado/barrido.json')
 * @returns {Promise<Response>}
 */
export async function pedirDato(appDatos, ruta, { limiteMs = LIMITE_POR_DEFECTO } = {}) {
  const donde = rutaDato(appDatos, ruta)
  await esperarSesion()
  const { app } = await firebase()
  const { getStorage, ref, getBytes } = await import('firebase/storage')
  const almacen = getStorage(app)
  almacen.maxOperationRetryTime = limiteMs
  try {
    const bytes = await Promise.race([getBytes(ref(almacen, donde)), agotado(limiteMs)])
    const tipo = donde.endsWith('.jsonl') ? 'application/x-ndjson' : 'application/json'
    return new Response(bytes, { status: 200, headers: { 'content-type': tipo } })
  } catch (e) {
    if (e?.name === 'TimeoutError') throw e
    const que = respuestaDeError(e)
    if (que.status) return new Response('', { status: que.status })
    if (que.tiempo) throw new DOMException('sin respuesta', 'TimeoutError')
    throw new TypeError(`no se pudo bajar ${ruta}`)
  }
}
