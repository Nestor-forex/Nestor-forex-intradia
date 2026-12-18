// Las lecciones del curso, en español (2026-11-18).
//
// ⚠️ REGLAS DE CADA LECCIÓN, y no se ablandan:
//  - nunca dice «compra» ni «vende», ni hacia dónde irá el precio;
//  - siempre lleva «Lo que esto NO te dice»;
//  - los números que salen del código se LEEN de él (el listón, el margen),
//    no se escriben a mano;
//  - un número del backtest y uno del registro real nunca van juntos sin decir
//    de cuál es cada uno;
//  - nunca nombra al bróker del desarrollador.
//
// Forma de una lección:
//   titulo, objetivo, explicacion[], ejemplo[], formula?{texto, conNumeros},
//   noDice[], video?{archivo, desc}, hazlo{tab, boton, texto}, preguntas[{p, opciones[], correcta, porque}]
//
// `video.archivo` es el nombre SIN extensión: hay un .webm y un .mp4. Viven en `public/curso/videos/` de la app de swing y las dos
// apps lo usan desde ahí (`URL_VIDEOS` en `curso.js`). Sin voz por ahora.
//
// `tab` es una pestaña que existe en las DOS apps: barrido, analizar, diario,
// historial, avisos, calc.

// Las piezas compartidas viven en `base.js` (ver su cabecera).
import { ACIERTOS_LOTE, ATR_SIMETRICO, COJIN_ESTRUCTURA, CSV_EJEMPLO, EJEMPLO_ACIERTO, EJEMPLO_GRUPOS, EJEMPLO_PRACTICA, EMA_C, EMA_L, EQ, GRUPOS_SE_TOCAN, HORAS_VISTA, IMP_NETO, IMP_REPETIDAS, INSIGNIA_PRACTICA_TXT, L, MAX_ABIERTAS, PCT, PERIODOS_MEDIAS, PESOS_FUERZA, POR_R_NEUTRA, POR_R_NEUTRA_NUM, REVISA, SP_CRUCE, SP_MAYOR, SWING, TENDENCIA_MIN, VENT, aciertoParaEmpatar, din, fmt, margen } from './base.js'
export { POR_R_NEUTRA_NUM, POR_R_NEUTRA, ACIERTOS_LOTE, aciertoParaEmpatar, ATR_SIMETRICO, INSIGNIA_PRACTICA_TXT, EJEMPLO_PRACTICA, CSV_EJEMPLO, IMP_NETO, IMP_REPETIDAS, EJEMPLO_GRUPOS, GRUPOS_SE_TOCAN, EJEMPLO_ACIERTO }

export const MODULOS = Object.freeze([
  Object.freeze({
    id: 'm0',
    n: 0,
    titulo: 'Qué es y qué no es esta app',
    desc: 'Antes de nada: qué te da la app, qué no te da, y por qué los números chicos no dicen nada.',
    lecciones: Object.freeze(['m0-1', 'm0-2']),
  }),
  Object.freeze({
    id: 'm1',
    n: 1,
    titulo: 'El lenguaje del Forex',
    desc: 'Par, pip, lote, spread y apalancamiento: las cinco palabras que salen en todas las pantallas.',
    lecciones: Object.freeze(['m1-1', 'm1-2', 'm1-3']),
  }),
  Object.freeze({
    id: 'm2',
    n: 2,
    titulo: 'El riesgo primero',
    desc: 'Cuánto arriesgar, dónde va el Stop-loss y cómo sale el lote. Lo que más protege a quien empieza.',
    lecciones: Object.freeze(['m2-1', 'm2-2', 'm2-3']),
  }),
  Object.freeze({
    id: 'm3',
    n: 3,
    titulo: 'Tu freno del día',
    desc: 'Por qué los días malos se vuelven peores, y cómo una regla escrita antes te protege de ti mismo.',
    lecciones: Object.freeze(['m3-1', 'm3-2']),
  }),
  Object.freeze({
    id: 'm4',
    n: 4,
    titulo: 'Quién manda hoy',
    desc: 'La fuerza de cada divisa, la diferencia que la app mira en cada par, por qué «10 contra 0» no quiere decir mucha diferencia, y cómo combinar una divisa fuerte con una débil eligiendo tú la dirección.',
    lecciones: Object.freeze(['m4-1', 'm4-2', 'm4-3', 'm4-4']),
  }),
  Object.freeze({
    id: 'm5',
    n: 5,
    titulo: 'Tendencia y rango',
    desc: 'Las medias móviles, el RSI y el ATR, y cómo se ve un mercado que va de lado: soportes, resistencias y compresión.',
    lecciones: Object.freeze(['m5-1', 'm5-2', 'm5-3']),
  }),
  Object.freeze({
    id: 'm6',
    n: 6,
    titulo: 'Lo que cuesta operar',
    desc: 'El spread que pagas al entrar, el swap de cada noche, y por qué el mismo coste pesa mucho más con un Stop-loss corto.',
    lecciones: Object.freeze(['m6-1', 'm6-2', 'm6-3']),
  }),
  Object.freeze({
    id: 'm7',
    n: 7,
    titulo: 'Noticias y bancos centrales',
    desc: 'El calendario económico, lo previsto contra lo anterior, por qué lo que mueve el precio es la sorpresa, y las noticias de los bancos centrales.',
    lecciones: Object.freeze(['m7-1', 'm7-2', 'm7-3']),
  }),
  Object.freeze({
    id: 'm8',
    n: 8,
    titulo: 'Pares que son la misma apuesta',
    desc: 'Cuándo dos operaciones son en realidad una sola, qué mide la correlación entre pares, y por qué tantas operaciones son una apuesta al dólar.',
    lecciones: Object.freeze(['m8-1', 'm8-2', 'm8-3']),
  }),
  Object.freeze({
    id: 'm9',
    n: 9,
    titulo: 'Del análisis a la operación',
    desc: 'Armar una tarjeta en el Analizador con la dirección que eliges tú, revisarla antes de decidir, y guardar tu forma de analizar en plantillas.',
    lecciones: Object.freeze(['m9-1', 'm9-2', 'm9-3']),
  }),
  Object.freeze({
    id: 'm10',
    n: 10,
    titulo: 'Practicar sin dinero',
    desc: 'Crear una operación de práctica desde el Analizador, leer su resultado en R con el spread y el swap descontados, y saber qué demuestra y qué no.',
    lecciones: Object.freeze(['m10-1', 'm10-2', 'm10-3']),
  }),
  Object.freeze({
    id: 'm11',
    n: 11,
    titulo: 'Un número que significa algo',
    desc: 'Por qué acertar no es lo mismo que ganar, cuándo dos porcentajes son distintos de verdad, y por qué un número elegido después de mirar engaña.',
    lecciones: Object.freeze(['m11-1', 'm11-2', 'm11-3']),
  }),
  Object.freeze({
    id: 'm12',
    n: 12,
    titulo: 'Medir tus propios números',
    desc: 'Traer tus operaciones del bróker con el resultado neto, partir tus números en grupos con su margen, y saber qué mirar y qué no concluir de ellos.',
    lecciones: Object.freeze(['m12-1', 'm12-2', 'm12-3']),
  }),
])

// Los que todavía no están escritos. Se enseñan para que se vea el camino,
// marcados «próximamente», y no se pueden abrir.
export const PROXIMOS = Object.freeze([])

// ⚠️ LAS LECCIONES DE PAGO NO ESTÁN AQUÍ (2026-12-18, la caja fuerte A).
// Aquí solo queda su título y `pago: true`. El cuerpo vive en el repositorio
// PRIVADO `nestor-forex-curso` y la app lo lee de Firebase, donde solo lo abre
// un miembro aprobado (`useLeccionesPago.js`). Las gratis siguen enteras.
export const LECCIONES = Object.freeze({
  'm1-1': {
    titulo: 'Qué es un par de divisas',
    objetivo: 'Leer un par como EUR/USD y saber qué significa que suba o baje.',
    explicacion: [
      'En Forex siempre se cambia una moneda por otra, por eso los precios van de dos en dos. En EUR/USD, el euro va primero (la base) y el dólar segundo (la cotizada).',
      'El precio dice cuántas unidades de la segunda hacen falta para una de la primera. EUR/USD a 1,1600 quiere decir que un euro cuesta 1,16 dólares.',
      'Si EUR/USD sube, el euro se está volviendo más caro frente al dólar. Si baja, más barato. El par no dice cuál de las dos se movió: puede que el euro se haya fortalecido o que el dólar se haya debilitado.',
      'Para saber cuál de las dos se movió, la app compara cada divisa contra todas las demás: es la fuerza relativa del Barrido.',
    ],
    ejemplo: [
      'Las apps siguen pares con las 8 divisas más negociadas: USD, EUR, JPY, GBP, CHF, CAD, AUD y NZD.',
      'Los pares que llevan dólar (EUR/USD, USD/JPY…) se llaman pares mayores. Los que no lo llevan (EUR/CHF, GBP/JPY…) se llaman cruces.',
    ],
    noDice: [
      'Saber leer un par no te dice hacia dónde se va a mover.',
      'Un par que sube no es «bueno» ni uno que baja «malo»: depende de qué lado estés.',
    ],
    video: {
      archivo: 'm1-1',
      desc: 'Video con voz: la fuerza de las 8 divisas en el Barrido, con los datos reales de ese día. Se toma un par de la lista, se dice cuál es la moneda base y cuál la cotizada, y se busca la fuerza de cada una en el ranking.',
    },
    hazlo: {
      tab: 'barrido',
      boton: 'Ir al Barrido',
      texto: 'Mira la fuerza de las 8 divisas. Elige un par de la lista y comprueba qué divisa va primero y cuál segundo.',
    },
    preguntas: [
      {
        p: 'En GBP/JPY, ¿cuál es la base?',
        opciones: ['GBP', 'JPY', 'Ninguna'],
        correcta: 0,
        porque: 'La base es la que va primero: la libra.',
      },
      {
        p: 'Si EUR/USD pasa de 1,1600 a 1,1700, el euro…',
        opciones: ['Se abarató frente al dólar', 'Se encareció frente al dólar', 'No cambió'],
        correcta: 1,
        porque: 'Ahora hace falta más dólares para un euro.',
      },
      {
        p: '¿El par te dice cuál de las dos divisas se movió?',
        opciones: ['Sí, siempre', 'No: para eso sirve comparar cada divisa contra las demás', 'Solo en los cruces'],
        correcta: 1,
        porque: 'El par solo compara dos. La fuerza relativa las compara todas.',
      },
    ],
  },

  'm1-2': {
    titulo: 'El pip y el lote',
    pago: true,
  },
  'm1-3': {
    titulo: 'El spread y el apalancamiento',
    pago: true,
  },
  'm3-1': {
    titulo: 'Por qué los días malos se vuelven peores',
    objetivo: 'Reconocer el momento en que una pérdida empuja a la siguiente.',
    explicacion: [
      'Casi nadie pierde la cuenta en una sola operación. Se pierde en un mal día: una pérdida, después otra abierta para recuperar la primera, más grande y con menos análisis.',
      'Cuando ya vas perdiendo, la cabeza busca recuperar, no analizar. Las decisiones salen peores justo cuando más falta hacen buenas.',
      'Por eso la regla de cuándo parar se escribe ANTES, con la cabeza fría, y no en mitad del día.',
    ],
    ejemplo: [
      'Dos formas de cerrar el mismo mal día, con 1.000 USD de capital:',
      'A: pierdes 10, paras. Al día siguiente sigues con 990.',
      'B: pierdes 10, abres otra con el doble para recuperar y pierdes 20, abres otra más con 40 y pierdes. Al día siguiente tienes 930.',
      'B no tuvo peor suerte: tomó más decisiones con la cabeza caliente.',
    ],
    noDice: [
      'Parar no asegura que el día siguiente salga mejor. Lo que sí hace es que un mal día no se coma la cuenta.',
      'No te dice cuál es tu límite: lo decides tú.',
    ],
    video: {
      archivo: 'm3-1',
      desc: 'Video con voz: dos maneras de cerrar el mismo mal día con 1.000 USD, y la pestaña Riesgo con los dos frenos de «Mi perfil de riesgo»: la pérdida máxima del día y las pérdidas seguidas, que se ponen antes, con la cabeza fría.',
    },
    hazlo: {
      tab: 'calc',
      boton: 'Ir a Riesgo',
      texto: 'En «Mi perfil de riesgo», pon tu pérdida máxima del día y cuántas pérdidas seguidas aguantas. Si no sabes qué poner, la app te propone unos valores.',
    },
    preguntas: [
      {
        p: '¿Cuándo es mejor decidir cuándo parar?',
        opciones: ['Cuando vas perdiendo', 'Antes de empezar el día', 'Al final de la semana'],
        correcta: 1,
        porque: 'Con la cabeza fría, antes de que las pérdidas empujen a decidir mal.',
      },
      {
        p: '¿Qué suele pasar después de una pérdida grande?',
        opciones: ['Se opera con más cuidado', 'Se intenta recuperar rápido, con más riesgo', 'No pasa nada'],
        correcta: 1,
        porque: 'Las ganas de recuperar empujan a operaciones más grandes y peor pensadas.',
      },
      {
        p: 'Parar a tiempo…',
        opciones: ['Hace que mañana ganes', 'Evita que un mal día se coma la cuenta', 'Hace que aciertes más'],
        correcta: 1,
        porque: 'No cambia el acierto: limita el daño de los días malos.',
      },
    ],
  },

  'm3-2': {
    titulo: 'El freno: pérdida del día y pérdidas seguidas',
    pago: true,
  },
  'm0-1': {
    titulo: 'Información, no señales',
    objetivo: 'Saber qué te da esta app y qué no, antes de usarla con dinero.',
    explicacion: [
      'Esta app junta en un solo sitio lo que te llevaría una hora de mirar gráficos: qué divisas están fuertes y cuáles débiles, qué noticias vienen, cuánto cuesta abrir una operación y cuánto mantenerla, y qué pares se mueven juntos.',
      'La dirección, el Stop-loss y el Take-profit que ves en algunas pantallas son EXPERIMENTOS: reglas que la app anota cada día y resuelve después con los precios reales, para saber si funcionan.',
      'Están ahí para que veas cómo van, no para que las copies. Mientras un experimento no tenga suficientes operaciones reales, su resultado puede ser pura suerte.',
      'Piénsalo como un mapa del tiempo: te dice si va a llover, pero la decisión de salir con paraguas es tuya.',
    ],
    ejemplo: [
      `Cada experimento tiene que llegar a ${L} operaciones reales antes de que su resultado signifique algo.`,
      'Cuando llega, quien decide es el desarrollador de la app: seguir midiendo, cambiar a otro experimento o, si el resultado es bueno, empezar a darlo como señal. Si el resultado es malo, también se informa.',
    ],
    noDice: [
      'No te dice qué operación abrir ni cuándo.',
      'No te promete que vayas a ganar. Ninguna herramienta puede prometerlo.',
      'No es asesoría financiera: las decisiones y el riesgo son tuyos.',
    ],
    video: {
      archivo: 'm0-1',
      desc: 'Video con voz: el Barrido con los datos reales de ese día. Se abre la tarjeta «Qué es esta app», se lee que nada de lo que se ve es una señal para copiar, y después se abre Historial → Experimentos, donde están todos los experimentos juntos y su aviso de que no son señales.',
    },
    hazlo: {
      tab: 'barrido',
      boton: 'Ir al Barrido',
      texto: 'Arriba del todo está la tarjeta «Qué es esta app». Ábrela y léela entera: es lo mismo que esta lección, siempre a mano.',
    },
    preguntas: [
      {
        p: 'Ves en la app un par con dirección, Stop-loss y Take-profit. ¿Qué es?',
        opciones: ['Una orden que hay que copiar', 'Un experimento que la app está midiendo', 'Una garantía de ganancia'],
        correcta: 1,
        porque: 'Son experimentos: la app los anota y los resuelve con precios reales para saber si funcionan. No son órdenes para copiar.',
      },
      {
        p: `¿Cuántas operaciones reales necesita un experimento antes de que su resultado signifique algo?`,
        opciones: ['10', `${L}`, '1.000'],
        correcta: 1,
        porque: `${L}. Con menos, un resultado alto y uno bajo pueden ser la misma suerte.`,
      },
      {
        p: '¿Quién toma la decisión de abrir una operación?',
        opciones: ['La app', 'El desarrollador', 'Tú'],
        correcta: 2,
        porque: 'Tú. La app te da información; la decisión y el riesgo son tuyos.',
      },
    ],
  },

  'm0-2': {
    titulo: 'Por qué los números chicos no dicen nada',
    objetivo: 'Entender el ± que va al lado de cada porcentaje y saber cuándo un acierto ya se puede creer.',
    explicacion: [
      'Si tiras una moneda 10 veces y salen 7 caras, no está trucada: eso pasa todo el rato. Si la tiras 400 veces y salen 280, ahí sí pasa algo. Es el mismo 70 %, y significa cosas completamente distintas.',
      'Con las operaciones pasa igual. Por eso la app pone al lado de cada porcentaje un «±»: cuánto puede moverse ese número solo por casualidad.',
      'Con pocas operaciones el ± es enorme. Con muchas, es pequeño.',
    ],
    ejemplo: [
      `Con 9 operaciones, el margen es de ±${margen(9)} puntos.`,
      `Con 25, de ±${margen(25)}.`,
      `Con 100, de ±${margen(100)}.`,
      `Con ${L}, de ±${margen(L)}.`,
      'Un caso real de esta app: el desarrollador vio en su Historial un 89 % de acierto. Eran 9 operaciones. Con una moneda cargada al 55 %, sacar 8 o 9 aciertos de 9 pasa una de cada 26 veces. O sea que ese 89 % no demostraba nada.',
    ],
    formula: {
      texto: 'margen ≈ 98 ÷ √(número de operaciones)',
      conNumeros: `con 25 operaciones: 98 ÷ √25 = 98 ÷ 5 ≈ ${margen(25)} puntos`,
    },
    noDice: [
      'No te dice que un número esté mal calculado: está bien calculado y todavía no significa nada.',
      'No te dice si una regla funciona. Solo te dice cuándo ya se podrá saber.',
      'Es el margen del peor caso, a propósito: si se afinara a favor, serviría para presumir, no para decidir.',
    ],
    video: {
      archivo: 'm0-2',
      desc: 'Video con voz: el Historial con el registro real de ese día. Se señala el ± que va pegado al acierto según cuántas operaciones lleva cada regla, y en «Experimentos» el aviso de cuántas le faltan a un experimento para que su número signifique algo.',
    },
    hazlo: {
      tab: 'diario',
      boton: 'Ir al Diario',
      texto: 'Abre «Tus números por grupos». Mira el ± al lado de cada porcentaje y fíjate cuántas operaciones lleva cada grupo.',
    },
    preguntas: [
      {
        p: 'Una regla lleva 10 operaciones y acierta el 70 %. ¿Qué puedes concluir?',
        opciones: ['Que funciona', 'Que no funciona', 'Todavía nada: con 10 operaciones el margen es enorme'],
        correcta: 2,
        porque: `Con 10 operaciones el margen ronda ±${margen(10)} puntos: un 40 % y un 70 % pueden ser el mismo número.`,
      },
      {
        p: '¿Qué pasa con el ± cuando hay más operaciones?',
        opciones: ['Se hace más pequeño', 'Se hace más grande', 'No cambia'],
        correcta: 0,
        porque: 'Se hace más pequeño: con más datos, la casualidad pesa menos.',
      },
      {
        p: 'El 89 % del desarrollador sobre 9 operaciones…',
        opciones: ['Demostraba que la app funciona', 'No demostraba nada todavía', 'Demostraba que no funciona'],
        correcta: 1,
        porque: 'Con 9 operaciones, un 89 % es compatible con no tener ninguna ventaja.',
      },
    ],
  },

  'm2-1': {
    titulo: 'Arriesgar siempre el mismo porcentaje',
    objetivo: 'Saber por qué se arriesga un porcentaje fijo y pequeño del capital en cada operación.',
    explicacion: [
      'El riesgo de una operación es lo que pierdes si toca el Stop-loss. Quien empieza suele pensar en cuánto puede ganar; quien dura en el mercado piensa primero en cuánto puede perder.',
      'La costumbre más extendida es arriesgar entre el 1 % y el 2 % del capital en cada operación, y que sea siempre el mismo porcentaje.',
      'La razón es que las pérdidas seguidas pasan, aunque lo hagas todo bien. Con un riesgo pequeño aguantas la mala racha; con uno grande, una mala racha te saca del juego.',
      'Y recuperar cuesta más que perder: si pierdes la mitad del capital, para volver al principio tienes que ganar el doble de lo que te quedó.',
    ],
    ejemplo: [
      'Diez pérdidas seguidas, empezando con 1.000 USD:',
      'Arriesgando el 1 % cada vez, te quedan unos 904 USD.',
      'Arriesgando el 2 %, unos 817 USD.',
      'Arriesgando el 10 %, unos 349 USD. Perdiste casi dos tercios.',
      'Y si pierdes el 50 %, para volver a los 1.000 USD necesitas ganar un 100 % sobre lo que te quedó.',
    ],
    formula: {
      texto: 'capital después de n pérdidas = capital × (1 − riesgo)ⁿ',
      conNumeros: '1.000 × (1 − 0,01)¹⁰ = 1.000 × 0,904 ≈ 904 USD',
    },
    noDice: [
      'No te dice que con el 1 % vayas a ganar: solo que una mala racha no te saca del juego.',
      'No es una regla del mercado: es una costumbre de gestión del riesgo. El porcentaje lo decides tú.',
    ],
    video: {
      archivo: 'm2-1',
      desc: 'Video con voz: «Mi perfil de riesgo» de la pestaña Riesgo con un perfil de ejemplo de 1.000 USD. Se cambia el riesgo entre 1 %, 2 % y 3 % y se ve cuánto se arriesga por operación; después, cuánto queda tras diez pérdidas seguidas con cada porcentaje.',
    },
    hazlo: {
      tab: 'calc',
      boton: 'Ir a Riesgo',
      texto: 'Arriba está «Mi perfil de riesgo». Pon tu capital y el porcentaje que quieres arriesgar por operación. La calculadora de debajo lo usará sola.',
    },
    preguntas: [
      {
        p: '¿Qué es el riesgo de una operación?',
        opciones: ['Lo que puedes ganar', 'Lo que pierdes si toca el Stop-loss', 'El precio de entrada'],
        correcta: 1,
        porque: 'Es lo que pierdes si el precio llega al Stop-loss.',
      },
      {
        p: 'Tras diez pérdidas seguidas, ¿quién conserva más capital?',
        opciones: ['Quien arriesga el 1 % cada vez', 'Quien arriesga el 10 % cada vez', 'Los dos igual'],
        correcta: 0,
        porque: 'El 1 % conserva unos 904 de cada 1.000; el 10 %, unos 349.',
      },
      {
        p: 'Si pierdes el 50 % del capital, ¿cuánto tienes que ganar para volver al principio?',
        opciones: ['50 %', '75 %', '100 %'],
        correcta: 2,
        porque: 'Un 100 %: de 500 a 1.000 hay que duplicar lo que queda.',
      },
    ],
  },

  'm2-2': {
    titulo: 'Stop-loss, Take-profit y la relación R/B',
    objetivo: 'Entender qué es la relación riesgo/beneficio y qué acierto hace falta para no perder.',
    explicacion: [
      'El Stop-loss es el precio en el que la operación se cierra perdiendo. El Take-profit es el precio en el que se cierra ganando. Los dos se ponen al abrir, antes de que el mercado te ponga nervioso.',
      'La relación riesgo/beneficio (R/B) compara las dos distancias. 1:2 quiere decir que puedes ganar el doble de lo que arriesgas.',
      'Cuanto más lejos el Take-profit comparado con el Stop-loss, menos veces hace falta acertar para no perder. Pero también llega menos veces.',
    ],
    ejemplo: [
      'Con R/B 1:1, hace falta acertar el 50 % de las veces para quedar igual.',
      'Con 1:1,5, el 40 %.',
      'Con 1:2, el 33 %.',
      'Con 1:0,5 (el objetivo a la mitad que el stop), el 67 %.',
      'Y a eso hay que sumarle el spread y el swap, que se pagan siempre.',
    ],
    formula: {
      texto: 'acierto para no perder = 1 ÷ (1 + R/B)',
      conNumeros: 'con 1:2 → 1 ÷ (1 + 2) = 0,33 → 33 %',
    },
    noDice: [
      'Un R/B alto no hace ganar por sí solo: reparte el resultado entre cuántas veces aciertas y cuánto ganas. Esta app lo midió con doce combinaciones de Stop-loss y Take-profit sobre cinco años, y ninguna convertía una regla perdedora en ganadora.',
      'No te dice dónde poner el Stop-loss: eso sale de cuánto se mueve el par (el ATR) y de tu análisis.',
    ],
    video: {
      archivo: 'm2-2',
      desc: 'Video con voz: el Analizador con los datos reales de ese día. Se elige un par y una dirección cualquiera solo para ver las cuentas, y se prueban los tres métodos de Stop-loss: cambian el Stop-loss, el Take-profit, el R/B y el lote.',
    },
    hazlo: {
      tab: 'analizar',
      boton: 'Ir a Analizar',
      texto: 'Elige un par y una dirección. La tarjeta te enseña el Stop-loss, el Take-profit y su R/B. Prueba los tres métodos de Stop-loss y mira cómo cambia el R/B.',
    },
    preguntas: [
      {
        p: '¿Qué quiere decir un R/B de 1:2?',
        opciones: ['Que arriesgas el doble de lo que puedes ganar', 'Que puedes ganar el doble de lo que arriesgas', 'Que aciertas 2 de cada 3'],
        correcta: 1,
        porque: 'Que la distancia al Take-profit es el doble que la distancia al Stop-loss.',
      },
      {
        p: 'Con R/B 1:1, ¿qué acierto necesitas para quedar igual (sin contar costes)?',
        opciones: ['33 %', '50 %', '67 %'],
        correcta: 1,
        porque: '1 ÷ (1 + 1) = 50 %.',
      },
      {
        p: '¿Un R/B alto hace que una regla gane?',
        opciones: ['Sí, siempre', 'No por sí solo: cambia el acierto que hace falta', 'Solo en intradía'],
        correcta: 1,
        porque: 'Reparte el resultado entre acierto y tamaño de la ganancia, pero no crea una ventaja que no existe.',
      },
    ],
  },

  'm2-3': {
    titulo: 'El lote sale del Stop-loss',
    objetivo: 'Calcular el lote para arriesgar siempre lo mismo, sea el Stop-loss corto o largo.',
    explicacion: [
      'Un lote mal calculado te puede vaciar la cuenta aunque aciertes más de lo que fallas. Un lote bien calculado hace que cada error te cueste exactamente lo que decidiste.',
      'El error más común es usar siempre el mismo lote. Así, una operación con el Stop-loss lejos arriesga mucho más que una con el Stop-loss cerca, sin que te des cuenta.',
      'Lo correcto es al revés: primero decides cuánto arriesgar en dinero (tu porcentaje), después miras a cuántos pips está el Stop-loss, y de ahí sale el lote.',
      'Con el Stop-loss lejos, el lote baja. Con el Stop-loss cerca, sube. Lo que se queda igual es lo que arriesgas.',
      'No tienes que hacer la cuenta a mano: la calculadora (pestaña Riesgo) y la tarjeta del Analizador sacan el lote de tu perfil de riesgo. Esta lección es para que sepas de dónde sale ese número y lo uses tal cual en tu bróker.',
    ],
    ejemplo: [
      'Capital 1.000 USD, riesgo del 1 %: arriesgas 10 USD.',
      'En EUR/USD, un pip vale 10 USD por cada lote entero.',
      'Con el Stop-loss a 25 pips: 10 ÷ (25 × 10) = 0,04 lotes.',
      'Con el Stop-loss a 50 pips: 10 ÷ (50 × 10) = 0,02 lotes.',
      'En los dos casos, si toca el Stop-loss pierdes 10 USD.',
      `Y lo que pasa sin calcularlo: aciertas ${ACIERTOS_LOTE} de 10 ganando 10 USD cada vez, pero las ${10 - ACIERTOS_LOTE} que fallas llevaban un lote tres veces más grande y pierdes 30 USD en cada una. ${ACIERTOS_LOTE} × 10 = +${ACIERTOS_LOTE * 10} USD y ${10 - ACIERTOS_LOTE} × 30 = −${(10 - ACIERTOS_LOTE) * 30} USD: acertaste más veces y perdiste ${(10 - ACIERTOS_LOTE) * 30 - ACIERTOS_LOTE * 10} USD.`,
    ],
    formula: {
      texto: 'lote = dinero que arriesgas ÷ (pips del Stop-loss × valor del pip por lote)',
      conNumeros: '10 ÷ (25 × 10) = 0,04 lotes',
    },
    noDice: [
      'No te dice si la operación es buena: solo que, si sale mal, perderás lo que decidiste.',
      'El valor del pip cambia según el par y según la moneda de tu cuenta. En una cuenta en dólares, en los pares con dólar al final (EUR/USD, GBP/USD…) es 10 USD por lote; en los demás depende del precio. Si tu bróker te lleva la cuenta en euros, elige euros en «Mi perfil de riesgo» y la calculadora lo convierte sola.',
      'No incluye el spread ni el swap.',
    ],
    video: {
      archivo: 'm2-3-lote',
      desc: 'Video con voz: la calculadora con un perfil de 1.000 USD y un 1 % por operación. El Stop-loss pasa de 25 a 50 pips, el lote baja de 0,04 a 0,02 y lo que se arriesga se queda en 10 USD. Después, la misma cuenta en la tarjeta del Analizador, con los datos reales de ese día.',
    },
    hazlo: {
      tab: 'calc',
      boton: 'Ir a Riesgo',
      texto: 'En la calculadora, pon un par y un Stop-loss de 25 pips. Mira el lote. Cambia el Stop-loss a 50 pips y mira cómo baja el lote mientras lo que arriesgas se queda igual. Después, en Analizar, elige un par y una dirección: la tarjeta te da el lote con tu perfil.',
    },
    preguntas: [
      {
        p: 'Si alejas el Stop-loss y quieres arriesgar lo mismo, el lote…',
        opciones: ['Sube', 'Baja', 'Se queda igual'],
        correcta: 1,
        porque: 'Baja: más pips de distancia con el mismo dinero en juego piden un lote más pequeño.',
      },
      {
        p: 'Capital 2.000 USD, riesgo 1 %, Stop-loss a 20 pips en EUR/USD. ¿Qué lote?',
        opciones: ['0,01', '0,1', '1'],
        correcta: 1,
        porque: 'Arriesgas 20 USD: 20 ÷ (20 × 10) = 0,1 lotes.',
      },
      {
        p: '¿Qué va primero?',
        opciones: ['Elegir el lote', 'Decidir cuánto arriesgar y dónde va el Stop-loss', 'Abrir la operación'],
        correcta: 1,
        porque: 'Primero el riesgo y el Stop-loss; el lote sale de ahí.',
      },
    ],
  },
  'm4-1': {
    titulo: 'La fuerza de cada divisa',
    objetivo: 'Entender qué miden las barras de fuerza de las ocho divisas, arriba del Barrido.',
    explicacion: [
      'Un par son dos divisas. Si EUR/USD sube, puede ser porque el euro se fortalece o porque el dólar se debilita: mirando solo ese par no se sabe cuál de las dos fue.',
      'Por eso la app compara cada divisa contra las otras siete a la vez. Una divisa que sube contra casi todas está fuerte; una que baja contra casi todas, débil.',
      'Es como una liga de fútbol: no importa si un equipo le ganó a uno solo, sino cómo le va contra todos los demás.',
    ],
    ejemplo: [
      `En esta app se mira cuánto cambió cada divisa contra cada una de las otras siete en tres plazos: ${VENT.join(', ')}.`,
      `El plazo más corto pesa el ${PCT[0]} y los otros dos el ${PCT[1]} cada uno: así un solo movimiento brusco no decide todo.`,
      'Luego se promedian las siete comparaciones y sale un número por divisa. La lista del Barrido las ordena de la más fuerte a la más débil.',
    ],
    formula: {
      texto: `fuerza = promedio, contra las otras 7 divisas, de (${PCT[0]} × cambio en ${VENT[0]} + ${PCT[1]} × cambio en ${VENT[1]} + ${PCT[2]} × cambio en ${VENT[2]})`,
      conNumeros: `si el euro sube un 0,2 % contra el dólar en el plazo corto y un 1 % en los dos largos: ${fmt(PESOS_FUERZA[0])} × 0,2 + ${fmt(PESOS_FUERZA[1])} × 1 + ${fmt(PESOS_FUERZA[2])} × 1 = ${fmt(+(PESOS_FUERZA[0] * 0.2 + PESOS_FUERZA[1] + PESOS_FUERZA[2]).toFixed(2))} en esa comparación; lo mismo contra las otras seis, y el promedio.`,
    },
    noDice: [
      'No dice que la divisa fuerte vaya a seguir fuerte: mide lo que ya pasó.',
      'No dice qué par abrir ni cuándo.',
      'No es una señal. Es un resumen de cómo se movieron las ocho divisas.',
    ],
    video: {
      archivo: 'm4-1',
      desc: 'Video con voz: el Barrido con los datos reales de ese día. Se señalan las barras de fuerza de las ocho divisas, la más fuerte y la más débil, y se explica que cada una sale de compararla con las otras siete.',
    },
    hazlo: {
      tab: 'barrido',
      boton: 'Ir al Barrido',
      texto: 'Arriba del Barrido están las barras de fuerza de las ocho divisas. Busca la más fuerte y la más débil de hoy.',
    },
    preguntas: [
      {
        p: 'EUR/USD sube. ¿Qué puedes saber solo con eso?',
        opciones: ['Que el euro está fuerte', 'Que el dólar está débil', 'Nada seguro: pudo ser cualquiera de las dos'],
        correcta: 2,
        porque: 'Un par solo no dice cuál de sus dos divisas se movió. Para eso la app compara cada una contra las otras siete.',
      },
      {
        p: '¿Contra cuántas divisas se compara cada una?',
        opciones: ['Contra una', 'Contra las otras siete', 'Contra el oro'],
        correcta: 1,
        porque: 'Contra las otras siete de la app, y se promedia.',
      },
      {
        p: 'Una divisa sale la más fuerte del día. ¿Qué te dice eso de mañana?',
        opciones: ['Que seguirá subiendo', 'Nada: mide lo que ya pasó', 'Que mañana se dará la vuelta'],
        correcta: 1,
        porque: 'La fuerza resume el pasado. No dice hacia dónde irá el precio.',
      },
    ],
  },

  'm4-2': {
    titulo: 'La diferencia que la app mira en cada par',
    pago: true,
  },
  'm4-3': {
    titulo: 'Por qué «10 contra 0» no es mucha diferencia',
    pago: true,
  },
  'm4-4': {
    titulo: 'Combinar una divisa fuerte con una débil, y elegir tú la dirección',
    pago: true,
  },
  'm5-1': {
    titulo: 'Tendencia: el precio y sus medias',
    objetivo: 'Saber qué es una media móvil y cómo decide la app si un par está en tendencia o no.',
    explicacion: [
      'Una media móvil es el precio promedio de las últimas velas. Si el precio está por encima de su media, viene subiendo; si está por debajo, viene bajando.',
      'Hay dos tipos. La SMA (media simple) da el mismo peso a todas las velas. La EMA (media exponencial) da más peso a las más recientes, así que reacciona antes.',
      `La app compara el precio con dos EMA: una rápida de ${EMA_C} velas y una lenta de ${EMA_L}. Aquí cada vela es ${SWING ? 'un día' : 'una hora'}.`,
      `Si el precio está por encima de la EMA ${EMA_C} y la EMA ${EMA_C} por encima de la EMA ${EMA_L}, la app dice «Alcista». Al revés, «Bajista». Si no están en ese orden, «Rango»: no hay una dirección clara.`,
    ],
    ejemplo: [
      TENDENCIA_MIN === 'media'
        ? `En esta app, para que un experimento aparezca basta con que el precio esté del lado correcto de la EMA ${EMA_C}. No espera a que las dos medias se ordenen, porque eso tarda en llegar después de un giro.`
        : `En esta app, para que un experimento de tendencia aparezca, las dos medias tienen que estar en orden: precio por encima de la EMA ${EMA_C} y la EMA ${EMA_C} por encima de la EMA ${EMA_L} (o todo al revés).`,
      `En el Analizador, «Medias móviles» enseña además las SMA ${PERIODOS_MEDIAS.sma.join(', ')} y las EMA ${PERIODOS_MEDIAS.ema.join(', ')}. Son las mismas que verías en un gráfico.`,
      'La EMA 200 puede salir vacía: necesita muchas velas de historia para dar el número correcto, y cuando no las hay la app prefiere no enseñarla a enseñar una cifra a medias.',
    ],
    formula: {
      texto: `Alcista = precio > EMA ${EMA_C} > EMA ${EMA_L} · Bajista = precio < EMA ${EMA_C} < EMA ${EMA_L} · si no, Rango`,
      conNumeros: `precio 1,1650, EMA ${EMA_C} 1,1620 y EMA ${EMA_L} 1,1580: 1,1650 > 1,1620 > 1,1580, así que la app dice «Alcista».`,
    },
    noDice: [
      'Que un par esté «Alcista» no dice que vaya a seguir subiendo: las medias miran hacia atrás.',
      'Las medias llegan tarde a los giros: el precio se da la vuelta primero y las medias lo siguen después.',
      'No es una señal para entrar. Es una forma de resumir hacia dónde se movió el precio.',
    ],
    video: {
      archivo: 'm5-1',
      desc: 'Video con voz: el Analizador con los datos reales de ese día. Se señala la fila «Tendencia» con sus dos EMA y después las medias móviles, y se explica cómo decide la app si un par está en tendencia o en rango.',
    },
    hazlo: {
      tab: 'analizar',
      boton: 'Ir al Analizador',
      texto: 'Elige un par y enciende «Tendencia (EMA)» y «Medias móviles». Mira si el precio está por encima o por debajo de cada media.',
    },
    preguntas: [
      {
        p: '¿En qué se diferencia una EMA de una SMA?',
        opciones: ['La EMA da más peso a las velas recientes', 'La EMA usa más velas', 'Son lo mismo con otro nombre'],
        correcta: 0,
        porque: 'La SMA pesa igual todas las velas; la EMA pesa más las últimas, por eso reacciona antes.',
      },
      {
        p: `Precio por encima de la EMA ${EMA_C}, pero la EMA ${EMA_C} por debajo de la EMA ${EMA_L}. ¿Qué dice la app?`,
        opciones: ['Alcista', 'Bajista', 'Rango: no están en orden'],
        correcta: 2,
        porque: 'Solo es «Alcista» si están las tres en orden: precio, media rápida y media lenta.',
      },
      {
        p: 'Un par sale «Alcista». ¿Qué sabes de mañana?',
        opciones: ['Que seguirá subiendo', 'Nada seguro: las medias miran hacia atrás', 'Que hay que abrirlo'],
        correcta: 1,
        porque: 'La tendencia resume lo que ya pasó. No dice qué va a pasar.',
      },
    ],
  },

  'm5-2': {
    titulo: 'RSI y ATR: cuánto se estiró y cuánto se mueve',
    pago: true,
  },
  'm5-3': {
    titulo: 'Rango: soportes, resistencias y compresión',
    pago: true,
  },
  'm6-1': {
    titulo: 'El spread: lo que pagas al entrar',
    objetivo: 'Saber qué es el spread, por qué toda operación empieza perdiendo un poco y por qué cambia según el par y la hora.',
    explicacion: [
      'Cada par tiene dos precios a la vez: el de venta (BID) y el de compra (ASK). El de compra siempre es un poco más alto. La diferencia entre los dos es el spread, y se mide en pips.',
      'Compras al precio de compra y, para cerrar, vendes al de venta. Por eso toda operación empieza perdiendo el spread: es lo que cobra el bróker por dejarte entrar.',
      'El spread no es fijo. Se estrecha cuando hay mucha gente operando (Londres y Nueva York abiertas a la vez) y se abre de golpe minutos antes y después de una noticia fuerte, de madrugada y los lunes al abrir.',
    ],
    ejemplo: [
      `Los pares con dólar suelen costar menos que los cruces. En la tabla con la que la app descuenta el coste en sus pruebas, EUR/USD cuesta ${fmt(SP_MAYOR)} pips y NZD/CHF ${fmt(SP_CRUCE)}: ${fmt((SP_CRUCE / SP_MAYOR).toFixed(1))} veces más.`,
      'En el Barrido, la tarjeta «Lo que cuesta abrir la operación» enseña el spread real de cada par mientras el puente de MT5 del desarrollador está encendido. Es el de una cuenta real del desarrollador de la app: el de tu bróker puede ser otro.',
    ],
    formula: {
      texto: 'spread = precio de compra (ASK) − precio de venta (BID)',
      conNumeros: `ASK ${fmt((1.16 + SP_MAYOR * 0.0001).toFixed(5))} y BID 1,16000: la diferencia es ${fmt((SP_MAYOR * 0.0001).toFixed(5))}, o sea ${fmt(SP_MAYOR)} pips.`,
    },
    noDice: [
      'Un spread bajo no hace que la operación gane: solo hace que entrar cueste menos.',
      'El spread que enseña la app no es el de tu bróker. Míralo en tu plataforma antes de operar.',
      'Un spread que se abre no dice hacia dónde se va a mover el precio: dice que en ese momento entrar es más caro.',
    ],
    video: {
      archivo: 'm6-1',
      desc: 'Video con voz: el Barrido con los datos reales de ese día. Se señala la tarjeta «Lo que cuesta abrir la operación» y el spread de un par con dólar y el de un cruce.',
    },
    hazlo: {
      tab: 'barrido',
      boton: 'Ir al Barrido',
      texto: 'Busca la tarjeta «Lo que cuesta abrir la operación» y compara el spread de EUR/USD con el de un cruce como EUR/NZD.',
    },
    preguntas: [
      {
        p: 'El precio de compra de un par es 1,16012 y el de venta 1,16000. ¿Cuánto es el spread?',
        opciones: ['1,2 pips', '12 pips', '0,12 pips'],
        correcta: 0,
        porque: 'La diferencia es 0,00012, o sea 1,2 pips.',
      },
      {
        p: '¿Por qué toda operación empieza perdiendo un poco?',
        opciones: ['Porque el bróker cobra el spread al entrar', 'Porque el precio siempre baja al abrir', 'Porque el Stop-loss está mal puesto'],
        correcta: 0,
        porque: 'Compras al precio de compra y cierras al de venta: la diferencia es el spread.',
      },
      {
        p: '¿Cuándo suele abrirse el spread?',
        opciones: ['Cuando hay mucha gente operando', 'Minutos antes y después de una noticia fuerte', 'Nunca cambia'],
        correcta: 1,
        porque: 'Con una noticia fuerte el precio pega saltos y el spread se abre. Con mucha gente, se estrecha.',
      },
    ],
  },

  'm6-2': {
    titulo: 'El swap: lo que cuesta dejarla abierta de noche',
    pago: true,
  },
  'm6-3': {
    titulo: 'Por qué el mismo coste pesa distinto',
    pago: true,
  },
  'm7-1': {
    titulo: 'El calendario: a qué hora puede haber sacudida',
    objetivo: 'Leer el calendario económico y saber para qué lo miran los traders: para elegir la hora, no la dirección.',
    explicacion: [
      'Los países publican datos de su economía en fechas y horas fijas: inflación, empleo, ventas, decisiones de tasas. El calendario económico es la lista de esas publicaciones.',
      `La app enseña las de las próximas ${HORAS_VISTA} horas de las 8 divisas que sigue. Cada una lleva la hora (la de tu teléfono), la divisa, el nombre en inglés tal como sale en cualquier calendario, y entre paréntesis de qué familia es.`,
      'También dice cuánto suele mover el precio: «Mueve mucho» o «Mueve algo». Las que casi no mueven nada no se enseñan, para que no tapen las importantes. Si en esas horas no viene ninguna, la tarjeta lo dice: no desaparece.',
    ],
    ejemplo: [
      'Minutos antes y después de una noticia que «mueve mucho», el precio puede pegar saltos y el spread se abre. Es cuando más caro sale entrar a ciegas.',
      'La tarjeta «Calendario económico» va arriba del todo en el Barrido. En el Analizador, la herramienta «Calendario» enseña solo las noticias de las dos divisas del par que estás mirando.',
    ],
    noDice: [
      'El calendario no dice hacia dónde se va a mover el precio: solo cuándo puede haber sacudida.',
      'No cambia ninguna señal de la app: es información para que elijas la hora.',
      '«Mueve mucho» no quiere decir que esa vez vaya a moverse: quiere decir que suele hacerlo.',
    ],
    video: {
      archivo: 'm7-1',
      desc: 'Video con voz: el Barrido con el calendario real de la mañana del día de la grabación. Se abre la tarjeta «Calendario económico» y se señalan la hora, la divisa y cuánto suele mover una noticia.',
    },
    hazlo: {
      tab: 'barrido',
      boton: 'Ir al Barrido',
      texto: 'Abre «Calendario económico» y busca la próxima noticia que «mueve mucho»: ¿de qué divisa es y a qué hora sale?',
    },
    preguntas: [
      {
        p: '¿Para qué miran los traders el calendario económico?',
        opciones: ['Para saber hacia dónde irá el precio', 'Para saber a qué hora puede haber sacudida', 'Para elegir el lote'],
        correcta: 1,
        porque: 'El calendario dice cuándo, no hacia dónde.',
      },
      {
        p: '¿Qué suele pasar con el spread minutos antes de una noticia que «mueve mucho»?',
        opciones: ['Se abre', 'Se cierra del todo', 'No cambia nunca'],
        correcta: 0,
        porque: 'Con una noticia fuerte el precio pega saltos y el spread se abre.',
      },
      {
        p: 'La hora que enseña el calendario de la app es…',
        opciones: ['La de Nueva York', 'La de tu teléfono', 'La de Londres'],
        correcta: 1,
        porque: 'Cada uno ve su propia hora: un suscriptor en Madrid y otro en Bogotá ven cada uno la suya.',
      },
    ],
  },

  'm7-2': {
    titulo: 'Lo previsto, lo anterior y la sorpresa',
    pago: true,
  },
  'm7-3': {
    titulo: 'Las noticias de los bancos centrales',
    pago: true,
  },
  'm8-1': {
    titulo: 'Dos operaciones que son una sola',
    objetivo: 'Darte cuenta de cuándo dos operaciones abiertas comparten una divisa y son, en el fondo, la misma apuesta.',
    explicacion: [
      'Cada par lleva dos divisas. Si compras EUR/USD y compras EUR/CHF, en las dos estás comprando euros. No son dos ideas distintas: es una sola idea, el euro, apostada dos veces.',
      'Si el euro cae, las dos operaciones pierden a la vez. Lo que parecía repartir el riesgo en realidad lo junta.',
      'El Diario lo avisa solo: cuando tienes dos o más operaciones abiertas que comparten una divisa, sale una tarjeta de «Riesgo concentrado» que dice cuál es y en qué pares.',
    ],
    ejemplo: [
      'Arriesgas el 1 % en EUR/USD y el 1 % en EUR/CHF, las dos compras. Si el euro se da la vuelta, pierdes las dos: es como haber arriesgado el 2 % en una sola idea.',
      'Compartir divisa no siempre suma: comprar EUR/USD y vender EUR/CHF son lados opuestos con el euro, y una puede tapar a la otra. El aviso del Diario solo mira que la divisa se repita; el lado lo tienes que mirar tú.',
    ],
    formula: {
      texto: 'riesgo de la idea = suma del riesgo de cada operación que apuesta a lo mismo',
      conNumeros: '1 % + 1 % = 2 % del capital en una sola idea (el euro).',
    },
    noDice: [
      'El aviso no dice que alguna de las dos esté mal: dice que dependen de lo mismo.',
      'No dice cuál cerrar. Esa decisión es tuya.',
      'Dos pares que no comparten divisa también pueden moverse juntos: eso es la correlación, la lección siguiente.',
    ],
    video: {
      archivo: 'm8-1',
      desc: 'Video con voz: el Diario de un usuario de ejemplo con dos operaciones abiertas que comparten el euro, y la tarjeta de «Riesgo concentrado» que sale sola.',
    },
    hazlo: {
      tab: 'diario',
      boton: 'Ir al Diario',
      texto: 'Mira tus operaciones abiertas: ¿alguna divisa se repite? Si es así, el Diario te lo dice arriba.',
    },
    preguntas: [
      {
        p: 'Compras EUR/USD y compras EUR/CHF. ¿Qué divisa se repite?',
        opciones: ['El dólar', 'El euro', 'El franco'],
        correcta: 1,
        porque: 'Las dos llevan el euro, y en las dos lo compras.',
      },
      {
        p: 'Arriesgas el 1 % en cada una de esas dos operaciones. ¿Cuánto tienes en juego en la idea «el euro sube»?',
        opciones: ['El 1 %', 'El 2 %', 'Nada'],
        correcta: 1,
        porque: 'Si el euro cae, pierden las dos: 1 % + 1 %.',
      },
      {
        p: '¿Qué dice el aviso de «Riesgo concentrado»?',
        opciones: ['Que cierres una', 'Que esas operaciones dependen de la misma divisa', 'Que van a perder'],
        correcta: 1,
        porque: 'Solo avisa de que no son apuestas independientes. La decisión es tuya.',
      },
    ],
  },

  'm8-2': {
    titulo: 'La correlación: cuánto se mueven juntos',
    pago: true,
  },
  'm8-3': {
    titulo: 'Cinco operaciones, una apuesta al dólar',
    pago: true,
  },
  'm9-1': {
    titulo: 'Armar la tarjeta: la dirección la pones tú',
    objetivo: 'Recorrer los cuatro pasos del Analizador y entender por qué, sin elegir una dirección, la app no calcula nada.',
    explicacion: [
      'El Analizador tiene cuatro pasos: el par, tu dirección (COMPRA o VENTA), cómo poner el Stop-loss y qué herramientas ver. Con eso arma una tarjeta con la entrada, el Stop-loss, el Take-profit, la relación riesgo/beneficio y el lote.',
      'La dirección no la elige la app, a propósito. Mientras no la eliges, la tarjeta solo dice «Elige COMPRA o VENTA para ver los niveles». Si la app la eligiera por ti, sería una señal más, y las señales de esta app todavía son experimentos.',
      `Para el Stop-loss hay tres métodos, y los tres son cuentas que la app ya usa: «La de la app» (la misma de sus señales), «${fmt(ATR_SIMETRICO)} ATR a cada lado» (la vara neutra con la que se miden las reglas en pruebas) y «Soporte y resistencia» (el Stop-loss ${fmt(COJIN_ESTRUCTURA)} ATR por fuera del extremo de las últimas 20 velas y el Take-profit en el otro extremo).`,
    ],
    ejemplo: [
      'Eliges EUR/USD y COMPRA: el Stop-loss queda por debajo del precio y el Take-profit por encima. Cambias a VENTA: se dan la vuelta.',
      'Si con un método los niveles no salen —por ejemplo, el precio está justo en el extremo de las 20 velas—, la tarjeta lo dice y te pide probar otro. No inventa un nivel a cero pips.',
      'El lote sale de tu perfil de riesgo, con la misma cuenta que la calculadora: si cambias de método, cambia la distancia del Stop-loss y el lote se ajusta para arriesgar lo mismo.',
    ],
    formula: {
      texto: 'par + tu dirección + método de Stop-loss + tu perfil = entrada, Stop-loss, Take-profit, R/B y lote',
      conNumeros: 'Sin dirección no hay niveles; sin perfil no hay lote. Las dos cosas las pones tú.',
    },
    noDice: [
      'La tarjeta no dice si la dirección que elegiste es buena: dice dónde quedan los niveles si la eliges.',
      'Ninguno de los tres métodos es «el bueno». Son formas distintas de medir la distancia, y cada una cambia cuánto arriesgas y cuánto buscas ganar.',
      'La app no está conectada a tu bróker: la operación, si decides abrirla, la abres tú.',
    ],
    video: {
      archivo: 'm9-1',
      desc: 'Video con voz: el Analizador con los datos reales de ese día. Se elige un par sin dirección (la tarjeta pide elegirla), después COMPRA y VENTA, y se ve cómo el Stop-loss y el Take-profit se dan la vuelta.',
    },
    hazlo: {
      tab: 'analizar',
      boton: 'Ir al Analizador',
      texto: 'Elige un par y fíjate en lo que dice la tarjeta antes de elegir la dirección. Después elige una y mira dónde quedan los niveles.',
    },
    preguntas: [
      {
        p: 'Abres el Analizador y eliges un par, pero ninguna dirección. ¿Qué enseña la tarjeta?',
        opciones: ['Los niveles de la dirección que la app recomienda', 'Que elijas COMPRA o VENTA para ver los niveles', 'Nada, está rota'],
        correcta: 1,
        porque: 'La app no elige la dirección: sin ella no calcula niveles ni lote.',
      },
      {
        p: '¿Por qué la app no elige la dirección por ti?',
        opciones: ['Porque sería una señal más, y sus señales todavía son experimentos', 'Porque no tiene datos', 'Porque el bróker no lo permite'],
        correcta: 0,
        porque: 'Elegir la dirección sería dar una señal sin validar.',
      },
      {
        p: 'Cambias el método del Stop-loss y la distancia pasa de 30 a 60 pips. ¿Qué pasa con el lote?',
        opciones: ['Se queda igual', 'Baja, para arriesgar lo mismo', 'Sube'],
        correcta: 1,
        porque: 'El lote sale de tu perfil: con el doble de distancia, la mitad de lote arriesga lo mismo.',
      },
    ],
  },

  'm9-2': {
    titulo: 'Revisar la tarjeta antes de decidir',
    pago: true,
  },
  'm9-3': {
    titulo: 'Tu forma de analizar: estilo y plantillas',
    pago: true,
  },
  'm10-1': {
    titulo: 'Crear una operación de práctica',
    objetivo: 'Mandar una tarjeta del Analizador al modo práctica y saber cómo decide la app si ganó o perdió.',
    explicacion: [
      'El modo práctica es operar sin dinero. Armas la tarjeta en el Analizador como siempre —el par, tu dirección, el método del Stop-loss— y en vez de abrirla en tu bróker pulsas «Practicar esta operación (sin dinero)».',
      `Desde ese momento la app la sigue sola con los precios reales. ${REVISA}`,
      'Cómo decide: solo cuentan las velas que EMPIEZAN después de crear la operación, para que nadie pueda practicar con un precio que ya sabe adónde fue. Si una misma vela toca el Stop-loss y el Take-profit, cuenta como perdida: la vela no dice cuál pasó primero y se elige el peor caso.',
      `Puedes tener hasta ${MAX_ABIERTAS} abiertas a la vez. Una abierta se puede borrar; una resuelta no, ni ganada ni perdida: si se pudieran borrar las perdidas, el acierto de la práctica sería inventado.`,
    ],
    ejemplo: [
      'Armas una compra de EUR/USD y pulsas «Practicar esta operación (sin dinero)». En el Diario, en «Modo práctica», aparece como abierta con su entrada, su Stop-loss y su Take-profit, y dice «esperando».',
      'Con «Ver la gráfica» ves las mismas velas con las que la app decide, y encima lo que tenías en el Analizador al crearla.',
      'Cuando el precio toca uno de los dos niveles, pasa sola a «Resueltas» como ganada o perdida. Tú no haces nada.',
    ],
    formula: {
      texto: 'tarjeta del Analizador → «Practicar esta operación (sin dinero)» → la app la sigue sola → ganada o perdida',
      conNumeros: `Hasta ${MAX_ABIERTAS} abiertas. Solo cuentan las velas que empiezan después de crearla; si una vela toca los dos niveles, cuenta como perdida.`,
    },
    noDice: [
      'Que una operación de práctica gane no quiere decir que la misma operación hubiera ganado con dinero: con dinero el precio de entrada puede salir peor.',
      'La práctica no es una señal: la dirección la eliges tú, como en el Analizador.',
      'Que la app la siga sola no quiere decir que la operación sea buena: dice qué pasó, no si había que hacerla.',
    ],
    video: {
      archivo: 'm10-1',
      desc: 'Video con voz: el Analizador con los datos reales de ese día. Se arma una compra, se pulsa «Practicar esta operación (sin dinero)» y se va al Diario: la operación sale en «Modo práctica» como abierta, con sus niveles, y se abre su gráfica.',
    },
    hazlo: {
      tab: 'analizar',
      boton: 'Ir al Analizador',
      texto: 'Arma una tarjeta con la dirección que tú elijas y pulsa «Practicar esta operación (sin dinero)». Después búscala en el Diario, en «Modo práctica».',
    },
    preguntas: [
      {
        p: '¿Desde dónde se crea una operación de práctica?',
        opciones: ['Desde el Barrido', 'Desde la tarjeta del Analizador, con «Practicar esta operación (sin dinero)»', 'Desde el bróker'],
        correcta: 1,
        porque: 'Sale de la misma tarjeta, para que los niveles se calculen en un solo sitio.',
      },
      {
        p: 'Una misma vela toca el Stop-loss y el Take-profit. ¿Cómo cuenta?',
        opciones: ['Como ganada', 'Como perdida, porque la vela no dice cuál pasó primero', 'No cuenta'],
        correcta: 1,
        porque: 'Se elige el peor caso: un número que se equivoca a tu favor no sirve para decidir.',
      },
      {
        p: '¿Se puede borrar una operación de práctica que ya perdió?',
        opciones: ['Sí, cuando quieras', 'No: solo se borran las abiertas, para que el acierto no mienta', 'Solo el primer día'],
        correcta: 1,
        porque: 'Si se pudieran borrar las perdidas, el número de la práctica sería inventado.',
      },
    ],
  },

  'm10-2': {
    titulo: 'El resultado en R, con lo que cuesta de verdad',
    pago: true,
  },
  'm10-3': {
    titulo: 'Para qué sirve practicar, y lo que no demuestra',
    pago: true,
  },
  'm11-1': {
    titulo: 'Acertar no es lo mismo que ganar',
    objetivo: 'Calcular qué acierto hace falta para no perder con una relación riesgo/beneficio, y leer un porcentaje de acierto al lado de ese número.',
    explicacion: [
      'Un porcentaje de acierto solo no dice si una forma de operar gana o pierde. Depende de cuánto ganas cuando aciertas y cuánto pierdes cuando fallas, o sea de la relación riesgo/beneficio (R/B).',
      `Si arriesgas lo mismo que buscas ganar (1:1), necesitas acertar más del ${EQ(1)} % para no perder. Si buscas ganar 1,5 veces lo que arriesgas, basta pasar del ${EQ(1.5)} %. Con 1:2, del ${EQ(2)} %. Y si arriesgas más de lo que buscas ganar —por ejemplo 1:0,7— necesitas acertar más del ${EQ(0.7)} %.`,
      'Eso es antes de los costes. El spread y el swap suben un poco ese número, como se vio en el módulo 6.',
      'Por eso esta app nunca enseña un acierto solo: en el laboratorio va al lado de «Acierto que hace falta para no perder», y en el Historial va con los pips o las unidades de riesgo.',
    ],
    ejemplo: [
      `Una forma de operar acierta el 55 % con R/B 1:0,7. Parece buena; pero con 1:0,7 hace falta el ${EQ(0.7)} %. Pierde dinero acertando más de la mitad de las veces.`,
      `Otra acierta solo el 40 % con R/B 1:2. Parece mala; pero con 1:2 basta el ${EQ(2)} %. Gana dinero fallando más de la mitad de las veces.`,
      'Un caso real de esta app, medido en 2026 sobre cinco años de velas: las señales de la app de swing acertaban el 56 % y aun así perdían unos 4 centavos por cada dólar arriesgado.',
    ],
    formula: {
      texto: 'acierto para no perder = 1 ÷ (1 + R/B)',
      conNumeros: `con R/B 1:1,5 → 1 ÷ 2,5 = ${EQ(1.5)} %   ·   con 1:0,7 → 1 ÷ 1,7 = ${EQ(0.7)} %`,
    },
    noDice: [
      'Que una forma de operar pase su acierto de equilibrio en el pasado no quiere decir que lo vaya a pasar mañana.',
      'Un R/B alto no es mejor por sí solo: con el Take-profit más lejos se acierta menos.',
      'Esta cuenta no dice hacia dónde irá el precio.',
    ],
    video: {
      archivo: 'm11-1',
      desc: 'Video con voz: el Analizador con los datos reales de ese día. Se lee el R/B de la tarjeta y se calcula el acierto que haría falta para no perder; después se cambia el método del Stop-loss a la vara neutra y se ve cómo cambia ese número.',
    },
    hazlo: {
      tab: 'analizar',
      boton: 'Ir al Analizador',
      texto: 'Arma una tarjeta, mira su R/B y calcula el acierto que haría falta para no perder: 1 ÷ (1 + R/B).',
    },
    preguntas: [
      {
        p: 'Una forma de operar acierta el 60 %. ¿Gana dinero?',
        opciones: ['Sí, siempre', `Depende de su R/B: con 1:0,5 haría falta el ${EQ(0.5)} %`, 'No, nunca'],
        correcta: 1,
        porque: 'El acierto solo no basta: hay que mirarlo al lado del R/B.',
      },
      {
        p: '¿Qué acierto hace falta para no perder con R/B 1:1, antes de costes?',
        opciones: [`Más del ${EQ(1)} %`, 'Más del 70 %', 'Más del 30 %'],
        correcta: 0,
        porque: `1 ÷ (1 + 1) = ${EQ(1)} %.`,
      },
      {
        p: 'Los costes (spread y swap), ¿cómo mueven ese número?',
        opciones: ['Lo bajan', 'Lo suben un poco', 'No lo tocan'],
        correcta: 1,
        porque: 'Cada operación paga algo, así que hace falta acertar algo más.',
      },
    ],
  },

  'm11-2': {
    titulo: 'Cuándo dos números son distintos de verdad',
    pago: true,
  },
  'm11-3': {
    titulo: 'El número que se elige después de mirar',
    pago: true,
  },
  'm12-1': {
    titulo: 'Traer tus operaciones del bróker',
    objetivo: 'Pasar tu historial de MT4 o MT5 al Diario sin copiarlo a mano, y entender por qué entra el resultado neto.',
    explicacion: [
      'En la pestaña Diario está «Importar operaciones del bróker». Exportas tu historial desde la plataforma (MT4: «Guardar como informe detallado»; MT5: «Informe») o un CSV, lo eliges, y la app lo lee.',
      'La app no se conecta a tu bróker y nunca te pide la contraseña de tu cuenta: solo lee el archivo que tú subes. Así nadie le entrega a la app la llave de su dinero.',
      'Antes de guardar nada te enseña cuántas operaciones entrarán, el resultado total y las cinco primeras, para que compruebes que el par y el resultado se leyeron bien. Nada se guarda hasta que lo confirmas.',
      'Cada operación entra con el resultado NETO: lo que dio el precio, más el swap, más la comisión. Es el único número que dice de verdad si ganaste o perdiste.',
      'Si vuelves a subir el informe entero, las que ya estaban no se repiten: la app las reconoce por el número de operación del bróker. Y lo que no analiza (oro, índices, acciones o pares que no sigue) se salta con un aviso.',
    ],
    ejemplo: [
      'Una línea de un informe de EJEMPLO: EUR/USD, resultado del precio +40,00, swap −3,20, comisión −1,50.',
      `La app la guarda con un resultado de ${din(IMP_NETO)}: lo que de verdad quedó en la cuenta.`,
      `Si subes el mismo informe otra vez, entran ${IMP_REPETIDAS} operaciones nuevas: la que ya estaba no se cuenta dos veces.`,
    ],
    formula: {
      texto: 'resultado neto = resultado del precio + swap + comisión',
      conNumeros: `40,00 + (−3,20) + (−1,50) = ${din(IMP_NETO)}`,
    },
    noDice: [
      'La app lee lo que dice tu informe: si el informe trae un error, entra el error.',
      'Si cerraste una operación por partes, revísala: la app todavía no sabe juntar los cierres parciales.',
      'Importar no juzga tus operaciones: solo las apunta.',
    ],
    video: {
      archivo: 'm12-1',
      desc: 'Video con voz: el Diario de un usuario de ejemplo, al que se le sube un informe de EJEMPLO (operaciones inventadas). Se leen las que entrarán, el resultado total con swap y comisión, la línea que se salta y las primeras filas. Se cancela sin guardar.',
    },
    hazlo: {
      tab: 'diario',
      boton: 'Ir al Diario',
      texto: 'Exporta tu historial desde MT4 o MT5 y súbelo en «Importar operaciones del bróker». Antes de confirmar, mira que el par y el resultado de las primeras estén bien.',
    },
    preguntas: [
      {
        p: '¿Necesita la app la contraseña de tu cuenta del bróker para importar?',
        opciones: ['Sí', 'No: solo lee el archivo que tú subes', 'Solo la primera vez'],
        correcta: 1,
        porque: 'La app nunca se conecta al bróker ni pide credenciales.',
      },
      {
        p: 'Una operación dio +40 por el precio, −3,20 de swap y −1,50 de comisión. ¿Qué entra al Diario?',
        opciones: ['+40,00', `${din(IMP_NETO)}`, '+44,70'],
        correcta: 1,
        porque: 'Entra el neto: precio más swap más comisión.',
      },
      {
        p: 'Subes el mismo informe dos veces. ¿Qué pasa?',
        opciones: ['Todo queda contado dos veces', 'Las que ya estaban no se repiten', 'Se borra lo anterior'],
        correcta: 1,
        porque: 'La app reconoce cada operación por su número en el bróker.',
      },
    ],
  },

  'm12-2': {
    titulo: 'Tus números por grupos',
    pago: true,
  },
  'm12-3': {
    titulo: 'Qué mirar en tus números y qué no concluir',
    pago: true,
  },
})
