import { useEffect, useState } from 'react'
import { collection, deleteField, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import { ADMIN_EMAIL, db } from './firebase'
import { DIAS_EXTRA_FUNDADOR, DIAS_PRUEBA, PLANES_ELEGIBLES, PREFIJOS_NUMERO, formatoNumero } from './planes'
import { esFechaISO, extender, hoyUTC } from './vencimientos'

// Lista en vivo de solicitudes/miembros, solo utilizable por el admin
// (las reglas de Firestore igual lo exigen del lado del servidor).
export function useMembers(activo) {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!activo) return
    setCargando(true)
    const q = query(collection(db, 'users'), orderBy('creado', 'desc'))
    return onSnapshot(
      q,
      (snap) => {
        setUsuarios(snap.docs.map((d) => ({ uid: d.id, ...d.data() })))
        setCargando(false)
      },
      () => setCargando(false)
    )
  }, [activo])

  const aprobar = (uid) => updateDoc(doc(db, 'users', uid), { estado: 'aprobado' })

  // ⚠️ RETIRAR CAMBIA EL ESTADO; NO BORRA LA FICHA. Y no es un detalle:
  //
  // Antes hacía `deleteDoc(users/{uid})`. Firestore **no borra las
  // subcolecciones** al borrar un documento, así que el diario de esa persona
  // (`users/{uid}/trades/*`) seguía existiendo — pero la regla de seguridad
  // exige que la ficha exista y diga «aprobado» para poder leerlo. O sea que
  // el diario no se borraba: **se quedaba encerrado para siempre**, y
  // readmitir a la persona tampoco se lo devolvía.
  //
  // Nadie decidió eso; salió así. Cambiando el estado, la persona ve
  // exactamente lo mismo que antes —la app ya trataba cualquier estado que no
  // fuera 'aprobado' ni 'pendiente' como retirado, y la manda a la pantalla de
  // entrada con su aviso— pero su diario sigue ahí y readmitirla se lo
  // devuelve entero.
  //
  // Las reglas de Firestore NO hubo que tocarlas: el admin ya podía escribir
  // cualquier `estado`. Hay una comprobación en `scripts/prueba-diario.mjs`
  // que falla si alguien devuelve el `deleteDoc`.
  const retirar = (uid) => updateDoc(doc(db, 'users', uid), { estado: 'retirado' })

  // La fecha hasta la que esa persona tiene acceso, en texto 'AAAA-MM-DD'.
  //
  // De aquí come el robot que cierra puertas cada noche
  // (`scripts/cerrar-vencidos.mjs`). Quitar la fecha —pasando vacío— deja la
  // cuenta SIN vencimiento, o sea abierta indefinidamente: es lo que tienen
  // hoy todos los miembros y lo que hay que dejarle a quien no se cobra.
  //
  // ⚠️ Vale para LAS DOS APPS a la vez: comparten la colección `users`.
  const fijarVence = (uid, fecha) => {
    const limpio = String(fecha ?? '').trim()
    if (!limpio) return updateDoc(doc(db, 'users', uid), { venceEl: deleteField() })
    // Se rechaza aquí y no solo en el robot: una fecha mal escrita que llegue
    // a Firestore deja esa ficha marcada como «ilegible» y sin cerrar hasta
    // que alguien la arregle a mano. Mejor no dejarla entrar.
    if (!esFechaISO(limpio)) throw new Error(`Fecha inválida: ${limpio}`)
    return updateDoc(doc(db, 'users', uid), { venceEl: limpio })
  }

  // EL PLAN (2026-12-15): qué app abre y cuántas preguntas al Asistente da.
  // Solo los tres de pago se eligen aquí; la prueba tiene su propio botón.
  //
  // ⚠️ Y AQUÍ SE DA EL NÚMERO DE SUSCRIPTOR (NF0001, NS0001, NI0001), la
  // primera vez que esa persona recibe un plan de pago. Va en una TRANSACCIÓN
  // con el contador (`contadores/suscriptores`): dos clics seguidos no pueden
  // dar el mismo número a dos personas. Quien ya tiene número lo conserva
  // aunque cambie de plan (decisión de Néstor), y el administrador no recibe.
  const fijarPlan = (uid, plan) => {
    if (!PLANES_ELEGIBLES.includes(plan)) throw new Error(`Plan desconocido: ${plan}`)
    return runTransaction(db, async (tx) => {
      const uref = doc(db, 'users', uid)
      const ficha = (await tx.get(uref)).data() ?? {}
      const datos = { plan }
      const esElAdmin = Boolean(ADMIN_EMAIL) && String(ficha.email || '').trim().toLowerCase() === ADMIN_EMAIL
      if (!ficha.numero && !esElAdmin) {
        const cref = doc(db, 'contadores', 'suscriptores')
        const pref = PREFIJOS_NUMERO[plan]
        const n = ((await tx.get(cref)).data()?.[pref] ?? 0) + 1
        tx.set(cref, { [pref]: n }, { merge: true })
        datos.numero = formatoNumero(pref, n)
      }
      tx.update(uref, datos)
    })
  }

  // LA PRUEBA GRATIS: las dos apps durante 7 días, y se aprueba de una vez.
  //
  // ⚠️ SIEMPRE CON FECHA DE FIN, contada desde HOY: una prueba sin fecha no se
  // acabaría nunca. La cierra el mismo robot que cierra a quien no renueva.
  const darPrueba = (uid) =>
    updateDoc(doc(db, 'users', uid), {
      plan: 'prueba',
      estado: 'aprobado',
      venceEl: extender(null, hoyUTC(), DIAS_PRUEBA),
    })

  // Los fundadores pagan menos para siempre. La marca solo la pone Néstor; el
  // tope de 100 lo cuida la pantalla (`quedanPuestosFundador`).
  //
  // ⚠️ Y SE LES SUMA UNA SEMANA DE USO (2026-12-15), UNA SOLA VEZ: queda
  // `semanaExtra: true` en la ficha y quitar y volver a poner la marca no da
  // otra. Se suma desde la fecha que ya tenía si no ha vencido, igual que «+30
  // días», así que da igual marcarlo antes o después de su primer pago.
  const fijarFundador = (uid, si) => {
    if (!si) return updateDoc(doc(db, 'users', uid), { fundador: deleteField() })
    return runTransaction(db, async (tx) => {
      const uref = doc(db, 'users', uid)
      const ficha = (await tx.get(uref)).data() ?? {}
      const datos = { fundador: true }
      if (ficha.semanaExtra !== true) {
        datos.semanaExtra = true
        datos.venceEl = extender(ficha.venceEl, hoyUTC(), DIAS_EXTRA_FUNDADOR)
      }
      tx.update(uref, datos)
    })
  }

  // ⚠️ LAS CUENTAS ABANDONADAS (2026-12-29). El administrador avisa por correo
  // a mano y lo anota aquí. El robot (`borrar-abandonadas.mjs`) solo borra lo
  // que se avisó hace 30 días o más (`src/lib/abandono.js`). La hora la pone el
  // servidor; deshacerlo quita la marca y el robot vuelve a no poder borrar.
  const marcarAvisoBorrado = (uid, si = true) =>
    updateDoc(doc(db, 'users', uid), { avisoBorrado: si ? serverTimestamp() : deleteField() })

  return { usuarios, cargando, aprobar, retirar, fijarVence, fijarPlan, darPrueba, fijarFundador, marcarAvisoBorrado }
}
