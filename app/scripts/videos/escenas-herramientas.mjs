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
//
// ⚠️ DESDE EL 2026-12-18 AQUÍ SOLO QUEDAN LAS FUNCIONES. Las escenas de
// los videos de herramientas (todos de pago) viven en el repositorio
// privado, en `escenas-herramientas-pago.mjs`: sus rótulos son el
// contenido de esos videos.
import { APP } from '../../src/lib/identidad.js'
import es from '../../src/lib/i18n/textos/es.js'
import { chip, desmarcar, espera, exigir, filaLoc, irA, llevar, marcar } from './banco.mjs'

export const VELA = APP === 'swing' ? 'un día' : 'una hora'
export const VELAS = APP === 'swing' ? 'días' : 'horas'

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
export async function verBloque(p, nombre, titulo = nombre) {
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
