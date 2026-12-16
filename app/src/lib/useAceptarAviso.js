// Guardar en la ficha que la persona aceptó el aviso. Las razones, en
// `aceptacion.js`. GEMELO.
//
// ⚠️ La hora la pone el SERVIDOR: las reglas de Firestore solo aceptan
// `aviso.el == request.time`, así que nadie puede escribirse otra fecha.

import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { VERSION_AVISO } from './aceptacion'

/** Devuelve `{ ok: true }` o `{ ok: false, codigo: 'sinPermiso' | 'error' }`. */
export async function aceptarAviso(uid) {
  if (!uid || !db) return { ok: false, codigo: 'error' }
  try {
    await updateDoc(doc(db, 'users', uid), { aviso: { version: VERSION_AVISO, el: serverTimestamp() } })
    return { ok: true }
  } catch (e) {
    return { ok: false, codigo: e?.code === 'permission-denied' ? 'sinPermiso' : 'error' }
  }
}
