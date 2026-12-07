import { useCallback, useRef, useState } from 'react'
import { auth } from './firebase'
import { juzgarRespuesta, pedirAlPuente } from './qwen'

// PREGUNTARLE A QWEN DESDE UNA PANTALLA (2026-12-06).
//
// Cada botón tiene su propio estado: preguntar en una noticia no borra lo que
// contestó Qwen en otra. Lo que devuelve:
//   estado: 'quieto' | 'pensando' | 'listo' | 'error'
//   resp:   lo que dijo el puente (para el contador)
//   juicio: lo que se puede enseñar (ver `juzgarRespuesta`)
//   codigo: por qué falló, si falló
//
// `preguntar` devuelve además `{ resp, juicio }` cuando llega la respuesta (o
// `null` si falló o se pulsó otra vez antes): así quien pregunta puede anotar
// la opinión de la IA en ese momento, sin vigilar el estado (2026-12-06).
//
// ⚠️ El token de la sesión se pide en el momento: caduca cada hora y Firebase
// lo renueva solo si se le pide así.
//
// Es GEMELO.
export function useQwen() {
  const [s, setS] = useState({ estado: 'quieto', resp: null, juicio: null, codigo: null })
  // Si se pulsa otra vez antes de que conteste, la respuesta vieja no pisa a la nueva.
  const turno = useRef(0)

  // `opciones.internet`: la persona marcó «Buscar también en internet».
  const preguntar = useCallback(async (tarea, datos, comparar = datos, opciones = {}) => {
    const mio = ++turno.current
    setS({ estado: 'pensando', resp: null, juicio: null, codigo: null })
    let token = null
    try {
      token = auth?.currentUser ? await auth.currentUser.getIdToken() : null
    } catch {
      token = null
    }
    const resp = await pedirAlPuente({ tarea, datos, token, internet: opciones?.internet === true })
    if (mio !== turno.current) return null
    if (!resp.ok) {
      setS({ estado: 'error', resp, juicio: null, codigo: resp.codigo })
      return null
    }
    const juicio = juzgarRespuesta(tarea, resp, comparar)
    setS({ estado: 'listo', resp, juicio, codigo: null })
    return { resp, juicio }
  }, [])

  const cerrar = useCallback(() => {
    turno.current++
    setS({ estado: 'quieto', resp: null, juicio: null, codigo: null })
  }, [])

  return { ...s, preguntar, cerrar }
}
