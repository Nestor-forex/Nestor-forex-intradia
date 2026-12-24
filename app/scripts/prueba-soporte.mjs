// Comprueba el soporte (2026-12-15). GEMELO. Sin internet:
// `node scripts/prueba-soporte.mjs`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  CORREO_SOPORTE,
  HORAS_RESPUESTA,
  MAX_RESUMEN,
  MAX_TEXTO,
  cambiosAlResponder,
  contarPendientes,
  fichaDeUsuario,
  msDe,
  ordenarBandeja,
  ordenarMensajes,
  quienEs,
  resumenDe,
  revisarMensaje,
} from '../src/lib/soporte.js'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (r) => readFileSync(join(raiz, r), 'utf8')
let fallos = 0
const ok = (c, m) => {
  console.log(`${c ? '✓' : '✗'} ${m}`)
  if (!c) fallos++
}

console.log('— 1. Lo que se escribe —')
ok(revisarMensaje('   ').ok === false && revisarMensaje('   ').motivo === 'vacio', 'un mensaje vacío no se manda')
ok(revisarMensaje('  hola  ').texto === 'hola', 'se quitan los espacios de los bordes')
ok(revisarMensaje('x'.repeat(MAX_TEXTO)).ok, `${MAX_TEXTO} letras se pueden mandar`)
ok(revisarMensaje('x'.repeat(MAX_TEXTO + 1)).motivo === 'largo', 'una más no')
ok(resumenDe('a\n\n b') === 'a b', 'el resumen va en una sola línea')
ok(resumenDe('x'.repeat(500)).length === MAX_RESUMEN && resumenDe('x'.repeat(500)).endsWith('…'), 'y se corta con puntos suspensivos')

console.log('— 2. Lo que cambia en la ficha —')
const f = fichaDeUsuario({ uid: 'u', email: 'a@b.c', app: 'swing', texto: 'hola', ahora: 'T' })
ok(f.pendiente === true && f.avisoAdmin === true && f.ultimoDe === 'usuario', 'cuando escribe la persona: queda pendiente y avisa al administrador')
ok(!('avisoUsuario' in f), 'y no toca el aviso de la persona (las reglas no la dejan)')
const r = cambiosAlResponder({ texto: 'listo', ahora: 'T' })
ok(r.pendiente === false && r.avisoUsuario === true && r.avisoAdmin === false && r.ultimoDe === 'admin', 'cuando contesta el administrador: deja de estar pendiente y avisa a la persona')

console.log('— 3. La bandeja —')
const bandeja = ordenarBandeja([
  { uid: 'a', pendiente: false, ultimoEl: 300 },
  { uid: 'b', pendiente: true, ultimoEl: 100 },
  { uid: 'c', pendiente: true, ultimoEl: 200 },
])
ok(bandeja.map((x) => x.uid).join('') === 'cba', 'las que esperan respuesta arriba, y la más reciente primero')
ok(contarPendientes(bandeja) === 2, 'cuenta las que esperan respuesta')
ok(ordenarMensajes([{ id: 2, creado: null }, { id: 1, creado: 5 }]).map((m) => m.id).join('') === '12', 'un mensaje recién mandado (sin hora todavía) va al final')
ok(msDe({ seconds: 2 }) === 2000 && msDe(null) === 0, 'las horas de Firestore se leen')
const q = quienEs({ uid: 'u', email: 'a@b.c' }, [{ uid: 'u', numero: 'NF0007', nombre: 'Ana' }])
ok(q.numero === 'NF0007' && q.email === 'a@b.c' && q.nombre === 'Ana', 'en la bandeja sale su número de suscriptor y su correo')
ok(quienEs({ uid: 'x', email: 'z@z.z' }, []).numero === null, 'sin número, solo el correo')

console.log('— 4. Lo que se promete —')
ok(HORAS_RESPUESTA === 24, 'se promete contestar en menos de 24 horas')
ok(typeof CORREO_SOPORTE === 'string', 'el correo de soporte es un texto')
ok(CORREO_SOPORTE === '' || /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(CORREO_SOPORTE), 'el correo de soporte, si lo hay, tiene forma de correo')
// El de soporte es un alias público: nunca el correo personal del administrador.
ok(!/gmail\.com$/i.test(CORREO_SOPORTE), 'el correo de soporte no es una cuenta personal de Gmail')
const sop = leer('src/components/Soporte.jsx')
ok(/HORAS_RESPUESTA/.test(sop) && /CORREO_SOPORTE &&/.test(sop), 'la pantalla LEE el tiempo y el correo, y no nombra un correo vacío')

console.log('— 5. Cableado —')
const hook = leer('src/lib/useSoporte.js')
ok(/writeBatch/.test(hook) && /lote\.commit\(\)/.test(hook), 'el mensaje y la ficha se escriben juntos (los dos o ninguno)')
ok(/marcarVisto/.test(sop) && /avisoUsuario === true/.test(sop), 'si la persona ya lo leyó, se apaga su aviso al celular')
const app = leer('src/App.jsx')
ok(/<EnlaceSoporte/.test(app) && /tab === 'soporte'/.test(app), 'el Barrido lleva el camino al soporte y la pestaña existe')
ok(/TABS_DESDE_URL = \[[^\]]*'soporte'/.test(app), 'el aviso al celular abre la app en el soporte')
for (const p of ['src/components/Pendiente.jsx', 'src/components/SinPlan.jsx']) {
  ok(/<AyudaSoporte uid=\{uid\} email=\{email\}/.test(leer(p)), `${p.split('/').pop()}: quien espera o no tiene plan también puede escribir`)
}
ok(/uid=\{authUser\.uid\} email=\{authUser\.email\}/.test(app), 'App.jsx les pasa la sesión')
ok(/useBandejaSoporte/.test(leer('src/components/MiembrosTab.jsx')), 'Miembros avisa de lo que espera respuesta')

console.log('— 6. Las reglas de Firestore —')
const reglas = leer('../firestore.rules')
ok(/match \/soporte\/\{uid\}/.test(reglas) && /match \/mensajes\/\{msgId\}/.test(reglas), 'la conversación y sus mensajes tienen reglas')
ok(/d\.ultimoEl == request\.time/.test(reglas), 'la hora la pone el servidor')
ok(/request\.resource\.data\.de == 'usuario'/.test(reglas) && /esAdmin\(\) && request\.resource\.data\.de == 'admin'/.test(reglas), 'nadie puede escribir haciéndose pasar por el otro')
const bloqueMensajes = reglas.slice(reglas.indexOf('match /mensajes/{msgId}'), reglas.indexOf('match /pushSubs'))
ok(bloqueMensajes.length > 100 && /allow create/.test(bloqueMensajes) && !/allow update/.test(bloqueMensajes), 'un mensaje no se cambia nunca')
ok(/texto\.size\(\) <= 2000/.test(reglas), `las reglas dejan el mismo largo que la app (${MAX_TEXTO})`)

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
