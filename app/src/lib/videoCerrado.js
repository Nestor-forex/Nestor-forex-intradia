// Los videos de PAGO del curso, en Firebase Storage (2026-12-18, la caja
// fuerte A).
//
// Los videos de las lecciones GRATIS siguen en la página pública
// (`public/curso/videos/`), porque se ven sin suscripción. Los de las lecciones
// de pago y los de las herramientas viven en Storage, en
// `curso/{app}/videos/{archivo}.webm|mp4`, y las reglas de Storage solo dejan
// leerlos a un miembro aprobado.
//
// ⚠️ SE PIDE LA DIRECCIÓN DE DESCARGA (`getDownloadURL`), NO EL ARCHIVO ENTERO.
// Así el video empieza a verse sin bajarlo completo, y no hace falta configurar
// el CORS del almacén. Lo que vigila quién entra es pedir esa dirección: solo
// se la dan a quien las reglas dejan leer.
//
// ⚠️ `firebase/storage` se carga SOLO cuando hace falta un video cerrado: así
// la app no crece para quien nunca abre el curso.
//
// ⚠️ DESDE EL 2026-12-19 SON DOS CARPETAS (`curso.js`, `videoDePrueba`): los
// de las herramientas y los de las seis lecciones que se abren en la prueba
// gratis viven en `cursoPrueba/{app}/videos/` (los lee cualquier miembro
// aprobado); los demás, en `curso/{app}/videos/` (solo con un plan de pago).
//
// Este archivo es GEMELO: la carpeta la elige `APP`.

import { useEffect, useState } from 'react'
import { app } from './firebase'
import { APP } from './identidad.js'
import { videoDePrueba } from './curso.js'

/** La ruta de un video cerrado en Storage. */
export const rutaVideoCerrado = (archivo, ext) => `${videoDePrueba(archivo) ? 'cursoPrueba' : 'curso'}/${APP}/videos/${archivo}.${ext}`

// Direcciones ya pedidas en esta sesión.
const guardadas = new Map()

async function direccion(archivo, ext) {
  const clave = rutaVideoCerrado(archivo, ext)
  if (guardadas.has(clave)) return guardadas.get(clave)
  const { getStorage, ref, getDownloadURL } = await import('firebase/storage')
  const url = await getDownloadURL(ref(getStorage(app), clave))
  guardadas.set(clave, url)
  return url
}

/** El código de un error de Storage, en las palabras que usa la pantalla. */
export function estadoDeErrorVideo(e) {
  const c = e?.code || ''
  if (c === 'storage/unauthorized' || c === 'storage/unauthenticated') return 'sinPermiso'
  if (c === 'storage/object-not-found') return 'sinPublicar'
  if (c === 'storage/retry-limit-exceeded' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'sinRed'
  return 'fallo'
}

/**
 * `{ estado, webm, mp4 }` de un video cerrado. Con `cerrado` falso no hace nada
 * (el video es público y se pinta con su dirección de siempre).
 */
export function useVideoCerrado(archivo, cerrado) {
  const [r, setR] = useState({ estado: cerrado ? 'cargando' : 'apagado' })
  useEffect(() => {
    if (!cerrado || !archivo) return undefined
    if (!app) {
      setR({ estado: 'fallo' })
      return undefined
    }
    let vivo = true
    setR({ estado: 'cargando' })
    // Con que salga uno de los dos formatos basta para verlo.
    Promise.allSettled([direccion(archivo, 'webm'), direccion(archivo, 'mp4')]).then(([w, m]) => {
      if (!vivo) return
      if (w.status === 'fulfilled' || m.status === 'fulfilled') {
        setR({ estado: 'listo', webm: w.value ?? null, mp4: m.value ?? null })
      } else {
        setR({ estado: estadoDeErrorVideo(w.reason) })
      }
    })
    return () => {
      vivo = false
    }
  }, [archivo, cerrado])
  return cerrado ? r : { estado: 'apagado' }
}
