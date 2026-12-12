import { useEffect, useMemo, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { APP } from './identidad'
import { camposPublicos, fichaOpinion, firmaValida, msDe, revisarOpinion, revisarPublicacion } from './comunidad'

// La comunidad (2026-12-12), en Firestore.
//
// · `muro/{id}`: las publicaciones de los miembros. Se crean con `estado:
//   'pendiente'` y solo el administrador las pasa a 'aprobado' o 'rechazado'.
//   UNA sola colección para las dos apps (son los mismos miembros), con `app`
//   para decir desde cuál se escribió.
// · `opiniones/{id}`: sugerencias, recomendaciones, felicitaciones y reseñas.
//   Las lee solo el administrador (y cada quien las suyas), porque llevan el
//   correo si la persona lo dejó.
// · `opinionesPublicas/{id}`: la copia que sale en la página web, SIN correo
//   ni uid. Solo la escribe el administrador, solo si la persona autorizó, y
//   las reglas exigen que la firma y el texto sean los mismos que escribió.
//
// Todas las consultas van sin orden en el servidor (con filtro y orden haría
// falta un índice nuevo): se ordena en el teléfono.

async function escribir(promesa) {
  try {
    await promesa
    return 'ok'
  } catch (e) {
    return e?.code === 'permission-denied' ? 'sinPermiso' : 'error'
  }
}

const porFecha = (a, b) => (msDe(b.creado) || Infinity) - (msDe(a.creado) || Infinity)

// Escucha una consulta y devuelve sus documentos. `clave` decide cuándo hay
// que volver a escuchar (una consulta de Firestore es un objeto nuevo en cada
// pintado); con `clave` vacía no se escucha nada y la lista queda vacía.
function useLista(crear, clave) {
  const [lista, setLista] = useState([])
  const [cargando, setCargando] = useState(true)
  useEffect(() => {
    if (!clave) {
      setLista([])
      setCargando(false)
      return
    }
    setCargando(true)
    return onSnapshot(
      crear(),
      (snap) => {
        setLista(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(porFecha))
        setCargando(false)
      },
      () => setCargando(false)
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])
  return { lista, cargando }
}

/**
 * El muro. `uid` es quien mira; `esAdmin` decide si también ve lo pendiente.
 */
export function useMuro(uid, esAdmin) {
  const aprobadas = useLista(() => query(collection(db, 'muro'), where('estado', '==', 'aprobado')), uid ? `ap-${uid}` : '')
  const mias = useLista(() => query(collection(db, 'muro'), where('uid', '==', uid)), uid ? `mias-${uid}` : '')
  const todas = useLista(() => collection(db, 'muro'), uid && esAdmin ? `todas-${uid}` : '')

  const pendientes = useMemo(() => todas.lista.filter((p) => p.estado === 'pendiente'), [todas.lista])

  const publicar = async ({ texto, firma }) => {
    const r = revisarPublicacion(texto)
    if (!r.ok) return r
    const autor = firmaValida(firma)
    if (!autor) return { ok: false, motivo: 'firma' }
    const res = await escribir(
      addDoc(collection(db, 'muro'), { uid, autor, app: APP, texto: texto.trim(), estado: 'pendiente', creado: serverTimestamp() })
    )
    return res === 'ok' ? { ok: true } : { ok: false, motivo: res }
  }

  const borrar = (id) => escribir(deleteDoc(doc(db, 'muro', id)))

  // Solo el administrador. Rechazar puede llevar un motivo, que ve el autor.
  const moderar = (id, aprobar, motivo) => {
    const cambios = { estado: aprobar ? 'aprobado' : 'rechazado', moderadoEl: serverTimestamp() }
    const m = typeof motivo === 'string' ? motivo.trim() : ''
    if (!aprobar && m) cambios.motivo = m
    return escribir(updateDoc(doc(db, 'muro', id), cambios))
  }

  return {
    aprobadas: aprobadas.lista,
    mias: mias.lista,
    pendientes,
    cargando: aprobadas.cargando,
    publicar,
    borrar,
    moderar,
  }
}

/**
 * Las opiniones sobre la app: las propias, y todas si es el administrador.
 */
export function useOpiniones(uid, esAdmin) {
  const mias = useLista(() => query(collection(db, 'opiniones'), where('uid', '==', uid)), uid ? `op-${uid}` : '')
  const todas = useLista(() => collection(db, 'opiniones'), uid && esAdmin ? `op-todas-${uid}` : '')

  const enviar = async (datos) => {
    const r = revisarOpinion(datos)
    if (!r.ok) return r
    const ficha = fichaOpinion({ ...datos, uid, app: APP })
    const res = await escribir(addDoc(collection(db, 'opiniones'), { ...ficha, creado: serverTimestamp() }))
    return res === 'ok' ? { ok: true } : { ok: false, motivo: res }
  }

  const borrar = (id) => escribir(deleteDoc(doc(db, 'opiniones', id)))

  // Publicar copia SOLO los campos públicos (sin correo ni uid) al documento
  // de la web, con el mismo id, y marca la opinión. Quitar hace lo contrario.
  const publicarEnWeb = async (op) => {
    if (!op?.autoriza) return 'error'
    const r = await escribir(setDoc(doc(db, 'opinionesPublicas', op.id), { ...camposPublicos(op), fecha: serverTimestamp() }))
    if (r !== 'ok') return r
    return escribir(updateDoc(doc(db, 'opiniones', op.id), { publicada: true }))
  }
  const quitarDeWeb = async (op) => {
    const r = await escribir(deleteDoc(doc(db, 'opinionesPublicas', op.id)))
    if (r !== 'ok') return r
    return escribir(updateDoc(doc(db, 'opiniones', op.id), { publicada: false }))
  }

  return { mias: mias.lista, todas: todas.lista, enviar, borrar, publicarEnWeb, quitarDeWeb }
}

/**
 * Las opiniones publicadas en la página web. Se leen SIN sesión (las reglas lo
 * dejan) y una sola vez: la página no necesita escucharlas en vivo.
 */
export function useOpinionesPublicas() {
  const [lista, setLista] = useState(null)
  useEffect(() => {
    let vivo = true
    getDocs(collection(db, 'opinionesPublicas'))
      .then((snap) => {
        if (!vivo) return
        const l = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        l.sort((a, b) => msDe(b.fecha) - msDe(a.fecha))
        setLista(l)
      })
      .catch(() => vivo && setLista([]))
    return () => {
      vivo = false
    }
  }, [])
  return lista
}

/**
 * Cuántas publicaciones esperan revisión, para el enlace del Barrido. Solo se
 * escucha si es el administrador (a nadie más le dejarían leerlas).
 */
export function usePendientesMuro(uid, esAdmin) {
  const { lista } = useLista(() => query(collection(db, 'muro'), where('estado', '==', 'pendiente')), uid && esAdmin ? `pend-${uid}` : '')
  return lista.length
}
