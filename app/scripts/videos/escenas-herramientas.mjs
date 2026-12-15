// Las escenas de los videos de HERRAMIENTAS (2026-11-20). Gemelo.
//
// Néstor: «que los videos de intradía sean lo que corresponde a ella y así
// para swing». Por eso este archivo es el MISMO en las dos apps y se graba en
// cada una: lo que se ve es la app en la que se graba, con sus datos. Lo que
// una herramienta dice distinto en cada app (velas de un día o de una hora) se
// lee de `APP`, nunca se copia de la otra.
//
// Qué herramientas tiene cada app lo dice el catálogo
// (`src/lib/curso/herramientas.js`, gemelo): una escena aquí sin entrada allí,
// o al revés, lo canta `prueba-curso.mjs`.
//
// ⚠️ LAS MISMAS REGLAS QUE LAS LECCIONES: ningún rótulo dice que algo se compre
// o se venda, ni hacia dónde irá el precio; los números se LEEN de la pantalla
// al grabar (si uno no aparece, la escena falla en vez de inventarlo), y todas
// terminan con el aviso de que es formación y no una señal.
import { APP } from '../../src/lib/identidad.js'
import es from '../../src/lib/i18n/textos/es.js'
import { abrirTarjeta, chip, desmarcar, espera, exigir, fila, filaLoc, FIN, irA, irAExperimentos, llevar, marcar, tarjeta } from './banco.mjs'
import { LIMITE_DIARIO } from '../../src/lib/qwen.js'
import { OPS_PARA_CREER } from '../../src/lib/sombra.js'
import { HORAS_RESPUESTA } from '../../src/lib/soporte.js'

const VELA = APP === 'swing' ? 'un día' : 'una hora'
const VELAS = APP === 'swing' ? 'días' : 'horas'

// Abre el Analizador con un par y una dirección, solo para tener la tarjeta.
// Exportada (y `verHerramienta`) para las escenas de las lecciones del curso.
export async function analizador(p, r, { par = 'EUR/USD', conLado = true } = {}) {
  await irA(p, 'Analizar')
  await p.locator('main select.field').first().selectOption(par)
  await espera(p, 0.6)
  if (conLado) {
    await p.locator('main button', { hasText: /^COMPRA$/ }).first().click()
    await espera(p, 0.8)
  }
}

// Enciende una herramienta del Analizador y lleva la pantalla a su fila.
export async function verHerramienta(p, nombre, rotulo) {
  await llevar(p, p.getByText(es.an.paso4 || '4 · QUÉ HERRAMIENTAS VER', { exact: false }).first(), 20)
  const b = await chip(p, nombre)
  await marcar(p, b)
  await espera(p, 1.2)
  await desmarcar(p)
  const f = await filaLoc(p, rotulo)
  await llevar(p, f.rotulo, 230)
  return f
}

// Enciende una herramienta que sale como BLOQUE (con su título encima, como
// Fibonacci o el FVG) y devuelve el bloque y su texto.
async function verBloque(p, nombre, titulo = nombre) {
  await llevar(p, p.getByText(es.an.paso4 || '4 · QUÉ HERRAMIENTAS VER', { exact: false }).first(), 20)
  const b = await chip(p, nombre)
  await marcar(p, b)
  await espera(p, 1.2)
  await desmarcar(p)
  const texto = await p.evaluate((tt) => {
    const t = [...document.querySelectorAll('main span')].find((x) => x.children.length === 0 && x.textContent.trim() === tt && !x.closest('button'))
    if (!t) return null
    t.parentElement.dataset.bloque = '1'
    return t.parentElement.innerText
  }, titulo)
  exigir(texto, `el bloque «${titulo}»`)
  const loc = p.locator('[data-bloque]')
  await llevar(p, loc, 150)
  return { loc, texto }
}

export const ESCENAS_HERRAMIENTAS = {
  'h-barrido': {
    async correr(p, r) {
      await r('El Barrido: la primera pantalla. Te dice en segundos qué divisas están fuertes y cuáles débiles.')
      await espera(p, 4.2)
      const ranking = await p.evaluate(() => {
        const caja = [...document.querySelectorAll('main div')].find((d) => d.children.length === 8 && [...d.children].every((c) => /^[A-Z]{3}\s+\d/.test(c.innerText.trim())))
        if (!caja) return null
        caja.dataset.ranking = '1'
        return [...caja.children].map((c) => c.innerText.trim().split(/\s+/))
      })
      exigir(ranking, 'el ranking de fuerza')
      const caja = p.locator('[data-ranking]')
      await llevar(p, caja, 120)
      await marcar(p, caja)
      const [fuerte, debil] = [ranking[0], ranking[ranking.length - 1]]
      await r(`Cada divisa se compara contra las otras 7, de 0 a 10. Hoy la más fuerte es ${fuerte[0]} (${fuerte[1]}) y la más débil ${debil[0]} (${debil[1]}).`)
      await espera(p, 5)
      await desmarcar(p)
      await p.mouse.wheel(0, 300)
      await espera(p, 0.9)
      await r('Debajo, cada par con su tendencia y su RSI de hoy.')
      await espera(p, 3.6)
      await r('Si un par lleva una dirección al lado, es la de un experimento que la app mide. No es una señal para copiar.')
      await espera(p, 4.6)
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      await espera(p, 0.8)
      await r(`Arriba siempre dice de cuándo son los datos: aquí cada vela es ${VELA}.`)
      await espera(p, 4)
      await r('El Barrido te dice dónde mirar. Qué hacer con eso lo decides tú.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-analizador': {
    async correr(p, r) {
      await irA(p, 'Analizar')
      await r('El Analizador junta todas las herramientas de la app para el par que tú elijas.')
      await espera(p, 4)
      await r('Paso 1: el par.')
      await p.locator('main select.field').first().selectOption('EUR/USD')
      await espera(p, 2)
      const lado = p.locator('main button', { hasText: /^COMPRA$/ }).first()
      await marcar(p, lado)
      await r('Paso 2: la dirección. La eliges TÚ: la app no la elige por ti.')
      await espera(p, 3)
      await lado.click()
      await desmarcar(p)
      await espera(p, 0.8)
      await r('Paso 3: cómo poner el Stop-loss. Hay tres maneras, y la tarjeta cambia con cada una.')
      await espera(p, 4)
      const rb = p.locator('main').getByText('R/B', { exact: true }).first()
      await llevar(p, rb, 200)
      const sl = exigir(await fila(p, es.an.stop), 'el Stop-loss')
      const tp = exigir(await fila(p, es.an.objetivo), 'el Take-profit')
      const rr = exigir(await fila(p, 'R/B'), 'el R/B')
      const lote = exigir(await fila(p, es.an.lote), 'el lote')
      await marcar(p, rb.locator('xpath=..'))
      await r(`Stop-loss ${sl}, Take-profit ${tp}, R/B ${rr}.`)
      await espera(p, 4.2)
      await r(`Y el lote para arriesgar lo que dice tu perfil: ${lote}.`)
      await espera(p, 3.8)
      await desmarcar(p)
      await p.mouse.wheel(0, 380)
      await espera(p, 0.9)
      await r('Paso 4: qué herramientas ver. Cada una sale debajo con su número de hoy.')
      await espera(p, 4)
      await r('Y puedes guardar tus herramientas en una plantilla para la próxima vez.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-rsi': {
    async correr(p, r) {
      await analizador(p, r)
      await r('El RSI mide si el precio subió o bajó con mucha fuerza últimamente. Va de 0 a 100.')
      await espera(p, 4.2)
      const f = await verHerramienta(p, es.an.h.rsi, es.an.h.rsi)
      const v = exigir(await fila(p, es.an.h.rsi), 'el RSI')
      await marcar(p, f.valor)
      await r(`EUR/USD, hoy: RSI ${v}. Aquí cada vela es ${VELA} y el RSI usa las últimas 14.`)
      await espera(p, 4.4)
      await desmarcar(p)
      await r('Por encima de 70 se suele decir que subió con mucha fuerza; por debajo de 30, que cayó con mucha fuerza.')
      await espera(p, 4.8)
      await r('Ojo: un RSI alto NO dice que vaya a bajar, ni uno bajo que vaya a subir. Puede seguir así días.')
      await espera(p, 4.6)
      await r('El RSI es un dato para mirar, no una orden: no te dice qué hacer.')
      await espera(p, 3.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-atr': {
    async correr(p, r) {
      await analizador(p, r)
      await r(`El ATR mide cuánto se mueve el par en una vela normal. Aquí cada vela es ${VELA}.`)
      await espera(p, 4.2)
      const f = await verHerramienta(p, es.an.h.atr, es.an.h.atr)
      const v = exigir(await fila(p, es.an.h.atr), 'el ATR')
      await marcar(p, f.valor)
      await r(`EUR/USD, hoy: ${v}. O sea, eso es lo que suele recorrer en ${VELA}.`)
      await espera(p, 4.4)
      await desmarcar(p)
      await r('Sirve para poner el Stop-loss: uno más corto que el ATR lo puede tocar el movimiento normal del par.')
      await espera(p, 4.8)
      await r('Por eso los métodos de Stop-loss del Analizador salen del ATR.')
      await espera(p, 3.6)
      await r('El ATR no dice hacia dónde irá el precio. Solo cuánto se mueve.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-medias': {
    async correr(p, r) {
      await analizador(p, r)
      await r('Las medias móviles: el precio promedio de las últimas velas. Sirven para ver la tendencia de un vistazo.')
      await espera(p, 4.4)
      const f = await verHerramienta(p, es.an.h.medias, 'SMA 20')
      const v = exigir(await fila(p, 'SMA 20'), 'la SMA 20')
      await marcar(p, f.valor)
      await r(`SMA 20 de EUR/USD: ${v}.`)
      await espera(p, 4.2)
      await r(`SMA es la media simple. EMA da más peso a las velas recientes. Aquí 20 velas son 20 ${VELAS}.`)
      await espera(p, 4.6)
      await desmarcar(p)
      await r('Si el precio está por encima de sus medias, viene subiendo; por debajo, viene bajando.')
      await espera(p, 4.2)
      await r('Eso es lo que YA pasó. Que esté por encima no dice que vaya a seguir subiendo.')
      await espera(p, 4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-bollinger': {
    async correr(p, r) {
      await analizador(p, r)
      await r('Las bandas de Bollinger: una media de 20 velas con una banda arriba y otra abajo, a 2 desviaciones.')
      await espera(p, 4.6)
      const f = await verHerramienta(p, es.an.h.bollinger, es.an.bandaArriba)
      const arriba = exigir(await fila(p, es.an.bandaArriba), 'la banda de arriba')
      const abajo = exigir(await fila(p, es.an.bandaAbajo), 'la banda de abajo')
      const pb = exigir(await fila(p, '%B'), 'el %B')
      await marcar(p, f.valor)
      await r(`Hoy: banda de arriba ${arriba}, banda de abajo ${abajo}.`)
      await espera(p, 4)
      await r(`El %B dice dónde está el precio entre las dos: 0 es la de abajo, 1 la de arriba. Hoy: ${pb}.`)
      await espera(p, 4.8)
      await desmarcar(p)
      await r(APP === 'swing' ? 'Que el precio toque una banda NO dice que vaya a darse la vuelta. Esta app lo mide como experimento.' : 'Que el precio toque una banda NO dice que vaya a darse la vuelta. Es un dato para mirar, no una orden.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-calendario': {
    async correr(p, r) {
      await r('El calendario económico: las noticias que pueden mover el precio en las próximas 48 horas.')
      await espera(p, 4.4)
      const t = tarjeta(p, 'Calendario económico')
      await llevar(p, t, 20)
      await marcar(p, t)
      await espera(p, 1.2)
      await abrirTarjeta(p, 'Calendario económico')
      await desmarcar(p)
      await r('Cada noticia va con su divisa, su hora (la de tu teléfono) y cuánto suele mover el precio.')
      await espera(p, 4.6)
      const boton = p.getByRole('button', { name: /Qué significa/ }).first()
      if (await boton.count()) {
        await llevar(p, boton, 260)
        await marcar(p, boton)
        await r('Si no entiendes una, toca «¿Qué significa?» y te la explica en palabras sencillas.')
        await espera(p, 3)
        await boton.click()
        await desmarcar(p)
        await espera(p, 0.6)
        await p.mouse.wheel(0, 220)
        await espera(p, 3.4)
      } else {
        await r('Hoy no hay noticias importantes en las próximas 48 horas, y la tarjeta lo dice.')
        await espera(p, 4)
      }
      await r('El calendario dice CUÁNDO puede haber sacudida, nunca hacia dónde.')
      await espera(p, 4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-tasas': {
    async correr(p, r) {
      await r('Las tasas de interés de los 8 bancos centrales, y de qué lado juega el swap.')
      await espera(p, 4.2)
      const t = tarjeta(p, 'Tasas de interés y swap')
      await llevar(p, t, 20)
      await abrirTarjeta(p, 'Tasas de interés y swap')
      await r('El swap es lo que se paga o se cobra cada noche que la operación sigue abierta.')
      await espera(p, 4.4)
      await p.mouse.wheel(0, 320)
      await espera(p, 0.9)
      await r('Sale de la diferencia entre las tasas de las dos divisas del par.')
      await espera(p, 3.8)
      await r('Ojo: la diferencia de tasas NO es tu swap. Tu bróker le suma su margen, y ese margen no lo publica nadie.')
      await espera(p, 5)
      await r('Cada tasa va con la fecha de su dato, que casi nunca es la de hoy: así sabes de cuándo es.')
      await espera(p, 4.2)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-spread': {
    async correr(p, r) {
      await r('Lo que cuesta abrir una operación: el spread, con los precios de una cuenta real del desarrollador.')
      await espera(p, 4.4)
      const caja = p.locator('.card', { hasText: 'Lo que cuesta abrir la operación' }).last()
      await llevar(p, caja, 20)
      await r('Para cada par: precio de venta (BID), precio de compra (ASK) y la diferencia, que es el spread, en pips.')
      await espera(p, 4.6)
      const encab = caja.getByText(es.vivo.actividad, { exact: true }).first()
      if (await encab.count()) {
        await marcar(p, encab)
        await r('La última columna es la ACTIVIDAD: cuántas veces cambió el precio hoy en ese bróker.')
        await espera(p, 4.6)
        await desmarcar(p)
        await r('No es volumen y no dice hacia dónde: dice dónde hay gente ahora mismo.')
        await espera(p, 4.2)
      }
      await r('El spread y la actividad son de una cuenta real del desarrollador. Los de tu bróker pueden ser otros.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-noticias': {
    async correr(p, r) {
      await r('Las noticias de los bancos centrales: lo último que publicaron la Fed, el BCE, el Banco de Nueva Zelanda e ING.')
      await espera(p, 4.6)
      const t = tarjeta(p, 'Noticias de los bancos centrales')
      await llevar(p, t, 20)
      await marcar(p, t)
      await espera(p, 1)
      await abrirTarjeta(p, 'Noticias de los bancos centrales')
      await desmarcar(p)
      await r('Primero el aviso: una noticia dice qué pasó y cuándo, nunca hacia dónde va el precio.')
      await espera(p, 4.4)
      const enlace = p.locator('main a[target="_blank"]').first()
      if (await enlace.count()) {
        await llevar(p, enlace, 220)
        await marcar(p, enlace.locator('xpath=ancestor::*[self::div or self::li][1]'))
        await r('Cada titular lleva delante el código de su divisa, y debajo de qué fuente es y de qué fecha.')
        await espera(p, 4.6)
        await desmarcar(p)
        await r('Van tal cual los publica cada fuente, en su idioma. Al tocarlo se abre la noticia completa en su página.')
        await espera(p, 4.6)
      } else {
        await r('Hoy no hay titulares nuevos, y la tarjeta lo dice.')
        await espera(p, 3.6)
      }
      await r('Sirven para saber qué acaba de decir un banco central antes de operar su divisa. Qué hacer con eso lo decides tú.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-niveles': {
    async correr(p, r) {
      await analizador(p, r)
      await r(`El soporte y la resistencia: el mínimo y el máximo de las últimas 20 velas. Aquí son 20 ${VELAS}.`)
      await espera(p, 4.6)
      const f = await verHerramienta(p, es.an.h.niveles, es.an.h.niveles)
      const sr = exigir(await fila(p, es.an.h.niveles), 'el soporte y la resistencia')
      const [sop, res] = sr.split('·').map((x) => x.trim())
      await marcar(p, f.valor)
      await r(`EUR/USD: soporte ${sop}, resistencia ${res}.`)
      await espera(p, 4.2)
      await desmarcar(p)
      const b = await chip(p, es.an.h.pivote)
      await marcar(p, b)
      await espera(p, 1.2)
      await desmarcar(p)
      const fp = await filaLoc(p, es.an.h.pivote)
      await llevar(p, fp.rotulo, 230)
      const pv = exigir(await fila(p, es.an.h.pivote), 'el pivote')
      await marcar(p, fp.valor)
      await r(`El pivote sale ${APP === 'swing' ? 'del día anterior' : 'de las 24 horas anteriores'}: ${pv}. S1 es un nivel por debajo y R1 uno por encima.`)
      await espera(p, 5)
      await desmarcar(p)
      await r('Son los sitios donde el precio frenó antes. Que haya frenado ahí NO quiere decir que vuelva a frenar.')
      await espera(p, 4.6)
      await r('Un nivel te dice dónde mirar, no qué hacer cuando el precio llegue.')
      await espera(p, 3.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-compresion': {
    async correr(p, r) {
      await analizador(p, r)
      await r('La compresión compara cuánto se mueve el par ahora con cuánto se movía antes.')
      await espera(p, 4.2)
      const f = await verHerramienta(p, es.an.h.compresion, es.an.h.compresion)
      const v = exigir(await fila(p, es.an.h.compresion), 'la compresión')
      await marcar(p, f.valor)
      await r(`EUR/USD, hoy: ${v}.`)
      await espera(p, 3.8)
      await desmarcar(p)
      await r('Por debajo de 1, el par se mueve menos que antes: está apretado. Por encima de 1, se mueve más.')
      await espera(p, 4.6)
      await r('La palabra de al lado dice qué tan raro es ese número para este par. El número es el dato.')
      await espera(p, 4.4)
      await r('Que esté apretado NO dice hacia qué lado se va a soltar, ni cuándo.')
      await espera(p, 4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-fibonacci': {
    async correr(p, r) {
      await analizador(p, r)
      await r('Fibonacci: unos niveles que salen del último movimiento de las últimas 20 velas.')
      await espera(p, 4.2)
      const { loc, texto } = await verBloque(p, es.an.h.fibonacci)
      await marcar(p, loc)
      if (texto.includes(es.an.fibChico)) {
        await r('Hoy el movimiento es demasiado pequeño, y la app no dibuja los niveles: no significarían nada.')
        await espera(p, 4.6)
      } else {
        const mov = exigir(texto.match(/(\d[\d.,]*)\s*→\s*(\d[\d.,]*)/), 'el movimiento')
        await r(`El último movimiento fue de ${mov[1]} a ${mov[2]}.`)
        await espera(p, 4)
        await r('Los niveles son el 23,6, 38,2, 50, 61,8 y 78,6 % de ese recorrido, con la distancia del precio a cada uno.')
        await espera(p, 4.8)
        const cerca = await p.evaluate((frase) => {
          const x = [...document.querySelectorAll('[data-bloque] span')].find((s) => s.children.length === 0 && s.textContent.includes(frase))
          if (!x) return null
          const filaV = x.parentElement
          filaV.dataset.cerca = '1'
          return `${filaV.previousElementSibling?.innerText.trim()} → ${filaV.innerText.split('·')[0].trim()}`
        }, es.an.fibCercano)
        if (cerca) {
          await marcar(p, p.locator('[data-cerca]'))
          await r(`El más cercano al precio hoy: ${cerca}.`)
          await espera(p, 4.2)
        }
      }
      await desmarcar(p)
      await r('No hay prueba de que el precio respete estos niveles por sí solo. Son un sitio para mirar, no una orden.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-fvg': {
    async correr(p, r) {
      await analizador(p, r)
      await r('El FVG, o brecha de valor justo: un tramo de precio que quedó sin negociar cuando el precio se movió muy rápido.')
      await espera(p, 4.8)
      const { loc, texto } = await verBloque(p, es.an.h.fvg)
      await marcar(p, loc)
      if (texto.includes(es.an.fvgNinguno)) {
        await r('Hoy no queda ningún hueco vivo en las últimas 20 velas de este par, y la app lo dice.')
        await espera(p, 4.4)
      } else {
        const n = (texto.match(new RegExp(`${es.an.fvgAlcista}|${es.an.fvgBajista}`, 'g')) || []).length
        exigir(n || null, 'los huecos')
        await r(`Hoy EUR/USD tiene ${n === 1 ? 'un hueco vivo' : `${n} huecos vivos`}. Cada uno va con sus bordes, la distancia del precio y si ya se tocó.`)
        await espera(p, 5)
      }
      await desmarcar(p)
      await r('Muchos traders esperan que el precio vuelva al hueco. Medido en la app de swing sobre unos 5 años, entrar así NO ganó.')
      await espera(p, 5)
      await r('Por eso aquí solo te dice DÓNDE están los huecos, nunca hacia dónde irá el precio.')
      await espera(p, 4.2)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-estacionalidad': {
    async correr(p, r) {
      await analizador(p, r)
      await r('La estacionalidad: cuánto suele moverse el par según el calendario, comparado con su media.')
      await espera(p, 4.4)
      const { loc } = await verBloque(p, es.an.h.estacionalidad)
      const filas = await p.evaluate(() => {
        const leaves = [...document.querySelectorAll('[data-bloque] span, [data-bloque] div')].filter((x) => x.children.length === 0)
        return leaves.filter((x) => x.nextElementSibling).map((x) => [x.textContent.trim(), x.nextElementSibling.innerText.trim()])
      })
      // Los rótulos se arman igual que en la pantalla: con el mes de hoy.
      const nombre = new Date(Date.UTC(2024, new Date().getUTCMonth(), 15)).toLocaleDateString('es', { month: 'long', timeZone: 'UTC' })
      const mes = exigir(filas.find(([k]) => k === es.an.estMes({ mes: nombre })) || null, 'el recorrido del mes')
      const dir = exigir(filas.find(([k]) => k === es.an.estDir({ mes: nombre })) || null, 'la dirección del mes')
      await marcar(p, loc)
      await r(`${mes[0]}: ${mes[1]}. Lo de «×» dice cuántas veces la media: más de 1 es que se mueve más que de costumbre.`)
      await espera(p, 5.2)
      await r(`Y la dirección: ${dir[0]}, ${dir[1]}.`)
      await espera(p, 4.2)
      await desmarcar(p)
      await r('Mira ese ±: sale de muy pocos años. Con un margen así, la dirección casi no dice nada.')
      await espera(p, 4.6)
      await r('Lo que sí dice es cuánto suele moverse. Nunca hacia dónde.')
      await espera(p, 3.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-pares': {
    consulta: '?pares=ejemplo',
    async correr(p, r) {
      await r('Mis pares: un usuario de ejemplo que solo opera cuatro pares.')
      await espera(p, 3.6)
      const viendo = p.getByText(/^Viendo \d+ de \d+ pares$/).first()
      await llevar(p, viendo, 120)
      await marcar(p, viendo.locator('xpath=..'))
      const v1 = exigir(await viendo.textContent(), 'cuántos pares se ven')
      await r(`Arriba siempre dice cuántos estás viendo: «${v1.trim()}».`)
      await espera(p, 4)
      const todos = p.getByRole('button', { name: /^Todos \(\d+\)$/ }).first()
      await marcar(p, todos)
      await r('Con un toque ves todos los pares…')
      await espera(p, 2.4)
      await todos.click()
      await espera(p, 1.2)
      const v2 = exigir(await p.getByText(/^Viendo \d+ de \d+ pares$/).first().textContent(), 'cuántos pares se ven')
      await r(`…«${v2.trim()}».`)
      await espera(p, 3)
      const mis = p.getByRole('button', { name: /^Mis pares \(\d+\)$/ }).first()
      await marcar(p, mis)
      await r('Y con otro, vuelves a los tuyos.')
      await espera(p, 2.6)
      await mis.click()
      await desmarcar(p)
      await espera(p, 1)
      const cambiar = p.getByRole('button', { name: 'Cambiar mis pares' }).first()
      await marcar(p, cambiar)
      await r('«Cambiar mis pares» abre la lista para poner o quitar pares cuando quieras.')
      await espera(p, 3)
      await cambiar.click()
      await desmarcar(p)
      await espera(p, 3.6)
      await p.getByRole('button', { name: 'Cancelar' }).first().click()
      await espera(p, 0.8)
      const ranking = await p.evaluate(() => {
        const caja = [...document.querySelectorAll('main div')].find((d) => d.children.length === 8 && [...d.children].every((c) => /^[A-Z]{3}\s+\d/.test(c.innerText.trim())))
        if (caja) caja.dataset.ranking = '1'
        return Boolean(caja)
      })
      if (ranking) {
        await llevar(p, p.locator('[data-ranking]'), 140)
        await marcar(p, p.locator('[data-ranking]'))
      }
      await r('Lo que NO se recorta nunca es el ranking de fuerza: compara cada divisa con las otras siete.')
      await espera(p, 4.6)
      await desmarcar(p)
      await r('No te recomienda pares: solo filtra los que tú elegiste.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-avisos': {
    consulta: '?pares=ejemplo',
    async correr(p, r) {
      await irA(p, 'Avisos')
      await r('Mis avisos: tú pones el nivel, y la app te avisa al celular cuando el mercado llega ahí.')
      await espera(p, 4.4)
      await r('Primero el aviso: esto NO son señales de la app. Los niveles los pones tú.')
      await espera(p, 4.2)
      const lista = p.getByText(/^Mis avisos \(\d+ de \d+\)$/).first()
      await llevar(p, lista, 90)
      await marcar(p, lista.locator('xpath=..'))
      const t = exigir(await lista.textContent(), 'la lista de avisos')
      const n = exigir(t.match(/\((\d+) de (\d+)\)/), 'cuántos avisos hay')
      await r(`Este usuario de ejemplo tiene ${n[1]} de ${n[2]} posibles. Cada uno se lee como una frase.`)
      await espera(p, 4.6)
      await desmarcar(p)
      const nuevo = p.getByText('Poner un aviso nuevo', { exact: true }).first()
      await llevar(p, nuevo, 90)
      await r('Para poner uno: el par, de qué (precio, RSI o %B), cuándo y el nivel.')
      await espera(p, 3.6)
      // Los campos van dentro de su etiqueta, en este orden: par, de qué,
      // cuándo y nivel.
      const form = nuevo.locator('xpath=..')
      await form.locator('select').nth(0).selectOption('EUR/USD')
      await espera(p, 0.8)
      await form.locator('select').nth(1).selectOption('rsi')
      await espera(p, 0.8)
      await form.locator('select').nth(2).selectOption('arriba')
      await espera(p, 0.8)
      await form.locator('input').first().fill('70')
      await espera(p, 0.6)
      await marcar(p, nuevo.locator('xpath=..'))
      await r('Por ejemplo: «EUR/USD, si el RSI llega o pasa de 70». Y se pulsa «Añadir el aviso».')
      await espera(p, 4.6)
      await desmarcar(p)
      await r('Si no lo ves, se repite a los 15 y a los 30 minutos, y se calla en cuanto abres esta pantalla.')
      await espera(p, 4.6)
      await r('Un aviso te dice qué pasó, nunca qué hacer con ello.')
      await espera(p, 3.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // Solo swing: el oro y la correlación no existen en la de intradía.
  'h-oro': {
    async correr(p, r) {
      await r('El oro: su precio, y cuánto se ha movido junto a cada uno de tus pares.')
      await espera(p, 4.2)
      const t = tarjeta(p, 'Oro')
      await llevar(p, t, 20)
      await abrirTarjeta(p, 'Oro')
      await r('Primero el aviso: el oro no dice comprar ni vender ningún par.')
      await espera(p, 4)
      const dato = await p.evaluate(() => {
        const u = [...document.querySelectorAll('main span')].find((x) => x.textContent.trim() === 'dólares por onza')
        const precio = u?.previousElementSibling?.textContent.trim() || null
        const fila = [...document.querySelectorAll('main .mono')].find((x) => /^[A-Z]{3}\/[A-Z]{3}$/.test(x.textContent.trim()) && x.closest('.card')?.innerText.includes('Cuánto se mueve el oro'))
        if (!fila) return { precio, par: null }
        const caja = fila.parentElement.parentElement
        caja.dataset.oro = '1'
        return { precio, par: fila.textContent.trim(), r: caja.lastElementChild?.textContent.trim() }
      })
      exigir(dato.precio, 'el precio del oro')
      await llevar(p, p.getByText('dólares por onza', { exact: true }).first(), 220)
      await r(`Hoy: ${dato.precio} dólares la onza.`)
      await espera(p, 3.4)
      if (dato.par) {
        const f = p.locator('[data-oro]')
        await llevar(p, f, 250)
        await marcar(p, f)
        await r(`El par que más se ha movido con él en las últimas 60 sesiones: ${dato.par}, ${dato.r}. Va de −1 a +1.`)
        await espera(p, 5)
        await desmarcar(p)
      } else {
        await r('Hoy ningún par se ha movido de forma parecida al oro, y la tarjeta lo dice.')
        await espera(p, 4)
      }
      await r('Que se muevan juntos no quiere decir que uno mueva al otro. Es un dato del pasado, no una predicción.')
      await espera(p, 4.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-correlacion': {
    async correr(p, r) {
      await r('La correlación: qué pares se han movido casi igual en las últimas 60 sesiones.')
      await espera(p, 4.2)
      const ver = p.locator('main a', { hasText: 'Ver tablero completo' }).first()
      await llevar(p, ver, 200)
      await marcar(p, ver)
      await r('Está en el tablero completo.')
      await espera(p, 2.6)
      await ver.click()
      await desmarcar(p)
      await espera(p, 1.4)
      const t = tarjeta(p, 'Correlación entre pares')
      await llevar(p, t, 20)
      await abrirTarjeta(p, 'Correlación entre pares')
      const dato = await p.evaluate(() => {
        const fila = [...document.querySelectorAll('main .mono')].find((x) => /^[A-Z]{3}\/[A-Z]{3} · [A-Z]{3}\/[A-Z]{3}$/.test(x.textContent.trim()))
        if (!fila) return null
        const caja = fila.parentElement.parentElement
        caja.dataset.correl = '1'
        return { pareja: fila.textContent.trim(), r: caja.lastElementChild.textContent.trim(), tipo: fila.nextElementSibling?.textContent.trim() }
      })
      exigir(dato, 'la primera pareja de la correlación')
      const f = p.locator('[data-correl]')
      await llevar(p, f, 240)
      await marcar(p, f)
      await r(`La que más se parece hoy: ${dato.pareja}, ${dato.r} («${dato.tipo}»).`)
      await espera(p, 4.6)
      await desmarcar(p)
      await r('Cerca de +1 se mueven igual; cerca de −1, al revés. Las dos cosas son el mismo riesgo.')
      await espera(p, 4.6)
      await r('Abrir dos pares así a la vez no reparte el riesgo: es la misma apuesta con el doble de tamaño.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-practica': {
    async correr(p, r) {
      await analizador(p, r)
      await r('El modo práctica: operar sin dinero, con los niveles que te da el Analizador.')
      await espera(p, 4.2)
      const rb = p.locator('main').getByText('R/B', { exact: true }).first()
      await llevar(p, rb, 200)
      const sl = exigir(await fila(p, es.an.stop), 'el Stop-loss')
      const tp = exigir(await fila(p, es.an.objetivo), 'el Take-profit')
      await marcar(p, rb.locator('xpath=..'))
      await r(`EUR/USD, comprando: Stop-loss ${sl}, Take-profit ${tp}.`)
      await espera(p, 4)
      await desmarcar(p)
      const boton = p.getByRole('button', { name: es.an.practicar }).first()
      await llevar(p, boton, 300)
      await marcar(p, boton)
      await r('Se pulsa «Practicar esta operación (sin dinero)».')
      await espera(p, 2.8)
      await boton.click()
      await desmarcar(p)
      await espera(p, 1)
      await r('Queda guardada, y la app la sigue sola con precios reales hasta que toca el Stop-loss o el Take-profit.')
      await espera(p, 4.6)
      await irA(p, 'Diario')
      const t = tarjeta(p, es.prac.titulo)
      await llevar(p, t, 20)
      await marcar(p, t)
      await r('En el Diario, «Modo práctica» dice cuántas tienes abiertas y cuántas resueltas.')
      await espera(p, 4)
      await desmarcar(p)
      await abrirTarjeta(p, es.prac.titulo)
      await r('Primero el aviso: no es dinero real ni una señal, y el resultado no se puede cambiar a mano.')
      await espera(p, 4.4)
      const graf = p.getByRole('button', { name: es.prac.grafVer }).first()
      if (await graf.count()) {
        await llevar(p, graf, 300)
        await graf.click()
        await espera(p, 1)
        await llevar(p, p.locator('main svg').last(), 120)
        await r('Con su gráfica: las velas del par, la entrada, el Stop-loss en rojo y el Take-profit en verde.')
        await espera(p, 4.8)
      }
      await r('Así mides tu forma de operar con precios de verdad antes de arriesgar dinero. Con pocas operaciones, el número todavía no dice nada.')
      await espera(p, 5)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-laboratorio': {
    async correr(p, r) {
      await irA(p, 'Analizar')
      await r('El laboratorio: armas una regla y la app cuenta cómo le habría ido en el pasado.')
      await espera(p, 4.2)
      const t = tarjeta(p, es.lab.titulo)
      await llevar(p, t, 20)
      await abrirTarjeta(p, es.lab.titulo)
      await r('Primero el aviso: que una regla haya ganado antes no quiere decir que vaya a ganar mañana.')
      await espera(p, 4.4)
      const paso1 = p.getByText(es.lab.paso1, { exact: true }).first()
      await p.waitForFunction((txt) => !document.body.innerText.includes(txt), es.lab.cargando, { timeout: 30000 })
      await llevar(p, paso1, 90)
      const compra = paso1.locator('xpath=..').getByRole('button', { name: /^COMPRA$/ })
      await marcar(p, compra)
      await r('Una regla de ejemplo. Paso 1: el lado, comprar.')
      await espera(p, 3)
      await compra.click()
      await desmarcar(p)
      const mas = p.getByRole('button', { name: `+ ${es.lab.tipo.rsi}` }).first()
      await llevar(p, mas, 200)
      await marcar(p, mas)
      await r('Paso 2: cuándo entra. Aquí, cuando el RSI está en 30 o menos.')
      await espera(p, 3)
      await mas.click()
      await desmarcar(p)
      await espera(p, 0.8)
      await r('Paso 3: el Stop-loss a cuántos ATR y el Take-profit a cuántas veces el riesgo. Se dejan como vienen.')
      await espera(p, 4.2)
      const probar = p.getByRole('button', { name: es.lab.probar }).first()
      await llevar(p, probar, 300)
      await marcar(p, probar)
      await espera(p, 1.2)
      await probar.click()
      await desmarcar(p)
      await espera(p, 1.4)
      const res = p.getByText(es.lab.resultado, { exact: true }).first()
      await llevar(p, res, 90)
      const sin = await p.getByText(es.lab.sinOps, { exact: true }).count()
      if (sin) {
        await r('Con estas condiciones la regla no habría entrado ni una vez, y la app lo dice.')
        await espera(p, 4.2)
      } else {
        const ops = exigir(await fila(p, es.lab.ops), 'las operaciones')
        const acierto = exigir(await fila(p, es.lab.acierto), 'el acierto')
        const eq = exigir(await fila(p, es.lab.equilibrio), 'el acierto de equilibrio')
        const porR = exigir(await fila(p, es.lab.porR), 'el resultado por operación')
        await marcar(p, res.locator('xpath=..'))
        await r(`${ops} operaciones, con un acierto de ${acierto}. Para no perder hacía falta un ${eq}.`)
        await espera(p, 5)
        await r(`Resultado por operación: ${porR}. «R» es lo que arriesgas: −1 R es perderlo, +1 R ganar lo mismo.`)
        await espera(p, 5)
        await desmarcar(p)
        await r('Debajo van las dos mitades del periodo por separado: si una regla solo gana en una, no es de fiar.')
        await espera(p, 4.6)
        await r(`Y ojo, salga como salga: ${ops} operaciones todavía son pocas (fíjate en el ± del acierto), y el swap de cada noche no va descontado.`)
        await espera(p, 5.2)
        await r('Un resultado así es para seguir midiendo la idea, no para operarla con dinero.')
        await espera(p, 4)
      }
      await r('Y la app cuenta tus pruebas: cuantas más variantes pruebes, más fácil es que alguna gane por casualidad.')
      await espera(p, 4.8)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-importar': {
    async correr(p, r) {
      await irA(p, 'Diario')
      await r('Importar del bróker: tus operaciones entran solas al Diario, con el resultado neto.')
      await espera(p, 4.2)
      const t = tarjeta(p, es.importar.titulo)
      await llevar(p, t, 20)
      await abrirTarjeta(p, es.importar.titulo)
      await r('Exportas el historial desde MT4 o MT5, o un CSV, y lo subes aquí.')
      await espera(p, 4)
      const elegir = p.getByRole('button', { name: es.importar.elegir }).first()
      await llevar(p, elegir, 250)
      await marcar(p, elegir)
      await r('Para el video, un archivo de EJEMPLO inventado, nunca operaciones reales de nadie.')
      await espera(p, 3.8)
      await desmarcar(p)
      await p.locator('input[type="file"]').setInputFiles(new URL('./ejemplo-broker.csv', import.meta.url).pathname)
      await espera(p, 1.4)
      const entran = await p.evaluate((txt) => {
        const x = [...document.querySelectorAll('main div')].find((d) => d.children.length >= 1 && d.textContent.trim().endsWith(txt) && d.querySelector('strong'))
        if (!x) return null
        x.parentElement.parentElement.dataset.previo = '1'
        return x.querySelector('strong').textContent.trim()
      }, es.importar.entran)
      exigir(entran, 'cuántas operaciones entran')
      const caja = p.locator('[data-previo]')
      await llevar(p, caja, 150)
      await marcar(p, caja)
      await r(`Antes de guardar enseña lo que entraría: ${entran} operaciones nuevas, con su resultado neto (con swap y comisión).`)
      await espera(p, 5)
      await r('La de oro se salta, y lo dice: esta app solo analiza pares de divisas.')
      await espera(p, 4.2)
      await desmarcar(p)
      await r('Nada se guarda hasta que pulsas «Añadir». Y si vuelves a subir el mismo historial, no repite las que ya estaban.')
      await espera(p, 5)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // Solo swing: el COT es semanal y llega con días de retraso.
  'h-cot': {
    async correr(p, r) {
      await r('El COT: cómo están apostando los fondos grandes en cada divisa, según el informe oficial de la CFTC.')
      await espera(p, 4.6)
      const t = tarjeta(p, 'Commitments of Traders')
      await llevar(p, t, 20)
      await abrirTarjeta(p, 'Commitments of Traders')
      // Las barras van debajo de la explicación: hay que bajar hasta ellas
      // antes de hablar de ellas.
      await llevar(p, p.getByText(/^Netos (comprados|vendidos)$/).first(), 200)
      await r('La barra a la derecha: están comprados. A la izquierda: vendidos.')
      await espera(p, 4.4)
      await r('El informe es semanal y llega con varios días de retraso: mira siempre su fecha.')
      await espera(p, 4.2)
      await r('Que los grandes estén comprados NO dice que el precio vaya a subir. Esta app lo midió como filtro y no ayudó.')
      await espera(p, 5)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // ─── Las herramientas nuevas (2026-12-07) ───────────────────────────────

  // El Asistente Nestor: no se pulsa ningún botón, porque cada pregunta gasta
  // una consulta del día y el banco no habla con el asistente. Lo que se ve es
  // la pantalla de verdad y lo que dice; nada inventado.
  'h-asistente': {
    async correr(p, r) {
      await analizador(p, r, { conLado: false })
      const titulo = p.getByText(es.qwen.an.titulo, { exact: true }).first()
      await llevar(p, titulo, 40)
      await marcar(p, titulo.locator('xpath=..'))
      await r('El Asistente Nestor: una inteligencia artificial integrada en la app, al final del Analizador.')
      await espera(p, 4.6)
      await desmarcar(p)
      const queEs = p.locator('summary', { hasText: es.qwen.queEs.titulo }).first()
      await llevar(p, queEs, 120)
      await queEs.click()
      await espera(p, 0.8)
      await r('Te explica las noticias y los datos en palabras sencillas, contesta lo que le preguntes y te arma dos escenarios.')
      await espera(p, 5)
      await r('Funciona con un modelo de un proveedor externo, con instrucciones escritas para estas apps. No da señales y no cambia ningún número de la app.')
      await espera(p, 5.4)
      const esc = p.getByRole('button', { name: es.qwen.esc.boton }).first()
      await llevar(p, esc, 260)
      await marcar(p, esc)
      await r('«Armar dos escenarios» junta todas las herramientas de la app y te arma uno de compra y otro de venta. La dirección la eliges tú.')
      await espera(p, 5.4)
      await desmarcar(p)
      const caja = p.locator('main textarea').first()
      await llevar(p, caja, 200)
      await marcar(p, caja)
      await r('Y aquí le preguntas lo que quieras sobre trading o sobre la app.')
      await espera(p, 4)
      await desmarcar(p)
      const casilla = p.getByText(es.qwen.internet.casilla, { exact: true }).first()
      await llevar(p, casilla, 220)
      await marcar(p, casilla.locator('xpath=..'))
      await r('Si marcas «Buscar también en internet», compara con lo que se publica fuera y dice de qué página sale.')
      await espera(p, 5)
      await desmarcar(p)
      await r(`Tienes ${LIMITE_DIARIO} consultas al día. En este video no se pulsa nada: cada pregunta gasta una.`)
      await espera(p, 4.4)
      await r('En el calendario, las tasas y las noticias, el botón «Explícamelo» te explica cada dato en palabras sencillas.')
      await espera(p, 5)
      await r('Cuando el asistente da su opinión sobre la dirección, va rotulada «sin medir», y la app la anota para medirla.')
      await espera(p, 5)
      await irAExperimentos(p)
      const op = tarjeta(p, es.opIA.titulo)
      await llevar(p, op, 40)
      await marcar(p, op)
      await r('En Historial, en «Experimentos», la tarjeta «Opiniones de la IA» sigue esas opiniones con precios reales: si acertó o no.')
      await espera(p, 5)
      await desmarcar(p)
      const ag = tarjeta(p, es.agIA.titulo)
      await llevar(p, ag, 40)
      await marcar(p, ag)
      await r('Y «El agente de IA que decide solo»: cada día elige él solo en qué pares entraría, o en ninguno, y se mide igual.')
      await espera(p, 5.4)
      await desmarcar(p)
      await r(`Ninguna de las dos es una señal: les falta llegar a ${OPS_PARA_CREER} operaciones reales para que su número signifique algo. Y la IA puede equivocarse.`)
      await espera(p, 5.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-pasoapaso': {
    async correr(p, r) {
      const entrada = p.getByText(es.pasos.entradaTitulo, { exact: true }).first()
      await llevar(p, entrada, 60)
      await marcar(p, entrada.locator('xpath=../..'))
      await r('El modo «Paso a paso»: las herramientas de la app en el orden en que se usan.')
      await espera(p, 4.4)
      await desmarcar(p)
      await p.getByRole('button', { name: es.pasos.empezar, exact: true }).first().click()
      await espera(p, 1.2)
      await r('Primero el aviso: ordena la información, pero no elige el par ni la dirección por ti.')
      await espera(p, 4.6)
      const siguiente = () => p.getByRole('button', { name: `${es.pasos.siguiente} →` }).first()
      await r('Paso 0: ¿puedo operar hoy? Mira tu freno del día antes de nada.')
      await espera(p, 4)
      await siguiente().click()
      await espera(p, 1)
      await r('Paso 1: qué divisas están fuertes y cuáles débiles, contra las otras siete.')
      await espera(p, 4.4)
      await siguiente().click()
      await espera(p, 1)
      const resFuerza = await p.evaluate(() => [...document.querySelectorAll('main span')].find((x) => /^Más fuerte [A-Z]{3} · más débil [A-Z]{3}$/.test(x.textContent.trim()))?.textContent.trim() ?? null)
      exigir(resFuerza, 'el resumen del paso 1')
      await r(`El paso queda resumido: «${resFuerza}».`)
      await espera(p, 4)
      const primero = p.locator('main button', { hasText: /Dif [+−]/ }).first()
      await llevar(p, primero, 260)
      const nombrePar = exigir((await primero.locator('span').first().textContent())?.trim(), 'el primer par de la lista')
      await marcar(p, primero)
      await r(`Paso 2: con cuál combinarla. Se toca ${nombrePar}, el primero de la lista: el de las dos divisas más separadas.`)
      await espera(p, 5.2)
      await primero.click()
      await desmarcar(p)
      await espera(p, 0.8)
      await siguiente().click()
      await espera(p, 1)
      await r('Paso 3: si viene alguna noticia de esas dos divisas.')
      await espera(p, 3.6)
      await siguiente().click()
      await espera(p, 1)
      await r('Paso 4: cuánto cuesta entrar y mantenerla: el spread y el lado del swap.')
      await espera(p, 4)
      await siguiente().click()
      await espera(p, 1)
      await r('Paso 5: qué dice el gráfico. Paso 6: si ya tienes abierta una apuesta igual.')
      await espera(p, 4.4)
      await siguiente().click()
      await espera(p, 0.8)
      await siguiente().click()
      await espera(p, 1)
      const compra = p.locator('main section button', { hasText: /^COMPRA$/ }).first()
      await llevar(p, compra, 220)
      await marcar(p, compra)
      await r('Paso 7: la dirección la eliges tú. Para el video se toca COMPRA, solo para enseñar cómo quedan los niveles.')
      await espera(p, 5.2)
      await compra.click()
      await desmarcar(p)
      await espera(p, 1)
      const rb = await p.evaluate(() => [...document.querySelectorAll('main span')].find((x) => /^1 : \d/.test(x.textContent.trim()))?.textContent.trim() ?? null)
      exigir(rb, 'el R/B del paso 7')
      await r(`Con la medida neutra, 1,5 ATR a cada lado: R/B ${rb}.`)
      await espera(p, 4)
      await siguiente().click()
      await espera(p, 1)
      const no = p.getByRole('button', { name: es.pasos.noOpero, exact: true }).first()
      await llevar(p, no, 260)
      await marcar(p, no)
      await r('Paso 8: decidir. Practicarla o anotarla en el Analizador, o «Hoy no opero», que es una salida tan válida como las otras.')
      await espera(p, 5.6)
      await desmarcar(p)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // La moneda de la cuenta: un usuario de EJEMPLO con la cuenta en euros.
  'h-moneda': {
    consulta: '?moneda=EUR&capital=10000',
    async correr(p, r) {
      await irA(p, 'Riesgo')
      const rot = p.getByText(es.perfil.moneda, { exact: true }).first()
      await llevar(p, rot, 90)
      await marcar(p, rot.locator('xpath=..'))
      await r('En «Mi perfil de riesgo» eliges en qué moneda te lleva la cuenta tu bróker: dólares o euros.')
      await espera(p, 5)
      await desmarcar(p)
      await r('Un usuario de EJEMPLO con la cuenta en euros: diez mil euros, y arriesga el 1 % en cada operación.')
      await espera(p, 4.4)
      await analizador(p, r)
      const f = await filaLoc(p, es.an.lote)
      await llevar(p, f.rotulo, 230)
      const lote = exigir(await fila(p, es.an.lote), 'el lote y el riesgo')
      await marcar(p, f.rotulo.locator('xpath=..'))
      const [cuantoLote, cuantoRiesgo = ''] = lote.split(' · ')
      exigir(/^\d/.test(cuantoLote) ? cuantoLote : null, 'un lote que se pueda abrir')
      await r(`En el Analizador, EUR/USD comprando: lote ${cuantoLote}, y lo que arriesga sale en euros: ${cuantoRiesgo.replace('€', '')} euros.`)
      await espera(p, 5)
      await desmarcar(p)
      await r('La cuenta usa las tasas del día: el valor del pip en euros no es el mismo que en dólares, y por eso el lote cambia.')
      await espera(p, 5.4)
      await r('Los frenos del día, el Diario y el dinero de la práctica también van en tu moneda.')
      await espera(p, 4.4)
      await r('Los experimentos y el Historial siguen en pips y en R, que valen igual en las dos. Y lo que ya anotaste en el Diario no se convierte.')
      await espera(p, 5.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  'h-razonables': {
    async correr(p, r) {
      await irAExperimentos(p)
      await r('Niveles razonables: un experimento con el riesgo siempre entre 1:1 y 1:3. Está en Historial, en «Experimentos», con todos los demás.')
      await espera(p, 4.2)
      await r(APP === 'swing'
        ? 'Las mismas entradas que las señales de la app, con otros niveles: el Stop-loss a 1,5 veces lo que el par se mueve en un día, y el Take-profit en el nivel más cercano.'
        : 'Las mismas entradas que el modo tendencia, con otros niveles: el Stop-loss a 1,5 veces lo que el par se mueve en una hora, y el Take-profit en el obstáculo más cercano.')
      await espera(p, 6)
      const titulo = p.getByText(es.razonable.titulo, { exact: true }).first()
      if (await titulo.count()) {
        await llevar(p, titulo, 40)
        const tar = await p.evaluate((tt) => {
          const h = [...document.querySelectorAll('main h2')].find((x) => x.textContent.trim() === tt)
          const c = h?.closest('section')?.querySelector('.card')
          if (!c) return null
          c.dataset.razonable = '1'
          const txt = c.innerText
          const par = txt.match(/[A-Z]{3}\/[A-Z]{3}/)?.[0]
          const rb = txt.match(/1:\d+(?:[.,]\d+)?/)?.[0]
          return par && rb ? { par, rb } : null
        }, es.razonable.titulo)
        exigir(tar, 'la primera tarjeta de niveles razonables')
        const card = p.locator('[data-razonable]')
        await llevar(p, card, 120)
        await marcar(p, card)
        await r(`La primera de hoy: ${tar.par}, con R/B ${tar.rb}. Es un experimento, no una propuesta.`)
        await espera(p, 4.6)
        await desmarcar(p)
      } else {
        await r('Hoy no hay ninguna señal que pase el umbral, así que esta sección no sale. Cuando las hay, aparece aquí, en «Lo que señalan hoy».')
        await espera(p, 5.6)
      }
      await r('Si el nivel está más cerca, se pone 1:1; si está más lejos, 1:3. Así ninguna operación arriesga más de lo que busca ganar.')
      await espera(p, 5.4)
      await r(`No se propone: la app lo anota para medirlo con operaciones reales, y aquí mismo tiene su bloque con cuántas le faltan para llegar a ${OPS_PARA_CREER}.`)
      await espera(p, 6)
      await r('Cuidar el riesgo no quiere decir que se gane: lo que decide es el resultado con operaciones reales.')
      await espera(p, 4.6)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
  // Historial → Experimentos: lo que está en pruebas, junto. Los números se
  // leen de los avisos «lleva N de las 150» que pinta la pantalla.
  'h-experimentos': {
    async correr(p, r) {
      await irA(p, 'Historial')
      const sel = p.getByRole('tab', { name: es.experimentos.selExperimentos, exact: true }).first()
      await marcar(p, sel)
      await r('Arriba del Historial hay dos vistas: «Medición de la app» y «Experimentos». Todo lo que está en pruebas está en la segunda.')
      await espera(p, 5.4)
      await sel.click()
      await desmarcar(p)
      await espera(p, 1.2)
      await p.evaluate(() => window.scrollTo(0, 0))
      const inicioAviso = es.experimentos.aviso({ liston: OPS_PARA_CREER }).slice(0, 40)
      const aviso = p.getByText(inicioAviso, { exact: false }).first()
      exigir(await aviso.count() ? true : null, 'el aviso de arriba de Experimentos')
      await llevar(p, aviso, 120)
      await marcar(p, aviso)
      await r(`Lo primero es el aviso: nada de esto es una señal para copiar. Cada experimento necesita ${OPS_PARA_CREER} operaciones reales antes de que su número signifique algo.`)
      await espera(p, 6.2)
      await desmarcar(p)
      const lleva = await p.evaluate(() => {
        const x = [...document.querySelectorAll('main p, main div, main span')].find((e) => e.children.length === 0 && /lleva \d+ de las \d+ operaciones reales/.test(e.textContent))
        if (!x) return null
        x.dataset.lleva = '1'
        const m = x.textContent.match(/lleva (\d+) de las (\d+)/)
        return { ops: Number(m[1]), meta: Number(m[2]) }
      })
      exigir(lleva, 'cuántas operaciones lleva un experimento')
      const loc = p.locator('[data-lleva]')
      await llevar(p, loc, 260)
      await marcar(p, loc)
      await r(`Cada regla dice cuántas lleva: ésta va por ${lleva.ops} de las ${lleva.meta}. Hasta llegar, su porcentaje puede ser casualidad, salga alto o bajo.`)
      await espera(p, 6)
      await desmarcar(p)
      const hoy = p.getByText(es.experimentos.hoyTitulo, { exact: true }).first()
      if (await hoy.count()) {
        await llevar(p, hoy, 160)
        await marcar(p, hoy)
        await r('Más abajo, «Lo que señalan hoy»: las señales del día de cada regla en pruebas, con sus niveles. Pueden repetir un par de la app con la dirección contraria.')
        await espera(p, 6.2)
        await desmarcar(p)
      }
      await r('Y también aquí: las opiniones de la IA, medidas, y los interruptores para que te avise el experimento que tú elijas.')
      await espera(p, 5.4)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // La comunidad, con un usuario de EJEMPLO. Ni una publicación ni una opinión
  // de otro miembro: solo lo que escribe el ejemplo durante la grabación.
  'h-comunidad': {
    async correr(p, r) {
      const enlace = p.getByText(es.comunidad.enlace, { exact: true }).first()
      await llevar(p, enlace, 160)
      await marcar(p, enlace.locator('xpath=../..'))
      await r('Abajo del Barrido está la Comunidad: un muro para compartir análisis con otros miembros, y un espacio para tu opinión sobre la app.')
      await espera(p, 5.8)
      await desmarcar(p)
      await p.getByRole('button', { name: es.comunidad.ver, exact: true }).first().click()
      await espera(p, 1.2)
      await p.evaluate(() => window.scrollTo(0, 0))
      const aviso = p.getByText(es.comunidad.aviso, { exact: true }).first()
      await marcar(p, aviso)
      await r('Primero el aviso: aquí no se permiten operaciones para copiar ni enlaces, y nada se ve en el muro hasta que el desarrollador lo revisa.')
      await espera(p, 6.2)
      await desmarcar(p)
      const caja = p.locator('main textarea').first()
      await llevar(p, caja, 140)
      await caja.pressSequentially('Compro EUR/USD en 1.1650 con stop en 1.1600', { delay: 35 })
      await r('Un usuario de EJEMPLO intenta publicar una operación con precio de entrada y Stop-loss.')
      await espera(p, 3.2)
      await p.getByRole('button', { name: es.comunidad.publicar, exact: true }).first().click()
      await espera(p, 0.8)
      const freno = p.getByText(es.comunidad.motivo.senal, { exact: true }).first()
      exigir(await freno.count() ? true : null, 'el aviso de operación para copiar')
      await marcar(p, freno)
      await r('La app lo frena al momento y le explica por qué: eso se lee como una señal, aunque la haya escrito otro.')
      await espera(p, 5.8)
      await desmarcar(p)
      await caja.fill('')
      await caja.pressSequentially('Hoy el dólar está arriba en el ranking de fuerza. ¿Cómo lo combinan ustedes con el calendario?', { delay: 22 })
      await r('Contado como análisis o como pregunta, sin precios ni niveles, sí se puede enviar.')
      await espera(p, 4)
      await p.getByRole('button', { name: es.comunidad.publicar, exact: true }).first().click()
      await espera(p, 1)
      const estado = p.getByText(es.comunidad.estado.pendiente, { exact: true }).first()
      exigir(await estado.count() ? true : null, 'la publicación esperando revisión')
      await llevar(p, estado, 260)
      await marcar(p, estado)
      await r('Queda «Esperando revisión». Solo sale en el muro cuando el desarrollador la publica; si no la publica, te dice el motivo.')
      await espera(p, 6)
      await desmarcar(p)
      const titulo = p.getByText(es.comunidad.opinionTitulo, { exact: true }).first()
      await llevar(p, titulo, 60)
      await marcar(p, titulo.locator('xpath=..'))
      await r('Debajo, tu opinión sobre la app: una sugerencia, una recomendación, una felicitación o una reseña con estrellas.')
      await espera(p, 5.4)
      await desmarcar(p)
      const correo = p.getByText(es.comunidad.correoNota, { exact: true }).first()
      await llevar(p, correo, 260)
      await marcar(p, correo)
      await r('El correo es opcional y solo lo ve el desarrollador. Nunca sale en la página web.')
      await espera(p, 5)
      await desmarcar(p)
      const autoriza = p.getByText(es.comunidad.autoriza, { exact: true }).first()
      await marcar(p, autoriza)
      await r('Y tu opinión solo sale en la página web si marcas esta casilla, con la firma que tú elijas.')
      await espera(p, 5)
      await desmarcar(p)
      await r(FIN)
      await espera(p, 2.8)
    },
  },

  // El soporte, con un usuario de EJEMPLO. La respuesta del desarrollador es
  // un EJEMPLO puesto por la escena, y el rótulo lo dice.
  'h-soporte': {
    async correr(p, r) {
      const enlace = p.getByText(es.soporte.enlace({ horas: HORAS_RESPUESTA }), { exact: true }).first()
      await llevar(p, enlace, 160)
      await marcar(p, enlace.locator('xpath=../..'))
      await r('¿Una duda o un problema con la app? Abajo del Barrido está el soporte.')
      await espera(p, 4.4)
      await desmarcar(p)
      await p.getByRole('button', { name: es.soporte.abrir, exact: true }).first().click()
      await espera(p, 1.2)
      await p.evaluate(() => window.scrollTo(0, 0))
      await r(`Es una conversación privada con el desarrollador de la app. Se contesta en menos de ${HORAS_RESPUESTA} horas.`)
      await espera(p, 5.2)
      const caja = p.locator('main textarea').first()
      await llevar(p, caja, 220)
      await caja.pressSequentially('Hola. ¿Dónde cambio la moneda de mi cuenta a euros?', { delay: 30 })
      await r('Un usuario de EJEMPLO escribe su pregunta y la envía.')
      await espera(p, 3)
      await p.getByRole('button', { name: es.soporte.enviar, exact: true }).first().click()
      await espera(p, 1.4)
      await p.evaluate(() => window.__respuestaDeEjemplo('Hola. En la pestaña Riesgo, en «Mi perfil de riesgo», eliges la moneda de tu cuenta y guardas.'))
      await espera(p, 0.8)
      const resp = p.getByText(es.soporte.de.admin, { exact: true }).first()
      exigir(await resp.count() ? true : null, 'la respuesta de ejemplo')
      await llevar(p, resp, 200)
      await marcar(p, resp.locator('xpath=..'))
      await r('Esta respuesta es un EJEMPLO para el video. Las de verdad llegan aquí mismo, en la misma conversación.')
      await espera(p, 5.8)
      await desmarcar(p)
      const nota = p.getByText(es.soporte.notaAvisos, { exact: true }).first()
      await llevar(p, nota, 120)
      await marcar(p, nota)
      await r('Si tienes los avisos al celular activados, te llega uno cuando te contestan. Si no, la respuesta te espera aquí.')
      await espera(p, 5.6)
      await desmarcar(p)
      await r('El soporte resuelve dudas de la app: no da señales ni dice qué operar.')
      await espera(p, 4.2)
      await r(FIN)
      await espera(p, 2.8)
    },
  },
}
