import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { APP } from './identidad'
import { cambiosAlResponder, contarPendientes, fichaDeUsuario, ordenarBandeja, ordenarMensajes, revisarMensaje } from './soporte'

// El soporte en Firestore (2026-12-15). GEMELO.
//
// · `soporte/{uid}`: la ficha de la conversación (de ahí sale la bandeja de
//   Néstor y los avisos al celular).
// · `soporte/{uid}/mensajes/{id}`: los mensajes, que no se cambian nunca.
//
// ⚠️ EL MENSAJE Y LA FICHA SE ESCRIBEN JUNTOS (`writeBatch`): o los dos o
// ninguno. Un mensaje sin la ficha no saldría en la bandeja de Néstor, y una
// ficha sin el mensaje le diría que alguien escribió algo que no está.
//
// Las consultas van sin orden en el servidor (no hace falta ningún índice): se
// ordena en el teléfono.

async function escribir(promesa) {
  try {
    await promesa
    return { ok: true }
  } catch (e) {
    return { ok: false, motivo: e?.code === 'permission-denied' ? 'sinPermiso' : 'error' }
  }
}

/** Una conversación: sus mensajes y su ficha. `uid` vacío no escucha nada. */
export function useConversacion(uid) {
  const [mensajes, setMensajes] = useState([])
  const [ficha, setFicha] = useState(null)
  const [cargando, setCargando] = useState(Boolean(uid))
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    if (!uid) {
      setMensajes([])
      setFicha(null)
      setCargando(false)
      return
    }
    setCargando(true)
    setFallo(false)
    const fuera1 = onSnapshot(
      collection(db, 'soporte', uid, 'mensajes'),
      (snap) => {
        setMensajes(ordenarMensajes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
        setCargando(false)
      },
      () => {
        setFallo(true)
        setCargando(false)
      }
    )
    const fuera2 = onSnapshot(
      doc(db, 'soporte', uid),
      (d) => setFicha(d.exists() ? d.data() : null),
      () => setFicha(null)
    )
    return () => {
      fuera1()
      fuera2()
    }
  }, [uid])

  return { mensajes, ficha, cargando, fallo }
}

/** La persona escribe a soporte. */
export function enviarMensaje({ uid, email, texto }) {
  const r = revisarMensaje(texto)
  if (!r.ok) return Promise.resolve(r)
  const lote = writeBatch(db)
  lote.set(doc(collection(db, 'soporte', uid, 'mensajes')), { de: 'usuario', texto: r.texto, app: APP, creado: serverTimestamp() })
  lote.set(doc(db, 'soporte', uid), fichaDeUsuario({ uid, email, app: APP, texto: r.texto, ahora: serverTimestamp() }), { merge: true })
  return escribir(lote.commit())
}

/** La persona ya leyó la respuesta: no hace falta el aviso al celular. */
export function marcarVisto(uid) {
  return escribir(updateDoc(doc(db, 'soporte', uid), { avisoUsuario: false }))
}

/** El administrador contesta. */
export function responder({ uid, texto }) {
  const r = revisarMensaje(texto)
  if (!r.ok) return Promise.resolve(r)
  const lote = writeBatch(db)
  lote.set(doc(collection(db, 'soporte', uid, 'mensajes')), { de: 'admin', texto: r.texto, app: APP, creado: serverTimestamp() })
  lote.update(doc(db, 'soporte', uid), cambiosAlResponder({ texto: r.texto, ahora: serverTimestamp() }))
  return escribir(lote.commit())
}

/** El administrador la da por atendida sin escribir (por ejemplo, un «gracias»). */
export function marcarAtendida(uid) {
  return escribir(updateDoc(doc(db, 'soporte', uid), { pendiente: false, avisoAdmin: false }))
}

/** La bandeja del administrador: todas las conversaciones, las que esperan arriba. */
export function useBandejaSoporte(esAdmin) {
  const [lista, setLista] = useState([])
  const [cargando, setCargando] = useState(Boolean(esAdmin))
  useEffect(() => {
    if (!esAdmin) {
      setLista([])
      setCargando(false)
      return
    }
    setCargando(true)
    return onSnapshot(
      collection(db, 'soporte'),
      (snap) => {
        setLista(ordenarBandeja(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))))
        setCargando(false)
      },
      () => setCargando(false)
    )
  }, [esAdmin])
  return { lista, cargando, pendientes: contarPendientes(lista) }
}
