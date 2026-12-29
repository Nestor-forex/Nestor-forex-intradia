import { useEffect, useRef } from 'react'
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { tocaApuntarVisita } from './abandono'
import { hoyUTC } from './vencimientos'

/**
 * Apunta en `users/{uid}.ultimaVisita` el día en que la persona abre la app,
 * una vez al día como mucho. Sirve para saber qué cuentas llevan 24 meses sin
 * uso (`src/lib/abandono.js`).
 *
 * ⚠️ Vale para CUALQUIER estado (pendiente, sin plan, aprobado): entrar es
 * entrar, aunque no se tenga acceso a las apps.
 *
 * ⚠️ UNA VEZ POR SESIÓN Y DÍA (`hecho`). Mientras el servidor no confirma,
 * Firestore enseña el `serverTimestamp()` pendiente como `null`; sin esta
 * guarda, cada foto nueva de la ficha volvería a escribir, en bucle, hasta que
 * el servidor contestara (o para siempre, sin conexión).
 *
 * ⚠️ NO abre su propia escucha: lee la `ficha` que `useAuthUser` ya mantiene
 * viva. Un fallo al escribir (por ejemplo, mientras las reglas nuevas no estén
 * publicadas) no se enseña: lo único que se pierde es la marca de un día.
 */
export function useUltimaVisita(uid, ficha) {
  const ultima = ficha?.ultimaVisita
  const hecho = useRef('')
  useEffect(() => {
    if (!db || !uid || !ficha) return
    const hoy = hoyUTC()
    if (hecho.current === `${uid}|${hoy}`) return
    if (!tocaApuntarVisita(ficha, hoy)) return
    hecho.current = `${uid}|${hoy}`
    updateDoc(doc(db, 'users', uid), { ultimaVisita: serverTimestamp() }).catch(() => {})
    // `ficha` entra solo para no escribir antes de que llegue la ficha.
  }, [uid, ultima, ficha])
}
