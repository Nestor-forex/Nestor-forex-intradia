import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'

// Leer el resumen del agente de IA que decide solo (2026-12-07). Ver
// `agenteIA.js`.
//
// ⚠️ Lo publica el robot en `publico/agenteIA` (lo lee cualquiera con sesión).
// Se lee UNA vez al abrir el Historial, no en vivo: cambia como mucho cada 15
// minutos, y escuchar en vivo cobraría una lectura por cada cambio.
//
// Es GEMELO.

/** { estado: 'cargando'|'listo'|'vacio'|'fallo', datos } */
export function useResumenAgente(activo = true) {
  const [r, setR] = useState({ estado: 'cargando', datos: null })
  useEffect(() => {
    if (!activo) return
    let vivo = true
    getDoc(doc(db, 'publico', 'agenteIA'))
      .then((s) => vivo && setR(s.exists() ? { estado: 'listo', datos: s.data() } : { estado: 'vacio', datos: null }))
      .catch(() => vivo && setR({ estado: 'fallo', datos: null }))
    return () => {
      vivo = false
    }
  }, [activo])
  return r
}
