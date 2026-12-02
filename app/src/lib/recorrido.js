// EL RECORRIDO DE BIENVENIDA (2026-12-02).
//
// La primera vez que alguien entra, unas pocas pantallas le dicen qué es la
// app, que nada de lo que ve es una señal para copiar, qué hay en cada pestaña
// y por dónde empezar. Era lo único que faltaba del punto del curso en
// `notas/pendientes-antes-de-publicar.md`.
//
// ⚠️ EL AVISO DE QUE ESTO NO SON SEÑALES VA SEGUNDO, justo después de decir qué
// es la app y ANTES de enseñar ninguna pestaña. Es lo que más caro sale
// ignorar, así que va antes que lo demás.
//
// ⚠️ EL LISTÓN DE 150 SE LEE de `sombra.js` (el componente le pasa
// `OPS_PARA_CREER`). Escrito a mano envejecería solo, como le pasó a
// `medicion.queSignifica`.
//
// ⚠️ NO PROPONE NINGÚN PAR NI NINGUNA DIRECCIÓN. Lleva a tres sitios —el perfil
// de riesgo, el Paso a paso y el curso— y ninguno elige por la persona.
//
// GEMELO: es igual en las dos apps. Lo único propio de cada una (el nombre y el
// prefijo de lo que se guarda en el teléfono) sale de `identidad.js`.

import { clave } from './identidad.js'

/** Las pantallas, en orden. Cada una tiene `recorrido.<id>T` y `recorrido.<id>X`. */
export const PASOS_RECORRIDO = Object.freeze(['bienvenida', 'noSenales', 'pestanas', 'perfil', 'pasos', 'curso'])

/** Las pestañas que se explican, con la clave de su nombre en `nav.*`. */
export const PESTANAS_RECORRIDO = Object.freeze([
  { nav: 'barrido', texto: 'pestBarrido' },
  { nav: 'analizar', texto: 'pestAnalizar' },
  { nav: 'diario', texto: 'pestDiario' },
  { nav: 'historial', texto: 'pestHistorial' },
  { nav: 'riesgo', texto: 'pestRiesgo' },
  { nav: 'avisos', texto: 'pestAvisos' },
])

/** A dónde puede ir la persona al terminar. Ninguno elige por ella. */
export const DESTINOS_RECORRIDO = Object.freeze([
  { tab: 'calc', texto: 'irPerfil' },
  { tab: 'pasos', texto: 'irPasos' },
  { tab: 'curso', texto: 'irCurso' },
])

const CLAVE_VISTO = clave('recorrido_visto')

/**
 * ¿Ya vio esta persona el recorrido en este aparato?
 *
 * ⚠️ Ante la duda devuelve `false`, o sea SE ENSEÑA. Los dos errores no cuestan
 * lo mismo: enseñarlo de más es una pantalla que se cierra de un toque;
 * esconderlo de más deja a alguien nuevo sin saber que lo que ve no son
 * señales. Misma forma que `arranqueCerrado` en `vistaPares.js`.
 */
export function recorridoVisto() {
  try {
    return localStorage.getItem(CLAVE_VISTO) === '1'
  } catch {
    return false
  }
}

/** Lo marca como visto. Si el teléfono no deja guardar, no pasa nada: vuelve a salir la próxima vez. */
export function marcarRecorrido() {
  try {
    localStorage.setItem(CLAVE_VISTO, '1')
    return true
  } catch {
    return false
  }
}
