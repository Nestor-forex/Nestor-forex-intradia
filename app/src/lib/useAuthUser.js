import { useEffect, useState } from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { ADMIN_EMAIL, auth, db, firebaseListo } from './firebase'
import { mensajeError } from './authErrors'
import { useT } from './i18n'
import { APP } from './identidad'
import { tieneAcceso } from './planes'
import { nombreDeGoogle } from './cuentaGoogle'

// Sesión (Firebase Auth) + perfil (Firestore) del usuario actual, en vivo.
// perfilEstado: 'sin-sesion' | 'cargando' | 'pendiente' | 'aprobado' | 'sinPlan' | 'retirado'
//
// 'sinPlan' (2026-12-15): la cuenta está aprobada pero su plan es de la OTRA
// app (o el plan no se reconoce, ver `planDe`). No se cierra la sesión: la
// persona ve una pantalla que se lo explica y puede salir.
export function useAuthUser() {
  const t = useT()
  const [authUser, setAuthUser] = useState(null)
  const [cargandoAuth, setCargandoAuth] = useState(true)
  const [perfil, setPerfil] = useState(null)
  const [perfilCargado, setPerfilCargado] = useState(false)
  // Mientras se crea la ficha de alguien que acaba de entrar (2026-12-16).
  // Firebase avisa de la sesión ANTES de que la ficha exista, y sin ficha la
  // persona sale como 'retirado' y App.jsx le cierra la sesión: con Google
  // eso pasaba siempre la primera vez. Mientras esto está encendido se dice
  // 'cargando'.
  const [preparando, setPreparando] = useState(false)

  useEffect(() => {
    if (!firebaseListo) {
      setCargandoAuth(false)
      return
    }
    return onAuthStateChanged(auth, (u) => {
      setAuthUser(u)
      setCargandoAuth(false)
      setPerfilCargado(false)
      if (!u) setPerfil(null)
    })
  }, [])

  useEffect(() => {
    if (!authUser) return
    const ref = doc(db, 'users', authUser.uid)
    return onSnapshot(
      ref,
      (snap) => {
        setPerfil(snap.exists() ? snap.data() : null)
        setPerfilCargado(true)
      },
      () => {
        setPerfil(null)
        setPerfilCargado(true)
      }
    )
  }, [authUser])

  // Quien confirmó su correo en otro momento (o entra con Google y su ficha
  // es de antes): se apunta solo, una vez. Si falla no pasa nada: es un dato
  // para el administrador, no una puerta.
  useEffect(() => {
    if (!authUser?.emailVerified || !perfil || perfil.correoConfirmado) return
    updateDoc(doc(db, 'users', authUser.uid), { correoConfirmado: true }).catch(() => {})
  }, [authUser, perfil])

  const esAdmin = Boolean(authUser && ADMIN_EMAIL && (authUser.email || '').toLowerCase() === ADMIN_EMAIL)

  let perfilEstado = 'sin-sesion'
  if (authUser) {
    if (esAdmin) perfilEstado = 'aprobado'
    else if (!perfilCargado || preparando) perfilEstado = 'cargando'
    else if (!perfil) perfilEstado = 'retirado'
    else if (perfil.estado === 'aprobado') perfilEstado = tieneAcceso(perfil, APP) ? 'aprobado' : 'sinPlan'
    else if (perfil.estado === 'pendiente') perfilEstado = 'pendiente'
    else perfilEstado = 'retirado'
  }

  const registrar = async (nombre, email, clave) => {
    const correo = (email || '').trim().toLowerCase()
    if (!nombre?.trim() || !correo || !clave) return { ok: false, msg: t('auth.faltanCampos') }
    setPreparando(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, correo, clave)
      await crearFicha(cred.user, nombre.trim())
      // El correo de confirmación (2026-12-16). Con correo y contraseña
      // Firebase no comprueba que el correo sea de quien se inscribe; el
      // enlace sí. Si no se puede mandar, la solicitud sigue adelante: la
      // pantalla de espera deja volver a pedirlo.
      try { await sendEmailVerification(cred.user) } catch { /* se reintenta desde Pendiente */ }
      return { ok: true }
    } catch (e) {
      return { ok: false, msg: mensajeError(e, t) }
    } finally {
      setPreparando(false)
    }
  }

  // La ficha de quien entra por primera vez. Solo los cuatro campos que las
  // reglas aceptan, más `correoConfirmado` cuando el correo ya viene
  // confirmado (Google): las reglas solo lo dejan poner si el token lo dice.
  const crearFicha = async (user, nombre) => {
    const ficha = { nombre, email: user.email, estado: 'pendiente', creado: serverTimestamp() }
    if (user.emailVerified) ficha.correoConfirmado = true
    await setDoc(doc(db, 'users', user.uid), ficha)
    // El propio correo del administrador queda aprobado de una vez: nadie
    // más puede aprobarlo, y las reglas de Firestore sí lo permiten porque
    // ese correo coincide con ADMIN_EMAIL.
    if ((user.email || '').toLowerCase() === ADMIN_EMAIL) {
      await updateDoc(doc(db, 'users', user.uid), { estado: 'aprobado' })
    }
  }

  // Entrar con Google (2026-12-16). El correo llega CONFIRMADO por Google,
  // que es lo que no tiene el registro con contraseña. Si es la primera vez,
  // se crea la solicitud pendiente igual que al inscribirse; si la ficha ya
  // existe (también si está retirada), no se toca.
  //
  // Ventana emergente y no redirección: la app vive en github.io y el inicio
  // de sesión en firebaseapp.com, y los navegadores de hoy bloquean la
  // redirección entre dominios distintos.
  const ingresarConGoogle = async () => {
    setPreparando(true)
    try {
      const proveedor = new GoogleAuthProvider()
      proveedor.setCustomParameters({ prompt: 'select_account' })
      const cred = await signInWithPopup(auth, proveedor)
      const ref = doc(db, 'users', cred.user.uid)
      const snap = await getDoc(ref)
      if (!snap.exists()) await crearFicha(cred.user, nombreDeGoogle(cred.user))
      return { ok: true }
    } catch (e) {
      return { ok: false, msg: mensajeError(e, t), codigo: e?.code }
    } finally {
      setPreparando(false)
    }
  }

  // Volver a mandar el correo de confirmación, y mirar si ya se confirmó.
  const reenviarConfirmacion = async () => {
    try {
      await sendEmailVerification(auth.currentUser)
      return { ok: true }
    } catch (e) {
      return { ok: false, msg: mensajeError(e, t) }
    }
  }

  const comprobarConfirmacion = async () => {
    const u = auth.currentUser
    if (!u) return { ok: false }
    try {
      await u.reload()
      if (!u.emailVerified) return { ok: false, sinConfirmar: true }
      await u.getIdToken(true) // el token nuevo lleva email_verified, que es lo que miran las reglas
      await apuntarConfirmado(u)
      return { ok: true }
    } catch (e) {
      return { ok: false, msg: mensajeError(e, t) }
    }
  }

  // Deja escrito en la ficha que el correo está confirmado, para que el
  // administrador lo vea en Miembros. Solo se escribe `true`, y las reglas
  // solo lo aceptan si el token lo dice.
  const apuntarConfirmado = async (u) => {
    await updateDoc(doc(db, 'users', u.uid), { correoConfirmado: true })
  }

  const ingresar = async (email, clave) => {
    const correo = (email || '').trim().toLowerCase()
    if (!correo || !clave) return { ok: false, msg: t('auth.faltanCredenciales') }
    try {
      await signInWithEmailAndPassword(auth, correo, clave)
      return { ok: true }
    } catch (e) {
      return { ok: false, msg: mensajeError(e, t) }
    }
  }

  const salir = () => signOut(auth)

  return {
    authUser, cargandoAuth, perfil, perfilEstado, esAdmin,
    registrar, ingresar, ingresarConGoogle, reenviarConfirmacion, comprobarConfirmacion, salir,
  }
}
