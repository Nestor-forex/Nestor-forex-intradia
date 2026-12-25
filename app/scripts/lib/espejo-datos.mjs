// LA OPCIÓN B (2026-12-25): una copia de los datos de la app en un sitio
// CERRADO de Firebase (Storage), que solo lee un miembro aprobado.
//
// Hoy los datos (el barrido, el historial, el calendario, las tasas…) viven en
// la rama `datos` de un repositorio PÚBLICO, y cualquiera sin cuenta puede
// leerlos. Esto es la primera parte de cerrarlos: cada vez que un programa
// escribe en la rama, el espejo deja la misma versión en
// `datos/{app}/{ruta}` de Storage. Las reglas de Storage (`storage.rules`)
// solo la dejan leer con la sesión de un miembro aprobado.
//
// ⚠️ LA RAMA SIGUE SIENDO LA FUENTE. El espejo solo COPIA: no borra nada ni
// cambia nada de la rama. El historial de señales es lo único del proyecto que
// no se puede volver a fabricar, así que mientras dure el cambio la rama es la
// copia buena.
//
// ⚠️ SIN «FICHA DE DESCARGA». Los videos del curso llevan una para que
// `getDownloadURL` funcione, y esa dirección, una vez sacada, sirve a
// cualquiera. Los datos NO la llevan: la app los baja con la sesión de la
// persona (`getBytes`), y así las reglas se comprueban en cada descarga.
//
// Este archivo no habla con la red: decide QUÉ se copia y CÓMO se llama. Es
// GEMELO.

import { createHash } from 'node:crypto'

/** Las carpetas de la rama que se copian. `spreads/` y los respaldos no los lee la app. */
export const CARPETAS_ESPEJO = Object.freeze(['estado', 'historial'])

/** La carpeta de Storage donde va cada app. */
export const CARPETA_STORAGE = 'datos'

/** Solo estos dos tipos: un archivo de otra clase en esas carpetas no se copia. */
export function tipoDe(nombre) {
  if (/\.json$/i.test(nombre)) return 'application/json'
  if (/\.jsonl$/i.test(nombre)) return 'application/x-ndjson'
  return null
}

/** El nombre en Storage. `app` tiene que ser una de las dos: nada se copia a una carpeta inventada. */
export function rutaStorage(app, rutaEnRama) {
  if (!['swing', 'intradia'].includes(app)) throw new Error(`app desconocida: ${app}`)
  const limpia = String(rutaEnRama).replace(/\\/g, '/').replace(/^\.?\//, '')
  if (!limpia || limpia.includes('..') || limpia.startsWith('/')) throw new Error(`ruta rara: ${rutaEnRama}`)
  return `${CARPETA_STORAGE}/${app}/${limpia}`
}

/**
 * Qué archivos de la rama se copian, a partir de la lista de lo que hay.
 * `listado` son rutas relativas a la rama (`estado/barrido.json`).
 */
export function archivosAEspejar(listado) {
  return (listado ?? [])
    .map((r) => String(r).replace(/\\/g, '/'))
    .filter((r) => {
      const [carpeta, nombre, ...resto] = r.split('/')
      return CARPETAS_ESPEJO.includes(carpeta) && nombre && resto.length === 0 && tipoDe(nombre)
    })
    .sort()
}

/** El md5 en base64, como lo da Storage en `md5Hash`. Si coincide, no se vuelve a subir. */
export function md5(buf) {
  return createHash('md5').update(buf).digest('base64')
}
