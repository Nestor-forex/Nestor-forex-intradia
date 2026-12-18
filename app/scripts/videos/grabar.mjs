// Graba los videos del curso (2026-11-19).
//
// Uso (desde app/):
//   1. bajar los datos reales:   node scripts/videos/grabar.mjs --bajar <carpeta>
//   2. construir el banco:       npx vite build --config scripts/videos/vite.config.js
//   3. grabar:                   node scripts/videos/grabar.mjs <carpeta> m0-1 m1-2 …   (sin ids: todos)
//
// Cada video sale en `public/curso/videos/<id>.webm` y `.mp4`. Desde el
// 2026-11-21 llevan voz (Studio-B), que dice lo mismo que el rótulo de abajo:
// ver `voz.mjs` y `--voz`. La app es la de verdad, con los
// datos que publica la rama `datos` ese día; lo único inventado es el usuario
// de ejemplo y sus operaciones (`dobles.js`), y el rótulo lo dice.
//
// ⚠️ LAS MISMAS REGLAS QUE LAS LECCIONES (`src/lib/curso/es.js`): ningún rótulo
// dice que algo se compre o se venda, ni hacia dónde irá el precio, y cada
// video termina con el aviso de que es formación y no una señal.
//
// ⚠️ Los números de los rótulos se LEEN de la pantalla o de los datos al
// grabar, nunca se escriben a mano: el video tiene que decir lo mismo que la
// app enseña en ese momento. Si un número no se encuentra, el guion falla en
// vez de grabar un rótulo inventado.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { execFileSync } from 'node:child_process'
import { readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, abrirTarjeta, bajar, cajaDe, chip, desmarcar, espera, exigir, fila, filaLoc, FIN, irA, irAExperimentos, llevar, marcar, ponerRotulo, tarjeta } from './banco.mjs'
import { analizador, verHerramienta } from './escenas-herramientas.mjs'
import es from '../../src/lib/i18n/textos/es.js'
import { OPS_PARA_CREER } from '../../src/lib/sombra.js'
import { margen } from '../../src/lib/diagnostico.js'
import { aciertoDeEquilibrio } from '../../src/lib/laboratorio.js'
import { PERIODOS_MEDIAS, VENTANAS_FUERZA } from '../../src/lib/marketCalc.js'
import { APP } from '../../src/lib/identidad.js'
import { HERRAMIENTAS } from '../../src/lib/curso/herramientas.js'
import { apuntarTextos, duraciones, leerTextos, mezclar, rotuloConVoz } from './voz.mjs'

import { INFORME_EJEMPLO, VELA1, VELAN, coma, fechaReloj, filaNoticia, filaPractica, filaSpread, rankingFuerza, relojCalendario } from './escenas-comun.mjs'
import { existsSync } from 'node:fs'

const VIDEOS = fileURLToPath(new URL('../../public/curso/videos/', import.meta.url))

// Las escenas de PAGO viven en el repositorio privado (2026-12-18): sus
// rótulos son el contenido de los videos de pago. Se copian aquí antes de
// grabar (están en `.gitignore`); sin ellas solo se graban las gratis.
async function privado(archivo, nombre) {
  const ruta = new URL(archivo, import.meta.url)
  if (!existsSync(ruta)) return null
  return (await import(ruta.href))[nombre]
}
const PAGO = await privado('./escenas-pago.mjs', 'ESCENAS_PAGO')
const ESCENAS_HERRAMIENTAS = (await privado('./escenas-herramientas-pago.mjs', 'ESCENAS_HERRAMIENTAS')) ?? {}
if (!PAGO) console.log('⚠ Faltan las escenas de pago (repositorio privado nestor-forex-curso): solo se pueden grabar las gratis.')

const ESCENAS_GRATIS = {
  // ─── Módulo 0 ───────────────────────────────────────────────────────────────
  'm0-1': {
    desc: 'Video sin voz: el Barrido con los datos reales de ese día. Se abre la tarjeta «Qué es esta app», se lee que nada de lo que se ve es una señal para copiar, y y después se abre Historial → Experimentos y su aviso.',
    async correr(p, r) {
      await r('Esto es el Barrido, con los datos reales de hoy.')
      await espera(p, 3)
      const t = tarjeta(p, 'Qué es esta app')
      await llevar(p, t)
      await marcar(p, t)
      await r('Arriba está «Qué es esta app». Ábrela una vez y léela entera.')
      await espera(p, 3.2)
      await abrirTarjeta(p, 'Qué es esta app')
      await desmarcar(p)
      await r('Nada de lo que ves aquí es una señal para copiar.')
      await espera(p, 3.4)
      await p.mouse.wheel(0, 260)
      await espera(p, 0.8)
      await r('Las direcciones, Stop-loss y Take-profit que salen son EXPERIMENTOS: la app los anota y los resuelve con precios reales.')
      await espera(p, 4.6)
      await r(`Cada experimento necesita ${OPS_PARA_CREER} operaciones reales antes de que su número signifique algo.`)
      await espera(p, 4)
      await irAExperimentos(p)
      await r('Todos los experimentos están juntos en Historial, en «Experimentos».')
      await espera(p, 3.6)
      const aviso = p.getByText('Nada de lo que ves aquí es una señal para copiar. Son experimentos', { exact: false }).first()
      await llevar(p, aviso, 160)
      await marcar(p, aviso)
      await r('Y arriba de todo lo dice con estas palabras.')
      await espera(p, 3.4)
      await desmarcar(p)
      await r('La app te ahorra tiempo de análisis. La decisión y el riesgo son tuyos.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm0-2': {
    desc: 'Video sin voz: el Historial con el registro real de ese día. Se señala el ± que va pegado al acierto y el aviso de cuántas operaciones lleva el experimento de las que hacen falta para creerle.',
    async correr(p, r) {
      await irA(p, 'Historial')
      await r('El Historial: lo que la app anotó y cómo terminó, con precios reales.')
      await espera(p, 3.4)
      // En intradía el bloque de la app no lleva ±: su muestra ya es grande. El
      // ± sale en el experimento del retroceso, que lleva pocas. El contraste
      // entre las dos es justo la lección.
      const leerBloque = (titulo) => p.evaluate((t) => {
        const h = [...document.querySelectorAll('main *')].find((x) => x.children.length === 0 && x.textContent.trim() === t)
        let caja = h
        while (caja && !(caja.innerText || '').includes('Operaciones')) caja = caja.parentElement
        const txt = (caja?.innerText || '').replace(/\n+/g, ' ')
        const pct = txt.match(/(\d+)%\s*Acierto/)
        const ops = txt.match(/Acierto\s*(\d+)\s*Operaciones/)
        return pct && ops ? { pct: pct[1], ops: Number(ops[1]) } : null
      }, titulo)
      const app = exigir(await leerBloque('La medición de la app'), 'el bloque de la app')
      const tituloApp = p.getByText('La medición de la app', { exact: true }).first()
      await llevar(p, tituloApp, 90)
      await marcar(p, tituloApp.locator('xpath=..'))
      await r(`La medición de la app: ${app.pct} % de acierto sobre ${app.ops} operaciones. Con tantas, puede moverse unos ±${margen(app.ops)} puntos por casualidad.`)
      await espera(p, 5)
      await desmarcar(p)
      // Desde el 2026-12-07 los experimentos viven en «Experimentos».
      await irAExperimentos(p)
      await r('En «Experimentos», con el selector de arriba, está lo que la app anota en pruebas.')
      await espera(p, 3.6)
      const ret = exigir(await leerBloque('Historial del retroceso'), 'el bloque del retroceso')
      const tituloRet = p.getByText('Historial del retroceso', { exact: true }).first()
      await llevar(p, tituloRet, 90)
      await marcar(p, tituloRet.locator('xpath=..'))
      await r(`El experimento del retroceso: ${ret.pct} % sobre ${ret.ops} operaciones. Con tan pocas, el margen es ±${margen(ret.ops)}.`)
      await espera(p, 5)
      await desmarcar(p)
      const aviso = p.getByText('Todavía NO se puede tomar como señal', { exact: false }).first()
      await llevar(p, aviso, 200)
      await marcar(p, aviso)
      await r(`Por eso la app te dice cuántas lleva de las ${OPS_PARA_CREER} que hacen falta para creerle.`)
      await espera(p, 4)
      await desmarcar(p)
      await r(`Con 9 operaciones el margen es ±${margen(9)}. Con 25, ±${margen(25)}. Con ${OPS_PARA_CREER}, ±${margen(OPS_PARA_CREER)}.`)
      await espera(p, 4.4)
      await r('Un número bien calculado puede no significar nada todavía. El ± te dice cuándo ya se le puede creer.')
      await espera(p, 4.2)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // ─── Módulo 1 ───────────────────────────────────────────────────────────────
  'm1-1': {
    desc: 'Video sin voz: la fuerza de las 8 divisas en el Barrido, con los datos reales de ese día. Se toma un par de la lista, se dice cuál es la moneda base y cuál la cotizada, y se busca la fuerza de cada una en el ranking.',
    async correr(p, r, datos) {
      const b = JSON.parse(await readFile(join(datos, 'intradia', 'estado/barrido.json'), 'utf8'))
      const orden = Object.entries(b.esc).sort((a, z) => z[1] - a[1])
      const [fuerte, debil] = [orden[0], orden[orden.length - 1]]
      const nombres = b.pares.map((x) => x.name)
      let par = nombres.find((n) => n === `${fuerte[0]}/${debil[0]}` || n === `${debil[0]}/${fuerte[0]}`) || nombres[0]
      const [base, cot] = par.split('/')
      const f = (c) => coma(Number(b.esc[c]).toFixed(1))
      await r('En Forex los precios van de dos en dos: se cambia una moneda por otra.')
      await espera(p, 3.6)
      const fila = p.locator('main').getByText(par, { exact: true }).first()
      await llevar(p, fila, 260)
      await marcar(p, fila)
      await r(`${par}: ${base} va primero (la base) y ${cot} segundo (la cotizada).`)
      await espera(p, 3.8)
      await r(`El precio dice cuántos ${cot} cuesta un ${base}. Si sube, el ${base} se encarece frente al ${cot}.`)
      await espera(p, 4.4)
      await r('Pero el par no dice cuál de las dos se movió. Para eso está la fuerza.')
      await espera(p, 3.6)
      const ranking = p.locator('main').getByText(fuerte[0], { exact: true }).first()
      await llevar(p, ranking, 120)
      await marcar(p, ranking.locator('xpath=ancestor::div[count(*)=8][1]'))
      await r('Aquí cada divisa se compara contra las otras 7, de 0 (la más débil) a 10 (la más fuerte).')
      await espera(p, 4.4)
      await r(`Hoy: ${base} ${f(base)} y ${cot} ${f(cot)}. Así se ve cuál de las dos está empujando.`)
      await espera(p, 4.2)
      await desmarcar(p)
      await r('Saber leer un par no dice hacia dónde irá. Solo te dice qué estás mirando.')
      await espera(p, 3.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // ─── Módulo 2 ───────────────────────────────────────────────────────────────
  'm2-1': {
    desc: 'Video sin voz: «Mi perfil de riesgo» de la pestaña Riesgo con un perfil de ejemplo de 1.000 USD. Se cambia el riesgo entre 1 %, 2 % y 3 % y se ve cuánto se arriesga por operación; después, cuánto queda tras diez pérdidas seguidas con cada porcentaje.',
    async correr(p, r) {
      await irA(p, 'Riesgo')
      const arriesgo = async () => p.evaluate(() => {
        const e = [...document.querySelectorAll('span')].find((x) => x.textContent.trim() === 'Arriesgas por operación')
        return e?.nextElementSibling?.textContent?.trim()
      })
      await llevar(p, p.getByText('Riesgo por operación', { exact: true }).first(), 80)
      await r('«Mi perfil de riesgo»: un usuario de ejemplo con 1.000 USD.')
      await espera(p, 3.4)
      const filaRiesgo = p.getByText('Arriesgas por operación', { exact: true }).first()
      await marcar(p, filaRiesgo.locator('xpath=..'))
      await r(`Con un 1 % por operación, arriesga ${exigir(await arriesgo(), 'lo que se arriesga')}. Si toca el Stop-loss, pierde eso y nada más.`)
      await espera(p, 4.4)
      await desmarcar(p)
      for (const [boton, pct] of [['Moderado · 2 %', 2], ['Agresivo · 3 %', 3]]) {
        const b = p.getByRole('button', { name: boton })
        await marcar(p, b)
        await b.click()
        await espera(p, 0.8)
        await r(`Con el ${pct} %: ${exigir(await arriesgo(), 'lo que se arriesga')} por operación.`)
        await espera(p, 3)
      }
      await p.getByRole('button', { name: 'Conservador · 1 %' }).click()
      await desmarcar(p)
      await espera(p, 0.5)
      const queda = (pct) => Math.round(1000 * (1 - pct / 100) ** 10)
      await r('Las pérdidas seguidas pasan aunque lo hagas todo bien. Diez seguidas, empezando con 1.000 USD:')
      await espera(p, 4.2)
      await r(`Con el 1 %: te quedan unos ${queda(1)} USD.  Con el 2 %: unos ${queda(2)}.  Con el 10 %: unos ${queda(10)}.`)
      await espera(p, 5)
      await r('Y recuperar cuesta más que perder: si pierdes la mitad, tienes que ganar un 100 % para volver.')
      await espera(p, 4.4)
      await r('Un porcentaje pequeño y siempre el mismo no te hace ganar: hace que una mala racha no te saque del juego.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm2-2': {
    desc: 'Video sin voz: el Analizador con los datos reales de ese día. Se elige un par y una dirección cualquiera solo para ver las cuentas, y se prueban los tres métodos de Stop-loss: cambian el Stop-loss, el Take-profit, el R/B y el lote.',
    async correr(p, r) {
      await irA(p, 'Analizar')
      await r('El Analizador NO elige la dirección: la eliges tú.')
      await espera(p, 3.4)
      await p.locator('main select.field').first().selectOption('EUR/USD')
      await r('Elegimos EUR/USD y una dirección cualquiera, solo para ver las cuentas.')
      await espera(p, 1.6)
      const dir = p.locator('main button', { hasText: /^COMPRA$/ }).first()
      await marcar(p, dir)
      await dir.click()
      await espera(p, 1.4)
      await desmarcar(p)
      const rb = async () => p.evaluate(() => {
        const e = [...document.querySelectorAll('main span, main div')].find((x) => x.textContent.trim() === 'R/B' && x.nextElementSibling)
        const v = e?.nextElementSibling?.textContent?.trim()
        return v && /^1\s*:/.test(v) ? v.replace(/\s/g, '') : null
      })
      const metodos = ['La de la app', '1,5 ATR a cada lado', 'Soporte y resistencia']
      for (const [i, nombre] of metodos.entries()) {
        const b = p.locator('main button', { hasText: nombre }).first()
        await llevar(p, p.getByText('3 · CÓMO PONER EL STOP-LOSS').first(), 20)
        await marcar(p, b)
        await b.click()
        await espera(p, 1)
        await desmarcar(p)
        const tarj = p.locator('main').getByText('R/B', { exact: true }).first()
        if (await tarj.count()) await llevar(p, tarj, 160)
        const v = await rb()
        if (i === 0) {
          await r('El Stop-loss cierra la operación perdiendo; el Take-profit, ganando. Los dos se ponen al abrir.')
          await espera(p, 4.2)
        }
        await r(v ? `Método «${nombre}»: la relación riesgo/beneficio sale ${v.replace('.', ',')}.` : `Método «${nombre}»: con este método, hoy no salen niveles.`)
        await espera(p, 3.8)
      }
      await r('1:2 es poder ganar el doble de lo que arriesgas. Para no perder hace falta acertar 1 ÷ (1 + 2) = 33 % de las veces.')
      await espera(p, 5)
      await r('Con 1:1, el 50 %. Con 1:0,5, el 67 %. Y encima se pagan el spread y el swap.')
      await espera(p, 4.4)
      await r('Un R/B alto no hace ganar solo: llega menos veces. Reparte el resultado, no crea ventaja.')
      await espera(p, 4.4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'm2-3-lote': {
    desc: 'Video con voz: la calculadora con un perfil de 1.000 USD y un 1 % por operación. El Stop-loss pasa de 25 a 50 pips, el lote baja a la mitad y lo que se arriesga se queda igual. Después, la misma cuenta en el Analizador.',
    async correr(p, r) {
      await irA(p, 'Riesgo')
      await llevar(p, p.getByText('Calculadora de lote y riesgo').first(), 20)
      await p.locator('select.field').first().selectOption('EUR/USD')
      const leer = (etq) => p.evaluate((e) => {
        const x = [...document.querySelectorAll('span')].find((y) => y.textContent.trim() === e)
        return x?.nextElementSibling?.textContent?.trim() || null
      }, etq)
      const stop = p.getByPlaceholder('Stop en pips').first()
      await r('Tu perfil: 1.000 USD y 1 % por operación. Arriesgas 10 USD.')
      await espera(p, 3.4)
      await marcar(p, stop)
      await r('Pon el Stop-loss a 25 pips…')
      await stop.click()
      await stop.pressSequentially('25', { delay: 350 })
      await espera(p, 0.8)
      const lote25 = exigir(await leer('Lote sugerido'), 'el lote con 25 pips')
      await r(`Stop-loss a 25 pips → ${lote25}.`)
      await espera(p, 3.4)
      await r('Ahora aleja el Stop-loss a 50 pips…')
      await stop.fill('')
      await stop.pressSequentially('50', { delay: 350 })
      await espera(p, 0.8)
      const lote50 = exigir(await leer('Lote sugerido'), 'el lote con 50 pips')
      const riesgo = exigir(await leer('Riesgo USD'), 'el riesgo en dólares')
      await desmarcar(p)
      await r(`Stop-loss a 50 pips → ${lote50}.`)
      await espera(p, 3.4)
      await r(`El lote cambió. Lo que arriesgas, no: siguen siendo ${riesgo}.`)
      await espera(p, 3.8)
      // La misma cuenta en el Analizador, con los datos reales de ese día. La
      // dirección es una cualquiera, solo para tener la tarjeta: el rótulo lo dice.
      await analizador(p, r)
      await r('En el Analizador es la misma cuenta. Se elige una dirección cualquiera, solo para ver los números.')
      await espera(p, 4.2)
      const fs = await filaLoc(p, es.an.stop)
      const stopTxt = exigir(await fila(p, es.an.stop), 'el Stop-loss de la tarjeta')
      const pipsAn = exigir(stopTxt.match(/\(([\d.,]+) pips\)/)?.[1], 'los pips del Stop-loss en la tarjeta')
      await llevar(p, fs.rotulo, 200)
      await marcar(p, fs.rotulo.locator('xpath=..'))
      await r(`Con los datos de hoy, el Stop-loss de EUR/USD queda a ${pipsAn} pips.`)
      await espera(p, 3.8)
      await desmarcar(p)
      const loteTxt = exigir(await fila(p, es.an.lote), 'el lote de la tarjeta')
      const fl = await filaLoc(p, es.an.lote)
      await marcar(p, fl.valor)
      if (/</.test(loteTxt)) {
        await r(`Con ese Stop-loss, el lote para arriesgar 10 USD sale por debajo de 0,01, el mínimo que deja abrir un bróker. La tarjeta lo avisa.`)
      } else {
        // El lote viene redondeado a 0,01: se dice así, sin afirmar que arriesga
        // exactamente lo pedido.
        const [loteAn, riesgoAn] = loteTxt.split(' · ')
        await r(`La tarjeta hace la misma cuenta con tu perfil: le sale ${loteAn} lotes, lo más cerca de ${exigir(riesgoAn, 'el riesgo de la tarjeta')} que se puede con lotes de 0,01.`)
      }
      await espera(p, 4.8)
      await desmarcar(p)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // ─── Módulo 3 ───────────────────────────────────────────────────────────────
  'm3-1': {
    desc: 'Video sin voz: dos maneras de cerrar el mismo mal día con 1.000 USD, y la pestaña Riesgo con los dos frenos de «Mi perfil de riesgo»: la pérdida máxima del día y las pérdidas seguidas, que se ponen antes, con la cabeza fría.',
    async correr(p, r) {
      await irA(p, 'Riesgo')
      await r('Casi nadie pierde la cuenta en una operación. Se pierde en un mal día.')
      await espera(p, 3.8)
      await r('Dos maneras de cerrar el mismo mal día, con 1.000 USD:')
      await espera(p, 3)
      await r('A: pierdes 10 y paras. Al día siguiente sigues con 990.')
      await espera(p, 3.6)
      await r('B: pierdes 10, abres otra con el doble para recuperar y pierdes 20; otra con 40, y pierdes. Te quedan 930.')
      await espera(p, 5.2)
      await r('B no tuvo peor suerte: tomó más decisiones con la cabeza caliente.')
      await espera(p, 3.8)
      const lim = p.getByLabel('Pérdida máxima en un día (%)').first()
      await llevar(p, lim, 140)
      const caja = lim.locator('xpath=..')
      await marcar(p, caja)
      await r('Por eso la regla de cuándo parar se escribe ANTES. Aquí pones tu pérdida máxima del día…')
      await espera(p, 4.4)
      await desmarcar(p)
      const seg = p.getByLabel('Pérdidas seguidas antes de parar').first()
      await marcar(p, seg.locator('xpath=..'))
      await r('…y cuántas pérdidas seguidas aguantas antes de parar.')
      await espera(p, 3.6)
      await desmarcar(p)
      await r('Si no sabes qué poner, la app te propone unos valores. El límite lo decides tú.')
      await espera(p, 3.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm4-1': {
    desc: 'Video sin voz: el Barrido con los datos reales de ese día. Se señalan las barras de fuerza de las ocho divisas, la más fuerte y la más débil, y se explica que cada una sale de compararla con las otras siete.',
    async correr(p, r) {
      await r('Un par son dos divisas. Si EUR/USD sube, ¿fue el euro o fue el dólar? El par solo no lo dice.')
      await espera(p, 4.6)
      const ranking = await rankingFuerza(p)
      const caja = p.locator('[data-ranking]')
      await llevar(p, caja, 120)
      await marcar(p, caja)
      await r('Por eso la app compara cada divisa contra las otras siete a la vez. Estas son las barras.')
      await espera(p, 4.2)
      await r(`Se mira cuánto cambió en ${VENTANAS_FUERZA.map((k) => `${k} ${k === 1 ? VELA1 : VELAN}`).join(', ')}, y se promedia contra las siete.`)
      await espera(p, 4.8)
      const [fuerte, debil] = [ranking[0], ranking[ranking.length - 1]]
      await r(`Hoy la más fuerte es ${fuerte[0]} y la más débil ${debil[0]}.`)
      await espera(p, 3.8)
      await desmarcar(p)
      await r('Es un resumen de lo que ya pasó. No dice que la fuerte vaya a seguir fuerte.')
      await espera(p, 4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm5-1': {
    desc: 'Video sin voz: el Analizador con los datos reales de ese día. Se señala la fila «Tendencia» con sus dos EMA y después las medias móviles, y se explica cómo decide la app si un par está en tendencia o en rango.',
    async correr(p, r) {
      const [c, l] = PERIODOS_MEDIAS.ema
      await analizador(p, r)
      await r(`Una media móvil es el precio promedio de las últimas velas. La app mira dos: la EMA ${c} y la EMA ${l}.`)
      await espera(p, 4.6)
      const f = await verHerramienta(p, es.an.h.tendencia, es.an.h.tendencia)
      const v = exigir(await fila(p, es.an.h.tendencia), 'la tendencia')
      await marcar(p, f.valor)
      await r(`EUR/USD, hoy: ${v}.`)
      await espera(p, 4.2)
      await r(`«Alcista» si el precio está por encima de la EMA ${c} y esta por encima de la EMA ${l}. Al revés, «Bajista». Si no, «Rango».`)
      await espera(p, 5.4)
      await desmarcar(p)
      const fm = await verHerramienta(p, es.an.h.medias, 'SMA 20')
      await marcar(p, fm.valor)
      await r(`«Medias móviles» enseña además las SMA ${PERIODOS_MEDIAS.sma.join(', ')} y las EMA ${PERIODOS_MEDIAS.ema.join(', ')}. Aquí cada vela es ${VELA1 === 'día' ? 'un día' : 'una hora'}.`)
      await espera(p, 5)
      await desmarcar(p)
      await r('Las medias miran hacia atrás: llegan tarde a los giros y no dicen qué va a pasar.')
      await espera(p, 4.4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm6-1': {
    desc: 'Video sin voz: el Barrido con los datos reales de ese día. Se señala la tarjeta «Lo que cuesta abrir la operación» y el spread de un par con dólar y el de un cruce.',
    async correr(p, r) {
      await r('Cada par tiene dos precios: el de venta (BID) y el de compra (ASK). La diferencia es el spread.')
      await espera(p, 4.6)
      const caja = cajaDe(p, 'Lo que cuesta abrir la operación')
      await llevar(p, caja, 20)
      await espera(p, 0.8)
      const mayor = exigir(await filaSpread(p, 'EUR/USD'), 'la fila de EUR/USD (¿puente apagado?)')
      await marcar(p, mayor.loc)
      await r(`EUR/USD: venta ${mayor.bid} y compra ${mayor.ask}. La diferencia, ${mayor.spread} pips, es lo que cuesta entrar.`)
      await espera(p, 5.4)
      await desmarcar(p)
      const cruce = exigir(await filaSpread(p, 'EUR/NZD'), 'la fila de EUR/NZD')
      await marcar(p, cruce.loc)
      await r(`EUR/NZD, un cruce: ${cruce.spread} pips. Los cruces suelen costar más que los pares con dólar.`)
      await espera(p, 5)
      await desmarcar(p)
      await r('Toda operación empieza perdiendo el spread. Y se abre de golpe con las noticias fuertes y de madrugada.')
      await espera(p, 5)
      await r('Son los precios de una cuenta real del desarrollador de la app. Los de tu bróker pueden ser otros.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm7-1': {
    desc: 'Video sin voz: el Barrido con el calendario real de la mañana del día de la grabación. Se abre la tarjeta «Calendario económico» y se señalan la hora, la divisa y cuánto suele mover una noticia.',
    reloj: relojCalendario,
    async correr(p, r) {
      await r(`Calendario real, con el reloj puesto el ${fechaReloj()}: así se veían las noticias que venían.`)
      await espera(p, 5)
      const t = tarjeta(p, 'Calendario económico')
      await llevar(p, t, 20)
      await abrirTarjeta(p, 'Calendario económico')
      await r('Son las publicaciones de datos económicos de las 8 divisas, en las próximas horas.')
      await espera(p, 4.4)
      const f = exigir(await filaNoticia(p), 'la primera noticia del calendario')
      await llevar(p, f.loc, 200)
      await marcar(p, f.loc)
      const imp = [es.calendario.alto, es.calendario.medio, es.calendario.feriado].find((x) => x && f.linea2.includes(x))
      await r(`${f.hora}: ${f.div}, «${f.titulo}».${imp ? ` Dice «${imp}».` : ''}`)
      await espera(p, 5.4)
      await desmarcar(p)
      await r('La hora es la de tu teléfono. «Mueve mucho» o «Mueve algo» dice cuánto suele sacudir el precio.')
      await espera(p, 5)
      await r('Minutos antes y después de una noticia fuerte el precio pega saltos y el spread se abre.')
      await espera(p, 4.6)
      await r('El calendario dice CUÁNDO puede haber sacudida, no hacia dónde se va a mover el precio.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm8-1': {
    desc: 'Video sin voz: el Diario de un usuario de ejemplo con dos operaciones abiertas que comparten el euro, y la tarjeta de «Riesgo concentrado» que sale sola.',
    consulta: '?diario=juntas',
    async correr(p, r) {
      await irA(p, 'Diario')
      await r('Un usuario de EJEMPLO con dos operaciones abiertas: compra EUR/USD y compra EUR/CHF.')
      await espera(p, 4.6)
      // La tarjeta del aviso no es `.card`: es la caja que envuelve su título.
      const caja = p.getByText(es.diario.riesgoConcentrado, { exact: true }).first().locator('xpath=..')
      await llevar(p, caja, 60)
      const texto = exigir(await caja.innerText().catch(() => null), 'la tarjeta de «Riesgo concentrado»')
      const m = exigir(texto.match(/Tienes (\d+) operaciones abiertas con ([A-Z]{3}) \(([^)]+)\)/), 'el aviso de riesgo concentrado')
      await marcar(p, caja)
      await r(`El Diario lo avisa solo: ${m[1]} operaciones abiertas con ${m[2]} (${m[3]}).`)
      await espera(p, 5)
      await r('No son dos apuestas: es una sola apuesta más grande al euro. Si el euro cae, pierden las dos.')
      await espera(p, 5)
      await desmarcar(p)
      await r('Arriesgando el 1 % en cada una, la idea «el euro sube» tiene en juego el 2 %.')
      await espera(p, 4.6)
      await r('El aviso no dice cuál cerrar ni que estén mal: dice que dependen de lo mismo.')
      await espera(p, 4.4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // ─── Módulo 9 ───────────────────────────────────────────────────────────────
  'm9-1': {
    desc: 'Video sin voz: el Analizador con los datos reales de ese día. Se elige un par sin dirección (la tarjeta pide elegirla), después COMPRA y VENTA, y se ve cómo el Stop-loss y el Take-profit se dan la vuelta.',
    async correr(p, r) {
      await analizador(p, r, { conLado: false })
      await r('El Analizador tiene cuatro pasos: el par, tu dirección, cómo poner el Stop-loss y qué herramientas ver.')
      await espera(p, 4.6)
      const sinLado = p.getByText(es.an.motivo.sinLado, { exact: true }).first()
      exigir(await sinLado.count(), 'el aviso de la tarjeta sin dirección')
      await llevar(p, sinLado, 200)
      await marcar(p, sinLado)
      await r(`Con el par elegido y sin dirección, la tarjeta solo dice: «${es.an.motivo.sinLado}»`)
      await espera(p, 4.6)
      await desmarcar(p)
      await r('La dirección no la elige la app, a propósito: sería una señal más, y sus señales todavía son experimentos.')
      await espera(p, 5)
      const niveles = async () => ({
        stop: exigir(await fila(p, es.an.stop), 'el Stop-loss de la tarjeta'),
        tp: exigir(await fila(p, es.an.objetivo), 'el Take-profit de la tarjeta'),
        entrada: exigir(await fila(p, es.an.entrada), 'la entrada de la tarjeta'),
      })
      for (const [lado, texto] of [['COMPRA', (n) => `COMPRA: entrada ${n.entrada}. Stop-loss ${n.stop}, por DEBAJO. Take-profit ${n.tp}, por ENCIMA.`], ['VENTA', (n) => `VENTA: se dan la vuelta. Stop-loss ${n.stop}, por ENCIMA. Take-profit ${n.tp}, por DEBAJO.`]]) {
        await llevar(p, p.getByText(es.an.paso2, { exact: false }).first(), 20)
        const b = p.locator('main button', { hasText: new RegExp(`^${lado}$`) }).first()
        await marcar(p, b)
        await b.click()
        await espera(p, 1)
        await desmarcar(p)
        const fs = await filaLoc(p, es.an.stop)
        await llevar(p, fs.rotulo, 200)
        await marcar(p, fs.rotulo.locator('xpath=..'))
        await r(texto(await niveles()))
        await espera(p, 5.4)
        await desmarcar(p)
        if (lado === 'COMPRA') {
          // El lote se enseña con la primera dirección: con la otra el
          // Stop-loss puede quedar tan lejos que el lote sale por debajo de
          // 0,01 y se lee «0.00», que confunde más de lo que enseña.
          const lote = exigir(await fila(p, es.an.lote), 'el lote de la tarjeta')
          const fl = await filaLoc(p, es.an.lote)
          await marcar(p, fl.valor)
          await r(`El lote sale del perfil de riesgo del usuario de EJEMPLO: ${lote}. Si cambia la distancia del Stop-loss, el lote se ajusta para arriesgar lo mismo.`)
          await espera(p, 5.2)
          await desmarcar(p)
        }
      }
      await r('La tarjeta dice dónde quedan los niveles si eliges esa dirección. No dice si la dirección es buena.')
      await espera(p, 4.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'm10-1': {
    desc: 'Video sin voz: el Analizador con los datos reales de ese día. Se arma una compra, se pulsa «Practicar esta operación (sin dinero)» y se va al Diario: la operación sale en «Modo práctica» como abierta, con sus niveles, y se abre su gráfica.',
    async correr(p, r) {
      await analizador(p, r)
      const entrada = exigir(await fila(p, es.an.entrada), 'la entrada de la tarjeta')
      const stop = exigir(await fila(p, es.an.stop), 'el Stop-loss de la tarjeta')
      const tp = exigir(await fila(p, es.an.objetivo), 'el Take-profit de la tarjeta')
      await r(`Un usuario de EJEMPLO arma una compra de EUR/USD en el Analizador, con los datos reales de ese día: entrada ${entrada}, Stop-loss ${stop}, Take-profit ${tp}.`)
      await espera(p, 5.6)
      const prac = p.locator('main button', { hasText: es.an.practicar }).first()
      exigir(await prac.count(), 'el botón de practicar')
      await llevar(p, prac, 300)
      await marcar(p, prac)
      await r(`En vez de abrirla en su bróker, pulsa «${es.an.practicar}».`)
      await espera(p, 4)
      // Mientras el precio se conecta, el botón espera: no se guarda con un precio que va a cambiar.
      await p.waitForFunction((txt) => { const b = [...document.querySelectorAll('main button')].find((x) => x.textContent.includes(txt)); return b && !b.disabled }, es.an.practicar, { timeout: 20000 })
      await prac.click()
      await espera(p, 1.2)
      await desmarcar(p)
      const ok = p.getByText(es.an.practicaOk, { exact: false }).first()
      exigir(await ok.count(), 'el mensaje de práctica guardada')
      await marcar(p, ok.locator('xpath=..'))
      await r(`La tarjeta lo confirma: «${es.an.practicaOk}»`)
      await espera(p, 4.6)
      await desmarcar(p)
      await p.locator('main button', { hasText: es.an.practicaVer }).first().click()
      await espera(p, 1.4)
      await abrirTarjeta(p, es.prac.titulo)
      const aviso = p.getByText(es.prac.aviso, { exact: true }).first()
      await llevar(p, aviso, 160)
      await marcar(p, aviso)
      await r('En el Diario, «Modo práctica». Primero el aviso: esto no es dinero real ni una señal, y el resultado no se puede cambiar a mano.')
      await espera(p, 5.4)
      await desmarcar(p)
      const filaAb = await filaPractica(p, 'EUR/USD', es.prac.esperando)
      await llevar(p, filaAb.loc, 200)
      await marcar(p, filaAb.loc)
      await r(`Sale en «Abiertas» con sus niveles (${filaAb.niveles}) y dice «${es.prac.esperando}». Desde ahora la app la sigue sola con los precios reales.`)
      await espera(p, 6)
      await desmarcar(p)
      const ver = filaAb.loc.locator('button', { hasText: es.prac.grafVer }).first()
      await ver.click()
      await espera(p, 1.4)
      const sinVelas = await p.getByText(es.prac.grafSinDatos, { exact: true }).count()
      const graf = filaAb.loc.locator('svg').first()
      if (!sinVelas && (await graf.count())) {
        await llevar(p, graf, 160)
        await marcar(p, graf)
        await r('«Ver la gráfica»: las mismas velas con las que la app decide si ganó o perdió, con la entrada, el Stop-loss y el Take-profit encima.')
      } else {
        await r('La gráfica sale en cuanto el barrido publique las velas de nuevo.')
      }
      await espera(p, 5.6)
      await desmarcar(p)
      await r(APP === 'swing'
        ? 'La revisa cada 15 minutos con las velas diarias del barrido, que se publica dos veces al día. Solo cuentan las velas que empiezan después de crearla.'
        : 'La revisa cada 15 minutos con las velas de una hora del barrido. Solo cuentan las velas que empiezan después de crearla.')
      await espera(p, 6)
      await r('Si una misma vela toca el Stop-loss y el Take-profit, cuenta como perdida: la vela no dice cuál pasó primero y se elige el peor caso.')
      await espera(p, 5.6)
      const borrar = filaAb.loc.locator(`button[aria-label="${es.diario.borrar}"]`).first()
      await llevar(p, filaAb.loc, 200)
      await marcar(p, borrar)
      await r('Mientras está abierta se puede borrar. Una vez resuelta, ganada o perdida, ya no: así el acierto de la práctica no miente.')
      await espera(p, 5.6)
      await desmarcar(p)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm11-1': {
    desc: 'Video sin voz: el Analizador con los datos reales de ese día. Se lee el R/B de la tarjeta y se calcula el acierto que haría falta para no perder; después se cambia el método del Stop-loss a la vara neutra y se ve cómo cambia ese número.',
    async correr(p, r) {
      await analizador(p, r)
      await r('Un acierto solo no dice si una forma de operar gana. Depende de cuánto se gana al acertar y cuánto se pierde al fallar.')
      await espera(p, 5.4)
      const leerRb = async () => {
        const t = exigir(await fila(p, 'R/B'), 'el R/B de la tarjeta')
        const m = exigir(t.replace(/\s/g, '').match(/^1:([\d.]+)$/), `un R/B legible («${t}»)`)
        return Number(m[1])
      }
      const rb1 = await leerRb()
      const f1 = await filaLoc(p, 'R/B')
      await llevar(p, f1.rotulo, 230)
      await marcar(p, f1.valor)
      await r(`Esta tarjeta de EUR/USD tiene un R/B de 1:${coma(rb1)}. El acierto que haría falta para no perder: 1 ÷ (1 + ${coma(rb1)}) = ${aciertoDeEquilibrio(rb1)} %.`)
      await espera(p, 6.4)
      await desmarcar(p)
      await llevar(p, p.getByText(es.an.paso3 || '3 ·', { exact: false }).first(), 20)
      const b = await chip(p, es.an.metodo.simetrica)
      await marcar(p, b)
      await r(`Ahora el método «${es.an.metodo.simetrica}»: el Stop-loss y el Take-profit a la misma distancia.`)
      await espera(p, 4.2)
      await desmarcar(p)
      const rb2 = await leerRb()
      const f2 = await filaLoc(p, 'R/B')
      await llevar(p, f2.rotulo, 230)
      await marcar(p, f2.valor)
      await r(`R/B 1:${coma(rb2)}. Ahora hace falta acertar más del ${aciertoDeEquilibrio(rb2)} % para no perder.`)
      await espera(p, 5.4)
      await desmarcar(p)
      await r(rb1 > rb2
        ? `Con el Take-profit más lejos (1:${coma(rb1)}) basta acertar menos, pero también se acierta menos. Ninguna de las dos es «la buena».`
        : `Con el Take-profit más cerca (1:${coma(rb1)}) hace falta acertar más, aunque también se acierta más. Ninguna de las dos es «la buena».`)
      await espera(p, 6.2)
      await r('Un porcentaje de acierto solo dice algo al lado de ese número. Y antes de costes: el spread y el swap lo suben un poco.')
      await espera(p, 5.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  'm12-1': {
    desc: 'Video sin voz: el Diario de un usuario de ejemplo, al que se le sube un informe de EJEMPLO (operaciones inventadas). Se leen las que entrarán, el resultado total con swap y comisión, la línea que se salta y las primeras filas. Se cancela sin guardar.',
    async correr(p, r) {
      await irA(p, 'Diario')
      const caja = p.locator('#importar-broker')
      exigir(await caja.count(), 'la tarjeta de importar')
      await llevar(p, caja, 120)
      await marcar(p, caja)
      await r(`«${es.importar.titulo}»: la app solo lee el archivo que subes. No se conecta a tu bróker ni te pide contraseñas.`)
      await espera(p, 6)
      await desmarcar(p)
      await abrirTarjeta(p, es.importar.titulo)
      await espera(p, 1)
      await caja.locator('input[type=file]').setInputFiles({ name: 'informe-de-ejemplo.csv', mimeType: 'text/csv', buffer: Buffer.from(INFORME_EJEMPLO) })
      await espera(p, 1.2)
      const txt = (await caja.innerText()).replace(/\s+/g, ' ')
      const n = exigir(txt.match(/(\d+) operaciones nuevas entrarán/), 'cuántas entran')[1]
      const total = exigir(txt.match(/con swap y comisión\): ([+−-]?[\d.]+)/), 'el resultado total')[1]
      const eu = exigir(txt.match(/EUR\/USD Compra \S+ ([+−-]?[\d.]+)/), 'la fila de EUR/USD')[1]
      exigir(/Se saltó una operación/.test(txt), 'el aviso de la línea saltada')
      await llevar(p, caja.getByText('informe-de-ejemplo.csv').first(), 100)
      await r(`Un informe de EJEMPLO, con operaciones inventadas: entrarían ${n} operaciones nuevas.`)
      await espera(p, 5)
      const aviso = caja.getByText(/Se saltó una operación/).first()
      await marcar(p, aviso)
      await r('La línea del oro se salta con un aviso: la app no analiza oro, índices ni acciones.')
      await espera(p, 5.4)
      await desmarcar(p)
      const fEu = caja.getByText('EUR/USD', { exact: true }).first().locator('xpath=..')
      await marcar(p, fEu)
      await r(`EUR/USD: en el informe, el precio dio +40.00, el swap −3.20 y la comisión −1.50. Entra ${eu}: el neto.`)
      await espera(p, 6.4)
      await desmarcar(p)
      const fTot = caja.getByText(es.importar.resultadoTotal).first()
      await marcar(p, fTot)
      await r(`Resultado total, con swap y comisión: ${total}. Nada se guarda hasta que lo confirmes.`)
      await espera(p, 6)
      await desmarcar(p)
      const cancelar = caja.getByRole('button', { name: es.importar.cancelar })
      await marcar(p, cancelar)
      await espera(p, 1.4)
      await cancelar.click()
      await desmarcar(p)
      await r('Se cancela: no se guardó nada. Si subes el mismo informe otra vez, las que ya estaban no se repiten.')
      await espera(p, 5.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
}
const ESCENAS = { ...ESCENAS_GRATIS, ...(PAGO ?? {}) }

// `modo`: null (sin voz, como siempre) · { textos: true } (apunta lo que dice
// cada rótulo para generar la voz) · { voz, salida } (graba con esa voz y deja
// el video con sonido en `salida`). Ver `voz.mjs`.
async function grabar(datos, id, modo = null) {
  const escena = ESCENAS[id] || ESCENAS_HERRAMIENTAS[id]
  if (!escena) throw new Error(`No hay escena «${id}»`)
  const tmp = join(datos, '..', `grabando-${id}`)
  await rm(tmp, { recursive: true, force: true })
  const reloj = escena.reloj ? await escena.reloj(datos) : null
  // Las duraciones de los audios se miden ANTES de abrir el navegador: son
  // cientos de archivos, y medirlos con el video ya grabando dejaba la app
  // quieta en el Barrido casi medio minuto al principio de cada video.
  const dur = modo?.voz ? duraciones(modo.voz, await leerTextos()) : null
  // `t0` (el cero de los audios) lo mide `abrir` con el reloj de verdad.
  const { b, ctx, p, errores, t0 } = await abrir(chromium, { datos, video: tmp, consulta: escena.consulta || '', reloj })
  const r = rotuloConVoz(p, await ponerRotulo(p), dur, modo?.pron)
  await escena.correr(p, r, datos)
  await r.terminar()
  await ctx.close()
  await b.close()
  if (errores.length) throw new Error(`${id}: errores en la página: ${errores.join(' · ')}`)
  if (modo?.textos) {
    const n = await apuntarTextos(r.log)
    console.log(`✓ ${id}: ${r.log.length} rótulos apuntados (${n} textos en total)`)
    for (const x of r.log) console.log(`   ${x.id}  ${x.voz}`)
    await rm(tmp, { recursive: true, force: true })
    return
  }
  const [crudo] = (await readdir(tmp)).filter((f) => f.endsWith('.webm'))
  const entrada = join(tmp, crudo)
  // El primer segundo es la app cargando: fuera.
  const CORTE = 1.2
  const corte = ['-ss', String(CORTE)]
  // Con voz y sin --salida, el video con voz SUSTITUYE al de la app.
  const dest = modo?.voz && modo.salida ? join(modo.salida, `${id}-${modo.voz}`) : join(VIDEOS, id)
  const mudo = modo?.voz ? join(tmp, 'mudo') : dest
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...corte, '-i', entrada, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '40', '-row-mt', '1', '-an', `${mudo}.webm`])
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...corte, '-i', entrada, '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${mudo}.mp4`])
  if (modo?.voz) {
    for (const ext of ['webm', 'mp4']) mezclar({ video: `${mudo}.${ext}`, salida: `${dest}.${ext}`, voz: modo.voz, log: r.log, t0, corte: CORTE })
  }
  await rm(tmp, { recursive: true, force: true })
  console.log(`✓ ${id}${modo?.voz ? ` con la voz ${modo.voz} → ${dest}.mp4` : ''}`)
}

const args = process.argv.slice(2)
if (args[0] === '--bajar') {
  await bajar(exigir(args[1], 'la carpeta de datos'))
} else if (args[0] === '--descripciones') {
  for (const [id, e] of Object.entries(ESCENAS)) console.log(id, '→', e.desc)
} else {
  // Opciones: --textos (apunta los rótulos para la voz) · --voz <voz> [--salida <carpeta>]
  // (sin --salida, el video con voz sustituye al de public/curso/videos)
  // · --pronunciacion fonetica|natural (la misma al apuntar y al grabar).
  const opc = {}
  const resto = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--textos') opc.textos = true
    else if (args[i] === '--voz') opc.voz = args[++i]
    else if (args[i] === '--salida') opc.salida = args[++i]
    else if (args[i] === '--pronunciacion') opc.pron = args[++i]
    else resto.push(args[i])
  }
  const datos = exigir(resto[0], 'la carpeta de datos (node grabar.mjs <carpeta> [ids])')
  // Sin ids, todas las de ESTA app: las de herramientas que solo existen en la
  // otra (el oro, el COT y la correlación son de swing) se saltan.
  const deEstaApp = HERRAMIENTAS.filter((h) => h.apps.includes(APP)).map((h) => h.id)
  const ids = resto.length > 1 ? resto.slice(1) : [...Object.keys(ESCENAS), ...Object.keys(ESCENAS_HERRAMIENTAS).filter((id) => deEstaApp.includes(id))]
  const modo = opc.textos || opc.voz ? opc : null
  for (const id of ids) await grabar(datos, id, modo)
}

export { ESCENAS }
