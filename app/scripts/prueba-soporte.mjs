// Comprueba el soporte (2026-12-15). GEMELO. Sin internet:
// `node scripts/prueba-soporte.mjs`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  CORREO_SOPORTE,
  HORAS_RESPUESTA,
  MAX_RESUMEN,
  PREFIJO_RADICADO,
  abreSolicitudNueva,
  cambiosAlAtender,
  formatoRadicado,
  radicadoDe,
  siguienteRadicado,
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

console.log('— 7. El número de radicado (Ley 2439 de 2024) —')
ok(PREFIJO_RADICADO === 'PQR' && formatoRadicado(12, 2026) === 'PQR-2026-000012', 'el radicado se escribe PQR-año-número de seis cifras')
ok(formatoRadicado(1234567, 2027) === 'PQR-2027-1234567', 'pasado el millón no se corta')
ok([formatoRadicado(0, 2026), formatoRadicado(1.5, 2026), formatoRadicado(3, null), formatoRadicado(undefined, 2026)].every((x) => x === null), 'con datos rotos no se inventa un número')
ok(radicadoDe({ radicadoN: 7, radicadoAnio: 2026 }) === 'PQR-2026-000007' && radicadoDe(null) === null, 'se lee de la ficha')
ok(abreSolicitudNueva(null), 'la primera vez se abre una solicitud')
ok(abreSolicitudNueva({ pendiente: true }), 'una conversación de antes de los radicados recibe su número al escribir')
ok(abreSolicitudNueva({ radicadoN: 3, casoAbierto: false }), 'si la última está atendida, se abre otra')
ok(!abreSolicitudNueva({ radicadoN: 3, casoAbierto: true, pendiente: false }), 'contestar NO cierra: lo que escriba sigue en la misma')
ok(siguienteRadicado(null) === 1 && siguienteRadicado({ n: 41 }) === 42 && siguienteRadicado({ n: 'x' }) === 1, 'el número es el siguiente del contador')
const conNumero = fichaDeUsuario({ uid: 'u', email: 'a@b.c', app: 'swing', texto: 'hola', ahora: 'T', radicado: { n: 5, anio: 2026 } })
ok(conNumero.radicadoN === 5 && conNumero.radicadoAnio === 2026 && conNumero.radicadoEl === 'T' && conNumero.casoAbierto === true, 'al abrirla guarda el número, el año y la hora del servidor')
ok(!('radicadoN' in f) && !('casoAbierto' in f), 'sin solicitud nueva no toca el número')
const at = cambiosAlAtender()
ok(at.casoAbierto === false && at.pendiente === false && at.avisoAdmin === false, '«Marcar como atendida» cierra la solicitud')
ok(!('casoAbierto' in r), 'contestar no la cierra')
ok(quienEs({ uid: 'u', email: 'a@b.c', radicadoN: 9, radicadoAnio: 2026 }, []).radicado === 'PQR-2026-000009', 'la bandeja enseña el radicado')
ok(/runTransaction/.test(hook) && /doc\(db, 'contadores', 'pqr'\)/.test(hook) && /tx\.set\(refContador/.test(hook), 'el número se toma del contador en la MISMA transacción que el mensaje')
ok(/radicado: n/.test(hook), 'el mensaje lleva el número de su solicitud')
ok(/cambiosAlAtender\(\)/.test(hook), '«Marcar como atendida» usa la cuenta compartida')
ok(/<Radicado ficha=\{ficha\}/.test(sop) && /<Radicado ficha=\{conv\}/.test(sop), 'la persona lo ve arriba de su conversación, y el administrador también')
ok(/soporte\.radicadoNota/.test(sop) && /soporte\.antesDeEscribir/.test(sop), 'se explica para qué sirve y que se da al escribir')
ok(/match \/contadores\/pqr/.test(reglas), 'el contador tiene reglas')
ok(/getAfter\(rutaContadorPqr\(\)\)\.data\.n == d\.radicadoN/.test(reglas) && /get\(rutaContadorPqr\(\)\)\.data\.n \+ 1 == d\.radicadoN/.test(reglas), 'las reglas exigen que el número sea exactamente el siguiente')
ok(/d\.radicadoEl == request\.time/.test(reglas) && /d\.radicadoAnio == request\.time\.year\(\)/.test(reglas), 'la fecha y el año los pone el servidor')
ok(/radicadoSigueIgual\(\) \|\| radicadoNuevoValido\(\)/.test(reglas), 'con la solicitud abierta el número no se puede cambiar')
ok(/request\.resource\.data\.n == resource\.data\.n \+ 1/.test(reglas), 'el contador solo sube de uno en uno')
const bloqueAdmin = reglas.slice(reglas.indexOf('|| (esAdmin()', reglas.indexOf('match /soporte/{uid}')), reglas.indexOf('allow delete', reglas.indexOf('match /soporte/{uid}')))
ok(bloqueAdmin.length > 50 && !/radicadoN/.test(bloqueAdmin.replace(/\/\/.*$/gm, '')), 'el administrador no puede tocar el número de radicado')

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
