// Vigía por hora del barrido intradía.
//
// Cada hora hace el mismo barrido que el reporte diario, pero en vez de
// imprimirlo y olvidarlo, lo compara con lo que vio la vez anterior y anota
// las señales NUEVAS. Dos motivos:
//
//   1. Es la base de los avisos al celular (fase 3): avisar solo cuando
//      aparece algo que no estaba, no 28 veces al día repitiendo lo mismo.
//   2. El archivo que va dejando ES el historial de señales. Sin eso no hay
//      forma de decir si la app acierta, y sin eso no hay nada que vender.
//
// De paso anota a qué minuto de la hora corrió de verdad. El reloj de GitHub
// Actions es impuntual y necesitamos saber cuánto, con datos, antes de
// decidir si hay que mudar el vigía a otro servicio.
//
// No manda nada a ningún lado todavía: solo escribe archivos e imprime.

import { fileURLToPath } from 'node:url'
import { computarBarrido, derivarVista } from '../src/lib/marketCalc.js'
import { VELAS_MEDIAS, leerLlave, obtenerVelas } from './lib/velas.mjs'
import {
  compararConAnterior,
  escribir,
  esSombra,
  leerEstado,
  leerJsonl,
  separarSombra,
  yaCorrioEstaHora,
} from './lib/vigia-nucleo.mjs'
import { armarBarrido } from './lib/barrido-publicado.mjs'
import { resolver, resumir } from './lib/resolver.mjs'

// Dónde se guardan los datos. En GitHub Actions apunta a la copia de la rama
// `datos`, para no llenar de commits la rama del código. Sin la variable,
// escribe al lado del repo (útil para probar a mano).
const DATOS = process.env.VIGIA_DATOS || fileURLToPath(new URL('../../datos-local', import.meta.url))
const ESTADO = `${DATOS}/estado/vigia.json`
const BARRIDO = `${DATOS}/estado/barrido.json`
const LOG_SENALES = `${DATOS}/historial/senales.jsonl`
const LOG_CORRIDAS = `${DATOS}/historial/corridas.jsonl`
const LOG_RESULTADOS = `${DATOS}/historial/resultados.jsonl`

const ahora = new Date()

// ⚠️ EL GUARDIÁN DE LA HORA VA ANTES DE PEDIR PRECIOS, no después: si fuera
// después ya se habrían gastado los 7 créditos y el guardián no serviría para
// nada.
//
// Desde el 2026-10-06 hay DOS relojes pulsando este botón —las 24 entradas de
// cron de GitHub y el reloj de fuera en Cloudflare—, así que sin esto el vigía
// correría hasta 47 veces al día: 329 créditos de los 800 en vez de 168. El
// porqué y la asimetría («ante la duda, correr») están en `vigia-nucleo.mjs`.
//
// Solo se aplica cuando lo pulsa un RELOJ. Lanzarlo a mano con la casilla
// «forzar» marcada siempre corre, que es para lo que sirve el botón.
const estadoPrevio = leerEstado(ESTADO)
if (process.env.SOLO_SI_FALTA_LA_HORA === '1' && yaCorrioEstaHora(estadoPrevio.actualizadoEl, ahora)) {
  console.log(`Esta hora ya se miró (${estadoPrevio.actualizadoEl}). Este intento no hace nada.`)
  process.exit(0)
}

// `velasLargas`: en la MISMA consulta (sin créditos de más) llegan también 700
// velas, solo para las medias del Analizador. El barrido, las señales y el
// historial siguen saliendo de las 300 de siempre — ver `recortarUltimas`.
const { barras, rates, rangos, largo } = await obtenerVelas(leerLlave(), { velasLargas: VELAS_MEDIAS })
const data = computarBarrido(barras, rates, rangos, { largo })
// ⚠️ `incluirRetrocesos` va encendido AQUÍ y solo aquí.
//
// La señal de retroceso midió 54% de acierto y +0,03 por unidad de riesgo
// descontando el spread —lo primero que sale positivo después de costes—
// pero sobre 50 operaciones, donde el margen de error es de ±14 puntos. Ese
// 54% podría ser un 40%. No alcanza para ponérsela delante a nadie.
//
// Así que el vigía la ANOTA pero no la enseña ni la avisa: se marcan con
// `sombra: true` y a partir de ahí quedan fuera de los avisos al celular, del
// resumen de aciertos y de la pantalla de Historial. Lo único que hacen es
// acumular operaciones reales, hacia adelante, hasta que haya suficientes
// para decidir con fundamento en vez de con una corazonada bonita.
//
// La app (`derivarVista` sin este parámetro) sigue sin darlas.
// ⚠️ El umbral de fuerza NO se escribe aquí. Hasta el 2026-10-12 este guion
// llevaba su propio `0.5`, igual que el reporte, el comparador y el banco de
// pruebas: cuatro copias del número que decide TODAS las señales. Cambiar una
// habría dejado al vigía anotando el historial con un criterio distinto del que
// la app enseña — y el historial es lo único irrecuperable del proyecto.
const vista = derivarVista(data, { topN: 3, incluirRetrocesos: true })

// ⚠️ Los niveles razonables (2026-12-07) van en su propia lista, así que hay que
// sumarlos aquí: sin esta línea su historial no crece y no da ningún error.
const { actuales, nuevas } = compararConAnterior([...vista.setups, ...vista.setupsRazonables], estadoPrevio)

// Cuáles pueden llegar a un celular y cuáles solo se anotan. La regla está en
// `vigia-nucleo.mjs`, con su prueba: es la promesa de que una señal sin
// aprobar no le llega a nadie, y eso no puede depender de que este archivo
// esté bien escrito hoy.
const { visibles: nuevasVisibles, sombra: nuevasSombra } = separarSombra(nuevas)

// Una línea por señal nueva, con los niveles tal como se los daríamos a
// Néstor. Es lo que después se compara contra lo que hizo el precio.
for (const { id, s } of nuevas) {
  const c = s.crudo
  escribir(
    LOG_SENALES,
    JSON.stringify({
      id,
      vistoEl: ahora.toISOString(),
      vela: data.ultima,
      par: s.name,
      lado: s.lado,
      tipo: s.tipo,
      // Solo va cuando es verdad: así las líneas ya escritas del historial
      // viejo siguen leyéndose igual (sin el campo = no es de sombra) y no
      // hay que reescribir nada.
      ...(esSombra(s) ? { sombra: true } : {}),
      // Con qué vara se anotaron: si un día cambian, las de antes no se
      // promedian con las nuevas sin querer.
      ...(s.tipo === 'razonable' ? { vara: 'razonable' } : {}),
      precio: c.precio,
      sl: c.sl,
      tp: c.tp,
      rr: Number(c.rr.toFixed(2)),
      pipRiesgo: Math.round(c.pipRiesgo),
      pipBeneficio: Math.round(c.pipBeneficio),
      rsi: c.rsi,
      atrPct: Number(c.atrPct.toFixed(3)),
      tend: c.tend,
      sesion: vista.sesion.claves,
    }) + '\n',
    true
  )
}

// Una línea por corrida, haya o no señales. `minuto` es lo que mide la
// puntualidad del reloj: el cron pide el minuto 20, así que 20 es puntual y
// 55 son 35 minutos de atraso. Un atraso de más de una hora se nota como una
// hora entera sin ninguna línea.
escribir(
  LOG_CORRIDAS,
  JSON.stringify({
    en: ahora.toISOString(),
    hora: ahora.getUTCHours(),
    minuto: ahora.getUTCMinutes(),
    vela: data.ultima,
    factorHora: Number((vista.sesion.factor ?? 1).toFixed(2)),
    total: actuales.length,
    nuevas: nuevas.length,
    disparo: process.env.GITHUB_EVENT_NAME || 'local',
  }) + '\n',
  true
)

escribir(
  ESTADO,
  JSON.stringify(
    {
      actualizadoEl: ahora.toISOString(),
      vela: data.ultima,
      senales: actuales.map((x) => x.id),
    },
    null,
    2
  ) + '\n'
)

// Juzgar las señales de días anteriores: ¿llegaron a su objetivo o a su stop?
//
// Va DESPUÉS de anotar las nuevas (así una señal recién vista ya entra en la
// cuenta) y ANTES de los avisos, porque esto sí escribe en disco y los avisos
// no. Se recorre todo el historial en cada corrida en vez de llevar una lista
// de pendientes: son unos pocos cientos de líneas y no vale la pena la
// complicación de mantener dos fuentes que puedan desincronizarse.
const yaJuzgadas = new Set(leerJsonl(LOG_RESULTADOS).map((r) => r.clave))
const { resultados, abiertas, caducadas } = resolver(
  leerJsonl(LOG_SENALES),
  data,
  yaJuzgadas
)

for (const r of resultados) escribir(LOG_RESULTADOS, JSON.stringify(r) + '\n', true)

// El barrido que va a leer la app. Lo publica también `publicar-barrido.mjs`
// a la media hora; aquí se escribe otra vez para que la corrida del vigía deje
// el archivo al día aunque la otra hubiera fallado, y para que un despliegue
// nuevo no dependa de esperar hasta la siguiente media hora.
//
// Va DESPUÉS del historial y ANTES de los avisos, en el mismo sitio y por el
// mismo motivo que en la app hermana: si algo aquí fallara, los datos que no
// se pueden recuperar ya están escritos en disco.
escribir(BARRIDO, JSON.stringify(armarBarrido(data, ahora)) + '\n')

// Avisos al celular. Va al FINAL y aislado a propósito: para cuando llegamos
// aquí, el historial y el estado ya están escritos en disco, así que ni un
// fallo de red ni una clave mal puesta pueden costarnos esos datos —que son
// el trabajo principal del vigía y no se pueden recuperar después—.
//
// El `import` es dinámico por lo mismo: `push-envio.mjs` necesita el paquete
// `web-push` instalado, y si algún día falla la instalación, el vigía tiene
// que seguir anotando igual en vez de morirse antes de empezar.
//
// Va `nuevasVisibles` y no `nuevas`: las de sombra ya quedaron anotadas
// arriba y de aquí en adelante no existen. Se filtra en el sitio de la
// llamada, no dentro de `enviarAvisos`, para que quien lea esta línea vea
// que lo que sale hacia los celulares no es lo mismo que lo que se guarda.
let avisos = { estado: 'sin-senales-nuevas' }
if (nuevasVisibles.length) {
  try {
    const { enviarAvisos } = await import('./lib/push-envio.mjs')
    avisos = await enviarAvisos(nuevasVisibles)
  } catch (e) {
    avisos = { estado: 'error', detalle: e.message }
  }
}

// Las señales nuevas de los experimentos que el administrador encendió, SOLO
// a su celular, para seguirlas en demo. Va DESPUÉS de los avisos de la app y
// aislado igual que ellos: el historial ya está escrito. Recibe TODAS las
// nuevas: las de la app (tendencia y rango), con sus avisos en pausa, solo le
// llegan si él enciende su interruptor. Ver `enviarAvisosExperimento`.
let avisosExperimento = { estado: 'sin-senales-nuevas' }
if (nuevas.length) {
  try {
    const { enviarAvisosExperimento } = await import('./lib/push-envio.mjs')
    avisosExperimento = await enviarAvisosExperimento(nuevas)
  } catch (e) {
    avisosExperimento = { estado: 'error', detalle: e.message }
  }
}

console.log('---VIGIA-INICIO---')
console.log(`Corrida: ${ahora.toISOString()} (minuto ${ahora.getUTCMinutes()} de la hora)`)
console.log(`Vela más reciente: ${data.ultima} UTC`)
console.log(
  `Señales activas: ${actuales.length} · nuevas en esta revisión: ${nuevas.length}` +
    (nuevasSombra.length ? ` (${nuevasSombra.length} en sombra, no se avisan)` : '')
)
if (nuevas.length) {
  for (const { s } of nuevas) {
    const marca = esSombra(s) ? ' [SOMBRA]' : s.tipo === 'rango' ? ' [RANGO]' : ''
    console.log(`  • ${s.name} ${s.lado}${marca} — entrada ${s.crudo.precio.toFixed(s.crudo.dec)}, SL ${s.sl.split(' (')[0]}, TP ${s.tp} (R/B ${s.rr})`)
  }
} else {
  console.log('  (nada nuevo respecto a la revisión anterior)')
}
const resumen = resumir(leerJsonl(LOG_RESULTADOS))
console.log(
  `Señales juzgadas en esta revisión: ${resultados.length}` +
    ` · siguen abiertas: ${abiertas}` +
    (caducadas ? ` · caducadas: ${caducadas}` : '')
)
if (resumen.todas.total) {
  console.log(
    `Historial: ${resumen.todas.ganadas}/${resumen.todas.total} acertadas` +
      ` (${resumen.todas.acierto}%), ${resumen.todas.pips >= 0 ? '+' : ''}${resumen.todas.pips} pips`
  )
}
// Las de sombra van en su propia línea y nunca sumadas a las de arriba: si se
// mezclaran, el porcentaje que mira Néstor incluiría un tipo de señal que la
// app ni siquiera le muestra. Esta línea es el contador de la espera: cuando
// llegue a 150-200 operaciones, el número ya significará algo.
// Desde el 2026-12-07 hay dos reglas en la sombra: cada una en su línea, porque
// sumarlas daría un número que no describe a ninguna.
for (const [nombre, c] of [['retroceso', resumen.retroceso], ['niveles razonables', resumen.razonable]]) {
  if (!c?.total) continue
  console.log(
    `En sombra · ${nombre} (sin avisar, en pruebas): ${c.ganadas}/${c.total}` +
      ` (${c.acierto}%), ${c.pips >= 0 ? '+' : ''}${c.pips} pips`
  )
}
console.log(`Avisos al celular: ${JSON.stringify(avisos)}`)
console.log(`Avisos de experimento (a quien los encienda): ${JSON.stringify(avisosExperimento)}`)
console.log('---VIGIA-FIN---')
