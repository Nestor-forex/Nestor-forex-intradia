// Las piezas que comparten las escenas de grabación del curso (2026-12-18).
//
// Salieron de `grabar.mjs` cuando las escenas de los videos de PAGO se
// mudaron al repositorio privado (`nestor-forex-curso`): el texto de sus
// rótulos ES el contenido de esos videos, y no puede vivir en un
// repositorio público. Aquí solo quedan las funciones que leen la pantalla
// y no dicen nada del curso. Las usan las escenas gratis (`grabar.mjs`) y
// las de pago (`escenas-pago.mjs`, que solo existe donde se copió del
// repositorio privado).
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { espera, exigir, llevar } from './banco.mjs'
import es from '../../src/lib/i18n/textos/es.js'
import { UMBRAL_FUERZA } from '../../src/lib/marketCalc.js'
import { APP } from '../../src/lib/identidad.js'


export const coma = (x) => String(x).replace('.', ',')

// Módulo 4: el ranking de fuerza del Barrido y la «Dif» del tablero completo,
// leídos de la pantalla.
export const VELA1 = APP === 'swing' ? 'día' : 'hora'
export const VELAN = APP === 'swing' ? 'días' : 'horas'
export async function rankingFuerza(p) {
  const ranking = await p.evaluate(() => {
    const caja = [...document.querySelectorAll('main div')].find((d) => d.children.length === 8 && [...d.children].every((c) => /^[A-Z]{3}\s+\d/.test(c.innerText.trim())))
    if (!caja) return null
    caja.dataset.ranking = '1'
    return [...caja.children].map((c) => c.innerText.trim().split(/\s+/))
  })
  exigir(ranking, 'el ranking de fuerza')
  return ranking
}
export async function abrirTablero(p) {
  const ver = p.locator('main a', { hasText: 'Ver tablero completo' }).first()
  await llevar(p, ver, 200)
  await ver.click()
  await espera(p, 1.4)
}
// Un par con la Dif más grande y, si lo hay, uno con Dif claramente por debajo
// del umbral. Marca sus tarjetas con `data-dif`.
export async function dosDif(p) {
  const d = await p.evaluate((u) => {
    const filas = [...document.querySelectorAll('main span')].filter((s) => /^Dif\s+[+−-]?\d/.test(s.textContent.trim()))
    const datos = filas.map((s) => {
      const txt = s.textContent.trim().replace(/^Dif\s+/, '')
      let caja = s
      while (caja && !caja.querySelector('.mono[dir="ltr"]')?.textContent.match(/^[A-Z]{3}\/[A-Z]{3}$/)) caja = caja.parentElement
      const par = [...(caja?.querySelectorAll('.mono') ?? [])].map((x) => x.textContent.trim()).find((x) => /^[A-Z]{3}\/[A-Z]{3}$/.test(x))
      return { s, caja, par, dif: txt, n: Math.abs(parseFloat(txt.replace('−', '-'))) }
    }).filter((x) => x.par && Number.isFinite(x.n))
    if (!datos.length) return null
    const alto = datos.reduce((a, b) => (b.n > a.n ? b : a))
    const bajo = datos.filter((x) => x.n < u - 0.15).sort((a, b) => a.n - b.n)[0]
    ;(alto.caja ?? alto.s).dataset.dif = 'alto'
    if (bajo) (bajo.caja ?? bajo.s).dataset.dif = 'bajo'
    // ¿Pasa el umbral DE VERDAD? Lo dice la etiqueta de la tarjeta (COMPRA,
    // VENTA o VIGILAR solo salen por encima del umbral). En intradía el umbral
    // sube a algunas horas, así que compararlo con el base podría mentir.
    const pasa = /\b(COMPRA|VENTA|VIGILAR)\b/.test(alto.caja?.innerText ?? '')
    return { alto: { par: alto.par, dif: alto.dif, pasa }, bajo: bajo ? { par: bajo.par, dif: bajo.dif } : null }
  }, UMBRAL_FUERZA)
  exigir(d, 'la «Dif» de los pares en el tablero completo')
  return d
}



// Módulo 11. Una fila de «Tus números por grupos»: operaciones, acierto y ±.
export async function filaGrupo(p, etiqueta) {
  const res = await p.evaluate((e) => {
    const filaDe = (x) => { let y = x; for (let i = 0; i < 3 && y; i++, y = y.parentElement) if (/\d+ ops/.test(y.textContent)) return y; return null }
    const hoja = [...document.querySelectorAll('main div, main span')].find((x) => x.children.length === 0 && x.textContent.trim() === e && filaDe(x))
    const f = hoja && filaDe(hoja)
    if (!f) return null
    document.querySelectorAll('[data-grupo]').forEach((x) => { if (x.dataset.grupo === e) delete x.dataset.grupo })
    f.dataset.grupo = e
    return f.innerText.replace(/\s+/g, ' ')
  }, etiqueta)
  exigir(res, `la fila «${etiqueta}»`)
  const m = exigir(res.match(/(\d+) ops (\d+)% ±(\d+)/), `ops, acierto y ± en «${res}»`)
  return { loc: p.locator(`[data-grupo="${etiqueta}"]`), n: Number(m[1]), pct: Number(m[2]), mg: Number(m[3]) }
}

// Módulo 12. Un número de arriba del Diario (el resultado o el acierto).
export async function statDiario(p, etiqueta) {
  const res = await p.evaluate((e) => {
    const hoja = [...document.querySelectorAll('main div')].find((x) => x.children.length === 0 && x.textContent.trim() === e)
    const f = hoja?.parentElement
    if (!f) return null
    document.querySelectorAll('[data-stat]').forEach((x) => { if (x.dataset.stat === e) delete x.dataset.stat })
    f.dataset.stat = e
    return f.querySelector('.mono')?.textContent.trim() ?? null
  }, etiqueta)
  exigir(res, `el número «${etiqueta}»`)
  return { loc: p.locator(`[data-stat="${etiqueta}"]`), valor: res }
}

// Módulo 12: el informe de EJEMPLO que se sube en el video. Operaciones
// inventadas; la del oro está para enseñar que se salta.
export const INFORME_EJEMPLO = [
  'Ticket,Symbol,Type,Volume,Close time,Profit,Swap,Commission',
  '2001,EURUSD,buy,0.03,2026.11.10 15:00,40.00,-3.20,-1.50',
  '2002,USDJPY,sell,0.02,2026.11.11 10:00,-22.00,0.40,-1.00',
  '2003,GBPUSD,buy,0.03,2026.11.12 18:00,18.50,-0.90,-1.50',
  '2004,XAUUSD,buy,0.01,2026.11.13 14:00,55.00,0,-1.00',
].join('\n') + '\n'

// Módulo 10. Una fila del «Modo práctica» por su par y un texto que lleve
// (su estado), con sus niveles y su desglose leídos de la pantalla.
export async function filaPractica(p, par, estado) {
  const res = await p.evaluate(([par, estado]) => {
    const filas = [...document.querySelectorAll('main div')].filter((d) => d.style.borderTop && d.textContent.includes(par) && d.textContent.includes(estado))
    const f = filas.find((d) => ![...d.querySelectorAll('div')].some((x) => filas.includes(x)))
    if (!f) return null
    document.querySelectorAll('[data-filaprac]').forEach((x) => delete x.dataset.filaprac)
    f.dataset.filaprac = '1'
    const niv = [...f.querySelectorAll('span.mono')].find((x) => x.textContent.includes('SL'))?.textContent.trim() || null
    const des = [...f.querySelectorAll('div')].find((x) => x.textContent.trim().startsWith('Bruto'))?.innerText.replace(/\s+/g, ' ') || null
    return { niveles: niv, desglose: des, texto: f.innerText }
  }, [par, estado])
  exigir(res, `la fila de práctica ${par} (${estado})`)
  let desglose = null
  if (res.desglose) {
    const m = res.desglose.match(/Bruto ([^·]+R).*?Spread ([^·]+?)(?: \(.*?\))? · Swap ([^·(]+?)(?: \(noches: (\d+)\))? · Neto ([^·]+R)/)
    if (m) desglose = { bruto: m[1].trim(), spread: m[2].trim(), swap: m[3].trim(), noches: m[4] ? Number(m[4]) : null, neto: m[5].trim() }
  }
  return { loc: p.locator('[data-filaprac]'), niveles: exigir(res.niveles, `los niveles de ${par}`), desglose, texto: res.texto }
}

// El valor que va detrás de un rótulo en la misma línea: «Acierto 60% ±44».
export async function valorTras(p, rotulo) {
  return p.evaluate((e) => {
    const s = [...document.querySelectorAll('main span, main div')].find((x) => x.firstChild?.nodeType === 3 && x.firstChild.textContent.trim() === e && x.querySelector(':scope > span.mono'))
    return s?.querySelector(':scope > span.mono')?.textContent.trim() || null
  }, rotulo)
}

// Módulo 7: el calendario se graba con la hora de la mañana del día de los
// datos, para que haya noticias por venir. Se elige la primera noticia con
// previsto y anterior del archivo de ESTA app, y el reloj se pone 2 horas antes.
// Módulo 9. Las herramientas encendidas en el paso 4 del Analizador, leídas de
// la pantalla (los botones del estilo y de las plantillas no cuentan).
export async function encendidas(p) {
  return p.evaluate((paso) => {
    const t = [...document.querySelectorAll('main span')].find((x) => x.children.length === 0 && x.textContent.trim() === paso)
    const caja = t?.closest('.card')
    if (!caja) return null
    return [...caja.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent.trim())
  }, es.an.paso4)
}

// La sección «Calendario» de la tarjeta: su texto (eventos o «sin noticias»).
export async function seccionCalendario(p) {
  const texto = await p.evaluate((rot) => {
    const t = [...document.querySelectorAll('main span')].find((x) => x.children.length === 0 && x.textContent.trim() === rot && !x.closest('button') && x.parentElement?.style.borderTop)
    if (!t) return null
    t.parentElement.dataset.cal = '1'
    return t.parentElement.innerText
  }, es.an.h.calendario)
  return texto ? { texto, loc: p.locator('[data-cal]') } : null
}

// La caja (Bloque) de una herramienta de la tarjeta, por su título.
export async function bloqueDe(p, titulo) {
  const ok = await p.evaluate((tt) => {
    const t = [...document.querySelectorAll('main span, main div')].find((x) => x.children.length === 0 && x.textContent.trim() === tt && !x.closest('button'))
    if (!t) return false
    t.parentElement.dataset.bloq = tt
    return true
  }, titulo)
  return ok ? p.locator(`[data-bloq="${titulo}"]`) : null
}

export const CAL = { ev: null, reloj: null }
export async function relojCalendario(datos) {
  const cal = JSON.parse(await readFile(join(datos, APP === 'swing' ? 'swing' : 'intradia', 'estado/calendario.json'), 'utf8'))
  const ev = exigir((cal.eventos || []).filter((e) => e.f && e.p).sort((a, b) => new Date(a.d) - new Date(b.d))[0], 'una noticia con previsto y anterior en el calendario')
  const r = new Date(new Date(ev.d).getTime() - 2 * 3600e3)
  r.setUTCMinutes(0, 0, 0)
  CAL.ev = ev
  CAL.reloj = r
  return r
}
export const fechaReloj = () => {
  const r = CAL.reloj
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  return `${r.getUTCDate()} de ${meses[r.getUTCMonth()]} de ${r.getUTCFullYear()}, ${String(r.getUTCHours()).padStart(2, '0')}:00 UTC`
}

// Una noticia del calendario, buscada por su nombre o la primera de la lista.
export async function filaNoticia(p, titulo = null) {
  const datos = await p.evaluate((titulo) => {
    const caja = [...document.querySelectorAll('.card')].filter((c) => c.textContent.includes('Calendario económico')).pop()
    if (!caja) return null
    const bdis = [...caja.querySelectorAll('bdi')].filter((b) => b.parentElement.tagName === 'SPAN' && b.parentElement.style.flex)
    const b = titulo ? bdis.find((x) => x.textContent.trim() === titulo) : bdis[0]
    if (!b) return null
    const fila = b.parentElement.parentElement.parentElement
    fila.dataset.noticia = '1'
    const [hora, div] = [...b.parentElement.parentElement.children].map((x) => x.textContent.trim())
    const linea2 = fila.children[1]?.innerText || ''
    return { hora, div, titulo: b.textContent.trim(), linea2 }
  }, titulo)
  return datos && { ...datos, loc: p.locator('[data-noticia]') }
}

// Módulo 6: una fila de «Lo que cuesta abrir la operación», leída de la pantalla.
export async function filaSpread(p, par) {
  const datos = await p.evaluate((par) => {
    const caja = [...document.querySelectorAll('.card')].filter((c) => c.textContent.includes('Lo que cuesta abrir la operación')).pop()
    if (!caja) return null
    const celdas = [...caja.querySelectorAll('span.mono')]
    const i = celdas.findIndex((s) => s.textContent.trim() === par)
    if (i < 0) return null
    celdas[i + 3].dataset.filaSpread = par
    return { bid: celdas[i + 1].textContent.trim(), ask: celdas[i + 2].textContent.trim(), spread: celdas[i + 3].textContent.trim().replace('.', ',') }
  }, par)
  // Se marca la celda del spread, no la tabla entera.
  return datos && { ...datos, loc: p.locator(`[data-fila-spread="${par}"]`) }
}

// Módulo 6: la primera fila de «Tasas de interés y swap» (la de mayor diferencia).
export async function filaTasa(p) {
  const datos = await p.evaluate((titulo) => {
    const caja = [...document.querySelectorAll('.card')].filter((c) => c.textContent.includes(titulo)).pop()
    if (!caja) return null
    const par = [...caja.querySelectorAll('.mono')].find((s) => s.children.length === 0 && /^[A-Z]{3}\/[A-Z]{3}$/.test(s.textContent.trim()))
    if (!par) return null
    // par → su columna (par + lado) → la fila (columna + diferencia).
    const fila = par.parentElement.parentElement
    fila.dataset.filaTasa = '1'
    const texto = fila.innerText
    const dif = (texto.match(/[+−-]\d+(?:\.\d+)?/) || [])[0]
    return { par: par.textContent.trim(), dif: dif ? dif.replace('.', ',') : null, texto }
  }, es.tasas.titulo)
  if (!datos || !datos.dif) return null
  const lado = Object.values(es.tasas.lado).find((l) => datos.texto.includes(l))
  return lado ? { ...datos, lado, loc: p.locator('[data-fila-tasa]') } : null
}
