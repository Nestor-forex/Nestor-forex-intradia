import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { contarVotos, fichaVotacion, revisarVotacion } from './votaciones'

// Las votaciones (2026-12-24), en Firestore.
//
// · `votaciones/{id}`: las abre y las cierra SOLO el administrador.
// · `votaciones/{id}/votos/{uid}`: el voto de cada persona (`si` o `no`). El id
//   es su uid, así que vota una vez y puede cambiarlo mientras esté abierta.
//   Los demás ven cuántos, nunca quién.
//
// Sin orden en el servidor (haría falta un índice): se ordena en el teléfono.

async function escribir(promesa) {
  try {
    await promesa
    return 'ok'
  } catch (e) {
    return e?.code === 'permission-denied' ? 'sinPermiso' : 'error'
  }
}

const msDe = (f) => (f?.toMillis ? f.toMillis() : 0)

export function useVotaciones(uid) {
  const [votaciones, setVotaciones] = useState([])
  const [votos, setVotos] = useState({})
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      collection(db, 'votaciones'),
      (snap) => {
        setVotaciones(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (msDe(b.creado) || Infinity) - (msDe(a.creado) || Infinity)))
        setCargando(false)
      },
      () => setCargando(false)
    )
  }, [uid])

  // Los votos de cada votación: una escucha por votación (son pocas).
  const ids = votaciones.map((v) => v.id).join('|')
  useEffect(() => {
    if (!uid || !ids) return
    const paradas = ids.split('|').map((id) =>
      onSnapshot(
        collection(db, 'votaciones', id, 'votos'),
        (snap) => setVotos((v) => ({ ...v, [id]: snap.docs.map((d) => ({ uid: d.id, ...d.data() })) })),
        () => {}
      )
    )
    return () => paradas.forEach((p) => p())
  }, [uid, ids])

  const lista = useMemo(
    () => votaciones.map((v) => {
      const de = votos[v.id] ?? []
      return { ...v, cuenta: contarVotos(de), miVoto: de.find((x) => x.uid === uid)?.voto ?? null, votos: de }
    }),
    [votaciones, votos, uid]
  )

  const votar = (id, voto) => escribir(setDoc(doc(db, 'votaciones', id, 'votos', uid), { voto, el: serverTimestamp() }))

  // Solo el administrador (las reglas lo exigen).
  async function abrir(datos) {
    const r = revisarVotacion(datos)
    if (!r.ok) return r.motivo
    return escribir(addDoc(collection(db, 'votaciones'), { ...fichaVotacion(datos), creado: serverTimestamp() }))
  }
  const cerrar = (id) => escribir(updateDoc(doc(db, 'votaciones', id), { abierta: false }))

  // Quiénes la quieren, para que el administrador active el complemento.
  async function quienes(v) {
    const si = (v.votos ?? []).filter((x) => x.voto === 'si')
    const fichas = await Promise.all(si.map((x) => getDoc(doc(db, 'users', x.uid)).then((d) => ({ uid: x.uid, ...(d.data() ?? {}) })).catch(() => ({ uid: x.uid }))))
    return fichas.map((f) => ({ uid: f.uid, nombre: f.nombre || '', email: f.email || '', numero: f.numero || '', fundador: f.fundador === true }))
  }

  return { lista, cargando, votar, abrir, cerrar, quienes }
}
