// Comprobaciones de las votaciones (2026-12-24). Sin internet. GEMELO.
//
//   node scripts/prueba-votaciones.mjs

import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  CLASES_VOTACION, MAX_PRECIO_VOT, MAX_TEXTO_VOT, MAX_TITULO_VOT,
  FORMAS_PAGO, MAX_MINIMO, contarVotos, fichaVotacion, puedeVotar, resultadoVotacion, revisarVotacion,
} from '../src/lib/votaciones.js'
import es from '../src/lib/i18n/textos/es.js'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (r) => readFileSync(join(APP_DIR, r), 'utf8')
let mal = 0
function comprobar(nombre, ok, extra = '') {
  console.log(`${ok ? '✓' : '✗'} ${nombre}${!ok && extra ? ` — ${extra}` : ''}`)
  if (!ok) mal++
}

console.log('— Quién vota —')
comprobar('un suscriptor de la plataforma completa vota', puedeVotar({ estado: 'aprobado', plan: 'completa' }))
comprobar('uno de una sola app vota', puedeVotar({ estado: 'aprobado', plan: 'swing' }) && puedeVotar({ estado: 'aprobado', plan: 'intradia' }))
comprobar('sin plan (los de antes) cuenta como la completa', puedeVotar({ estado: 'aprobado' }))
comprobar('un fundador vota', puedeVotar({ estado: 'aprobado', plan: 'completa', fundador: true }))
comprobar('quien está en la prueba NO vota', !puedeVotar({ estado: 'aprobado', plan: 'prueba' }))
comprobar('un plan desconocido NO vota', !puedeVotar({ estado: 'aprobado', plan: 'raro' }))
comprobar('un pendiente o un retirado NO votan', !puedeVotar({ estado: 'pendiente' }) && !puedeVotar({ estado: 'retirado', plan: 'completa' }))

console.log('\n— Abrir una votación —')
const base = { titulo: 'Más preguntas al Asistente', que: 'Sube de 8 a 20 preguntas al día.', noHace: 'No hace que aciertes más.', clase: 'complemento', precioMes: 2, precioFundador: 0.5, minimo: 20 }
const gen = { titulo: 'Gráficos más rápidos', que: 'Carga las velas antes.', noHace: 'No cambia ninguna señal.', clase: 'general', pago: 'desarrollador' }
comprobar('una votación bien escrita pasa', revisarVotacion(base).ok)
comprobar('sin «qué no hace» no pasa: siempre se dice', revisarVotacion({ ...base, noHace: '  ' }).motivo === 'texto')
comprobar('sin título no pasa', revisarVotacion({ ...base, titulo: '' }).motivo === 'titulo')
comprobar('una clase rara no pasa', revisarVotacion({ ...base, clase: 'otra' }).motivo === 'clase')
comprobar('un precio de 0 no pasa (eso sería una mejora sin costo: no se vota)', revisarVotacion({ ...base, precioMes: 0 }).motivo === 'precio')
comprobar('el precio de fundador nunca más que el normal', revisarVotacion({ ...base, precioFundador: 3 }).motivo === 'precioFundador')
comprobar('el precio de fundador puede ser 0', revisarVotacion({ ...base, precioFundador: 0 }).ok)
comprobar('precios con más de dos decimales no pasan', revisarVotacion({ ...base, precioMes: 1.999 }).motivo === 'precio')
comprobar('nace abierta y con el aviso pendiente', (() => { const f = fichaVotacion(base); return f.abierta === true && f.avisar === true })())
comprobar('un complemento sin mínimo de personas no pasa', revisarVotacion({ ...base, minimo: undefined }).motivo === 'minimo')
comprobar('el mínimo es un entero de 1 o más', revisarVotacion({ ...base, minimo: 0 }).motivo === 'minimo' && revisarVotacion({ ...base, minimo: 2.5 }).motivo === 'minimo' && revisarVotacion({ ...base, minimo: MAX_MINIMO + 1 }).motivo === 'minimo')
comprobar('una mejora general sin forma de pago no pasa', revisarVotacion({ ...gen, pago: undefined }).motivo === 'pago')
comprobar('las tres formas de pago pasan', FORMAS_PAGO.every((f) => revisarVotacion({ ...gen, pago: f, precioMes: f === 'nuevos' ? 1.5 : 0 }).ok))
comprobar('«solo los nuevos» lleva su precio', revisarVotacion({ ...gen, pago: 'nuevos', precioMes: 0 }).motivo === 'precio')
// ⚠️ Lo que pidió Néstor: ninguna mejora general le sube el precio a quien ya está.
comprobar('⚠️ una mejora general NUNCA cobra a los fundadores ni a los de hoy', FORMAS_PAGO.every((f) => { const x = fichaVotacion({ ...gen, pago: f, precioMes: 3, precioFundador: 2 }); return x.precioFundador === 0 && (f === 'nuevos' ? x.precioMes === 3 : x.precioMes === 0) && x.minimo === undefined }))
comprobar('un complemento guarda su mínimo y no lleva forma de pago', (() => { const f = fichaVotacion({ ...base, pago: 'nuevos' }); return f.minimo === 20 && f.pago === undefined })())

console.log('\n— Contar y decidir —')
const c = contarVotos([{ voto: 'si' }, { voto: 'si' }, { voto: 'no' }, { voto: 'quizá' }, null])
comprobar('cuenta los sí y los no, y un voto raro no cuenta', c.si === 2 && c.no === 1 && c.total === 3, JSON.stringify(c))
comprobar('una mejora general con mayoría va primero', resultadoVotacion(gen, { si: 3, no: 2, total: 5 }).prioridad === true)
comprobar('un empate NO basta', resultadoVotacion(gen, { si: 2, no: 2, total: 4 }).prioridad === false)
comprobar('sin votos no va primero', resultadoVotacion(gen, { si: 0, no: 0, total: 0 }).prioridad === false)
comprobar('el resultado de una mejora general no habla de precio', !('aprobada' in resultadoVotacion(gen, { si: 3, no: 0, total: 3 })) && Object.keys(resultadoVotacion(gen, { si: 3, no: 0, total: 3 })).every((k) => ['tipo', 'prioridad'].includes(k)))
comprobar('un complemento lo tienen los interesados', resultadoVotacion(base, { si: 4, no: 9, total: 13 }).interesados === 4)
comprobar('un complemento se hace al llegar al mínimo, y los «no» no lo frenan', resultadoVotacion({ ...base, minimo: 4 }, { si: 4, no: 9, total: 13 }).seHace === true)
comprobar('un complemento por debajo del mínimo no se hace', resultadoVotacion(base, { si: 19, no: 0, total: 19 }).seHace === false)
comprobar('un complemento sin mínimo leíble no se da por hecho', resultadoVotacion({ ...base, minimo: 'x' }, { si: 50, no: 0, total: 50 }).seHace === false)

console.log('\n— Las reglas de Firestore dicen lo mismo —')
let reglas = ''
try { reglas = readFileSync(join(APP_DIR, '..', 'firestore.rules'), 'utf8') } catch {}
comprobar('existen las reglas de las votaciones', /match \/votaciones\/\{vid\}/.test(reglas))
comprobar('las clases de las reglas son las mismas', new RegExp(`clase in \\[${CLASES_VOTACION.map((k) => `'${k}'`).join(', ')}\\]`).test(reglas))
comprobar('el título tiene el mismo tope', reglas.includes(`titulo.size() <= ${MAX_TITULO_VOT}`))
comprobar('los textos tienen el mismo tope', reglas.includes(`que.size() <= ${MAX_TEXTO_VOT}`) && reglas.includes(`noHace.size() <= ${MAX_TEXTO_VOT}`))
comprobar('el precio tiene el mismo tope', reglas.includes(`precioMes <= ${MAX_PRECIO_VOT}`))
comprobar('las formas de pago de las reglas son las mismas', new RegExp(`pago in \\[${FORMAS_PAGO.map((k) => `'${k}'`).join(', ')}\\]`).test(reglas))
comprobar('el mínimo tiene el mismo tope', reglas.includes(`minimo <= ${MAX_MINIMO}`))
comprobar('⚠️ las reglas exigen fundador a 0 en una mejora general', /clase == 'general'[\s\S]{0,200}precioFundador == 0/.test(reglas))
comprobar('solo vota quien tiene un plan de pago', /match \/votos\/\{uid\}[\s\S]{0,400}tienePlanDePago\(uid\)/.test(reglas))
comprobar('solo se vota mientras está abierta', /match \/votos\/\{uid\}[\s\S]{0,600}abierta == true/.test(reglas))
comprobar('solo el administrador abre y cierra', /match \/votaciones\/\{vid\}[\s\S]{0,900}allow create: if esAdmin\(\)/.test(reglas))

console.log('\n— La pantalla —')
const pantalla = leer('src/components/Votaciones.jsx')
comprobar('la pantalla usa puedeVotar (no decide por su cuenta)', /puedeVotar\(/.test(pantalla))
comprobar('la pantalla enseña «qué no hace»', /noHace/.test(pantalla))
comprobar('la pantalla explica lo de los fundadores', /votacion\.fundador/.test(pantalla))
comprobar('va dentro de Comunidad', /<Votaciones\b/.test(leer('src/components/Comunidad.jsx')))
const usados = new Set([...pantalla.matchAll(/t\('(votacion\.[a-zA-Z.]+)'/g)].map((m) => m[1]))
comprobar('se encontraron textos usados', usados.size >= 15, String(usados.size))
for (const k of usados) {
  const v = k.split('.').reduce((o, p) => o?.[p], es)
  if (v == null) comprobar(`existe ${k}`, false)
}
// Ningún texto puede prometer ganancias.
const textos = JSON.stringify(Object.fromEntries(Object.entries(es.votacion ?? {}).map(([k, v]) => [k, typeof v === 'function' ? v({ p: 1, si: 1, no: 1, titulo: 'x', n: 1 }) : v])))
comprobar('ningún texto promete ganar más', !/ganar[aá]s m[aá]s|m[aá]s ganancias|asegura/i.test(textos))
// ⚠️ Néstor (2026-12-24): nadie tiene que irse por no estar de acuerdo.
comprobar('⚠️ ningún texto invita a cancelar o retirarse por no estar de acuerdo', !/cancel|penalid|retir/i.test(textos))
comprobar('hay un texto para cada forma de pago', FORMAS_PAGO.every((f) => typeof es.votacion?.opcion?.[f] === 'string' && es.votacion.opcion[f].length > 0))

// El aviso al celular vive solo en la app de Swing (el robot de los avisos).
if (existsSync(join(APP_DIR, 'scripts/lib/votaciones-avisos.mjs'))) {
  console.log('\n— El aviso de una votación nueva (solo Swing) —')
  const { avisosDeVotaciones, mandarVotaciones } = await import('./lib/votaciones-avisos.mjs')
  const fichas = [{ id: 'paga', estado: 'aprobado', plan: 'completa' }, { id: 'prueba', estado: 'aprobado', plan: 'prueba' }, { id: 'fund', estado: 'aprobado', plan: 'swing', fundador: true }]
  const av = avisosDeVotaciones({ votaciones: [{ ruta: 'v/1', avisar: true, abierta: true, titulo: 'X' }, { ruta: 'v/2', avisar: false, abierta: true }, { ruta: 'v/3', avisar: true, abierta: false }], fichas })
  comprobar('solo se avisa una votación abierta con la marca puesta', av.length === 1 && av[0].ruta === 'v/1')
  comprobar('se avisa a quien paga y a los fundadores, no a quien está en la prueba', av[0].destinos.join() === 'paga,fund', av[0].destinos.join())
  const subs = new Map([['paga', [{}]], ['fund', [{}]]])
  const sinMarca = await mandarVotaciones({ avisos: av, subsPorUid: subs, aplicar: true, marcar: async () => false, enviar: async () => 'ok', t: () => (k) => k })
  comprobar('si no se pudo apagar la marca, NO se manda (si no, sonaría cada 15 minutos)', sinMarca.enviados === 0 && sinMarca.noSeMarco === 1)
  const bien = await mandarVotaciones({ avisos: av, subsPorUid: subs, aplicar: true, marcar: async () => true, enviar: async () => 'ok', t: () => (k) => k })
  comprobar('con la marca apagada, le llega a cada aparato', bien.enviados === 2)
  const seco = await mandarVotaciones({ avisos: av, subsPorUid: subs, aplicar: false, marcar: async () => true, enviar: async () => 'ok', t: () => (k) => k })
  comprobar('en «solo mirar» no manda nada', seco.enviados === 0)
}

console.log(mal ? `\n✗ ${mal} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(mal ? 1 : 0)
