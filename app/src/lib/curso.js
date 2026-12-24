// El curso (punto 8 del plan, 2026-11-18). Las cuentas, sin React ni Firebase.
//
// ⚠️ LAS LECCIONES VIVEN EN `curso/es.js` COMO DATOS. Se escriben una sola vez
// y se pintan aquí; si algún día la página web enseña el curso, se pinta desde
// los mismos archivos. Nunca dos copias.
//
// ⚠️ POR AHORA SOLO EN ESPAÑOL. La pantalla lo dice en los otros 12 idiomas.
// Los botones y rótulos sí van en los 13 (`curso.*` de los diccionarios).
//
// ⚠️ EL PROGRESO ES UNA LISTA DE LECCIONES TERMINADAS en `users/{uid}.curso`.
// Se guarda lo que se terminó, nunca una nota: el curso no tiene ranking.
//
// Este archivo es GEMELO. Lo que una lección dice distinto en cada app se
// escribe dentro de la lección con `soloSwing`, nunca aquí.

import { MODULOS, LECCIONES, PROXIMOS } from './curso/es.js'
import { APP } from './identidad.js'

export { MODULOS, LECCIONES, PROXIMOS }

// Dónde viven los videos del curso: CADA APP LOS SUYOS (2026-11-20).
//
// Néstor: «que los videos de intradía sean lo que corresponde a ella y así para
// swing». Un video de la app de swing enseñado en la de intradía le mostraría a
// alguien una pantalla que no es la que tiene delante. Así que cada app graba,
// guarda (`public/curso/videos/`) y enseña sus videos, con el mismo nombre de
// archivo en las dos. La dirección es COMPLETA y sale de `APP`: así este
// archivo sigue siendo gemelo.
const PAGINAS = Object.freeze({
  swing: 'https://nestor-forex.github.io/Nestor-forex/',
  intradia: 'https://nestor-forex.github.io/Nestor-forex-intradia/',
})
export const URL_VIDEOS = `${PAGINAS[APP]}curso/videos/`

// La guía gratis en PDF (2026-12-24): «Cómo calcular el lote para no vaciar tu
// cuenta». La hace `web/guia/hacer-guia-lote.mjs` (repositorio de swing), que
// deja una copia en `public/curso/guia-lote.pdf`; Intradía guarda la misma copia.
// Es un archivo de GitHub Pages: bajarla no cuesta nada. Va en español.
export const URL_GUIA = `${PAGINAS[APP]}curso/guia-lote.pdf`
// En qué lección sale además de en la lista del curso: la del lote.
export const LECCION_GUIA = 'm2-3'

// Tope de la lista guardada. Lo mismo dice `firestore.rules`.
export const MAX_HECHAS = 100

/** Los ids de todas las lecciones que existen, en orden. */
export const TODAS = Object.freeze(MODULOS.flatMap((m) => m.lecciones))

// Lo que se ve SIN suscripción en la página web del curso (2026-11-22, lo pidió
// Néstor como parte de la presentación): los módulos 0 y 2 enteros, y la
// primera lección de cada uno de los demás. Ahí no se guarda ningún avance.
//
// ⚠️ DESDE EL 2026-12-18 (la caja fuerte A) ESTO ES LO ÚNICO PÚBLICO. Las
// demás lecciones solo tienen su título en `curso/es.js`; su cuerpo vive en el
// repositorio privado y la app lo lee de Firebase (`useLeccionesPago.js`).
// Las gratis tienen que ser EXACTAMENTE éstas: `prueba-curso.mjs` falla si una
// gratis no trae su cuerpo o si una de pago lo trae.
export const MODULOS_GRATIS = Object.freeze(['m0', 'm2'])
export const GRATIS = Object.freeze(MODULOS.flatMap((m) => (MODULOS_GRATIS.includes(m.id) ? m.lecciones : m.lecciones.slice(0, 1))))

/** ¿El cuerpo de esta lección vive en el repositorio privado? */
export const esPago = (idLeccion) => LECCIONES[idLeccion]?.pago === true

// LO QUE SE ABRE EN LA PRUEBA GRATIS DE 7 DÍAS (2026-12-19). Néstor: «deja el
// curso con las clases necesarias para que quien lo pruebe compruebe que de
// verdad ahorra mucho tiempo para operar, además que el principiante tiene la
// oportunidad de aprender y los medianos o expertos tengan una herramienta de
// calidad que ellos mismos pueden comprobar».
//
// Las 16 gratis, más estas seis de pago, elegidas por eso:
//   - para el principiante: m1-2 (el pip y el lote: sin él no se entiende el
//     módulo 2) y m3-2 (el freno del día, la herramienta que lo protege);
//   - para ver el ahorro de tiempo: m4-4 (de la fuerza a un par, el corazón
//     del Paso a paso) y m9-2 (las cuatro preguntas que la tarjeta del
//     Analizador contesta sola);
//   - para que el experto lo compruebe: m11-2 (cuándo dos números son
//     distintos de verdad) y m11-3 (el número que se elige después de mirar).
// Y TODOS los videos de las herramientas: enseñan a usar la app, que es lo que
// se prueba en esa semana.
//
// ⚠️ Viven aparte en Firebase (`cursoPrueba/{app}` y
// `cursoPrueba/{app}/videos/`), que lee cualquier miembro aprobado, también el
// de prueba. Las otras 16 de pago siguen en `curso/{app}`, que solo lee quien
// tiene un plan de pago. Las reglas no saben qué lección es cuál: lo decide en
// qué documento se publicó, y eso lo decide esta lista.
export const PRUEBA_EXTRA = Object.freeze(['m1-2', 'm3-2', 'm4-4', 'm9-2', 'm11-2', 'm11-3'])

/** Las lecciones que puede leer alguien en su prueba gratis. */
export const EN_PRUEBA = Object.freeze([...GRATIS, ...PRUEBA_EXTRA])

/** ¿Esta lección se abre en la prueba gratis? */
export const abiertaEnPrueba = (idLeccion) => EN_PRUEBA.includes(idLeccion)

/**
 * ¿Este video cerrado se abre en la prueba? Los de las herramientas empiezan
 * por `h-`; los de las lecciones se llaman como su lección.
 */
export const videoDePrueba = (archivo) => typeof archivo === 'string' && (archivo.startsWith('h-') || PRUEBA_EXTRA.includes(archivo))

// Los videos que se pueden ver sin suscripción: los de las lecciones gratis.
// Los demás (lecciones de pago y herramientas) viven en Firebase Storage
// (`videoCerrado.js`), y `prueba-curso.mjs` falla si alguno de ellos vuelve a
// la carpeta pública `public/curso/videos/`.
export const VIDEOS_PUBLICOS = Object.freeze(GRATIS.map((id) => LECCIONES[id].video?.archivo).filter(Boolean))

/** ¿Este video vive cerrado en Storage? */
export const videoEsCerrado = (archivo) => !VIDEOS_PUBLICOS.includes(archivo)

// La lección gratis que va después de ésta, o null si es la última.
export function siguienteGratis(idLeccion) {
  const i = GRATIS.indexOf(idLeccion)
  return i >= 0 && i < GRATIS.length - 1 ? GRATIS[i + 1] : null
}

/**
 * La lista guardada, limpia: solo ids que existen, sin repetir.
 * Un valor raro (no es lista, basura dentro) devuelve [] o lo que se salve:
 * nunca inventa una lección terminada.
 */
export function leerHechas(x) {
  if (!Array.isArray(x)) return []
  const validas = new Set(TODAS)
  const out = []
  for (const id of x) {
    if (typeof id === 'string' && validas.has(id) && !out.includes(id)) out.push(id)
  }
  return out
}

/** La lista con una lección más, sin repetir y sin pasar del tope. */
export function conHecha(hechas, id) {
  const lista = leerHechas(hechas)
  if (!TODAS.includes(id) || lista.includes(id)) return lista
  return [...lista, id].slice(-MAX_HECHAS)
}

export function moduloDe(idLeccion) {
  return MODULOS.find((m) => m.lecciones.includes(idLeccion)) || null
}

/** Cuántas lecciones de un módulo lleva terminadas. */
export function progresoModulo(hechas, modulo) {
  const lista = leerHechas(hechas)
  const total = modulo?.lecciones?.length || 0
  const n = total ? modulo.lecciones.filter((id) => lista.includes(id)).length : 0
  return { n, total, terminado: total > 0 && n === total }
}

/** Cuántos módulos tiene terminados. Lo lee la insignia del curso. */
export function modulosTerminados(hechas) {
  return MODULOS.filter((m) => progresoModulo(hechas, m).terminado).length
}

/** La lección que viene después de ésta, o null si es la última. */
export function siguiente(idLeccion) {
  const i = TODAS.indexOf(idLeccion)
  return i >= 0 && i < TODAS.length - 1 ? TODAS[i + 1] : null
}

/**
 * Un texto de una lección puede ser una cadena o una función del contexto
 * (para leer números del código en vez de escribirlos a mano).
 */
export function texto(x, ctx) {
  return typeof x === 'function' ? x(ctx) : x
}
