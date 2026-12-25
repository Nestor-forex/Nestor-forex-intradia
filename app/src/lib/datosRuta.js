// Las cuentas puras de `datosApp.js` (2026-12-25), aparte para poder
// probarlas en Node sin Firebase. Ver la cabecera de `datosApp.js`.
//
// Este archivo es GEMELO.

export const CARPETA_DATOS = 'datos'
export const APPS_DATOS = Object.freeze(['swing', 'intradia'])

/** Dónde vive en Storage un archivo de la rama `datos`. La misma cuenta que
 * `rutaStorage` de `scripts/lib/espejo-datos.mjs` (lo comprueba
 * `prueba-espejo-datos.mjs`). */
export function rutaDato(appDatos, ruta) {
  if (!APPS_DATOS.includes(appDatos)) throw new Error(`app desconocida: ${appDatos}`)
  const limpia = String(ruta ?? '').replace(/^\/+/, '')
  if (!limpia || limpia.split('/').includes('..')) throw new Error(`ruta no válida: ${ruta}`)
  return `${CARPETA_DATOS}/${appDatos}/${limpia}`
}

/** Qué hace este lector con cada error de Storage. Exportado para la prueba. */
export function respuestaDeError(err) {
  const codigo = String(err?.code ?? '')
  if (codigo === 'storage/object-not-found') return { status: 404 }
  if (codigo === 'storage/unauthenticated') return { status: 401 }
  if (codigo === 'storage/unauthorized') return { status: 403 }
  if (codigo === 'storage/quota-exceeded') return { status: 429 }
  if (codigo === 'storage/retry-limit-exceeded') return { tiempo: true }
  return { red: true }
}
