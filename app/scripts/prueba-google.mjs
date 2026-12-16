// Comprobaciones de «Entrar con Google» y de la confirmación del correo
// (2026-12-16). Sin internet y sin Firebase: el nombre se prueba de verdad, y
// el cableado se lee como texto, como los otros guardianes del repositorio.
//
// node scripts/prueba-google.mjs

import { readFileSync } from 'node:fs'
import { LARGO_NOMBRE, nombreDeGoogle } from '../src/lib/cuentaGoogle.js'

let fallos = 0
const comprobar = (ok, txt) => {
  if (!ok) fallos++
  console.log(`  ${ok ? '✓' : '✗'} ${txt}`)
}
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8')
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

console.log('\n1. El nombre de quien entra con Google nunca sale vacío ni demasiado largo')
{
  comprobar(nombreDeGoogle({ displayName: 'Ana Pérez', email: 'ana@x.com' }) === 'Ana Pérez', 'usa el nombre de Google')
  comprobar(nombreDeGoogle({ displayName: '  Ana   Pérez ', email: 'a@x.com' }) === 'Ana Pérez', 'quita los espacios de más')
  comprobar(nombreDeGoogle({ displayName: '', email: 'ana.perez@x.com' }) === 'ana.perez', 'sin nombre, usa el correo antes de la arroba')
  comprobar(nombreDeGoogle({ displayName: null, email: null }) === 'Sin nombre', 'sin nada, «Sin nombre» (nunca vacío: las reglas lo rechazarían)')
  comprobar(nombreDeGoogle(null) === 'Sin nombre', 'no revienta sin usuario')
  const largo = nombreDeGoogle({ displayName: 'x'.repeat(200) })
  comprobar(largo.length === LARGO_NOMBRE, `lo corta a ${LARGO_NOMBRE} letras, que es lo que aceptan las reglas`)
  const emojis = nombreDeGoogle({ displayName: '😀'.repeat(100) })
  comprobar(Array.from(emojis).length === LARGO_NOMBRE && !emojis.includes('\uFFFD'), 'corta por letras, no parte un emoji a la mitad')
  const reglas = leer('../firestore.rules')
  comprobar(new RegExp(`nombre\\.size\\(\\) <= ${LARGO_NOMBRE}`).test(reglas), `las reglas aceptan hasta ${LARGO_NOMBRE} letras, el mismo tope`)
}

console.log('\n2. El cableado de Google en la sesión')
{
  const a = sinComentarios(leer('src/lib/useAuthUser.js'))
  comprobar(/signInWithPopup\(/.test(a) && !/signInWithRedirect\(/.test(a),
    'usa la ventana emergente y no la redirección (la redirección falla entre github.io y firebaseapp.com)')
  // Si la ficha ya existe —también si está retirada— no se toca: volver a
  // crearla la dejaría pendiente otra vez, o la rechazarían las reglas.
  comprobar(/getDoc\(ref\)[\s\S]{0,80}if \(!snap\.exists\(\)\) await crearFicha/.test(a),
    'solo crea la ficha si todavía no existe')
  comprobar(/!perfilCargado \|\| preparando/.test(a),
    'mientras se crea la ficha dice «cargando» (sin ficha, App.jsx cerraría la sesión por «retirado»)')
  comprobar(/setPreparando\(true\)[\s\S]*?signInWithPopup/.test(a) && /finally \{\s*setPreparando\(false\)/.test(a),
    'se enciende ANTES de abrir Google y se apaga pase lo que pase')
  comprobar(/sendEmailVerification\(cred\.user\)/.test(a), 'al inscribirse con correo y clave se manda el enlace de confirmación')
  comprobar(/getIdToken\(true\)/.test(a), 'al comprobar, pide un token nuevo (el viejo no dice que el correo esté confirmado)')
  comprobar(/if \(user\.emailVerified\) ficha\.correoConfirmado = true/.test(a),
    '«correoConfirmado» solo se escribe si Firebase dice que está confirmado')

  const auth = leer('src/components/Auth.jsx')
  comprobar(/onGoogle/.test(auth) && /t\('auth\.conGoogle'\)/.test(auth), 'la pantalla de entrada tiene el botón de Google')
  comprobar(auth.indexOf("t('auth.conGoogle')") < auth.indexOf("t('auth.ingresar')"), 'y va antes que correo y clave')
  comprobar(!/https?:\/\//.test(sinComentarios(auth).replace(/xmlns="[^"]*"/g, '')), 'el logo se dibuja aquí: no se carga nada de fuera')

  const app = leer('src/App.jsx')
  comprobar(/onGoogle=\{googleYSeguir\}/.test(app), 'App.jsx le pasa el botón a la pantalla de entrada')
  comprobar(/onComprobar=\{comprobarConfirmacion\}/.test(app) && /onReenviar=\{reenviarConfirmacion\}/.test(app),
    'y la pantalla de espera puede comprobar y reenviar la confirmación')

  const miembros = leer('src/components/MiembrosTab.jsx')
  comprobar(/miembros\.correoSi/.test(miembros) && /miembros\.correoNo/.test(miembros), 'Miembros dice si cada correo está confirmado')
}

console.log('\n3. Cada error de Google tiene su frase, en los 13 idiomas')
{
  const errores = leer('src/lib/authErrors.js')
  const codigos = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/popup-blocked',
    'auth/account-exists-with-different-credential', 'auth/operation-not-allowed', 'auth/unauthorized-domain']
  for (const c of codigos) comprobar(errores.includes(`'${c}'`), `«${c}» se reconoce`)
  const idiomas = ['es', 'en', 'de', 'fr', 'pt', 'it', 'ru', 'tr', 'zh', 'ja', 'ko', 'hi', 'ar']
  const claves = [...codigos, 'conGoogle', 'conCorreo', 'notaGoogle', 'confirmaTitulo', 'confirmaTexto',
    'yaConfirme', 'reenviar', 'reenviado', 'sinConfirmar', 'confirmado', 'correoSi', 'correoNo']
  const faltan = []
  for (const l of idiomas) {
    const s = leer(`src/lib/i18n/textos/${l}.js`)
    for (const k of claves) if (!s.includes(`"${k}":`) && !s.includes(`'${k}':`) && !new RegExp(`^\\s+${k}:`, 'm').test(s)) faltan.push(`${l}:${k}`)
  }
  comprobar(faltan.length === 0, `todas las frases existen en los 13 idiomas${faltan.length ? ` (faltan ${faltan.join(', ')})` : ''}`)
}

console.log('')
console.log(fallos ? `${fallos} comprobación(es) FALLARON` : 'Entrar con Google está bien cableado.')
process.exit(fallos ? 1 : 0)
