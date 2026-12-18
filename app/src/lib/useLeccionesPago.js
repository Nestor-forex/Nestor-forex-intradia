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
// Este archivo es GEMELO: el documento lo elige `APP`.

import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'
import { APP } from './identidad.js'

// Lo que se bajó en esta sesión. Se comparte entre todas las pantallas.
let guardado = null
let enCamino = null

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

function bajar() {
  if (guardado) return Promise.resolve(guardado)
  if (!enCamino) {
    enCamino = getDoc(doc(db, 'curso', APP))
      .then((snap) => {
        if (!snap.exists()) return { estado: 'sinPublicar', lecciones: null }
        const lecciones = leccionesDeDocumento(snap.data())
        if (!lecciones) return { estado: 'fallo', lecciones: null }
        guardado = { estado: 'listo', lecciones }
        return guardado
      })
      .catch((e) => ({ estado: estadoDeError(e), lecciones: null }))
      // Si falló, la próxima vez se vuelve a intentar.
      .finally(() => {
        enCamino = null
      })
  }
  return enCamino
}

/**
 * `{ estado, lecciones }`. `estado`: 'apagado' (no hace falta), 'cargando',
 * 'listo', 'sinPermiso', 'sinPublicar', 'sinRed' o 'fallo'.
 */
export function useLeccionesPago(activo) {
  const [r, setR] = useState(() => (activo ? guardado ?? { estado: 'cargando', lecciones: null } : { estado: 'apagado', lecciones: null }))
  useEffect(() => {
    if (!activo) return undefined
    if (!db) {
      setR({ estado: 'fallo', lecciones: null })
      return undefined
    }
    let vivo = true
    if (!guardado) setR({ estado: 'cargando', lecciones: null })
    bajar().then((x) => {
      if (vivo) setR(x)
    })
    return () => {
      vivo = false
    }
  }, [activo])
  return activo ? r : { estado: 'apagado', lecciones: null }
}

// Para las pruebas: olvidar lo bajado.
export function _olvidar() {
  guardado = null
  enCamino = null
}
