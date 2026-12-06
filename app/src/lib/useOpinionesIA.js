import { useEffect, useState } from 'react'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { idOpinion } from './opinionesIA'

// Anotar una opinión de la IA y leer el resumen publicado (2026-12-06).
// Ver `opinionesIA.js` para las reglas de lo que se anota.
//
// ⚠️ Se anota en `users/{uid}/opinionesIA/{id}` y las reglas solo dejan CREAR:
// ni cambiarla ni borrarla. Borrar las falladas inventaría el acierto.
//
// ⚠️ El resumen lo publica el robot en `publico/opinionesIA` (lo lee cualquiera
// con sesión). Se lee UNA vez al abrir la tarjeta, no en vivo: cambia como
// mucho cada 15 minutos, y escuchar en vivo cobraría una lectura por cambio.
//
// Es GEMELO.

/**
 * Devuelve 'ok', 'yaEstaba' (la misma persona ya la anotó en esa vela),
 * 'sinPermiso' (las reglas todavía no están publicadas) o 'error'.
 */
export async function anotarOpinion(uid, op) {
  if (!uid || !op) return 'error'
  const ref = doc(db, 'users', uid, 'opinionesIA', idOpinion(op))
  try {
    const ya = await getDoc(ref)
    if (ya.exists()) return 'yaEstaba'
    await setDoc(ref, { ...op, creado: serverTimestamp() })
    return 'ok'
  } catch (e) {
    return e?.code === 'permission-denied' ? 'sinPermiso' : 'error'
  }
}

/** El resumen publicado: { estado: 'cargando'|'listo'|'vacio'|'fallo', datos }. */
export function useResumenOpiniones(activo = true) {
  const [r, setR] = useState({ estado: 'cargando', datos: null })
  useEffect(() => {
    if (!activo) return
    let vivo = true
    getDoc(doc(db, 'publico', 'opinionesIA'))
      .then((s) => vivo && setR(s.exists() ? { estado: 'listo', datos: s.data() } : { estado: 'vacio', datos: null }))
      .catch(() => vivo && setR({ estado: 'fallo', datos: null }))
    return () => {
      vivo = false
    }
  }, [activo])
  return r
}
