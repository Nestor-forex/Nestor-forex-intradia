// Comprobaciones de la comunidad (2026-12-12): el muro y las opiniones.
// Sin internet. GEMELO: idéntico en las dos apps.
//
//   node scripts/prueba-comunidad.mjs

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  CAMPOS_PUBLICOS,
  MAX_CORREO,
  MAX_FIRMA,
  MAX_MOTIVO,
  MAX_TEXTO_MURO,
  MAX_TEXTO_OPINION,
  TIPOS_OPINION,
  camposPublicos,
  bonosPorOpinion,
  cuentaParaBono,
  resumenCalificaciones,
  DIAS_BONO_OPINION,
  fichaOpinion,
  revisarOpinion,
  revisarPublicacion,
} from '../src/lib/comunidad.js'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (r) => readFileSync(join(APP_DIR, r), 'utf8')

let mal = 0
function comprobar(nombre, ok, extra = '') {
  console.log(`${ok ? '✓' : '✗'} ${nombre}${!ok && extra ? ` — ${extra}` : ''}`)
  if (!ok) mal++
}

console.log('\n1. El filtro del muro frena lo que parece una operación para copiar')
for (const t of [
  'Compra EUR/USD en 1.0850 con stop en 1.0800',
  'sell gbpusd tp 1.2700',
  'Yo vendería el USD/JPY, entrada 158,20',
  'buy EURCAD SL 1.5650',
  'Voy largo en oro con objetivo en 4150',
]) {
  const r = revisarPublicacion(t)
  comprobar(`frena: «${t}»`, r.ok === false && r.motivo === 'senal', JSON.stringify(r))
}

console.log('\n2. …y deja pasar el análisis sin niveles')
for (const t of [
  'Hoy el dólar está muy fuerte en el ranking. ¿Alguien mira el calendario de la Fed?',
  'Aprendí a calcular el lote con el Stop-loss: me cambió la forma de operar.',
  '¿Qué miran ustedes antes de comprar un par?',
  'El RSI del EUR/USD está en 72,5. ¿Lo leen como extendido?',
]) {
  const r = revisarPublicacion(t)
  comprobar(`deja pasar: «${t}»`, r.ok === true, JSON.stringify(r))
}

console.log('\n3. Enlaces, vacío y largo')
comprobar('frena un enlace', revisarPublicacion('miren esto https://ejemplo.com').motivo === 'enlace')
comprobar('frena un grupo de Telegram', revisarPublicacion('únanse en t.me/grupo').motivo === 'enlace')
comprobar('frena un dominio suelto', revisarPublicacion('entren a misenales.com').motivo === 'enlace')
comprobar('frena lo vacío', revisarPublicacion('   ').motivo === 'vacio')
comprobar('frena lo que no es texto', revisarPublicacion(null).motivo === 'vacio')
const largo = revisarPublicacion('a'.repeat(MAX_TEXTO_MURO + 1))
comprobar('frena lo largo y dice el máximo', largo.motivo === 'largo' && largo.max === MAX_TEXTO_MURO)
comprobar('el máximo justo pasa', revisarPublicacion('a'.repeat(MAX_TEXTO_MURO)).ok === true)

console.log('\n4. Las opiniones')
const base = { tipo: 'resena', firma: 'Ana R.', correo: '', texto: 'Muy clara la app', estrellas: 5 }
comprobar('una reseña completa pasa', revisarOpinion(base).ok === true)
comprobar('sin firma no pasa', revisarOpinion({ ...base, firma: '  ' }).motivo === 'firma')
comprobar('una firma demasiado larga no pasa', revisarOpinion({ ...base, firma: 'x'.repeat(MAX_FIRMA + 1) }).motivo === 'firma')
comprobar('un tipo inventado no pasa', revisarOpinion({ ...base, tipo: 'queja' }).motivo === 'tipo')
comprobar('un correo mal escrito no pasa', revisarOpinion({ ...base, correo: 'ana@' }).motivo === 'correo')
comprobar('un correo bien escrito pasa', revisarOpinion({ ...base, correo: 'ana@correo.co' }).ok === true)
comprobar('6 estrellas no pasan', revisarOpinion({ ...base, estrellas: 6 }).motivo === 'estrellas')
comprobar('sin estrellas pasa (son opcionales)', revisarOpinion({ ...base, estrellas: null }).ok === true)
comprobar('un texto vacío no pasa', revisarOpinion({ ...base, texto: '' }).motivo === 'vacio')
comprobar('un texto largo no pasa', revisarOpinion({ ...base, texto: 'a'.repeat(MAX_TEXTO_OPINION + 1) }).motivo === 'largo')

const f1 = fichaOpinion({ uid: 'u1', app: 'swing', tipo: 'sugerencia', firma: ' Ana ', correo: '', texto: ' hola ', estrellas: 4, autoriza: 'si' })
comprobar('sin correo, la ficha no lo trae (null no es un correo)', !('correo' in f1))
comprobar('la calificación va en cualquier tipo de opinión (2026-12-24)', f1.estrellas === 4)
comprobar('una calificación fuera de 1-5 no se guarda', !('estrellas' in fichaOpinion({ uid: 'u1', app: 'swing', tipo: 'sugerencia', firma: 'Ana', texto: 'x', estrellas: 9 })))
comprobar('autoriza solo es verdad si es true', f1.autoriza === false)
comprobar('la firma y el texto van recortados', f1.firma === 'Ana' && f1.texto === 'hola')

console.log('\n5. ⚠️ A la página web NUNCA va el correo ni el uid')
const op = { id: 'x', uid: 'u1', correo: 'ana@correo.co', firma: 'Ana', tipo: 'resena', texto: 'Bien', estrellas: 5, app: 'swing', autoriza: true }
const pub = camposPublicos(op)
comprobar('camposPublicos no lleva correo', !('correo' in pub))
comprobar('camposPublicos no lleva uid', !('uid' in pub))
comprobar('CAMPOS_PUBLICOS no nombra correo ni uid', !CAMPOS_PUBLICOS.includes('correo') && !CAMPOS_PUBLICOS.includes('uid'))
comprobar('sí lleva la firma y el texto', pub.firma === 'Ana' && pub.texto === 'Bien')

console.log('\n6. Las reglas de Firestore y la app dicen los mismos límites')
const reglas = readFileSync(join(APP_DIR, '..', 'firestore.rules'), 'utf8')
const bloque = (m) => {
  const i = reglas.indexOf(`match /${m}/`)
  return i < 0 ? '' : reglas.slice(i, reglas.indexOf('\n    }\n', i))
}
const muro = bloque('muro')
const opiniones = bloque('opiniones')
const publicas = bloque('opinionesPublicas')
comprobar('existe la regla del muro', muro.length > 0)
comprobar('el muro nace pendiente', /estado == 'pendiente'/.test(muro))
comprobar('solo el administrador modera el muro', /allow update: if esAdmin\(\)/.test(muro))
comprobar(`el texto del muro: ${MAX_TEXTO_MURO}`, muro.includes(`texto.size() <= ${MAX_TEXTO_MURO}`))
comprobar(`la firma del muro: ${MAX_FIRMA}`, muro.includes(`autor.size() <= ${MAX_FIRMA}`))
comprobar(`el motivo: ${MAX_MOTIVO}`, muro.includes(`motivo.size() <= ${MAX_MOTIVO}`))
comprobar('el muro solo deja leer las aprobadas a los demás', /resource\.data\.estado == 'aprobado' && estaAprobado/.test(muro))
comprobar(`el texto de una opinión: ${MAX_TEXTO_OPINION}`, opiniones.includes(`texto.size() <= ${MAX_TEXTO_OPINION}`))
comprobar(`la firma de una opinión: ${MAX_FIRMA}`, opiniones.includes(`firma.size() <= ${MAX_FIRMA}`))
comprobar(`el correo: ${MAX_CORREO}`, opiniones.includes(`correo.size() <= ${MAX_CORREO}`))
for (const tipo of TIPOS_OPINION) comprobar(`la regla acepta el tipo ${tipo}`, opiniones.includes(`'${tipo}'`))
comprobar('las opiniones solo las leen el administrador y su autor', /allow get, list: if esAdmin\(\) \|\| \(request\.auth != null && resource\.data\.uid == request\.auth\.uid\)/.test(opiniones))
comprobar('lo público lo lee cualquiera', /allow read: if true/.test(publicas))
comprobar('⚠️ lo público NO acepta el correo', !/correo/.test(publicas.split('hasOnly(')[1]?.split(')')[0] || 'correo'))
const permitidos = (publicas.match(/hasOnly\(\[([^\]]+)\]\)/) || [])[1] || ''
comprobar('lo público acepta solo CAMPOS_PUBLICOS y la fecha', CAMPOS_PUBLICOS.every((k) => permitidos.includes(`'${k}'`)) && !permitidos.includes('uid'))
comprobar('⚠️ lo público exige que la persona haya autorizado', /data\.autoriza == true/.test(publicas))
comprobar('⚠️ lo público exige la misma firma y el mismo texto', /firma == get\(/.test(publicas) && /texto == get\(/.test(publicas))

console.log('\n7. La pantalla usa el filtro, enseña el aviso primero y está enchufada')
const pantalla = leer('src/components/Comunidad.jsx')
const hook = leer('src/lib/useComunidad.js')
comprobar('el hook revisa antes de publicar', /revisarPublicacion\(texto\)/.test(hook))
comprobar('el hook revisa antes de enviar una opinión', /revisarOpinion\(datos\)/.test(hook))
comprobar('el hook publica en la web con camposPublicos', /camposPublicos\(op\)/.test(hook))
comprobar('el muro se crea pendiente desde el teléfono', /estado: 'pendiente'/.test(hook))
const iAviso = pantalla.indexOf("t('comunidad.aviso')")
const iMuro = pantalla.indexOf('<Muro ')
comprobar('el aviso va ANTES del muro', iAviso > 0 && iMuro > iAviso)
comprobar('el correo solo se pinta en la parte del administrador', (() => {
  const i = pantalla.indexOf('op.correo &&')
  const j = pantalla.lastIndexOf('{esAdmin && (', i)
  return i > 0 && j > 0 && pantalla.indexOf('</div>\n      )}', j) > i
})())
const app = leer('src/App.jsx')
comprobar('App.jsx abre la Comunidad', /tab === 'comunidad' && <Comunidad /.test(app))
comprobar('el Barrido lleva el enlace', /<EnlaceComunidad /.test(app))
comprobar('la web del curso enseña las opiniones publicadas', /<OpinionesPublicas \/>/.test(leer('src/web/CursoWeb.jsx')))

console.log('\n8. Cada texto que usan las pantallas existe en es.js')
const es = (await import('../src/lib/i18n/textos/es.js')).default
const usados = new Set()
for (const f of ['src/components/Comunidad.jsx', 'src/components/EnlaceComunidad.jsx', 'src/components/OpinionesPublicas.jsx']) {
  for (const m of leer(f).matchAll(/t\('(comunidad\.[a-zA-Z.]+)'/g)) usados.add(m[1])
  for (const m of leer(f).matchAll(/t\(`comunidad\.([a-zA-Z]+)\.\$\{/g)) usados.add(`comunidad.${m[1]}`)
}
comprobar('se encontraron textos usados', usados.size >= 20, String(usados.size))
for (const k of usados) {
  const v = k.split('.').reduce((o, p) => o?.[p], es)
  if (v == null) comprobar(`existe ${k}`, false)
}
for (const tipo of TIPOS_OPINION) comprobar(`existe comunidad.tipo.${tipo}`, typeof es.comunidad?.tipo?.[tipo] === 'string')
for (const e of ['pendiente', 'aprobado', 'rechazado']) comprobar(`existe comunidad.estado.${e}`, typeof es.comunidad?.estado?.[e] === 'string')
for (const m of ['vacio', 'largo', 'senal', 'enlace', 'firma', 'tipo', 'correo', 'estrellas']) comprobar(`existe comunidad.motivo.${m}`, es.comunidad?.motivo?.[m] != null)

// ── Los días de regalo por opinar (2026-12-24) ──────────────────────────────
console.log('\n— Los días de regalo por opinar —')
const HOY = '2026-12-24'
const prueba = (id, extra = {}) => ({ id, estado: 'aprobado', plan: 'prueba', venceEl: '2026-12-28', ...extra })
const opi = (uid, estrellas, texto = 'opinión') => ({ uid, estrellas, texto })
comprobar('el regalo son 2 días', DIAS_BONO_OPINION === 2)
comprobar('una opinión MALA cuenta igual que una buena', cuentaParaBono(opi('a', 1)) && cuentaParaBono(opi('a', 5)))
comprobar('sin calificación no cuenta', !cuentaParaBono(opi('a', undefined)) && !cuentaParaBono(opi('a', 0)))
comprobar('sin texto no cuenta', !cuentaParaBono(opi('a', 4, '   ')))
const b1 = bonosPorOpinion([prueba('a')], [opi('a', 2)], HOY)
comprobar('se suma DESDE la fecha que ya tenía', b1.length === 1 && b1[0].venceEl === '2026-12-30', JSON.stringify(b1.map((x) => x.venceEl)))
comprobar('una sola vez: con la marca ya no se da', bonosPorOpinion([prueba('a', { bonoOpinion: '2026-12-20' })], [opi('a', 5)], HOY).length === 0)
comprobar('solo a quien está en la prueba', bonosPorOpinion([prueba('a', { plan: 'completa' })], [opi('a', 5)], HOY).length === 0)
comprobar('sin plan (la completa) tampoco', bonosPorOpinion([prueba('a', { plan: undefined })], [opi('a', 5)], HOY).length === 0)
comprobar('a una prueba vencida no se le da (no reabre)', bonosPorOpinion([prueba('a', { venceEl: '2026-12-23' })], [opi('a', 5)], HOY).length === 0)
comprobar('a un retirado no se le da', bonosPorOpinion([prueba('a', { estado: 'retirado' })], [opi('a', 5)], HOY).length === 0)
comprobar('la opinión de OTRA persona no le da el regalo', bonosPorOpinion([prueba('a')], [opi('b', 5)], HOY).length === 0)
comprobar('dos opiniones con calificación: un solo regalo', bonosPorOpinion([prueba('a')], [opi('a', 5), opi('a', 3)], HOY).length === 1)

console.log('\n— El promedio de estrellas de la web —')
const rc = resumenCalificaciones([{ estrellas: 5 }, { estrellas: 4 }, { estrellas: 1 }, { estrellas: 9 }, { texto: 'sin calificación' }])
comprobar('cuenta solo las calificaciones válidas', rc.n === 3 && rc.por[5] === 1 && rc.por[4] === 1 && rc.por[1] === 1, JSON.stringify(rc))
comprobar('la media es 3,3 (no se redondea a favor)', rc.media === 3.3)
comprobar('sin calificaciones la media es null, nunca 0', resumenCalificaciones([]).media === null)
comprobar('el resumen no lleva nombres, correos ni uid', !/firma|correo|uid|email/.test(JSON.stringify(resumenCalificaciones([{ estrellas: 5, firma: 'Ana', correo: 'a@b.co', uid: 'x' }]))))

// La pantalla avisa a quien está en la prueba, y el robot es quien lo da.
const pantallaCom = leer('src/components/Comunidad.jsx')
comprobar('la pantalla lee el número de días del módulo, no a mano', /DIAS_BONO_OPINION/.test(pantallaCom) && !/\b2 días\b/.test(pantallaCom))
comprobar('la calificación ya no depende de que sea una reseña', !/tipo === 'resena' \?/.test(pantallaCom) && !/tipo === 'resena' &&/.test(pantallaCom))

console.log(mal ? `\n✗ ${mal} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(mal ? 1 : 0)
