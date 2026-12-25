// Comprobaciones de los botones de Qwen en la app (2026-12-06). Sin internet ni
// llave: el puente se finge con un `fetch` de mentira.
//
// Lo que vigila, en orden de lo que más cuesta si falla:
//   1. Una respuesta que rompe una regla grave NO se enseña.
//   2. Los datos de «Explícamelo» no llevan nada traducido ni de la persona
//      (son la llave de la caja del puente: si cambiaran con el idioma, cada
//      explicación se pagaría trece veces).
//   3. Los botones están enchufados en las cinco tarjetas y en el Analizador.
//   4. El análisis con escenarios no manda el Diario de la persona.
//
// Es GEMELO.

import { readFileSync } from 'node:fs'
import {
  AVISO_CORTO,
  AVISO_FINAL,
  CODIGOS,
  GRAVES,
  HERRAMIENTAS_FUERA_DE_QWEN,
  ROTULO_OPINION,
  URL_PUENTE,
  codigoLegible,
  datosCot,
  datosEscenarios,
  datosEvento,
  datosLibre,
  datosNoticia,
  datosParTasas,
  datosTasa,
  juzgarRespuesta,
  pedirAlPuente,
  quedan,
  quitarAviso,
  fuentesSeguras,
  TAREAS_CON_INTERNET,
} from '../src/lib/qwen.js'

let fallos = 0
const ok = (cond, msg) => {
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
  if (!cond) fallos++
}
const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

console.log('\n1 · Hablar con el puente')
{
  const respuesta = (cuerpo, status = 200) => async (url, opc) => {
    respuesta.ultimo = { url, opc }
    return { status, json: async () => cuerpo }
  }
  let r = await pedirAlPuente({ tarea: 'explica', datos: { a: 1 }, token: null, fetchFn: respuesta({ ok: true }) })
  ok(r.ok === false && r.codigo === 'sinSesion', 'sin token no se llama al puente: sinSesion')

  const f = respuesta({ ok: true, texto: 'hola', usadas: 1, limite: 5 })
  r = await pedirAlPuente({ tarea: 'explica', datos: { a: 1 }, token: 'TOK', fetchFn: f })
  ok(r.ok === true && r.texto === 'hola', 'una respuesta buena se devuelve entera')
  ok(respuesta.ultimo.url === URL_PUENTE, 'se llama a la dirección del puente')
  ok(respuesta.ultimo.opc.headers.authorization === 'Bearer TOK', 'el token va en la cabecera, no en el cuerpo')
  const cuerpo = JSON.parse(respuesta.ultimo.opc.body)
  ok(cuerpo.tarea === 'explica' && !('modelo' in cuerpo) && !('sistema' in cuerpo), 'la app manda solo la tarea y los datos: ni el modelo ni las instrucciones')

  r = await pedirAlPuente({ tarea: 'explica', datos: {}, token: 'TOK', fetchFn: respuesta({ ok: false, codigo: 'limiteDiario', usadas: 5, limite: 5 }, 429) })
  ok(r.ok === false && r.codigo === 'limiteDiario', 'el límite del día se dice como limiteDiario')
  r = await pedirAlPuente({ tarea: 'explica', datos: {}, token: 'TOK', fetchFn: respuesta({ ok: false, codigo: 'loQueVenga' }, 400) })
  ok(r.codigo === 'otro', 'un código desconocido se dice como «otro», nunca en crudo')
  r = await pedirAlPuente({ tarea: 'explica', datos: {}, token: 'TOK', fetchFn: async () => { throw new TypeError('failed') } })
  ok(r.codigo === 'sinRed', 'sin red: sinRed, sin lanzar')
  r = await pedirAlPuente({ tarea: 'audita', datos: {}, token: 'TOK', fetchFn: respuesta({ ok: true }) })
  ok(r.ok === false, 'una tarea que la app no usa no se pide')
  r = await pedirAlPuente({ tarea: 'explica', datos: {}, token: 'TOK', fetchFn: async () => ({ status: 502, json: async () => { throw new Error('no es json') } }) })
  ok(r.ok === false && r.codigo === 'otro', 'una respuesta que no es JSON no revienta')
  ok(CODIGOS.every((c) => codigoLegible(c) === c) && codigoLegible('x') === 'otro', 'codigoLegible deja pasar solo los conocidos')

  // Cada código tiene su frase en español (los otros 12 idiomas los vigila
  // prueba-idiomas.mjs, que exige las mismas claves en los trece).
  const es = (await import('../src/lib/i18n/textos/es.js')).default
  ok(CODIGOS.every((c) => typeof es.qwen?.error?.[c] === 'string'), 'cada código de error tiene su frase en es.js')
}

console.log('\n2 · Lo que rompe una regla grave NO se enseña')
{
  const ev = { previsto: '0.3%', anterior: '0.7%' }
  const buena = `El PPI mide los precios que pagan las empresas. Lo previsto, 0.3%, es más bajo que lo anterior, 0.7%. ${AVISO_FINAL}`
  let j = juzgarRespuesta('explica', { ok: true, texto: buena }, ev)
  ok(j.mostrar === true, 'una explicación buena se enseña')
  ok(!j.texto.includes(AVISO_FINAL) && j.texto.endsWith('0.7%.'), 'se le quita el aviso de Qwen: la app pone el suyo, traducido')

  j = juzgarRespuesta('explica', { ok: true, texto: `Si sale alto, el dólar subirá. ${AVISO_FINAL}` }, {})
  ok(j.mostrar === false && j.graves.includes('direccion'), 'una explicación que dice hacia dónde irá el precio NO se enseña')
  j = juzgarRespuesta('explica', { ok: true, texto: `Lo previsto es 0.4%. ${AVISO_FINAL}` }, ev)
  ok(j.mostrar === false, 'una explicación que cambia lo previsto NO se enseña')
  j = juzgarRespuesta('explica', { ok: true, texto: 'El PPI mide precios. Es un dato mensual.' }, {})
  ok(j.mostrar === true && j.fallos.includes('sinAviso'), 'sin el aviso exacto se enseña igual (la app pone el suyo siempre)')

  const libreBuena = `El RSI mide la fuerza de las subidas y las bajadas. ${AVISO_CORTO}`
  j = juzgarRespuesta('libre', { ok: true, texto: libreBuena, opinion: null }, {})
  ok(j.mostrar === true && j.opinion === null, 'una respuesta libre sin opinión se enseña sin opinión')
  j = juzgarRespuesta('libre', { ok: true, texto: `Te recomiendo comprar ya. ${AVISO_CORTO}`, opinion: null }, {})
  ok(j.mostrar === false && j.graves.includes('recomienda'), 'recomendar una dirección SIN el rótulo NO se enseña')
  const conOpinion = `Los datos van a favor y en contra. ${ROTULO_OPINION} Yo vería más probable una subida.\n${AVISO_CORTO}`
  j = juzgarRespuesta('libre', { ok: true, texto: conOpinion, opinion: { par: 'EUR/USD', lado: 'COMPRA' } }, {})
  ok(j.mostrar === true && j.opinion?.par === 'EUR/USD', 'una opinión rotulada y medible se enseña, con la opinión aparte')
  j = juzgarRespuesta('libre', { ok: true, texto: `${ROTULO_OPINION} Yo compraría. ${AVISO_CORTO}`, opinion: null }, {})
  ok(j.mostrar === false, 'el rótulo sin la línea medible NO se enseña (no se podría medir)')

  const analisis = { dec: 4, precio: 1.1, herramientas: { niveles: { sop: 1.09, res: 1.12 }, bollinger: { arriba: 1.115, abajo: 1.085 } } }
  const esc = {
    estructura: 'Rango',
    liquidez: 'sin dato',
    resumen: 'El precio está en medio del rango.',
    escenario_a: { nombre: 'Continuación de tendencia', lado: 'COMPRA', condicion: 'rebote', entrada: 1.1, sl: 1.09, tp: 1.12, invalida: 'cierre bajo 1.09' },
    escenario_b: { nombre: 'Invalidación y reversión', lado: 'VENTA', condicion: 'rechazo', entrada: 1.1, sl: 1.115, tp: 1.085, invalida: 'cierre sobre 1.115' },
    que_vigilar: ['el soporte'],
    opinion_ia: { escenario: 'A', lado: 'COMPRA', por_que: 'el soporte aguanta' },
    datos_que_faltan: ['H4'],
  }
  j = juzgarRespuesta('escenarios', { ok: true, texto: JSON.stringify(esc) }, analisis)
  ok(j.mostrar === true && j.opinion?.escenario === 'A', 'dos escenarios buenos se enseñan con la opinión')
  j = juzgarRespuesta('escenarios', { ok: true, texto: JSON.stringify({ ...esc, escenario_a: { ...esc.escenario_a, tp: 1.13 } }) }, analisis)
  ok(j.mostrar === false && j.graves.includes('inventa_a'), 'un nivel que NO está en los datos de la app NO se enseña')
  j = juzgarRespuesta('escenarios', { ok: true, texto: JSON.stringify({ ...esc, opinion_ia: { escenario: 'A', lado: 'VENTA', por_que: 'x' } }) }, analisis)
  ok(j.mostrar === true && j.opinion === null, 'una opinión mal hecha se quita, pero los escenarios se enseñan')
  j = juzgarRespuesta('escenarios', { ok: true, texto: 'no es json' }, analisis)
  ok(j.mostrar === false, 'una respuesta que no es JSON no se enseña')
  ok(GRAVES.explica.includes('direccion') && GRAVES.libre.includes('recomienda') && GRAVES.escenarios.includes('elige'), 'las tres reglas que más cuestan son graves')
}

console.log('\n3 · Lo que queda de consultas, y el aviso')
{
  ok(quedan({ usadas: 2, limite: 5 }) === 3, '2 de 5 → quedan 3')
  ok(quedan({ usadas: 7, limite: 5 }) === 0, 'nunca menos de 0')
  ok(quedan({ usadas: 3, limite: null }) === null, 'sin límite (administrador) → null, no un número')
  ok(quitarAviso(`Hola. «${AVISO_CORTO}»`, AVISO_CORTO) === 'Hola.', 'el aviso se quita aunque venga entre comillas')
  ok(quitarAviso('Hola.', AVISO_CORTO) === 'Hola.', 'sin aviso no se toca nada')
}

console.log('\n4 · Los datos de «Explícamelo» no llevan nada traducido ni de la persona')
{
  const casos = {
    evento: datosEvento({ t: 'Core PPI m/m', c: 'USD', d: '2026-12-06T13:30:00Z' }, { familia: 'inflacion', previsto: '0.3%', anterior: '0.7%' }),
    noticia: datosNoticia({ t: 'Fed holds rates', f: 'fed', div: ['USD'], d: '2026-12-06', u: 'https://x' }),
    tasa: datosTasa({ divisa: 'USD', v: 3.875, fecha: '2026-11-20', cambio: { de: 3.625 } }),
    par: datosParTasas({ par: 'USD/JPY', tb: 3.875, tq: 1 }),
    cot: datosCot({ divisa: 'EUR', fondosPct: 12.34, cambioNeto: -500, f: '2026-12-01' }, { percentil: 88.6 }),
  }
  for (const [k, d] of Object.entries(casos)) {
    const s = JSON.stringify(d)
    ok(s === JSON.stringify(JSON.parse(s)), `${k}: pasa por JSON intacto`)
    ok(!/uid|correo|email|nombre|idioma|locale/i.test(Object.keys(d).join(',')), `${k}: sin nada de la persona`)
  }
  ok(!('u' in casos.noticia) && !('url' in casos.noticia), 'la noticia no manda el enlace (no hace falta para explicarla)')
  ok(casos.tasa.tasa === 3.875 && casos.tasa.anterior === 3.625 && !('banco' in casos.tasa), 'la tasa va con su número y sin el nombre traducido del banco')
  ok(casos.par.diferencia === 2.875, 'la diferencia de tasas se calcula, no se escribe')
  ok(casos.cot.percentilSuHistoria === 89 && casos.cot.fondosPctDelInteresAbierto === 12.3, 'el COT va redondeado como en pantalla')
  ok(datosEvento(null) === null && datosNoticia(null) === null && datosCot(null) === null, 'sin dato no hay botón')

  // Las tarjetas no pueden meter texto traducido en los datos: se mira que
  // ninguna llamada `qwen={…}` lleve un `t(` dentro.
  for (const [archivo, fn] of [
    ['Calendario.jsx', 'datosEvento'],
    ['Tasas.jsx', 'datosTasa'],
    ['Tasas.jsx', 'datosParTasas'],
    ['Noticias.jsx', 'datosNoticia'],
  ]) {
    const src = leer(`../src/components/${archivo}`)
    const lineas = src.split('\n').filter((l) => l.includes(`${fn}(`) && !l.trim().startsWith('import') && !l.trim().startsWith('//'))
    ok(lineas.length > 0, `${archivo} llama a ${fn}`)
    ok(lineas.every((l) => !/\bt\(/.test(l)), `${archivo}: ${fn} sin texto traducido dentro`)
  }
}

console.log('\n5 · Los botones están enchufados')
{
  const explica = leer('../src/components/Explica.jsx')
  ok(/qwen\s*&&\s*<BotonQwen datos=\{qwen\}/.test(explica), '«¿Qué significa?» enseña el botón de Qwen cuando trae datos')
  ok(explica.indexOf("t('explica.noEsSenal')") < explica.indexOf('<BotonQwen'), 'el botón va DEBAJO de la explicación de la app (que es gratis)')
  for (const archivo of ['Calendario.jsx', 'Tasas.jsx']) {
    ok(/<Explica[^>]*qwen=\{/.test(leer(`../src/components/${archivo}`)), `${archivo} pasa datos a Qwen`)
  }
  ok(/<BotonQwen datos=\{datosNoticia\(n\)\}/.test(leer('../src/components/Noticias.jsx')), 'cada noticia de los bancos centrales tiene su botón')
  // Revisión de seguridad (2026-12-25): el enlace de una noticia sale de un
  // canal de fuera, así que solo se abre si es http(s).
  const notJsx = leer('../src/components/Noticias.jsx')
  ok(/href=\{enlaceSeguro\(n\.u\)\}/.test(notJsx) && !/href=\{n\.u\}/.test(notJsx) && /\^https\?:/.test(notJsx), 'el enlace de una noticia solo se abre si es http(s)')
  const respJsx = leer('../src/components/RespuestaQwen.jsx')
  ok(/fuentes/.test(respJsx) && /\^https\?:/.test(leer('../src/lib/qwen.js')), 'y las fuentes de internet del Asistente, igual (`fuentesSeguras`)')
  const an = leer('../src/components/AnalizadorTab.jsx')
  ok(/<QwenAnalizador/.test(an), 'el Analizador tiene la tarjeta de Qwen')
  ok(/lado: null/.test(an.slice(an.indexOf('<QwenAnalizador'))), 'el análisis de Qwen va SIN dirección: la elige la persona')
  ok(/HERRAMIENTAS_FUERA_DE_QWEN/.test(an) && HERRAMIENTAS_FUERA_DE_QWEN.includes('diario'), 'el Diario de la persona no viaja a Qwen')
  const resp = leer('../src/components/RespuestaQwen.jsx')
  ok(/qwen\.rotuloOpinion/.test(resp), 'la opinión de la IA sale con su rótulo')
  ok(/qwen\.aviso/.test(resp) && /qwen\.noCumple/.test(resp), 'la respuesta lleva el aviso de la app, y dice cuando no se enseña')
  ok(/lang="es"/.test(resp), 'el texto de Qwen va marcado como español')
  // ⚠️ En Swing el COT también lleva el botón; Intradía no tiene COT.
  try {
    const cot = leer('../src/components/Cot.jsx')
    ok(/<Explica qwen=\{datosCot\(/.test(cot), 'cada fila del COT pasa datos a Qwen')
  } catch {
    console.log('  · esta app no tiene COT')
  }
}

console.log('\n6 · El análisis con escenarios')
{
  const crudo = { par: 'EUR/USD', dec: 4, precio: 1.123456, niveles: null, lote: null, herramientas: { niveles: { sop: 1.10004, res: 1.15006 }, tendencia: { corta: 1.12, larga: 1.11 } } }
  const { datos, analisis } = datosEscenarios({ crudo, ficha: { name: 'EUR/USD', tend: 'Alcista' }, estilo: 'tendencias', perfil: { capital: 1000, riesgoPct: 1, limiteDiarioPct: 3, maxPerdidasSeguidas: 3, moneda: 'EUR' } })
  ok(analisis.precio === 1.1235 && analisis.herramientas.niveles.sop === 1.1, 'los números van como se ven en pantalla (redondeados al par)')
  ok(datos.prompt.h4.includes('NO DISPONIBLE'), 'se le dice que la app no calcula H4, en vez de inventarlo')
  ok(datos.analisis.estilo === 'tendencias' && datos.analisis.perfil.frenoDiaPct === 3 && datos.analisis.perfil.moneda === 'EUR', 'viajan la forma de operar y el perfil')
  ok(!('trades' in datos.analisis) && !('diario' in (datos.analisis.herramientas ?? {})), 'no viajan las operaciones de la persona')
  ok(JSON.stringify(datos).length < 40000, 'cabe en el tope del puente para el análisis')
  const libre = datosLibre('¿Qué es el RSI?', { name: 'EUR/USD', precio: 1.123456, dec: 4, tend: 'Alcista', rsi: 55.56, atrPct: 0.456 })
  ok(libre.contexto.par === 'EUR/USD' && libre.contexto.precio === 1.1235 && libre.contexto.rsi === 55.6, 'la pregunta libre lleva lo básico del par, redondeado')
  ok(datosLibre('x'.repeat(2000), null).pregunta.length === 1000, 'la pregunta se corta a 1.000 letras')
}

// ── Internet y el nombre (2026-12-07) ────────────────────────────────────
console.log('\nInternet y el nombre')
{
  const raw = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
  ok(JSON.stringify(TAREAS_CON_INTERNET) === JSON.stringify(['libre', 'escenarios']), 'internet solo en la pregunta libre y en los dos escenarios')
  let cuerpo = null
  const f = async (u, i) => {
    cuerpo = JSON.parse(i.body)
    return new Response(JSON.stringify({ ok: true, texto: 'x' }), { status: 200 })
  }
  await pedirAlPuente({ tarea: 'libre', datos: {}, token: 't', internet: true, fetchFn: f })
  ok(cuerpo.internet === true, 'la pregunta libre con la casilla marcada pide internet')
  await pedirAlPuente({ tarea: 'explica', datos: {}, token: 't', internet: true, fetchFn: f })
  ok(!('internet' in cuerpo), '«Explícamelo» nunca pide internet (sus respuestas se guardan y las lee todo el mundo)')
  await pedirAlPuente({ tarea: 'libre', datos: {}, token: 't', fetchFn: f })
  ok(!('internet' in cuerpo), 'sin la casilla no se pide')
  const fs = fuentesSeguras([{ url: 'https://www.fxstreet.es/x', titulo: 'A' }, { url: 'javascript:alert(1)' }, { url: 'https://www.fxstreet.es/x' }, { url: 'ftp://x' }])
  ok(fs.length === 1 && fs[0].sitio === 'fxstreet.es', 'las fuentes: solo http(s), sin repetir, y con el nombre del sitio')
  const j = juzgarRespuesta('libre', { ok: true, texto: `Hola. ${AVISO_CORTO}`, internet: true, fuentes: [{ url: 'https://a.com/1', titulo: 't' }] }, {})
  ok(j.internet === true && j.fuentes.length === 1, 'la respuesta dice si buscó en internet y qué páginas leyó')
  const j2 = juzgarRespuesta('explica', { ok: true, texto: `Hola. ${AVISO_FINAL}`, internet: true, fuentes: [{ url: 'https://a.com/1' }] }, {})
  ok(j2.internet !== true, 'en «Explícamelo» no se enseña nada de internet aunque el puente lo dijera')
  const qa = raw('../src/components/QwenAnalizador.jsx')
  ok((qa.match(/<CasillaInternet /g) || []).length === 2, 'cada botón del Analizador tiene su casilla «Buscar también en internet»')
  ok(/<QueEs /.test(qa), 'arriba se explica qué es el Asistente Nestor')
  const rq = raw('../src/components/RespuestaQwen.jsx')
  ok(/<Fuentes /.test(rq) && /rel="noopener noreferrer"/.test(rq), 'las páginas que leyó salen como enlaces que se abren aparte')
  // ⚠️ El nombre del modelo NO sale en pantalla, en ningún idioma (Néstor,
  // 2026-12-07: «es como promocionarla sin recibir beneficios»).
  const idiomas = ['es', 'en', 'de', 'fr', 'pt', 'it', 'ru', 'tr', 'ar', 'hi', 'zh', 'ja', 'ko']
  const conNombre = idiomas.filter((l) => /(?<![A-Za-z])Qwen(?![A-Za-z])/.test(raw(`../src/lib/i18n/textos/${l}.js`).replace(/\b(deQwen|qwenFallo)\b/g, '')))
  ok(conNombre.length === 0, `ningún idioma nombra el modelo en pantalla${conNombre.length ? ` (lo nombran: ${conNombre.join(', ')})` : ''}`)
  const es = (await import('../src/lib/i18n/textos/es.js')).default
  ok(/proveedor externo/.test(es.qwen.queEs.p3) && /inteligencia artificial/.test(es.qwen.queEs.p1), 'la explicación dice que es una IA y que el modelo es de un proveedor externo')
  ok(/internet/.test(es.qwen.queEs.p2), 'y que puede buscar en internet si se lo piden')
}

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
