// Las lecciones de PAGO del curso, leídas de Firebase (2026-12-18, la caja
// fuerte A).
//
// Su texto ya no va dentro del programa de la app, que cualquiera puede leer
// desde el navegador. Vive en el repositorio PRIVADO `nestor-forex-curso`, y el
// workflow «Publicar el curso cerrado» lo deja en Firestore, en `curso/{app}`.
// Las reglas solo dejan leer ese documento a un miembro aprobado.
//
// ⚠️ UN SOLO DOCUMENTO POR APP, y se baja UNA vez por sesión: abrir diez
// lecciones no son diez lecturas. Las lecciones van como texto JSON dentro del
// documento (`json`), para no depender de qué tipos acepta Firestore.
//
// ⚠️ NO SE GUARDA EN EL TELÉFONO (ni localStorage ni nada): una copia guardada
// seguiría ahí después de que a alguien se le venza la suscripción.
//
// ⚠️ DESDE EL 2026-12-19 SON DOS DOCUMENTOS (`curso.js`, `PRUEBA_EXTRA`):
// `cursoPrueba/{app}` trae las seis de pago que se abren en la prueba gratis y
// lo lee cualquier miembro aprobado; `curso/{app}` trae las demás y solo lo lee
// quien tiene un plan de pago. Cada uno se baja aparte y solo si hace falta.
//
// Este archivo es GEMELO: el documento lo elige `APP`.

import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'
import { APP } from './identidad.js'

// Las dos colecciones, según de qué lección se trate.
export const COLECCION = Object.freeze({ pago: 'curso', prueba: 'cursoPrueba' })

// Lo que se bajó en esta sesión, por colección. Se comparte entre pantallas.
const guardado = { pago: null, prueba: null }
const enCamino = { pago: null, prueba: null }

/**
 * Convierte el documento en las lecciones. Devuelve `null` si el documento no
 * trae lo que tiene que traer: mejor «no se pudo leer» que pintar una lección a
 * medias.
 */
export function leccionesDeDocumento(datos) {
  if (!datos || typeof datos.json !== 'string') return null
  try {
    const l = JSON.parse(datos.json)
    return l && typeof l === 'object' && !Array.isArray(l) ? l : null
  } catch {
    return null
  }
}

/** El código de un error de Firestore, en las palabras que usa la pantalla. */
export function estadoDeError(e) {
  if (e?.code === 'permission-denied') return 'sinPermiso'
  if (e?.code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'sinRed'
  return 'fallo'
}

function bajar(cual) {
  if (guardado[cual]) return Promise.resolve(guardado[cual])
  if (!enCamino[cual]) {
    enCamino[cual] = getDoc(doc(db, COLECCION[cual], APP))
      .then((snap) => {
        if (!snap.exists()) return { estado: 'sinPublicar', lecciones: null }
        const lecciones = leccionesDeDocumento(snap.data())
        if (!lecciones) return { estado: 'fallo', lecciones: null }
        guardado[cual] = { estado: 'listo', lecciones }
        return guardado[cual]
      })
      .catch((e) => ({ estado: estadoDeError(e), lecciones: null }))
      // Si falló, la próxima vez se vuelve a intentar.
      .finally(() => {
        enCamino[cual] = null
      })
  }
  return enCamino[cual]
}

/**
 * `{ estado, lecciones }`. `estado`: 'apagado' (no hace falta), 'cargando',
 * 'listo', 'sinPermiso', 'sinPublicar', 'sinRed' o 'fallo'. `cual`: 'pago' o
 * 'prueba' (de qué documento sale la lección).
 */
export function useLeccionesPago(activo, cual = 'pago') {
  const [r, setR] = useState(() => (activo ? guardado[cual] ?? { estado: 'cargando', lecciones: null } : { estado: 'apagado', lecciones: null }))
  useEffect(() => {
    if (!activo) return undefined
    if (!db) {
      setR({ estado: 'fallo', lecciones: null })
      return undefined
    }
    let vivo = true
    if (!guardado[cual]) setR({ estado: 'cargando', lecciones: null })
    bajar(cual).then((x) => {
      if (vivo) setR(x)
    })
    return () => {
      vivo = false
    }
  }, [activo, cual])
  return activo ? r : { estado: 'apagado', lecciones: null }
}

// Para las pruebas: olvidar lo bajado.
export function _olvidar() {
  for (const k of Object.keys(guardado)) {
    guardado[k] = null
    enCamino[k] = null
  }
}
