import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { APP } from './identidad'
import {
  abreSolicitudNueva,
  cambiosAlAtender,
  cambiosAlResponder,
  contarPendientes,
  fichaDeUsuario,
  formatoRadicado,
  ordenarBandeja,
  ordenarMensajes,
  revisarMensaje,
  siguienteRadicado,
} from './soporte'

// El soporte en Firestore (2026-12-15). GEMELO.
//
// · `soporte/{uid}`: la ficha de la conversación (de ahí sale la bandeja de
//   Néstor y los avisos al celular).
// · `soporte/{uid}/mensajes/{id}`: los mensajes, que no se cambian nunca.
// · `contadores/pqr`: el último número de radicado dado (2026-12-24).
//
// ⚠️ EL MENSAJE Y LA FICHA SE ESCRIBEN JUNTOS (una transacción cuando escribe
// la persona, porque además lleva el radicado; un `writeBatch` cuando contesta
// el administrador): o los dos o ninguno. Un mensaje sin la ficha no saldría en la bandeja de Néstor, y una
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

/** La persona escribe a soporte.
 *
 *  ⚠️ VA EN UNA TRANSACCIÓN, no en un lote: hay que LEER la ficha (¿tiene una
 *  solicitud abierta?) y el contador de radicados antes de escribir. Si dos
 *  personas escriben a la vez, Firestore repite la transacción de una de las
 *  dos y cada una se lleva un número distinto. El mensaje, la ficha y el
 *  contador se escriben juntos o no se escribe nada. Devuelve el radicado. */
export async function enviarMensaje({ uid, email, texto }) {
  const r = revisarMensaje(texto)
  if (!r.ok) return r
  const refFicha = doc(db, 'soporte', uid)
  const refContador = doc(db, 'contadores', 'pqr')
  const refMensaje = doc(collection(db, 'soporte', uid, 'mensajes'))
  try {
    const radicado = await runTransaction(db, async (tx) => {
      const ficha = await tx.get(refFicha)
      const datos = ficha.exists() ? ficha.data() : null
      let n = datos?.radicadoN
      let anio = datos?.radicadoAnio
      let nuevo = null
      if (abreSolicitudNueva(datos)) {
        const contador = await tx.get(refContador)
        n = siguienteRadicado(contador.exists() ? contador.data() : null)
        // El año lo comprueban las reglas contra la hora del servidor, en UTC.
        anio = new Date().getUTCFullYear()
        nuevo = { n, anio }
        tx.set(refContador, { n })
      }
      tx.set(refMensaje, { de: 'usuario', texto: r.texto, app: APP, creado: serverTimestamp(), radicado: n })
      tx.set(refFicha, fichaDeUsuario({ uid, email, app: APP, texto: r.texto, ahora: serverTimestamp(), radicado: nuevo }), { merge: true })
      return { texto: formatoRadicado(n, anio), nuevo: Boolean(nuevo) }
    })
    return { ok: true, radicado: radicado.texto, nuevo: radicado.nuevo }
  } catch (e) {
    return { ok: false, motivo: e?.code === 'permission-denied' ? 'sinPermiso' : 'error' }
  }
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

/** El administrador da la solicitud por atendida: deja de esperar respuesta y
 *  se CIERRA. Si la persona vuelve a escribir, abre otra con otro radicado. */
export function marcarAtendida(uid) {
  return escribir(updateDoc(doc(db, 'soporte', uid), cambiosAlAtender()))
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
