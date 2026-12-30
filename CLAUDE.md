# Nestor Forex Intradía — memoria del proyecto

App hermana de **Nestor Forex** (repositorio `nestor-forex/nestor-forex`),
pensada para operar el mismo día (abrir y cerrar en horas, no en días).
Mismas cuentas/administrador, mismo diseño y pantallas, pero con datos e
indicadores calibrados para intradía en vez de swing.

## Por qué existe esta app separada

El 24 de julio de 2026 el usuario (Néstor) pidió que la app le diera
"información real a cualquier hora" según qué sesión estuviera abierta
(Nueva York, Londres, Asia, Oceanía). Al explicarle que los datos diarios
del BCE (que usa Nestor Forex) sirven para posiciones de horas-a-días pero
no para intradía real, decidió **dejar Nestor Forex tal cual** y pedir una
copia nueva, calibrada para intradía, sin tocar la que ya funciona.

## Diferencias clave con Nestor Forex

| | Nestor Forex | Nestor Forex Intradía |
|---|---|---|
| Fuente de precios | `api.frankfurter.dev` (BCE, 1 cierre/día) | Twelve Data (`time_series`, velas H1, refresco cada 15 min) |
| Indicadores de tendencia | EMA20 / EMA50 | EMA9 / EMA21 |
| RSI | 14, sobre cierres diarios | 14, sobre velas H1 |
| ATR | % diario | % por hora |
| Fuerza relativa | ventanas 1d/5d/20d | ventanas 1h/4h/24h |
| Extra | — | Puntos pivote de sesión (P/S1/S2/R1/R2) |
| Diario de operaciones | colección `users/{uid}/trades` | colección `users/{uid}/trades_intradia` (mismo proyecto de Firebase, mismas cuentas, estadísticas separadas) |
| Ícono | acento verde | acento ámbar (para distinguirlas en el celular) |

El motor de cálculo (`app/src/lib/marketCalc.js`) es el mismo algoritmo
portado y recalibrado — ver el archivo hermano en el otro repositorio si
hace falta comparar línea a línea.

### Aproximación de los puntos pivote

Esta fuente de datos solo trae precio de **cierre** por hora, no
máximo/mínimo real intrabar. Los pivotes se calculan con el máximo, mínimo
y cierre de esos precios de cierre en las 24 horas previas (una
aproximación honesta del día anterior, documentada también en la propia
app junto a las demás limitaciones — igual de transparente que cómo
Nestor Forex ya documenta que su ATR es "proxy cierre-a-cierre").

## Estado actual (24 de julio de 2026)

- ✅ Repositorio creado, app copiada y adaptada (branding, motor de
  cálculo intradía, colección de Firestore separada, ícono ámbar).
- ✅ `npm run build` y `npm run lint` pasan sin errores.
- ✅ Probado visualmente con datos simulados (arnés temporal, revertido
  antes de commitear): pantalla sin configurar, tablero con pivotes y
  fuerza relativa por hora se ven correctos.
- ✅ Néstor consiguió su llave gratuita de
  [twelvedata.com](https://twelvedata.com) y la pegó en
  `VITE_TWELVEDATA_KEY` (`app/.env.production`).
- ✅ Reglas de Firestore (con `trades_intradia`) publicadas en la consola
  de Firebase por Néstor. PR correspondiente (`nestor-forex/nestor-forex`
  #7) fusionado.
- ✅ Primera publicación en GitHub Pages hecha (hubo que activar
  manualmente "Source: GitHub Actions" en Settings → Pages del repo la
  primera vez — paso normal de GitHub para cualquier repo nuevo, no un
  error de configuración; ya quedó automático de ahí en adelante).
- ✅ **Confirmado con capturas del usuario contra la app publicada:** el
  fetch de Twelve Data (`useMarketData.js`) SÍ funciona contra la API
  real — fuerza relativa, pares, RSI, sparkline, %/20h y pivotes se ven
  con datos reales y coherentes. No hubo que tocar el parseo de la
  respuesta batch; el formato asumido (`{ [símbolo]: { values: [...] } }`)
  era correcto. También se confirmó que las 4 cuentas ya aprobadas en
  Nestor Forex aparecen automáticamente aprobadas aquí también (mismo
  proyecto de Firebase, sin necesidad de volver a registrarse), y que el
  Diario de esta app arranca vacío y separado del de la app hermana.
  **La app quedó completamente funcional de punta a punta.**

## Arquitectura

Misma que Nestor Forex (ver `README.md` del proyecto original para el
handoff de diseño completo) — `app/` es la app real, mismo stack
(React 19 + Vite 8 + PWA), mismos componentes de UI reutilizados tal cual
donde no había que tocar nada (Auth, Miembros, Calculadora, Pendiente,
CargandoApp, Glosario, Sparkline, etc.).

```
app/
  src/
    App.jsx                   # NOMBRE_APP = 'NESTOR FOREX INTRADÍA'
    lib/
      marketCalc.js            # motor recalibrado a H1 (EMA9/21, pivotes, fuerza 1h/4h/24h)
      useMarketData.js         # fetch a Twelve Data (time_series, H1), caché + refresco cada 15 min
      useTrades.js              # Firestore: users/{uid}/trades_intradia
      (el resto, igual que Nestor Forex)
firestore.rules                # copia idéntica a la del repo original (fuente de la verdad: el otro repo)
.github/workflows/preview-pages.yml   # build + deploy a GitHub Pages en push a main
```

## Convenciones de trabajo

Mismas que Nestor Forex: el usuario no sabe programar, cada paso que
requiera clics en GitHub/Firebase se da número por número, y se avisa
antes de cada fase grande. Rama de trabajo: se commitea directo a `main`
mientras el repo es nuevo (mismo patrón que el primer commit "Add files
via upload" del repo original); una vez publicada la primera versión,
usar ramas + PR como en Nestor Forex.

## Precio en vivo con TrueFX (2026-07-27/28, en curso)

El usuario pidió que la app diera "información real y precisa en tiempo
real" a cada suscriptor que la abre. Twelve Data (refresco cada 15 min)
se queda como la fuente del historial de 100 velas H1 — TrueFX no da
historial gratis, solo el precio del momento, así que **complementa, no
reemplaza**. Se evaluaron y descartaron antes de llegar aquí: subir de
plan en Twelve Data ($99/mes Pro para WebSocket real), OANDA (la cuenta
que abrió el usuario quedó en la división "OANDA Global Markets", que su
propia documentación excluye de la API v20 — además esa cuenta resultó
ser MT5, ni siquiera v20), su bróker (sin API pública para developers),
MetaApi.cloud (no es gratis, $30/mes mínimo), Interactive Brokers (las
cuentas demo no pueden recibir datos por API).

- **PR #1 (fusionado):** agrega `app/src/lib/useTrueFXLive.js` —
  mientras la app está abierta, abre sesión en TrueFX
  (`webrates.truefx.com/rates/connect.html`) y consulta cada 10s el
  precio de las 7 divisas. `useMarketData.js` reemplaza el cierre de la
  vela más reciente con ese precio en vivo antes de recalcular (EMA,
  RSI, fuerza relativa, pivotes) — si TrueFX falla, no pasa nada, la app
  sigue solo con Twelve Data, nunca se rompe por esto.
  `VITE_TRUEFX_USER`/`VITE_TRUEFX_PASS` en `.env.production`, mismo
  criterio que la llave de Twelve Data (cuenta de solo datos, sin
  fondos, bajo riesgo real de publicarla). Usuario: `NESTOR`.
- ⚠️ **Probado en la app real y TrueFX respondió `"not authorized"`**
  (confirmado con un script de diagnóstico corrido en GitHub Actions —
  PR #2, ya revertido/eliminado tras el diagnóstico, el entorno de
  desarrollo normal tiene bloqueado `webrates.truefx.com` igual que
  `api.twelvedata.com`). La app no se rompió (cayó de vuelta a "fuente:
  Twelve Data" sola, tal como se diseñó), pero el precio en vivo no
  funcionaba con TrueFX.
- ✅ **Causa real confirmada, y resuelta cambiando de proveedor:** no era
  la suscripción (el panel "Suscripciones" de Néstor mostraba "Vida /
  Gratis / Activo: Sí"). La verdadera razón: la página de precios
  actual de TrueFX (truefx.com) muestra planes de pago institucionales
  (uno visible en $7,450) — su API de streaming ya no es gratis para
  cuentas nuevas, pese a que la documentación de 2009-2019 (la única
  que se encontró al investigar) la describía como gratis con solo
  registrarse. Se abandonó TrueFX por completo.
- ✅ **PR #3 (fusionado):** se reemplazó por **Capital.com**
  (`useCapitalLive.js`), bróker de CFDs con API REST/WebSocket gratis
  confirmada en cuenta demo (sin fondos reales). Esta vez sí se probó
  con datos reales antes de fusionar (script de diagnóstico temporal en
  GitHub Actions): sesión exitosa, y los 7 precios de las divisas
  contra USD confirmados en una sola consulta batch
  (`GET /api/v1/markets?epics=...`). Credenciales en `.env.production`
  como `VITE_CAPITAL_API_KEY`/`VITE_CAPITAL_IDENTIFIER`/
  `VITE_CAPITAL_PASSWORD` (cuenta demo, mismo criterio de transparencia
  que las demás credenciales del archivo). Pendiente de confirmar en la
  app real: que el navegador no bloquee la llamada por CORS (no se pudo
  probar esa parte desde Node/GitHub Actions).
- **Aclaración importante sobre los 14 pares:** la app muestra 14 pares
  (7 "mayores" contra USD + 7 cruces como EUR/CHF, GBP/JPY, etc.), pero
  el motor (`computarBarrido` en `marketCalc.js`) calcula los cruces
  matemáticamente a partir de las 7 divisas contra USD — no hace falta
  pedirle datos en vivo de los 14 por separado a ningún proveedor. Con
  los 7 precios en vivo de Capital.com, los 14 pares completos quedan
  actualizados.

## Reporte diario automático (2026-07-27, en curso)

`reporte-diario.yml` corre cada día de semana a las 8:00 am hora de
Colombia (13:00 UTC), calcula el barrido con Twelve Data (necesita
internet real, por eso corre en GitHub Actions y no en el entorno de la
sesión de Claude) y **solo imprime el resultado en los logs** — nunca
lo envía a ningún lado por sí solo. Se creó una Routine (`trig_
01Gse2QF87kvjwVQD2dUzU4f`, cuenta de Néstor) que se dispara cada día de
semana a las 13:07 UTC, lee esos logs y le manda el reporte a Néstor por
este mismo chat. Advertencia real: al crearla, el sistema avisó que las
Routines no heredan automáticamente las herramientas de GitHub como un
"conector" — quedó atada a esta sesión (self-bind) en vez de crear una
sesión nueva en cada disparo, con la esperanza de que así sí mantenga
acceso. **No confirmado todavía si el primer disparo automático (mañana)
va a funcionar de punta a punta** — se hizo una prueba manual
(`fire_trigger`) pero no se alcanzó a verificar el resultado en esta
sesión antes de seguir con otras tareas.

## Avisos push al celular (fase 3, 2026-08-07)

Néstor eligió avisos **de la propia app** (Web Push) en vez de Telegram o
correo, sabiendo que tomaba más días, porque es lo único que permite que
**cualquier miembro aprobado** active sus propios avisos — no solo él. Eso
es lo que la vuelve vendible.

Usa el celular **Android y iPhone**, así que el soporte cubre los dos.

### Cómo funciona

El vigía (que ya corría cada hora anotando señales nuevas) ahora, además,
manda un aviso por cada señal nueva. El aviso **no pasa por ningún
servidor nuestro**: va de GitHub Actions directo al servicio de push de
Apple o de Google, cifrado con las claves que dio el navegador de cada
persona.

```
app/src/sw.js                    # el service worker: recibe el aviso y lo muestra
app/src/lib/push/vapid.js        # la clave pública, compartida por app y vigía
app/src/lib/push/soporte.js      # ¿puede este aparato?, y si no, por qué
app/src/lib/push/index.js        # activar/desactivar + guardar en Firestore
app/src/components/AvisosCard.jsx # el interruptor, en la pestaña Barrido
app/scripts/lib/firestore-rest.mjs # leer/borrar suscripciones desde Node
app/scripts/lib/push-envio.mjs     # armar el mensaje y mandarlo
app/scripts/prueba-push.mjs        # prueba completa, sin internet ni claves
```

### Decisiones que no hay que deshacer sin pensarlo

- **El service worker pasó de `generateSW` a `injectManifest`.** Era la
  única forma de manejar `push`. La caché sin internet sigue funcionando
  igual — la hace Workbox, solo que ahora la llamamos nosotros. ⚠️ El
  `sw.js` compilado tiene que quedar **autocontenido y parseable como
  script clásico**: `vite-plugin-pwa` lo registra sin `type: 'module'`, así
  que si alguien mete un `import` que no se pueda empaquetar, se rompe
  también la caché sin internet, y en silencio.
- **La clave VAPID pública vive en `vapid.js`, no en un `.env`.** No cambia
  entre entornos, y en un `.env` un build sin ese archivo compilaría igual
  y los avisos fallarían sin avisar. Vive sola en su archivo para que la
  app y el vigía usen la misma y no puedan desincronizarse.
- ⚠️ **Si se regenera el par de claves VAPID, todas las suscripciones
  guardadas dejan de servir**: hay que vaciar `pushSubs` y cada aparato
  tiene que volver a activar los avisos.
- **Una suscripción por APARATO, no por persona.** El id del documento sale
  de un hash del endpoint, así que reactivar en el mismo aparato sobrescribe
  en vez de duplicar (y hacer sonar el celular dos veces).
- **El idioma se guarda con la suscripción.** El vigía corre en un servidor
  y no tiene otra forma de saber en qué idioma mandar el aviso. `crearT`
  funciona en Node justamente para esto.
- **El envío va al final de `vigia.mjs`, aislado y con `import` dinámico.**
  Para cuando se llega ahí, el historial ya está escrito en disco. Ni un
  fallo de red, ni una clave mal puesta, ni que falte `web-push` instalado
  pueden costarnos esos datos, que son irrecuperables.
- **Filtro de calidad: R/B ≥ 1.5** (`PUSH_RB_MINIMO`). No es que las demás
  señales sean inválidas: es que no vale la pena que suene el celular por
  ellas. Es el mismo umbral que la app ya marca en ámbar.
- **En los logs nunca van las direcciones de envío** (son credenciales: con
  una, cualquiera le manda avisos a ese celular). Solo números y códigos de
  error. Los logs de Actions son públicos.
- **El caso de iPhone sin instalar se explica, no se esconde.** Apple solo
  entrega avisos a las apps instaladas en la pantalla de inicio. La tarjeta
  dice qué tocar en vez de mostrar un "no disponible" sin salida.

### Lo que Néstor tiene que hacer a mano (una sola vez)

No se pueden crear secretos del repositorio desde el entorno de la sesión
(el proxy de red bloquea esos endpoints de la API de Actions), así que:

1. `VAPID_PRIVATE_KEY` — secreto del repo (la mitad privada del par).
2. `FIREBASE_SERVICE_ACCOUNT` — secreto del repo, el JSON completo de una
   cuenta de servicio de Firebase. Es lo que deja al vigía leer las
   suscripciones de todos los usuarios saltándose las reglas.
3. **Publicar las reglas de Firestore** con la colección `pushSubs` en la
   consola de Firebase. Sin esto la app no puede guardar la suscripción.

Sin los dos secretos el vigía sigue funcionando igual y solo anota
`{"estado":"sin-configurar"}` — no falla.

### Estado: ✅ funcionando de punta a punta (2026-08-07)

PR #14 (la app y el envío) y #15 (la prueba a mano), los dos fusionados.
Néstor ya publicó las reglas y pegó los dos secretos.

**Verificado con un aviso real que le sonó en el celular**, no solo
compilando: la prueba a mano encontró 6 suscripciones en Firestore y
entregó 3 (las otras 3 dieron 410 — instalaciones viejas de cuando
desinstaló y volvió a instalar; el vigía las borra solo en su próximo
envío). Eso cubre la cadena entera: los dos secretos, el acceso a
`pushSubs`, que las claves VAPID casen y la entrega al aparato.

### Cómo probar los avisos (y por qué NO con el vigía)

`prueba-avisos.yml` (Actions → "Probar los avisos al celular" → Run
workflow) manda un aviso fijo a todos los aparatos suscritos. No toca la
fuente de precios ni gasta créditos.

⚠️ **No intentes probar los avisos lanzando el vigía a mano.** Ya se
intentó y no sirve, por dos motivos independientes:

1. Antes de llegar al código de los avisos descarga los precios, y el
   barrido gasta 7 de los 8 créditos por minuto del plan gratuito de
   Twelve Data. Va siempre al filo: el lanzamiento a mano del 7 de agosto
   se cayó con `HTTP 429` en `velas.mjs` tras 2 minutos de reintentos, sin
   ejecutar una sola línea de las notificaciones.
2. Aunque los precios bajen bien, solo manda algo si aparece una **señal
   nueva**, que puede tardar días.

### Dos cosas pendientes de decidir

- ⚠️ **El reloj de GitHub se salta horas.** El 7 de agosto, entre las 15:00
  y las 22:30 UTC debería haber corrido el vigía ~7 veces y corrió **2**
  (18:06 y 20:23, las dos bien). O sea que "cada hora" en la práctica es
  "cuando GitHub se acuerda". El propio `vigia.mjs` ya anota el minuto real
  de cada corrida justo para medir esto; con más días de datos habrá que
  decidir si se muda a otro servicio o se acepta.
- **El envío no tiene tiempos de espera.** Ni `firestore-rest.mjs` ni las
  llamadas de `web-push` cortan si el otro lado se queda callado. Como
  `vigia.yml` usa `concurrency` con `cancel-in-progress: false`, una corrida
  colgada haría cola con las siguientes. No ha pasado, pero conviene
  ponerles un límite antes de que pase.

## Historial de señales: ¿acierta la app? (2026-08-08)

Néstor pidió poder ver lo que el vigía guarda. El vigía ya anotaba las
señales, pero **no si acertaron**, que es la única pregunta que importa —
y sin ese dato no hay nada que vender.

```
app/scripts/lib/resolver.mjs      # decide ganada/perdida mirando las velas siguientes
app/src/lib/historialCalc.js      # las cuentas (compartido: lo usan Node y la app)
app/src/lib/useHistorial.js       # baja los datos de la rama `datos`
app/src/components/HistorialTab.jsx  # la pantalla (4ª pestaña)
app/scripts/prueba-resolver.mjs   # 22 comprobaciones, sin internet
```

### Decisiones que NO hay que ablandar

- **Si una vela toca el stop y el objetivo, cuenta como PERDIDA.** La vela
  solo guarda máximo y mínimo, no el orden, así que no se puede saber cuál
  llegó primero. Se elige el peor caso a propósito: un historial que se
  equivoca a favor propio no sirve para decidir si arriesgar dinero.
- **La vela en la que apareció la señal no cuenta**, solo las posteriores.
  La entrada es al cierre de esa vela.
- ⚠️ **En los 7 cruces (EUR/CHF, AUD/JPY…) el máximo y el mínimo son una
  cota MÁS ANCHA que la real** — `computarBarrido` los deriva de las
  divisas contra el dólar. Así que un nivel puede darse por tocado sin
  haberlo sido. Cada resultado lleva `exacto: true/false` y la pantalla
  enseña las dos cuentas por separado: el total y el de solo pares contra
  el dólar, que sí es exacto. **No mezclarlas en un solo porcentaje.**
- **Las señales se identifican por `id@vistoEl`**, no por `id`: la misma
  combinación par/lado/tipo reaparece con el tiempo y cada aparición es una
  operación distinta.
- Una señal cuya vela ya no está entre las 300 descargadas (~12 días) se
  marca `caducada` en vez de reintentarse cada hora para siempre.

### De dónde saca los datos la app

De la rama `datos` por https, con `raw.githubusercontent.com`. Sin base de
datos, sin servidor y sin costo; el repositorio es público. Guardarlo en
Firestore habrían sido miles de escrituras al mes para unos archivos que ya
existen y que además conviene que sean públicos: son la prueba de si la app
acierta.

### Estado

Verificado con `prueba-resolver.mjs` (22 comprobaciones) y en Chromium los
tres estados de la pantalla. ⚠️ **Sin datos reales todavía**: a 8 de agosto
el vigía no había encontrado ni una sola señal, así que la pantalla enseña
su estado vacío. Lo probado con datos es con datos inventados.

---

# Medir antes de creer (2026-08-12)

El día que la app pasó de "nos parece" a "lo medimos". Néstor lo pidió con
todas las letras: *"siento como que nos estancamos o volvemos a reversa,
necesito que seas sincero"*. Lo que sigue son números, no impresiones.

## El banco de pruebas y su vara de medir

`app/scripts/backtest.mjs` reconstruye, hora por hora, qué señales habría
dado la app sobre 7 meses de velas H1 reales, y las resuelve con el mismo
`resolver.mjs` del vigía. La regla de oro: para decidir la vela `i` solo se
le entregan velas hasta la `i`, y siempre las últimas 300 —exactamente lo
que ve el vigía en producción—. Hay prueba de que no mira el futuro.

Dos ideas que hay que conservar, porque son las que hacen que los números
signifiquen algo:

- **"por 1R"** (resultado por unidad de riesgo) es LA columna. Los pips
  engañan: una operación que gana 200 pips arriesgando 400 pierde dinero.
- **La geometría neutra (1:1)** es la vara de medir. Con stop y objetivo a
  la misma distancia, el resultado depende SOLO de acertar la dirección: por
  encima del 50% hay señal, por debajo hay señal con el signo cambiado, y en
  el 50% no hay nada. Sin esto, una geometría generosa disfraza de acierto
  lo que solo es un objetivo cercano.

## Lo que salió, sin adornos

Con la vara neutra y descontando 1,5 pips de spread por operación:

| | Ops | Acierto | por 1R |
|---|---:|---:|---:|
| Señales de **tendencia** (fuerza relativa) | 670 | 47% | −0,11 |
| Señales de **rango** | 409 | 54% | −0,01 |
| Señales de **retroceso** (nuevas) | 50 | 54% | +0,03 |

Con 670 operaciones ese 47% no es casualidad: **seguir la fuerza relativa en
velas de 1 hora pierde.** El rango llega a empate. El retroceso es lo único
positivo después de costes, y tiene demasiado pocas operaciones.

## Los tres cambios del día

1. **ADX de tendencia: 20 → 35.** El 20 de manual no hacía nada (quitaba 67
   operaciones de 1.210 y dejaba el resultado en el mismo −0,12). El tramo
   **20–25 resultó ser el peor de todos** (−0,25), peor que no tener
   tendencia. Con 35: −0,06. Sigue perdiendo, pero la mitad.

2. **Fuera la confirmación de 4 horas.** En 7 meses no vetó ni una señal:
   las velas H4 se arman con las mismas H1, así que casi nunca contradicen a
   la hora. Un filtro que nunca filtra hace creer que hay una protección que
   no existe. Se fueron `aH4`, `tendH4`, `exigirH4` y `vigilanciaH4`.

3. **Señal nueva de retroceso, EN LA SOMBRA.** Ver abajo.

## ⚠️ Dos trampas que casi cuelan un número falso

- **Un solo umbral para dos cosas opuestas.** El ADX lo quieren ALTO las de
  tendencia y BAJO las de rango, y salían de la misma constante. Subirlo a
  35 habría aflojado el modo rango sin querer. Ahora son `ADX_MIN = 35` y
  `ADX_MAX_RANGO = 20`, con prueba que falla si alguien vuelve a atarlas.
  El síntoma que lo delató: *"sin el filtro salen MENOS operaciones"*, que
  es imposible para un filtro.
- **`node --check` dice que la sintaxis está bien aunque falte un import.**
  Costó una corrida de CI entera. Por eso `.oxlintrc.json` tiene `no-undef`
  con `env: node` para `scripts/**/*.mjs`, y el lint va ANTES de descargar
  precios en el workflow.

## La sombra: cómo se prueba una regla sin arriesgar a nadie

La señal de retroceso (tendencia fuerte + el precio se devolvió a la EMA9
sin romper la EMA21) midió 54% y +0,03 con spread, **pero sobre 50
operaciones**, donde el margen de error es de ±14 puntos: ese 54% podría ser
un 40%. No alcanza para enseñarla, y no alcanza para tirarla.

Así que corre en la sombra: **el vigía la anota, todo lo demás la ignora.**

| | Qué ve |
|---|---|
| La app | nada — `derivarVista` sin `incluirRetrocesos` no las da |
| Los celulares | nada — los avisos salen de `nuevasVisibles` |
| Pantalla de Historial | nada — ni en la lista ni en el porcentaje |
| Registros del vigía | una línea aparte: *"En sombra (sin avisar)"* |

- `TIPOS_EN_SOMBRA` vive en `vigia-nucleo.mjs`, no suelto en `vigia.mjs`:
  es la promesa de que una regla sin aprobar no le llega a nadie, y eso
  tiene que poder comprobarse sin internet. Meter el siguiente experimento
  es añadir una palabra a ese Set.
- `sombra: true` **solo aparece cuando es verdad**, así que el historial ya
  escrito se sigue leyendo igual, sin migración.
- **NO pueden entrar en el porcentaje del Historial.** Ese es el número con
  el que Néstor decide si confiarle dinero a la app; contarían operaciones
  que nunca se le propusieron a nadie. Y no daría ningún síntoma: el número
  seguiría saliendo, solo que significando otra cosa.

**Cuándo volver a mirarlo:** cuando la línea "En sombra" del vigía llegue a
150–200 operaciones. Ahí el número ya significará algo. Antes, no.

## Lo que queda abierto

- **La geometría del retroceso desperdicia la señal.** Con la vara neutra da
  54%, pero con el stop al otro lado de la EMA21 cae al 38% y a −0,01. La
  dirección tiene algo; dónde poner los niveles, no está resuelto. **No
  ajustarlo sobre 50 operaciones**: sería inventar un número que funciona en
  estos 7 meses y en ningún otro sitio.
- **Los avisos al celular siguen pausados** en las dos apps
  (`src/lib/push/pausa.js`), porque el historial real iba 0 de 6.
- **MT5 importa por los DATOS** (spread real, tick volume, velas más finas),
  no por la velocidad. No arregla una regla que pierde: primero la regla.

---

# El rompimiento del rango de apertura (2026-08-25): tampoco

Medido sobre los mismos ~35 meses de velas H1 reales, con la vara neutra 1:1
y spread descontado. **No funciona.**

| Cómo se define "rompió" | Ops | Acierto | Por 1R |
|---|---:|---:|---:|
| Cierra fuera, rango de 1h | 19.571 | 44% | −0,26 |
| Cierra fuera, rango de 2h | 15.509 | 45% | −0,20 |
| **Cierra fuera, rango de 3h** *(el mejor)* | **13.484** | **46%** | **−0,17** |
| Toca el borde, rango de 1h | 21.372 | 42% | −0,26 |
| Toca el borde, rango de 2h | 23.665 | 40% | −0,28 |
| Toca el borde, rango de 3h | 22.435 | 40% | −0,27 |

Y el mejor, troceado por todos lados: Londres 46%, Nueva York 45%, compras
46%, ventas 45%, pares con dólar 47%, cruces 43%. **Ningún corte llega a 50.**

Objetivos más lejos empeora (−0,13 → −0,21 al pasar de 1× a 3× el ancho).
Exigir rangos anchos mejora un poco pero no salva (−0,17 → −0,09 al exigir
2× la anchura media del día previo), y a costa de dejar solo un tercio de las
operaciones.

## Por qué este resultado pesa más que los anteriores

**Trece mil operaciones.** Con esa cantidad, el margen de error del 46% es de
menos de un punto: no es ruido, no es mala suerte, no es "una ventana corta".
Es un no.

Y `toque` va peor que `cierre` en todos los rangos, que es exactamente lo que
predice un mercado sin memoria más un coste fijo: tocar el borde dispara
muchas más veces, y cada disparo paga spread.

## Lo que esto cierra

Con esto van **tres familias de reglas distintas** medidas sobre años en esta
app, y las tres pierden después de costes:

| Familia | La idea | Resultado |
|---|---|---|
| Tendencia / fuerza relativa | perseguir a la divisa fuerte | 46%, −0,12 a −0,14 |
| Retroceso | esperar a que se devuelva | 45%, −0,14 |
| Rompimiento de apertura | seguir al volumen de la sesión | 46%, −0,17 |
| Rango | operar el lateral | 51%, +0,03 **antes** de spread |

El rango es lo único que roza el 50, y descontando spread se va a negativo.

⚠️ **No proponer una cuarta variante de lo mismo sin decir antes qué la hace
distinta de estas tres.** Las tres se probaron creyendo que eran distintas.
Si la siguiente idea también entra "cuando el precio hace X en velas de una
hora", ya está medida.

## Lo único que ha salido positivo, tres veces seguidas

Trocear por el RSI de entrada:

| Fuente | Extendido (RSI ≥70 o ≤30) | Zona sana (30–70) |
|---|---|---|
| Historial real, 37 ops (2026-08-24) | 12% · −0,74 | 50% · +0,22 |
| Medición 3 años | peor | mejor |
| Historial viejo, 11 ops | 0 de 6 | 2 de 5 |

Tres caminos independientes apuntando al mismo sitio: **lo que pierde dinero
es entrar cuando el movimiento ya se hizo.** Eso no es una regla nueva — es
un filtro sobre las que ya existen, y es lo siguiente que hay que medir de
frente en vez de trocear a posteriori.

## Detalle técnico que no hay que romper

`apertura.mjs` **no usa `par.atrAbs`** para filtrar rangos estrechos, aunque
sería lo cómodo. Ese ATR es el del final de toda la serie: usarlo para juzgar
una sesión de hace dos años es mirar el futuro. Usa la anchura media de las
24 velas anteriores al arranque de la sesión.

La comprobación 3 de `prueba-apertura.mjs` lo caza —corre sobre media serie y
sobre la serie entera y exige que el tramo común salga idéntico, también CON
el filtro puesto—. Si alguien "simplifica" eso a `par.atrAbs`, la prueba falla.

---

# El filtro del RSI, medido de frente (2026-08-25)

Lo que salió, sobre los mismos ~35 meses, solo señales de tendencia, vara
neutra 1:1 y spread descontado. La mitad parte en 2025-04-24.

| Umbral | Ops | Señ/mes | Acierto | Por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|---:|
| Sin filtro *(hoy)* | 7.340 | 207,7 | 46% | −0,12 | −0,12 | −0,13 |
| Rechaza si RSI ≥ 80 | 7.525 | 213,0 | 47% | −0,12 | −0,12 | −0,11 |
| Rechaza si RSI ≥ 75 | 6.877 | 194,6 | 47% | −0,11 | −0,12 | −0,10 |
| **Rechaza si RSI ≥ 70** | **4.975** | **140,8** | **47%** | **−0,10** | **−0,10** | **−0,11** |
| Rechaza si RSI ≥ 65 | 2.438 | 69,0 | 46% | −0,12 | −0,14 | −0,08 |
| Rechaza si RSI ≥ 60 | 606 | 17,1 | 44% | −0,17 | −0,16 | −0,20 |

## Lo bueno: se porta como una regla de verdad, no como una casualidad

Es la primera cosa medida en esta app que pasa las tres pruebas a la vez:

- **La curva es suave.** 80 → 75 → 70 mejora progresivamente y después
  empeora en 65 y 60. No es un pico aislado en un número exacto, que es la
  firma de una coincidencia.
- **Aguanta en las dos mitades.** En 70 da −0,10 y −0,11. El ADX en 35 fallaba
  justo aquí: mejoraba en una ventana y desaparecía en la otra.
- **Deja 141 señales al mes.** No enmudece la app. Ese fue el error de agosto.

## Lo malo, y es lo que decide: el efecto es DIEZ VECES más pequeño de lo
## que decían los troceos

Esta es la lección cara de este día:

| Fuente | Extendido | Zona sana | Diferencia |
|---|---|---|---|
| Historial real, 37 ops | 12% | 50% | **38 puntos** |
| **Medido de frente, 3 años** | — | — | **1 punto** (46% → 47%) |

Los tres "hallazgos" anteriores decían que entrar extendido era catastrófico.
Medido de frente sobre 7.340 operaciones, quitar las extendidas mueve el
acierto **un punto** y el resultado de −0,12 a −0,10.

Aquel 12% de acierto salía de **17 operaciones**. Con 17 tiradas, un 12% y un
45% son perfectamente compatibles con la misma moneda. Y que "saliera tres
veces" no lo confirmaba: las tres eran el mismo troceo a posteriori sobre
muestras chicas, no tres pruebas independientes.

⚠️ **La regla que queda escrita:** un troceo a posteriori sirve para tener una
IDEA, nunca para tener un NÚMERO. El número solo vale si la regla se escribe
de frente y se mide fuera de la muestra donde se le ocurrió a uno.

## Qué hacer con esto

`RSI_MAX` queda en `null` —apagado— hasta que Néstor decida. Encenderlo en 70
es defendible: mejora en las dos mitades, la curva es suave y sigue dando 141
señales al mes. Pero **no convierte la app en ganadora**: la deja en −0,10 por
unidad de riesgo en vez de −0,12. Sigue perdiendo.

Con la geometría real de la app (no la neutra) el efecto es aún menor:
−0,15 sin filtro contra −0,14 en 70.

---

# Lo que se hizo el 2026-09-02

Dos cosas grandes, las dos ya fusionadas, publicadas y comprobadas.

## 1. Contar lo que cuesta operar de verdad (PR #32)

El banco de pruebas descontaba **1 pip de spread, igual para los 18 pares, y
nada de swap**. Las dos cosas empujaban en la misma dirección: hacían que las
reglas parecieran mejores de lo que son.

### El spread ahora va por par

EUR/USD cuesta menos de 1 pip; NZD/CHF o EUR/NZD cuestan 3 o 4. Con un número
único los cruces salían baratos, y son la mitad de la lista. Aquí pesa más que
en swing: los objetivos son de decenas de pips, así que un pip de más se lleva
un pedazo grande del resultado.

Están en `app/scripts/lib/costes.mjs`, **a propósito en el lado alto de lo
normal**: si el número final sale bien con costes generosos, sale bien de
verdad. Para afinarlos, abrir la plataforma con el mercado abierto y cambiar el
número — es el único sitio donde hay que tocarlo.

### El swap SÍ aplica, aunque la app se llame Intradía

Parecía razonable ignorarlo. Pero eso es la INTENCIÓN, no lo que pasa. Medido
sobre las 42 operaciones reales ya resueltas:

| | |
|---|---:|
| duración mediana | 9 horas |
| duración media | 17,9 horas |
| la más larga | 102 horas |
| **cruzaron al menos una noche** | **22 de 42 (52%)** |

⚠️ **Y no se cuenta por duración sino por los cortes reales de las 22:00 UTC.**
Una operación de 6 horas abierta a las 20:00 cruza uno; una de 20 horas abierta
a las 23:00 no cruza ninguno. Depende de la hora de entrada. Eso es
`nochesEntre()`, y es **la diferencia grande con swing**, donde cada vela ES un
día y las noches salen solas de `diasTardados`.

No se elige un número de swap: depende del diferencial de tipos de cada momento
y del margen de cada bróker, cambia mes a mes y no hay histórico. Se barren
cinco niveles y se enseña **a partir de cuál cambia la conclusión**.

### Lo que más valió: sacar `medir()` del script

`medir()` y el barrido de swap vivían dentro de `backtest.mjs`, que necesita
descargar miles de velas para arrancar. De ellos salen TODOS los números con
los que se decide encender o apagar una regla, y eran lo único sin comprobar.
Ahora están en `lib/backtest-nucleo.mjs`, con `prueba-costes.mjs`: 47
comprobaciones en un segundo, sin gastar créditos.

**No es teórico:** al sacar el barrido de swap del script apareció que llamaba
a `generarSenales` con los argumentos cambiados. El linter no lo veía —los dos
nombres existían— y el fallo no habría salido hasta después de gastar los
créditos del día.

⚠️ **Lección al portar pruebas desde swing:** la de costes se copió tal cual y
fallaron 5 comprobaciones. No era un error del código: los datos de mentira de
swing traen `diasTardados`, que aquí no se mira. **Una prueba portada que falla
suele estar diciendo que las dos apps son distintas ahí, no que el código nuevo
esté mal.** Mirar eso primero.

También se añadió `sinJuzgar` al resultado de `medir` (ya estaba en swing): si
un cambio de reglas dejara la mitad de las señales sin resolver, el acierto
seguiría saliendo bonito sobre las pocas que cerraron y nadie vería el hueco.

## 2. La app ya no le pide los precios a Twelve Data (PR #33)

Swing funcionaba así desde el 2026-08-09. Aquí llegó ahora.

### Los dos problemas que cierra

1. **La llave viajaba dentro de la app.** Cualquiera que abriera la página
   podía sacarla del JavaScript descargado y gastar la cuota. Es el mismo
   agujero que ya se cerró con las credenciales de Capital.com, por el mismo
   camino: si el navegador es quien pregunta, el navegador lleva la credencial
   encima. Comprobado sobre el build: la llave ya no aparece en `dist/`, ni la
   palabra «twelvedata».

2. **El techo de suscriptores era MUCHO peor de lo que se dijo.** No eran ~20:
   cada apertura costaba 7 créditos **y se repetía cada 15 minutos con la app
   abierta**. Ocho horas abierta = 224 créditos. **Tres personas agotaban los
   800 del día.** Y al agotarse la app no avisa: deja de traer precios.

### Cómo quedó

El vigía sigue **exactamente igual, una vez por hora**. No se tocó a propósito:
anota las señales, las juzga y manda los avisos, y el historial es lo único de
este proyecto que no se puede recuperar si se estropea. Correrlo cada 30
minutos duplicaría las corridas anotadas y haría sonar el celular el doble.

Aparte va `app/scripts/publicar-barrido.mjs`, que **solo** baja, calcula y
escribe `estado/barrido.json` en la rama `datos`. Corre **cada 30 minutos**
(`.github/workflows/publicar-barrido.yml`, al minuto 50 — el vigía va al 20, y
cada barrido gasta 7 de los 8 créditos por minuto que da el plan gratuito, así
que no pueden coincidir).

| cadencia | créditos/día | por qué no |
|---|---:|---|
| solo el vigía, cada hora | 168 | el reloj de GitHub se salta horas (medidos huecos de 7,6 h): un salto dejaría la app con datos de la mañana por la tarde |
| cada 15 min | 672 | cabe en 800, pero sin sitio para el reporte diario ni el banco de pruebas |
| **cada 30 min** | **336** | menos de la mitad, y **cada hora tiene dos oportunidades** de publicarse |

Total del día: 168 (vigía) + 168 (publicador) + 7 (reporte) = **343 de 800**.

⚠️ **No se pierde ninguna señal.** La app calcula sobre velas de una hora YA
CERRADAS, y esas no se mueven. Solo el precio de la hora en curso pasa de
refrescarse cada 15 min a cada 30.

### La llave YA NO está en este repositorio (2026-09-03, PR #35)

Néstor creó el secreto `TWELVEDATA_KEY` y se borró la línea de
`.env.production`. **En ese orden** — al revés se habrían quedado sin precios el
vigía y el reporte diario.

Cómo se comprobó que el secreto servía **antes** de borrar nada: en el log del
reporte salía `TWELVEDATA_KEY: ***` (GitHub solo enmascara así un secreto que
existe y no está vacío) y el reporte salió con precios reales. Como `leerLlave`
usa **primero** el secreto, la llave que funcionó fue la del secreto. Y después
de borrarla, el publicador volvió a correr con éxito.

⚠️ **SI SE AÑADE UN WORKFLOW NUEVO** que llame a estos guiones, hay que pasarle
el secreto o fallará:

```yaml
    env:
      TWELVEDATA_KEY: ${{ secrets.TWELVEDATA_KEY }}
```

📌 **Esto no es hipotético.** Al hacer el cambio apareció que
`comparar-reglas.yml` llamaba a estos guiones y **se había quedado sin el
`env`**. Habría fallado la próxima vez que alguien lo lanzara, y con la llave ya
borrada, sin explicación. Se descubrió revisando los workflows uno por uno antes
de borrar nada. **Revisar TODOS, no solo los que uno recuerda.**

✅ **En Swing también está cerrado** (sus PR #34 y #35, el mismo día). Era **la
misma llave en los dos** y comparten los 800 créditos, así que no bastaba con
sacarla de aquí: mientras siguiera publicada allí, seguía a la vista. Ahora no
está en ninguno de los dos repositorios.

Si algún día hay que cambiarla, se cambia en **los dos** secretos.

### La prueba nueva, y por qué su mercado inventado costó varios intentos

`app/scripts/prueba-barrido-publicado.mjs` corre el barrido sobre un mercado
inventado, lo publica, lo relee **pasando por JSON como el navegador** y exige
que `derivarVista` saque la vista idéntica. Vigila los dos fallos invisibles:
que **falte un campo** (la app se ve rara, no da error) y que **se cuele una
serie larga** (18 KB → más de 400).

⚠️ El primer mercado era una tendencia limpia: daba ADX 100 y **cero setups**,
porque una tendencia sin retrocesos deja el RSI clavado arriba y el filtro los
rechaza todos. **La prueba pasaba comparando dos listas vacías.** Ahora cada
divisa lleva una onda de periodo medio **con su propia fase**. Si se toca ese
mercado, mirar que siga pasando la comprobación de "más de cero setups".

⚠️ `armarBarrido` quita las series largas **por nombre de lo que SALE**, no de
lo que entra. Al revés, el día que `computarBarrido` calcule un campo nuevo la
app se quedaría sin él y el fallo aparecería como una pantalla rara. De que no
se cuele otra serie larga se encarga la prueba (falla si un campo publicado
trae más de 30 números).

### Textos que habían quedado falsos

El pie decía «precio en vivo (se actualiza cada 15 min)», verdad cuando la app
llamaba a la API ella misma. Corregido en los **13 idiomas**, junto con
«Descargando velas H1 en vivo…».

⚠️ Esta app **no tiene** el comparador de diccionarios que sí tiene swing. Se
comprobó a mano (254 claves, mismos tipos en los 13). Si se vuelven a tocar los
idiomas, conviene portarlo.

### Cómo se verificó, y cómo verificar en este entorno

No solo compilando. Con **Chromium**, sirviendo la app compilada y
alimentándola con el `barrido.json` **real de producción**: la pestaña Barrido
y el tablero completo pintaron enteros, en español, con precios reales
(EUR/USD 1.1585, una señal de venta en USD/JPY con sus niveles) y **cero
errores de consola**. Ninguna llamada a Twelve Data.

⚠️ **GitHub Pages está bloqueado** desde el entorno de estas sesiones, así que
la app publicada no se puede abrir desde aquí; `raw.githubusercontent.com` sí.
Chromium tampoco sale a internet solo: hay que pasarle
`proxy: { server: process.env.HTTPS_PROXY }`, y aun así falla contra algunos
destinos. Lo que funciona siempre es bajar el archivo con `curl` e interceptar
la petición en Playwright con ese contenido. El binario está en
`/opt/pw-browsers/chromium-1194/chrome-linux/chrome`.


## La API de GitHub Actions va con retraso — TODA, no solo el estado

Salió al verificar lo de la llave y vale para cualquier sesión futura que lance
un workflow y espere el resultado.

El **estado** dijo `in_progress` durante 10 minutos de un trabajo que había
terminado en 65 segundos. Ya había pasado el 2026-08-28.

📌 **Y aquí me equivoqué sobre la marcha, así que queda escrito:** al ver que
los logs daban 404 mientras el estado mentía, concluí que *los logs sí eran
fiables* —404 mientras corre, disponibles al terminar— y lo di por bueno. **Es
falso.** En la corrida siguiente los logs dieron 404 durante **13 minutos** de
un trabajo que también había terminado en 65 segundos. El 404 no distingue
«sigue corriendo» de «el log todavía no está publicado».

**Qué hacer entonces:** no deducir nada de que algo tarde en aparecer. Esperar,
reintentar, y **mirar las marcas de tiempo DENTRO del log** cuando por fin
llegue: ahí sí está cuándo empezó y cuándo terminó. Si el tiempo que dice el log
es el normal (una corrida del vigía son ~15 s, con reintentos por el límite de
Twelve Data unos 2 min y medio), no pasó nada raro por mucho que la API tardara
en contarlo.


---

# Fase 3 (2026-09-03): que las dos apps no se separen en silencio

Hecha en **las dos apps** a la vez, que es justo de lo que trata.

## El problema, con nombres y apellidos

Swing e Intradía viven en repositorios separados y son casi idénticas por
dentro. Cada arreglo hay que hacerlo **dos veces**, y cuando se olvida una, no
falla nada: las dos siguen compilando, las dos siguen publicándose, y la
diferencia queda ahí meses hasta que alguien la busca.

Ya había pasado cuatro veces documentadas:

- el `start_url` del ícono instalable apuntaba a la raíz del dominio en las dos;
- la pantalla de detalle de la señal se hizo en Intradía y hubo que portarla;
- la llave de Twelve Data se sacó de un repositorio y siguió publicada en el
  otro — y era **la misma llave**, así que no sirvió hasta hacerlo en los dos;
- y un cierre de etiqueta que quedó en otra línea sin ninguna razón, solo
  porque alguien editó una app y no la otra.

## Lo medido antes de tocar nada

De los 82 archivos de código, **76 existen con el mismo nombre en las dos
apps**. Comparándolos uno a uno salieron tres grupos:

| grupo | cuántos | qué son |
|---|---:|---|
| idénticos | 23 | el armazón: sesión, miembros, idioma, avisos, calculadora |
| casi idénticos (1-15%) | 13 | difieren por la identidad de la app… o por nada |
| genuinamente distintos | el resto | las apps de verdad |

## Lo que se hizo

**1. `src/lib/identidad.js`** — el único archivo de `src/` que sabe si esto es
Swing o Intradía: `APP`, `NOMBRE_APP` y `PREFIJO` (`nfs`/`nfi`). Tres líneas
distintas, el resto igual. Con eso, tres archivos más pasaron a ser idénticos.

**2. Se borró el ruido.** Cuatro archivos (`Auth`, `Pendiente`, `MiembrosTab`,
`CalculadoraTab`) diferían SOLO en dónde iba el cierre de una etiqueta. Se
comprobó por máquina que la diferencia era únicamente espacios antes de tocar
nada.

**3. `scripts/gemelos.mjs`** — el manifiesto: qué archivos DEBEN ser idénticos
(30 hoy) y, aparte, la lista de **PRIMOS** con el motivo escrito de por qué
cada uno difiere. Esa segunda lista es documentación pura y vale tanto como la
primera: evita que alguien "arregle" una diferencia que existe por una buena
razón.

**4. `scripts/prueba-gemelos.mjs` + `.github/workflows/gemelos.yml`** — compara
contra el otro repositorio (que es público, se clona sin credenciales) en cada
push, en cada PR y una vez al día. Lo del día suelto no sobra: **la divergencia
puede nacer de un cambio en el OTRO repositorio**, y eso no dispara nada aquí.

## Las dos decisiones que no hay que ablandar

⚠️ **La lista de gemelos va ESCRITA A MANO.** Sería más cómodo calcularla
("todos los que hoy son iguales") y sería inútil: en cuanto dos archivos se
separaran, saldrían solos de la lista y la prueba seguiría en verde. Una prueba
que se adapta a lo que encuentra no comprueba nada.

⚠️ **NO se unifica nada de trading.** Pares, umbrales, medias, geometría del
stop: distintos en cada app por buenas razones y medidos por separado. Está
comprobado que el filtro de RSI mejora Intradía y empeora Swing. `identidad.js`
lleva un aviso para que nadie meta ahí un número de esos.

## Dos fallos que salieron al probar la propia prueba

📌 **La prueba ignoraba la ruta que se le pasaba a mano.** La trataba como una
candidata más y, si no le cuadraba, seguía buscando por su cuenta — o sea que
un robot con la ruta mal escrita habría acabado comparando contra otra cosa y
pasando en verde. Corregido: si se le da una ruta, se usa **esa y ninguna
otra**, y si no vale, falla.

📌 **Y al comprobar que la prueba "muerde" me equivoqué yo:** el comando con el
que rompí un archivo a propósito no cambió nada (insertaba texto antes de un
`import` y ese archivo no tenía ninguno), así que interpreté un falso "no
detecta" como fallo de la prueba. Al romperlo de verdad, sí falló. **Antes de
concluir que una comprobación no muerde, comprobar que el daño se hizo.**

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos. Y en
**Chromium**, las dos apps compiladas: arrancan en español, y al cambiar de
idioma cada una guarda con **su** prefijo (`nfs_idioma` / `nfi_idioma`) — que
era exactamente lo que podía romperse al extraer la identidad — con cero
errores de consola.


---

# El reloj de GitHub, medido de verdad (2026-09-03)

Néstor preguntó si el retraso de GitHub perjudica las señales. La respuesta
corta es **sí, pero no por donde él pensaba**, y el tamaño del problema era
peor de lo que estaba escrito.

## Lo medido, sobre las 184 corridas registradas del vigía

| | |
|---|---:|
| retraso mediano | **35 minutos** |
| corridas puntuales (<5 min) | **6 de 184 (3%)** |
| corridas con +30 min de retraso | **116 de 184 (63%)** |
| el peor hueco sin vigilar | **13,4 horas seguidas** |
| corridas perdidas en huecos | **220** |

## ⚠️ Y el contraste que lo explica todo: en Swing NO pasa

El vigía de Swing corre **una vez al día** y va **18 de 18 corridas**, con 10
minutos de retraso mediano. Impecable.

**El reloj de GitHub es fiable para tareas diarias y muy poco fiable para
tareas por hora.** No es un error de configuración y no hay ajuste que lo
corrija: cuando GitHub tiene carga, descarta las tareas frecuentes.

## Qué se pierde de verdad, y qué no

**NO se pierde el barrido que ve la app.** Lo publican DOS workflows
independientes (el vigía y `publicar-barrido`), y eso funciona: comprobado con
el archivo real, tenía 26 minutos de antigüedad.

**Sí se pierden dos cosas:**

1. **Avisos al celular.** Si el vigía debía correr a las 10:00 y no corre, una
   señal que apareció y se desvaneció dentro de esa hora no avisa nunca.
2. ⚠️ **Y el historial queda INCOMPLETO.** El banco de pruebas mide como si el
   vigía revisara cada hora; en la realidad revisa ~40% de las veces. O sea que
   las señales que entran al historial real son un subconjunto arbitrario de
   las medidas. **Eso puede explicar en parte por qué el historial real no
   cuadra con el backtest** (la reversión 0 de 5 en Swing, el 32% de aquí). No
   lo explica todo, pero es un factor que se estaba ignorando.

## Lo que se hizo, y la prueba de que funciona

Se añadió un segundo horario a `publicar-barrido.yml` (minutos 5 y 35, con el
vigía en el 20 → **tres intentos por hora**).

📌 **Antes de hacerlo se comprobó que la redundancia sirve, con datos.** La
duda era razonable: si GitHub descarta las tareas frecuentes bajo carga, poner
más podría no dar más corridas. Medido el 3 de septiembre, de 16 horas:

| | horas con datos nuevos |
|---|---:|
| solo con el vigía | **3 de 16** |
| con el vigía + el publicador | **7 de 16** |

**Los dos fallan de forma INDEPENDIENTE**, así que cada horario nuevo es una
oportunidad de verdad y no una repetición del mismo fallo.

Cuota: 48 corridas del publicador (336) + 24 del vigía (168) + 7 del reporte =
**511 de 800**, dejando ~289 libres para una corrida a mano del banco de
pruebas.

## Lo que NO se tocó, a propósito

⚠️ **El vigía sigue una vez por hora.** Duplicarlo duplicaría las corridas
anotadas y haría sonar el celular el doble. El historial es lo único de este
proyecto que no se puede recuperar si se estropea.

⚠️ **Swing no se tocó**: no tiene el problema (18 de 18).

## Lo que queda pendiente y es lo más valioso

Esto mejora **el barrido que ve la app**, no los **avisos**, que siguen
dependiendo del vigía. Para arreglar los avisos y el historial hay dos caminos:

1. **Un disparador externo** (un servicio gratuito que llame a la API de GitHub
   a la hora exacta). Puntual de verdad, pero añade una credencial que cuidar.
2. **Que el vigía RECUPERE los huecos**: tiene las últimas 300 velas, así que
   podría mirar hacia atrás y anotar las señales que se perdió mientras no
   corría. No arreglaría los avisos (una señal de hace 5 horas ya no sirve para
   operar) pero **sí completaría el historial**, que es lo que hace falta para
   saber si las señales sirven.

La 2 es más valiosa para el objetivo de fondo del proyecto y no añade
credenciales. No se ha hecho: toca el vigía, y eso pide mucho cuidado.


---

# Fase 4 en Intradía (2026-09-03): ninguna regla gana. Y el 54% era ruido

## El resultado del retroceso, que era la única candidata

564 operaciones, 33% cruzaron alguna noche, 0,47 de media:

| swap/noche | acierto | por 1R | coste medio |
|---|---:|---:|---:|
| sin costes | 45% | −0,110 | — |
| solo spread | 45% | **−0,164** | 2,0 pips |
| + 0,50 | 45% | −0,169 | 2,2 pips |
| + 2,00 | 45% | −0,185 | 2,9 pips |

**→ Pierde ya solo con el spread. El swap ni hace falta.**

Y acierta el **45%**: con la vara neutra 1:1, por debajo del 50% significa que
la señal apunta al **lado equivocado**.

## ⚠️ LA LECCIÓN, Y ES LA MÁS CARA DEL PROYECTO

Esta misma regla medía **54% y +0,03** cuando se decidió dejarla corriendo en
la sombra. Eran **50 operaciones**, con un margen de ±14 puntos. Ahora, con
**564 operaciones y costes honestos**, sale 45% y −0,164.

**Aquel 54% era ruido.** La advertencia estaba escrita en el pie del propio
informe («con menos de ~30 operaciones el porcentaje puede ser suerte, y con
100 un 58% puede ser en realidad un 49%») y aun así se guardó la esperanza en
ese número durante semanas.

📌 **Regla que sale de aquí: un número medido sobre menos de ~200 operaciones
no es un resultado, es una pista.** Y una pista no justifica dejar una regla
«en pruebas» esperando que se confirme: justifica medirla mejor.

## Las otras candidatas, para no dejar cabos sueltos

| regla | por 1R con costes |
|---|---:|
| Rompimiento del rango de apertura (6 variantes) | de −0,10 a −0,31 |
| Filtro de RSI (mejor umbral, 70) | −0,11 |
| La app tal cual | −0,096 |
| Las de RANGO de la app | +0,02 **sin** costes → negativo con ellos |

**Ninguna gana.**

## Un contraste con Swing que conviene tener claro

| | lo que mata el resultado |
|---|---|
| **Intradía** | **el spread** (de −0,029 a −0,096 de golpe); el swap añade poco, las operaciones duran 0,57 noches |
| **Swing** | **el swap** (de +0,085 a +0,016 a 1 pip); el spread pesa menos, los objetivos son largos |

Es la diferencia entre objetivos cortos y largos, y explica por qué las dos
apps necesitan modelos de coste distintos — lo que la Fase 2 hizo.

## Dónde está la ventaja, y dónde no

| | mejor regla | por 1R con costes |
|---|---|---:|
| **Swing** | reversión con el RSI estirado | **+0,051** |
| **Intradía** | ninguna | todas negativas |

⚠️ **La ventaja medida está en Swing.** No en esta app. Cualquier trabajo que
busque hacer vendibles las señales debería empezar por ahí, y no por seguir
buscando en Intradía, donde se han medido ya cuatro familias de reglas sin
encontrar una sola positiva después de costes.

---

# La reversión tampoco funciona en Intradía (2026-09-03)

Es la **quinta familia de reglas** que se mide aquí y la quinta que falla. Y
era la que más razones tenía para funcionar: es la única que ha dado positivo
en todo el proyecto (en Swing, +0,051 por 1R con costes) y tiene respaldo
publicado fuera de él —la investigación sobre reversión en velas horarias de
Forex encuentra rebotes generalizados y significativos, más fuertes en el
solape de Londres con Nueva York—.

Medido sobre ~19.000 velas de una hora, vara neutra 1:1, spread por par y medio
pip de swap por noche.

| regla | ops | acierto | sin costes | **con costes** |
|---|---:|---:|---:|---:|
| R1. Comprar lo débil, vender lo fuerte | 6.091 | 51% | +0,011 | **−0,056** |
| R2. …y solo con el RSI estirado (35/65) | 5.302 | 50% | −0,005 | **−0,074** |
| R3. …y solo lejos de la EMA21 | 6.084 | 51% | +0,011 | **−0,056** |
| R4. R2 solo en el solape Londres-NY | 1.824 | 51% | +0,019 | **−0,050** |
| R5. CONTROL: la inversión, de frente | 6.075 | 50% | +0,009 | **−0,058** |
| *(la app tal cual, misma vara)* | 7.217 | 49% | −0,028 | −0,104 |

**Las cinco pierden.** Y las tres que salen positivas sin costes lo hacen por
+0,01, que es nada: el spread solo ya se lleva 0,05 y las hunde a todas.

## Por qué falla aquí lo que en Swing funciona

**El spread.** Es el mismo en las dos apps —los mismos pares, los mismos 2
pips de media— pero en Intradía los objetivos son cortos, así que esos 2 pips
son una fracción mucho mayor del riesgo de cada operación. En Swing la misma
regla arranca de +0,103 y le sobra margen para pagarlos; aquí arranca de +0,011
y no le llega ni para eso.

O sea: **no es que la reversión no exista en velas de una hora.** Es que el
efecto es demasiado pequeño para pagar el peaje de entrar y salir. R1 gana
+0,011 por operación y el peaje cuesta 0,06.

## Lo que sí se ve, aunque no salve nada

**Por franja horaria (R2, con costes):**

| franja (UTC) | ops | acierto | por 1R |
|---|---:|---:|---:|
| Asia (0-7) | 1.378 | 49% | −0,089 |
| Londres sin NY (7-12) | 1.096 | 48% | −0,115 |
| SOLAPE Londres-NY (12-16) | 1.494 | 50% | −0,077 |
| **NY sin Londres (16-21)** | 939 | **53%** | **−0,012** |
| Noche (21-24) | 395 | 51% | −0,039 |

La franja de Nueva York sin Londres es claramente la mejor, y coincide con lo
que dice la literatura sobre reversiones en hora de Nueva York. **Pero sigue
siendo negativa**, y son 939 operaciones de una sola franja elegida DESPUÉS de
ver la tabla. No es un hallazgo: es, como mucho, dónde mirar si algún día se
retoma esto con costes más baratos.

**Barrido de umbrales del RSI** (la prueba de si el número lo elegí yo):

| RSI compra/venta | ops | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|
| 25 / 75 | 2.446 | −0,092 | −0,117 | −0,059 |
| 30 / 70 | 4.121 | −0,077 | −0,080 | −0,073 |
| 35 / 65 | 5.302 | −0,074 | −0,084 | −0,060 |
| 40 / 60 | 5.883 | −0,061 | −0,058 | −0,065 |
| 45 / 55 | 6.052 | −0,058 | −0,052 | −0,067 |
| 50 / 50 | 6.086 | −0,056 | −0,049 | −0,067 |

La columna entera es negativa y cambia suave: no hay ningún umbral escondido
que funcione. Y fíjese en el sentido: **cuanto MENOS exigente es el filtro del
RSI, mejor sale** — o sea que el filtro no aporta nada, solo quita operaciones.
Justo lo contrario que en Swing, donde el filtro del RSI era lo único que hacía
sobrevivir a la regla.

⚠️ **Esto confirma otra vez la regla de "lo medido en una app no vale para la
otra".** Se resistió la tentación de copiar el umbral 35/65 de Swing y se barrió
en su lugar; de haberlo copiado, se habría elegido precisamente uno de los peores.

## El marcador de Intradía, completo

| familia | por 1R con costes |
|---|---:|
| La app tal cual (tendencia) | −0,096 |
| Las de RANGO de la app | negativo |
| Rompimiento del rango de apertura (6 variantes) | −0,10 a −0,31 |
| Retroceso (564 ops) | −0,164 |
| **Reversión (5 variantes)** | **−0,050 a −0,074** |

**Cinco familias, ninguna positiva.** Esto ya no parece mala suerte con las
reglas elegidas: coincide con [el estudio de los límites estructurales de las
señales intradía sobre OHLCV](https://arxiv.org/abs/2605.04004), que probó 14
familias sobre 947 días y no pasó ninguna, y concluye que una ventaja intradía
real necesita datos propios o ventajas de ejecución que no se obtienen de
máximo/mínimo/cierre por hora.

📌 **Consecuencia práctica: dejar de buscar reglas nuevas en Intradía con esta
fuente de datos.** No es que falte probar la correcta; es que la vía está
medida y agotada. Si alguna vez se retoma, tendría que ser con otra cosa
—datos de otro tipo, o costes mucho más baratos—, no con otro indicador sobre
las mismas velas.

---

# Convención para cambios que tocan las dos apps (2026-09-04)

Un cambio en un archivo GEMELO hay que hacerlo en los dos repositorios, y eso
son dos ramas y dos pull requests. Comparando siempre contra la `main` de la
hermana, esas dos ramas **nunca pueden estar en verde a la vez**: cada una ve
la mitad del cambio y el comparador falla. Pasó la primera vez que se intentó
(la importación del bróker), y dejaría la disciplina de los gemelos con un
peaje fijo sobre cada cambio compartido.

**Desde ahora: un cambio emparejado usa LA MISMA RAMA en los dos
repositorios.** El workflow `gemelos.yml` busca en la app hermana una rama con
el mismo nombre y, si existe, compara contra ella; si no, contra la principal.

⚠️ **Esto no afloja la comprobación.** Lo que hay que garantizar es que las dos
`main` no se separen, y eso lo siguen comprobando el push a `main` y la corrida
diaria, que van siempre main contra main. Si de un par solo se fusionara una
mitad, la corrida del día siguiente lo canta. Lo único que cambia es que al
revisar un pull request se compara lo comparable.

📌 El workflow **imprime contra qué rama comparó**. Una comprobación que no
dice qué miró deja al que la lee adivinando si el verde significa algo.

---

# Aflojar los filtros y el barrido de liquidez (2026-09-04, Intradía)

## Primero: la medición anterior de aflojar NO valía

La sección se portó desde Swing con la forma de llamada de Swing. Allí `correr`
recibe argumentos sueltos y aquí recibe **un solo objeto**, así que las opciones
nunca llegaron: **las 17 filas salieron idénticas** (7208 ops, 39%, −0,13).

El linter no lo podía ver — `simetrica` y `null` son valores válidos, y un
argumento de más es silencioso en JavaScript. Se descubrió por lo raro de que
17 filas fueran iguales, tras 35 minutos de corrida y los créditos del día.

Ahora `correr` **rechaza los argumentos sobrantes**. Comprobado que muerde con
la forma mala y deja pasar la buena.

⚠️ **Al portar entre las dos apps no basta con que los nombres existan en las
dos: las FIRMAS también difieren, y eso no da error.**

## Aflojar los filtros: aquí la pared es el ADX, no la tendencia

Vara neutra 1:1, con spread. Las dos columnas juntas a propósito.

| qué se afloja | ops | señ/mes | acierto | por 1R |
|---|---:|---:|---:|---:|
| **ADX ≥ 0** | 8.016 | **206,2** | 49% | **−0,09** |
| ADX ≥ 10 | 8.010 | 206,0 | 49% | −0,09 |
| ADX ≥ 15 | 7.843 | 201,7 | 49% | −0,10 |
| ADX ≥ 20 (hoy) | 7.214 | 185,6 | 48% | −0,10 |
| ADX ≥ 25 | 6.250 | 160,8 | 48% | −0,10 |
| RSI apagado | 9.575 | 246,3 | 48% | −0,12 |
| RSI ≥ 70 (hoy) | 7.214 | 185,6 | 48% | −0,10 |
| tendencia alineada (hoy) | 7.214 | 185,6 | 48% | −0,10 |
| solo precio sobre EMA9 | 7.276 | 187,1 | 48% | −0,10 |
| nada: manda la fuerza | 7.392 | 190,1 | 48% | −0,10 |

**El ADX es la única puerta que se puede abrir gratis**: bajarlo a 10 da **+20
señales/mes y un pelo MEJOR** por operación. El RSI 70 sí aporta aquí (apagarlo
empeora a −0,12) — al revés que en Swing, donde el RSI no sirve. Y la exigencia
de tendencia casi no mueve nada, otra vez al revés que en Swing, donde es la
pared alta.

⚠️ **Regla del proyecto confirmada una vez más: la pared no está en el mismo
sitio en las dos apps.** En Swing afloja la tendencia; aquí, el ADX.

⚠️ **HUECO SIN MEDIR:** la tabla con la geometría REAL solo probó «tal cual»,
«ADX 10 + RSI apagado» (−0,14) y «todo suelto» (−0,15), y las dos últimas
llevan dentro el cambio del RSI, que la vara neutra dice que es malo. **No hay
una fila de "ADX 10 a secas" con la geometría real**, así que no se puede
afirmar que bajar el ADX salga gratis en la app de verdad. Falta esa corrida.

## El barrido de liquidez tampoco funciona aquí

| tamaño | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| 4 h | 59.564 | 1.532 | 47% | −0,14 | −0,12 | −0,16 |
| 8 h | 45.369 | 1.167 | 47% | −0,14 | −0,12 | −0,17 |
| 24 h (día anterior) | 25.684 | 660,6 | 48% | −0,12 | −0,11 | −0,14 |
| 120 h (semana) | 11.276 | 290,0 | 49% | −0,10 | −0,11 | −0,09 |
| *la app hoy* | 7.214 | 185,6 | 48% | *−0,10* | | |

Y el **control** (comprar la caída sin esperar rebote) da **−0,08 plano** en 8,
24 y 120 h. ⚠️ **En Swing ese mismo control salió +0,09 y creciente.** O sea que
el hallazgo de Swing **no cruza a esta app**, y la esperanza de «dos vías
independientes» no se cumplió.

**Los cruces salen mucho peor que los pares con dólar** (−0,15 contra −0,08),
que es lo esperado: ahí el máximo y el mínimo se derivan y el barrido depende
justo de si el extremo se perforó por poco. Lo tranquilizador es que va en esa
dirección: si el patrón hubiera funcionado SOLO en los cruces, habría sido más
probable un artefacto de la derivación que un efecto de mercado.

## Lo que confirma la intuición de Néstor

Pedir **fuerza relativa Y RSI estirado a la vez** dio **CERO señales**, igual
que en Swing. Su «todas juntas son paredes que no te dejan pasar» es literal.


---

# El ADX baja a 10 (2026-09-04). Y la regla de decisión se fijó ANTES

Néstor lo pidió tras ver la medición. La regla se escribió **antes de mirar el
resultado**, justo para no ajustarla a lo que saliera:

> Se enciende solo si da **más señales/mes** Y **no es peor que hoy en NINGUNA
> de las dos mitades del periodo**.

Es el listón que el ADX no pasó el 2026-08-12, cuando se subió a 35 «porque
acertaba más» y salieron siete reportes seguidos sin una sola señal. Las
columnas de mitades **no existían** en la tabla de aflojar: se añadieron antes
de decidir, no después.

## Lo medido, con la geometría REAL y partido en dos (2025-05-09)

| filtro | ops | acierto | pips | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| ADX ≥ 20 (antes) | 7.217 | 39% | −41.886 | −0,13 | −0,14 | −0,12 |
| **ADX ≥ 10 (ahora)** | **8.009** | 38% | −45.744 | −0,13 | −0,14 | −0,12 |
| ADX ≥ 0 | 8.015 | 38% | −45.941 | −0,13 | −0,14 | −0,12 |

792 señales más (+11 %), resultado por operación idéntico en las dos mitades, y
en pips por operación incluso baja un pelo: 5,80 → 5,71.

📌 **EL DATO QUE DECIDIÓ: entre ADX 0 y ADX 10 hay SEIS señales de diferencia
en toda la serie.** Por debajo de 10 el filtro no hace literalmente nada, y
entre 10 y 20 solo quita 792 señales a cambio de cero. Un filtro que cuesta y
no paga.

Se eligió 10 y no 0 por la misma razón que en Swing se eligió `'media'` y no
`'ninguna'`: deja un suelo para los mercados de verdad muertos, y 0 no compra
nada a cambio.

## ⚠️ Este caso es MÁS FLOJO que el de Swing, y no hay que olvidarlo

En Swing aflojar **mejoró** el resultado (−0,07 → −0,05) y además se perdieron
**menos** pips en total pese a operar 548 veces más. Aquí el resultado por
operación se queda **igual**, así que el total de pips perdidos **sube un 9 %**
solo porque hay más operaciones.

Lo que se compró es que la app **hable** —el 2026-09-04 salieron dos reportes
seguidos vacíos, uno en el solape de Londres con Nueva York— no que acierte.
Si algún día se operan todas con dinero de verdad, eso es perder más en total.

## Las dos guardas que fallaron, y una que cambió de FORMA

`prueba-backtest.mjs` fijaba el ADX en 20 y se rompió al cambiarlo. **Eso es su
trabajo.** Se actualizan al valor nuevo —nunca se borran— y se les añade la
comprobación contraria (que YA NO coincida con 20).

📌 Pero una tuvo que cambiar de **forma**, no solo de número, y el motivo es el
hallazgo mismo: exigía «sin ADX salen MÁS señales», cierto con el umbral en 20.
Con el umbral en 10, quitarlo del todo da **el mismo número**. Seguir exigiendo
«más» habría sido exigir que el ADX siguiera estorbando. Pasó a exigir que
quitarlo no QUITE señales.

⚠️ **Lección: cuando una constante cambia, revisar si la comprobación sigue
midiendo lo que quiere medir, no solo si el número cuadra.**

## Lo que NO cambia

La app sigue perdiendo con la vara honesta (−0,13). Más señales de un sistema
que pierde es perder más rápido si se operan con dinero.

---

# La reversión NO se salva con otra geometría en Intradía (2026-09-05)

Era la última vía abierta para esta app, y se cierra. Néstor pidió expresamente
no rendirse con Intradía, así que se midió de frente.

## La hipótesis, que tenía una razón mecánica de verdad

Con la vara neutra la reversión sale **+0,016 sin costes y −0,051 con ellos**.
O sea que aquí no falla la señal: falla lo que cuesta operarla. Y el spread es
un coste **fijo en pips**, así que pesa menos cuanto más lejos esté el
objetivo. Eso no era una corazonada: era una razón para probar.

## El resultado: ninguna de las ocho pasa

Con costes (spread por par + 0,5 de swap), partido en dos mitades:

| regla · geometría | ops | acierto | equilibrio | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| **R1. Comprar lo débil** | | | | | | |
| vara neutra 1:1 | 6.076 | 51 % | 53 % | −0,05 | −0,04 | −0,06 |
| la de la app | 6.076 | 32 % | ~32 % | −0,10 | −0,10 | −0,11 |
| objetivo 2× | 6.075 | 32 % | 36 % | −0,10 | −0,08 | −0,14 |
| objetivo 3× | 6.072 | 24 % | 27 % | −0,15 | −0,13 | −0,17 |
| **R2. …con el RSI estirado** | | | | | | |
| vara neutra 1:1 | 5.288 | 50 % | 53 % | −0,07 | −0,07 | −0,06 |
| la de la app | 5.287 | 30 % | ~31 % | −0,12 | −0,12 | −0,13 |
| objetivo 2× | 5.287 | 32 % | 36 % | −0,11 | −0,10 | −0,14 |
| objetivo 3× | 5.283 | 23 % | 27 % | −0,15 | −0,15 | −0,17 |
| *la app tal cual* | 8.015 | 38 % | ~43 % | *−0,15* | | |

**En las ocho, el acierto queda por debajo de su equilibrio.** Ninguna marca
«← PASA».

## ⚠️ Y LA HIPÓTESIS MECÁNICA ERA FALSA, que es lo que hay que recordar

Alejar el objetivo **no diluye el coste: empeora el resultado**. De la vara
neutra (−0,05) a 2× (−0,10) a 3× (−0,15), monótono hacia abajo.

El motivo: alejar el objetivo baja el acierto MÁS de lo que ahorra en costes.
Es exactamente la trampa que la columna del equilibrio existe para enseñar.

📌 Acerté al predecir que ninguna pasaría, y **me equivoqué en el mecanismo**:
dije que el objetivo lejano ayudaría diluyendo el spread. La predicción
gruesa salió bien por casualidad, no por entender el porqué.

## Lo que esto cierra, y lo que no

**CIERRA:** la geometría no salva a la reversión en Intradía. No volver a
proponer «alejamos el objetivo» ahí, igual que la rejilla de doce geometrías
cerró el tema para las señales de Swing.

**NO cierra:** la reversión sigue siendo lo único positivo medido en SWING
(+0,085 con spread, y 6-6 con +117 pips en operaciones reales). Lo que se cierra
es Intradía por esta vía. Son apps distintas y esa regla vale ahí, no aquí.

## Un límite de la columna nueva, encontrado al leer su propio resultado

`medir` devuelve `equilibrio` desde el 2026-09-05. Al leer la tabla salió algo
que no cuadraba: con la geometría de la app, **acierto 32 % y equilibrio 32 %
—empatados— y aun así −0,10 por 1R**. Si fuera exacto, empatar daría CERO.

La causa: la fórmula usa la proporción **media**, y eso solo es exacto cuando
todas las operaciones comparten la misma. Con la geometría de la app cada una
tiene la suya (el objetivo es el primer nivel real que aparece), y las que
ganan no tienen la proporción media.

Comprobado que en las geometrías de proporción fija el número sí cuadra al
decimal: 1:1 → 50 % + costes = 53 %; 2× → 33,3 % + costes = 36 %; 3× → 25 % +
costes = 27 %.

Arreglado: `medir` devuelve además `equilibrioExacto`, y la tabla marca con
**«~»** las filas donde el número es solo indicativo. **En esas manda el
`por 1R`, no la comparación acierto-contra-equilibrio.** Tres comprobaciones
nuevas en `prueba-costes.mjs`.

⚠️ Si algún día se porta el `equilibrio` al núcleo de Swing, portar TAMBIÉN el
`equilibrioExacto`. Sin él la columna miente justo donde más se mira: la
geometría real de la app.

📌 **Portado a Swing el 2026-09-05** (su PR #45), con su `equilibrioExacto` y
sus nueve comprobaciones. Allí la columna se llama «hace falta» y sale en la
tabla de geometrías — que es justo donde el 2026-08-25 se había calculado a
mano, y donde la geometría de MEJOR acierto (55 %) perdía por necesitar 57 %.
⚠️ Sus noches salen de `diasTardados`, no de `nochesEntre`: allí cada vela ES
un día. Una prueba portada que falla suele decir que las apps son distintas
ahí, no que el código nuevo esté mal.

---

# El informe decía «(hoy)» sobre filas que no eran la app (2026-09-05)

Salió leyendo el resultado del ensayo de spreads, no buscándolo.

Las tablas de aflojar marcan con «(hoy)» la fila que la app usa de verdad. Esa
marca estaba **escrita a mano** y había envejecido:

| decía «(hoy)» en | valor real | consecuencia |
|---|---|---|
| `ADX ≥ 20` | `ADX_MIN = 0` | la fila marcada tenía 7.219 ops; la de verdad, 8.022 |
| `con ADX ≥ 35 (hoy)` | ídem | **dos etiquetas, dos valores, ninguno el real** |
| `sin filtro (hoy)` (RSI) | `RSI_MAX = 70` | decía que no había filtro habiéndolo |

Y **en Swing lo mismo** con `TENDENCIA_MIN`, aflojado el día antes de
`'alineada'` a `'media'` sin mover su etiqueta.

📌 **Los números estaban BIEN.** Lo que engañaba era el rótulo — y ya estaba
escrito, del 2026-09-04, que **una etiqueta equivocada es un error de
medición** (aquella vez «rompimiento» por «comprar la caída»). Volvió a pasar
en menos de un día: la lección sola no basta.

## El arreglo, y por qué no es «tener más cuidado»

Los umbrales se **exportan** desde `marketCalc.js` (`ADX_MIN`, `RSI_MAX`,
`TENDENCIA_MIN`) y `backtest.mjs` los importa. La marca la pone
`hoySi(nombre, esLaDeHoy)` comparando contra el valor real.

⚠️ **Esto NO junta las dos apps.** `marketCalc.js` sigue siendo PRIMO y los
valores siguen distintos y medidos por separado.

`prueba-costes.mjs` falla si aparece «(hoy» en un texto literal fuera de
`hoySi`. Al estrenarla **cazó una que se me había pasado**; y exige que `hoySi`
exista, porque si no, borrarla dejaría la prueba en verde sobre un informe que
ya no marca nada.

📌 **Regla: al cambiar un umbral, mirar también quién lo NOMBRA.** El código que
lo usa se actualiza solo; el texto que lo describe, no.

---

# El ensayo con los spreads reales de Néstor (2026-09-05)

Leyó los 18 spreads de su cuenta real **con el mercado cerrado**, así que
están inflados: media 4,36 pips contra los 2,17 de la tabla. Guardados como
`SPREAD_NESTOR_FINDE`, marcados, y **no se usan por defecto**.

Vara neutra 1:1, mismas señales, solo cambia el peaje.

| regla | ops | sin costes | A (2,17) | B (4,36) |
|---|---:|---:|---:|---:|
| la app tal cual | 8.022 | −0,030 | −0,106 | −0,172 |
| R1. Comprar lo débil, vender lo fuerte | 6.070 | **+0,016** | −0,051 | −0,108 |
| R2. …y solo con el RSI estirado (35/65) | 5.281 | +0,002 | −0,067 | −0,126 |
| R3. …y solo lejos de la EMA21 | 6.063 | **+0,016** | −0,051 | −0,108 |
| R4. R2 solo en el solape Londres-NY | 1.820 | **+0,023** | −0,045 | −0,108 |
| R5. CONTROL: la inversión, de frente | 6.054 | +0,014 | −0,054 | −0,111 |

**El peaje se lleva 0,068 con la tabla A y 0,125 con la B.**

## Lo que cierra, y es más de lo que se buscaba

La pregunta era «¿cuánto decide el bróker?». La respuesta salió de la columna
que ya estaba: **la mejor ventaja SIN costes es +0,023 y el peaje más barato es
0,068 — tres veces más.**

⚠️ **No hay bróker que salve a Intradía.** Para que R4 saliera a cero haría
falta un spread medio por debajo de ~0,7 pips en 18 pares, cruces incluidos.
Eso no existe al por menor.

📌 Y es el aviso de siempre al revés: la reversión, que en **Swing** aguanta
hasta 1 pip de swap, **aquí no se salva** — y no por la regla, sino porque los
objetivos son cortos contra un coste fijo.

## Pendiente de Néstor

Volver a leer los spreads **con el mercado abierto** (8:00-11:00 hora Colombia,
de lunes en adelante). **Esos** sí sustituyen a `SPREAD_PIPS`.

---

# Copia de seguridad del historial (2026-09-05). En las dos apps

Néstor preguntó para qué servía antes de aprobarla, y la respuesta es la razón
de todo lo demás: **`historial/senales.jsonl` y `historial/resultados.jsonl` son
lo ÚNICO del proyecto que no se puede volver a fabricar.** El código se reescribe
en un día; una señal del 12 de agosto no, porque depende de lo que la app dijo
ESE día con los precios de ESE día.

Y es justo lo que hace falta para poder vender: los ~11 meses de historial que
dirán si la reversión aguanta en la realidad. Perderlos no cuesta un archivo —
cuesta el año de espera, y encima antes de terminarlo.

Hasta hoy había **una sola copia**, en la rama `datos`, y el vigía escribe encima
de ella cada día.

```
app/scripts/lib/respaldo.mjs          # la lógica pura (contar, comparar, alarmar)
app/scripts/respaldo-historial.mjs    # el guion que corre
app/scripts/prueba-respaldo.mjs       # 26 comprobaciones, sin internet
.github/workflows/respaldo-historial.yml
```

Domingos 04:20 UTC (el vigía corre de lunes a viernes en las DOS apps —
comprobado, no supuesto—, así que en domingo nadie está escribiendo y no se
puede pillar el archivo a medias). Copias fechadas en la rama `respaldos`. No
gasta créditos de Twelve Data ni toca la red.

## ⚠️ Lo que hace que esto no sea «copiar el archivo y ya»

**El peligro real no es que el archivo desaparezca —eso se nota— sino que
encoja en silencio.** Una copia que reproduce fielmente un archivo truncado es
PEOR que no tener copia: da tranquilidad falsa mientras el historial se pierde.

Por eso compara con la copia anterior y **termina en rojo si algo encogió**.
Estos archivos solo crecen: el vigía añade al final y no borra nunca. Menos
líneas que la semana pasada significa que pasó algo, y hay que enterarse ese día
y no dentro de ocho meses. También caza una línea a medio escribir, que las
cuentas solas no ven.

## Tres decisiones que no hay que ablandar

⚠️ **NO BORRA COPIAS VIEJAS.** Sería fácil añadir «deja solo las últimas doce» y
sería justo la clase de código que un día borra lo que hacía falta. Son 25 KB de
texto casi idéntico que git comprime hasta casi nada. **La lógica de borrado es
lo último que uno quiere cerca de su único activo irremplazable.**

⚠️ **La copia se guarda AUNQUE haya alarma, y el rojo va DESPUÉS.** El workflow
lleva `continue-on-error` en el paso que revisa y un paso final que vuelve a
fallar. Al revés, una alarma impediría que la copia llegara a la rama: lo que no
se guarda no vuelve, un correo de fallo sí.

⚠️ **La copia anterior nunca se toca.** Si la de hoy sale mal, la buena sigue
al lado. La alarma lo dice con esas palabras («NO la borres») porque el primer
impulso al ver algo raro es limpiar.

## Cómo se comprobó

Las 26 comprobaciones sin internet, y **de punta a punta con el historial REAL
de producción**: primera copia de 44 señales y 37 resultados en verde; después
se truncó el archivo a 20 líneas a propósito y salió la alarma nombrando los dos
números (44 → 20), con salida 1 y la copia buena intacta al lado.

## De paso, un texto que llevaba un mes falso

`vigia.yml` decía que los precios «vienen del Banco Central Europeo». Es falso
desde el 2026-08-09. Corregido, y anotado que **la hora (15:50 UTC) se eligió
por el horario del BCE**: con velas de Twelve Data (cierran a las 22:00 UTC) el
vigía ve la del día anterior cerrada más la de hoy a medias. Sigue siendo lo
correcto —no juzgar con una vela sin terminar— pero por otro motivo.

📌 Es el mismo patrón del día: **al cambiar algo, mirar también quién lo NOMBRA.**

---

# Calendario económico y spread real del bróker (2026-09-08)

Las dos cosas se hicieron primero en Swing ese mismo día y se portan aquí.
Néstor lo pidió al ver que el trabajo del día había ido solo a la app hermana.

```
src/lib/calendario.js            # las cuentas puras (GEMELO)
src/components/Calendario.jsx    # la tarjeta, arriba del tablero (GEMELO)
src/lib/useCalendario.js         # la baja de la rama `datos` de ESTE repo (PRIMO)
scripts/publicar-calendario.mjs  # baja el feed y publica (GEMELO)
scripts/prueba-calendario.mjs    # 55 comprobaciones, sin internet (GEMELO)
.github/workflows/calendario.yml # cada 4 h, TODOS los días
src/lib/useMT5Quotes.js          # lee el archivo del puente (GEMELO)
src/components/CotizacionesVivo.jsx  # la tabla de bid/ask/spread (GEMELO)
scripts/prueba-mt5.mjs           # (PRIMO: aquí sin el bloque del puente)
```

## Por qué el calendario importa MÁS aquí que en Swing

En Swing una operación dura días y un dato de las 8:30 es un detalle del
camino. Aquí una operación empieza y termina **dentro** de esas horas: si hay
Fed en tres horas, eso cambia si conviene abrir algo ahora. La tarjeta va
arriba del todo del tablero por eso.

⚠️ **ES INFORMACIÓN, NO UN FILTRO.** No apaga ni una señal. Si algún día se
quiere «no operar dos horas antes de una noticia», eso es un filtro y va al
banco de pruebas primero — la misma distinción de la fase de información.

## Las dos decisiones que se dejaron IGUALES que en Swing, a propósito

Las dos podrían haber divergido, y por eso queda escrito por qué no lo hacen:

1. **Se sigue tirando el impacto bajo.** En velas de una hora esos datos SÍ
   mueven algo, así que la tentación era dejarlos. Pero el motivo de quitarlos
   no es que no muevan el precio: es que **treinta líneas de ruido tapan las
   dos que importan** en la pantalla de un teléfono. Eso vale igual aquí.
2. **La vista sigue siendo de 48 horas.** No mide cuánto dura una operación:
   mide hasta dónde se ve venir algo.

Ninguna de las dos es una decisión de trading —el calendario no toca las
señales—, son de qué se enseña. Por eso `calendario.js` puede ser gemelo.

## ⚠️ EL PUENTE ES UNO, Y VIVE EN EL REPOSITORIO DE SWING

`useMT5Quotes.js` lee
`raw.githubusercontent.com/Nestor-forex/Nestor-forex/datos/estado/mt5.json`
—la rama `datos` de **Swing**—, y eso no es un descuido: `puente-mt5/` está
allí y publica **los 18 pares** (los 14 de Swing más los 4 que solo usa esta
app) en un único archivo. Cada app filtra los suyos con su `PAIR_NAMES`. Dos
puentes serían dos programas que Néstor tendría que arrancar cada mañana.

⚠️ **Si algún día Intradía cambia sus pares, hay que tocar `SYMBOLS` en
`puente-mt5/bridge_mt5.py` del repositorio de Swing.** No lo caza ninguna
comprobación de aquí. En Swing sí hay una (`prueba-mt5.mjs`, bloque 7) que
compara los símbolos del puente contra los pares de las dos apps — con los 4
de esta escritos a mano, porque esa prueba corre sin red.

📌 Ese bloque nació de un error real del mismo día: los 4 pares de Intradía se
habían escrito de memoria en el puente y dos estaban mal (iban EUR/JPY y
CAD/JPY, faltaban NZD/JPY y AUD/NZD). Nada falló — el puente publicaba 18
pares con precios reales y la cuenta cuadraba.

## Lo que NO se portó, y por qué

- **La correlación entre pares.** Su ventana son 60 sesiones, que aquí son 60
  HORAS: dos días y medio. Elegir la ventana de intradía pide mirar SUS datos,
  no copiar el número de Swing. Es la regla de oro del proyecto.
- **El clima del par** y **las mediciones en pantalla**: ya estaban decididos
  como PRIMOS de solo-Swing, por los umbrales y porque los números son de cada
  app.

## Cómo se verificó

Lint, build y las 18 pruebas sin internet (solo falla `prueba-aviso-real`, que
pide el secreto VAPID). Comprobado por máquina que todas las claves de i18n que
usan los dos componentes existen en los 13 diccionarios, incluidas las nueve
categorías y los tres niveles de impacto: un `t()` sin clave no da error, sale
en blanco.

Y en **Chromium**, componente aislado (las dos tarjetas están detrás de
Firebase), con el `calendario.json` y el `mt5.json` **reales de producción**, en
cargas de página separadas: español y **árabe** (códigos de par y números en
`ltr`, comprobado con el CSS calculado), calendario vacío y nulo (**no pintan
absolutamente nada**), y puente apagado («Todavía no hay precios del bróker»,
sin mensaje rojo). Cero errores de consola.

---

# «¿Por qué dice que no hay datos de MT5 si ya los recibe?» (2026-09-09)

La preguntó Néstor leyendo la app, y **tenía razón**. Mismo patrón de siempre:
**al cambiar algo, mirar también quién lo NOMBRA.** El puente empezó a publicar
bid/ask el 2026-09-08, la tarjeta del spread llegó aquí ese mismo día, y el
texto del pie se quedó como estaba.

## El estado real, comprobado antes de contestar

| dato | ¿llega de MT5? | ¿lo usa alguien? |
|---|---|---|
| bid, ask y **spread real** | ✅ 18 pares cada 15 min | ✅ **solo** la tarjeta «Lo que cuesta abrir la operación» |
| **tick volume** | ✅ viaja en `estado/mt5.json` | ❌ **nadie lo pinta** |
| el barrido | ❌ | velas H1 de Twelve Data, sin tocar MT5 |
| el reporte diario | ❌ | no menciona MT5 |
| el banco de pruebas | ❌ | `SPREAD_PIPS` sigue escrita a mano |

📌 **La frase no era del todo falsa**, y esa es la parte interesante: describe
**el barrido**, y el barrido efectivamente no usa ninguno de los dos. Lo que la
volvía engañosa es que, en la app, está a pocos centímetros de una tarjeta que
**sí** enseña el spread real.

## Cómo quedó

> «El barrido no usa tick volume ni el spread del bróker — la liquidez se
> estima cualitativamente. El spread REAL del bróker se muestra aparte,
> mientras el puente de MT5 esté encendido.»

En los 13 idiomas, más `fakeData.js`. Lo mismo en Swing.

⚠️ **A propósito NO se nombra la tarjeta.** Su título está traducido en cada
idioma; citarlo obligaría a mantener dos textos en sintonía en trece sitios.

📌 **Ocho idiomas de ESTA app tenían la frase redactada distinta a la de
Swing** —hablan de velas de una hora y de pivotes— así que el reemplazo falló
aquí en la primera pasada y hubo que traer el texto exacto de cada uno. Es
justo para lo que el script exige encontrar el original **exactamente una vez**:
un `replace` a ciegas los habría dejado viejos en silencio.

⚠️ Estos archivos son PRIMOS (cada app tiene sus textos), así que **no hace
falta que las dos frases sean idénticas** — pero sí que las dos sean verdad.

---

# La actividad (tick volume) ya se ve en pantalla (2026-09-09). En las dos apps

Néstor: **«el tick volume se está publicando cada 15 minutos y no lo mira
nadie… quiero que esto lo mostremos en las apps»**. Tenía razón: el puente lo
publicaba desde el 2026-09-08 y no lo pintaba ninguna pantalla.

Cambio **emparejado y GEMELO**: `CotizacionesVivo.jsx` idéntico en los dos
repositorios y la misma rama en los dos, más `vivo.actividad` y
`vivo.actividadPie` en los 13 diccionarios de cada app (los diccionarios son
PRIMOS, así que cada uno lleva su propio texto).

Una quinta columna en la tarjeta «Lo que cuesta abrir la operación»: el número
y una barrita con la proporción respecto al par más activo de **esa misma
lectura**, más el rótulo honesto debajo.

## Las cuatro decisiones que no hay que ablandar

⚠️ **No se llama «volumen» en ninguna parte.** Se llama ACTIVIDAD. En Forex no
existe un volumen real —no hay bolsa central que apunte las operaciones—, así
que nadie tiene el total. El dato no es basura; **el problema sería el rótulo**.

⚠️ **Solo compara pares entre sí, nunca días entre sí.** Es el `tick_volume` de
la vela diaria EN CURSO del bróker y crece hasta el cierre, así que la barra se
mide contra el par más activo de esa lectura y no contra nada anterior.

⚠️ **La barra va en color neutro.** Mucha actividad no es buena ni mala, y el
color afirmaría lo contrario. Antes de pintar algo de color, preguntarse qué
afirma ese color.

⚠️ **Si NINGÚN par trae actividad, la columna entera desaparece**; si solo
faltan algunos, sale `—` y no `0` (un cero diría «no se movió», que es una
afirmación que no podemos hacer).

## 📌 Dos fallos que solo se vieron en el navegador

1. **El separador de miles hacía que el número pareciera un precio**
   (`toLocaleString` agrupa con punto en español, junto a precios donde el
   punto es el decimal), y en árabe sacaba cifras árabo-índicas mientras los
   precios de la misma tabla iban en latinas. Se quitó el separador.
2. **La barra se leía como un subrayado del número**: el riel iba del ancho del
   número y casi invisible, así que no había contra qué comparar. Ahora mide
   siempre 38 px y se ve.

## Cómo se verificó

Chromium, componente aislado, 390 px, con el `mt5.json` **real de producción**,
en cuatro cargas: español · árabe (pares y números en `ltr`, comprobado con el
CSS calculado) · sin ningún `ticks` (la columna no existe) · unos sí y otros no
(salen `—`). Cero errores de consola y `scrollWidth == clientWidth` en los
cuatro: la quinta columna no obliga a desplazar la pantalla de lado.

⚠️ **La verificación en navegador se hizo en Swing**, porque el componente es
gemelo exacto y el archivo que lee es el mismo (el puente es UNO y publica en la
rama `datos` de Swing). Aquí se comprobó lint, build y las 16 pruebas sin
internet, más que los 46 gemelos siguen idénticos.

📌 **El texto largo para suscriptores explicando qué es la actividad y por qué
NO es volumen está en el `CLAUDE.md` de Swing** («La actividad, explicada para
suscriptores»). Es el mismo para las dos apps: vale igual con velas de una hora.

## 📌 El pie ahora dice que la actividad NO tiene dirección (2026-09-09)

Néstor leyó la columna nueva y preguntó: **«¿más para pérdidas o más para
ganancias? ¿el que más se mueve es el mejor para operarlo?»**

**La pregunta señalaba un error de redacción MÍO en el chat**, no de la app: la
resumí como «qué par se está moviendo más», y eso suena a distancia y a
dirección. La actividad no es ninguna de las dos: cuenta VECES. Un par puede
cambiar 8.000 veces y cerrar donde abrió.

El pie de la columna ahora lo dice **de frente y en primer lugar**, en los 13
idiomas de las dos apps:

> «NO dice hacia dónde ni cuánto: un par puede cambiar 8.000 veces y acabar
> donde empezó.»

⚠️ **Va ANTES de la parte del volumen, y el orden no es estético:** la confusión
que más dinero cuesta es leer actividad como dirección, no confundirla con
volumen. Lo primero que se lee es lo que se recuerda.

📌 **La regla que deja el día:** cuando Néstor pregunta «¿esto qué me quiere
decir?», la respuesta no es explicárselo en el chat — es meterlo EN LA PANTALLA,
porque el suscriptor que se lo pregunte mañana no tiene a nadie al lado. Igual
que con el calendario el 2026-09-08.

📌 El texto largo para suscriptores está en el `CLAUDE.md` de Swing.

📌 **La versión ampliada de esa explicación** —la comparación de la tienda, el
matiz de que mucha actividad no es «mejor» (sostenida estrecha el spread, de
golpe por una noticia lo abre), y el porqué de que el aviso vaya PRIMERO— está
guardada en el `CLAUDE.md` de Swing, bajo «La actividad, versión ampliada para
suscriptores». Vale igual para esta app.

⚠️ Con una diferencia que aquí pesa MÁS: en velas de una hora, la actividad de
golpe por una noticia cae dentro de la misma operación. Por eso la tarjeta del
calendario está arriba del tablero en esta app y no es adorno.

---

# Las tasas de los bancos centrales, también aquí (2026-09-09)

Portado de Swing el mismo día, como cambio emparejado. `tasas.js`, `Tasas.jsx`,
`publicar-tasas.mjs` y `prueba-tasas.mjs` son **GEMELOS** (son las mismas 8
divisas y la misma fuente: BIS, dataflow `WS_CBPOL`, en CSV); `useTasas.js` es
**PRIMO**, porque cada app publica y lee SU propio archivo.

La tarjeta va en la pestaña Barrido, **justo debajo de «Lo que cuesta abrir la
operación»**: son las dos mitades del peaje — el spread se paga una vez al
entrar, esto sale cada noche que la operación siga abierta.

⚠️ **Y aquí NO sobra por llamarse Intradía.** Está medido: el **52 % de las
operaciones reales de esta app cruzaron al menos una noche** (Fase 2,
2026-09-02). La intención era no pagar swap; lo que pasa de verdad es otra cosa.

⚠️ La decisión que no hay que ablandar es la misma: **el aviso de que esto NO
es el swap va PRIMERO, antes de ningún número.** El bróker suma un margen que
no publica nadie y que es asimétrico, así que esto da el signo y el orden de
magnitud, no la cifra.

📌 El detalle completo —incluidos los dos errores que cazaron las pruebas y lo
que queda por contrastar con el BCE— está en el `CLAUDE.md` de Swing.

---

# El acceso lo gobierna un robot que vive en Swing (2026-09-15)

⚠️ **LAS DOS APPS COMPARTEN LA COLECCIÓN `users`** (mismo proyecto de Firebase).
Desde hoy, cada miembro puede llevar una fecha de vencimiento (`venceEl`) y un
robot diario le pone `estado: 'retirado'` a quien se le pasó. **Eso cierra la
puerta de Intradía igual que la de Swing.**

📌 **El robot vive SOLO en el repositorio de Swing, a propósito**: dos robots
sobre la misma lista serían dos programas peleándose por la misma puerta. Si
algún día alguien no puede entrar aquí sin motivo aparente, **el sitio donde
mirar es `cerrar-vencidos.mjs` del otro repositorio**, no este.

Lo que SÍ cambió aquí, por ser gemelo o compartido:

- **`src/lib/vencimientos.js`** (GEMELO nuevo): las cuentas de fechas.
- **`MiembrosTab.jsx` y `useMembers.js`**: el campo de fecha, el botón
  «+30 días» y `Reactivar` para readmitir a un retirado (antes `Aprobar` solo
  se pintaba para `pendiente`, así que **a un retirado no se le podía volver a
  admitir desde la app** — inofensivo hasta que un robot empieza a retirar).
- **`firestore.rules`** pasa a ser **GEMELO**. Su cabecera decía *«copia
  idéntica»* **y ya no lo era**: le faltaba el arreglo de seguridad que impedía
  que un miembro se escribiera su propia fecha de vencimiento. Hay **unas solas
  reglas en vigor**; tenerlas en los dos repos era cómodo y era una trampa.

⚠️ **Las reglas se publican desde el repositorio de Swing** (Actions →
«Publicar las reglas de Firestore»). No hay botón aquí, y no debe haberlo: dos
botones publicando el mismo archivo es la forma de que un día se publiquen dos
versiones distintas.

📌 El detalle completo —los dos agujeros que aparecieron, por qué el robot solo
cierra y nunca abre, y cómo se comprobó en producción— está en el `CLAUDE.md`
de Swing.

---

# El retroceso NO sirve, y el rango es la única fila no negativa (2026-09-16)

Néstor vio en su Historial que el rango va 42 % con +43 pips y el retroceso
56 % con +74, y preguntó si cada uno tiene sus propias fórmulas. Al contestarle
apareció que **el resultado del retroceso no estaba anotado en ninguna parte**
—la medición existía en `backtest.mjs` desde hacía tiempo y su número vivía
solo dentro del log de un workflow—, así que se lanzó la corrida (#20,
35127950454, 35 minutos, 72 créditos) y esto es lo que dijo.

## El retroceso: pierde, y no de poco

587 operaciones, vara neutra 1:1. **Con 1:1 hay que acertar más del 50 % solo
para empatar**, y esto acierta 44 %.

| | ops | acierto | por 1R |
|---|---:|---:|---:|
| Retrocesos, todos | 587 | 44 % | −0,118 |
| **descontando el spread** | 587 | 44 % | **−0,170** |
| solo COMPRA | 276 | 43 % | −0,14 |
| solo VENTA | 311 | 45 % | −0,10 |
| con la geometría de la app | 587 | 39 % | −0,17 con spread |

El barrido de swap ni hace falta y el propio informe lo dice: **«pierde ya solo
con el spread»**. De 0,118 a 0,192 según el nivel, siempre negativo.

Se comprobó también que **no se pisa con lo que ya existe**: 587 retrocesos, 0
repetidos de otra lista, en 18 pares distintos. O sea que es una regla propia
que pierde por su cuenta, no un reetiquetado de las señales de la app.

⚠️ **SIGUE EN LA SOMBRA Y NO SE ENCIENDE.** Era la única candidata a salir, y
el listón estaba escrito antes: aquí no llega ni cerca, así que no hay ninguna
decisión difícil que tomar.

📌 **Y las 9 operaciones reales con 56 % y +74 pips no lo contradicen: 9 no
dicen nada.** Con 9 operaciones el margen es de ±33 puntos, o sea que un 56 % y
un 44 % son el mismo número. Es exactamente para lo que existe el `±` de
`margen()` en la pantalla de «tus números», y es el mismo error que el 89 % de
Néstor sobre 9 operaciones en Swing.

## El rango: la única fila no negativa del informe

| | ops | acierto | pips | por 1R |
|---|---:|---:|---:|---:|
| **Solo las de RANGO** | 2.243 | 51 % | +1.960 | **+0,02** |
| Solo las de TENDENCIA | 5.626 | 48 % | −16.522 | −0,05 |

Los dos modos se comportan distinto de verdad, y eso confirma lo que ya se veía
en el historial real (tendencia 6/27 con −629 pips, rango 10/24 con +43).

## ⚠️⚠️ Y ESE +0,02 ERA SIN COSTES. MEDIDO, EL RANGO TAMBIÉN PIERDE

**Corregido el 2026-09-16 con la medición de verdad** (corrida #21). Lo que
sigue debajo se deja escrito porque explica de dónde venía la duda, pero el
número bueno es éste:

| | sin nada | **con spread** | con spread + swap |
|---|---:|---:|---:|
| COMPRAS del barrido | −0,032 | −0,099 | −0,108 |
| VENTAS del barrido | −0,027 | −0,093 | −0,102 |
| **Solo las de RANGO** | **+0,021** | **−0,062** | −0,070 |
| Solo las de TENDENCIA | −0,049 | −0,109 | −0,118 |

**El rango es el menos malo del informe y aun así pierde.** Acierta más que
tendencia (51 % contra 48 %), pero con la vara 1:1 hay que pasar del 50 % solo
para empatar y el spread se lleva más de lo que ese 51 % da.

📌 **Y MI ESTIMACIÓN ERA OPTIMISTA.** Estimé −0,04 y salió **−0,062**. El fallo
está en el supuesto: di por hecho que el peaje del rango sería el mismo que el
de tendencia (0,060), y es **0,083**. El motivo es el de siempre en este
proyecto, con la causa a la vista: el spread es una cantidad FIJA, así que pesa
más cuanto más estrecho sea el stop — y las señales de rango tienen el stop más
estrecho, porque va al otro borde de un rango angosto. Es el mismo mecanismo
que hace que 2 pips pesen el 7 % aquí y el 1,8 % en Swing.

⚠️ **Nada se enciende con esto.** Aunque el rango midiera positivo, sería una
FRACCIÓN de lo que la app ya da —la app seguiría dando también las de
tendencia—, así que reducir la app a solo rango es otra decisión, con su propio
listón escrito antes.

✅ **Y la causa de fondo está arreglada, no solo el número:** la tabla que daba
el +0,02 ahora DICE que no descuenta nada, y debajo va una tabla nueva donde
cada fila se mide tres veces (sin nada · con spread · con todo). Ya no hace
falta deducir nada comparando tablas lejanas.

✅ **Los números están en pantalla**, en la pestaña Historial de Intradía,
tarjeta `BACKTEST` — con un aviso en ámbar, ANTES de los números, diciendo que
el spread ya está descontado. Néstor lo pidió con esas palabras.

---

### Lo que se escribió ANTES de medirlo, y de dónde venía la duda


Esa tabla —«CON LA REGLA DE MEDIR NEUTRA: ¿HAY INFORMACIÓN?»— **no descuenta
nada**. Se comprueba dentro del mismo log: las MISMAS 5.626 operaciones de
tendencia salen −0,05 ahí y **−0,11** en la sección que sí dice «spread
descontado». El peaje se lleva unos 0,06.

Aplicado al rango, el +0,02 se iría a **alrededor de −0,04**.

⚠️ **Ese −0,04 es una ESTIMACIÓN, no una medición**, y la diferencia importa:
el peaje depende de lo ancho que sea el stop de cada regla, y las señales de
rango no tienen por qué tener el mismo stop que las de tendencia. **El informe
no tiene una fila de «rango con costes»** y hace falta antes de sacar cualquier
conclusión. Es barato: una fila más, sin datos nuevos.

📌 Queda escrito así a propósito, antes de que alguien cite el +0,02 como «el
rango gana dinero». Es el mismo cuidado que con el COT en Swing, donde un
filtro medía positivo con la geometría de la app y negativo con la vara neutra
— y la vara neutra era la que mandaba.

## Lo que esto NO autoriza

⚠️ **No encender nada.** El retroceso pierde y el rango no está medido con
costes. Y aunque el rango saliera positivo, sería una **fracción de lo que la
app ya da**, no una regla nueva: la app seguiría dando también las de
tendencia, que pierden −0,05. Reducir la app a solo rango es una decisión
distinta y tendría que medirse como tal, con su listón escrito antes.

---

# El NFX-LSS, medido aquí en H1 y en M15 (2026-09-18 al 20)

Néstor escribió un indicador en Pine para un concurso de TradingView
—**NestorForex Smart Signal (NFX-LSS)**, barrido de liquidez + ruptura de
estructura (BOS/CHoCH)— y pidió medirlo en las dos apps.

📌 Que el backtest salga mal **no dice que el indicador esté mal hecho**: un
concurso de TradingView juzga la idea, cómo se ve y el código, no cinco años
de Forex.

## Qué entró aquí

```
src/lib/lss.js              la lógica                          GEMELO
scripts/prueba-lss.mjs      82 comprobaciones                  GEMELO
scripts/lib/lss-banco.mjs   el adaptador al banco              PRIMO
scripts/prueba-lss-banco.mjs                                   PRIMO
scripts/medir-lss-m15.mjs   la medición en velas de 15 minutos PRIMO
.github/workflows/medir-lss-m15.yml   SOLO A MANO, 112 créditos
```

## ⚠️⚠️ AQUÍ SOLO SE MIDEN 7 PARES, NO 18, y es la decisión que más pesa

Esta app baja las siete cotizaciones contra el dólar y **deriva** los once
cruces. Para el máximo de un cruce hay que juntar el máximo de una con el
mínimo de la otra, o sea suponer que los dos extremos ocurrieron en el mismo
instante — y eso **ensancha la mecha**.

En casi cualquier regla eso es un detalle. **Aquí no:** el barrido de liquidez
se define POR LA MECHA, así que con cruces derivados se fabricarían barridos
que nunca ocurrieron y el número saldría bonito y falso. Es el mismo error que
en Swing dio un ATR un 400 % más alto de lo real.

📌 **Invertir SÍ es exacto**, y por eso los 7 entran enteros: se baja `USD/EUR`
y la app enseña `EUR/USD`, que es su inverso — el máximo de uno es el inverso
del MÍNIMO del otro. ⚠️ Confundirlos dejaría las velas del revés con TODOS los
barridos al contrario y sin que nada falle: hay cuatro comprobaciones dedicadas
solo a eso.

Y el **resolver también recibe datos exactos** (`datosExactos`): medir con
mechas buenas y juzgar con mechas infladas sería peor que no medir.

## Las dos tablas de aquí

Vara neutra 1:1, spread por par descontado.

**H1** (19.595 velas, 7 pares directos):

| | ops | acierto | hace falta | por 1R |
|---|---:|---:|---:|---:|
| NFX-LSS tal como lo propuso | 2.256 | 46 % | 53 % | **−0,14** |
| **CONTROL: solo la ruptura** | 8.647 | 47 % | 52 % | **−0,10** |
| *la app tal cual* | *7.842* | *49 %* | *53 %* | *−0,10* |

**M15** (79.669 velas, del 2023-10-02 al 2026-09-19):

| | ops | acierto | hace falta | por 1R |
|---|---:|---:|---:|---:|
| pivote 4 (mismo nº de velas que en H1) | 7.545 | 47 % | 56 % | **−0,16** |
| pivote 16 (mismo tiempo de reloj) | 4.407 | 46 % | 54 % | −0,15 |
| CONTROL: solo la ruptura, pivote 16 | 16.668 | 47 % | 53 % | **−0,11** |

**Los vecinos y los objetivos: todos pierden.** Siete sensibilidades de pivote
(−0,15 a −0,23), cinco ventanas (−0,15 a −0,19) y cuatro objetivos (−0,16 los
cuatro, exactamente).

⚠️ **En los dos marcos, exigir el barrido EMPEORA.** Con Swing son tres de
tres. **Sexta familia de filtros que se mide y falla** en este proyecto.

### ⚠️ La trampa de comparar el M15 con el H1

Un pivote de 4 velas son **cuatro horas** en H1 y **una hora** en M15. La misma
cifra en la misma casilla significa dos cosas distintas. Por eso la tabla mide
las DOS lecturas —mismo número de velas y mismo tiempo de reloj— y cada fila
dice a cuánto equivale. Sin eso, poner las dos tablas juntas es comparar dos
reglas creyendo que son la misma.

`velas.mjs` ganó una opción `intervalo` con valor por defecto `'1h'`, así que
**para el vigía, el reporte y el publicador no cambia absolutamente nada** —
comprobado caller por caller.

## ⚠️ LO QUE NO HAY QUE HACER

**1. No volver a correr el M15.** Cuesta 112 créditos y ya se sabe lo que da.

**2. No medir aquí ninguna versión del indicador hasta que la señal base pase
el registro hacia adelante en Swing.** Lo pidió Néstor expresamente y es lo
correcto: gastar créditos en algo que ya se sabe que pierde es tirarlos.

**3. La regla en la sombra vive SOLO en Swing.** Allí «ruptura de estructura
sola» es lo único que superó a la app (+0,02) y se anota hacia adelante con su
preregistro. **Aquí no llega a eso** (−0,10 contra −0,10 de la app), así que no
hay nada que anotar. Es la regla de siempre: lo medido en una app no vale en la
otra.

---

## ⚠️⚠️ EL FALLO QUE TUMBÓ DOS TABLAS EL MISMO DÍA, Y ES DE ESTA APP

`barridoSwap` **NO devuelve lo mismo en las dos apps**, y el código pedía los
campos de Swing:

| | Swing | **Intradía** |
|---|---|---|
| devuelve | `mediana`, `media` | **`cruzaron`, `mediaNoches`** |
| por qué | cada vela ES un día: las noches salen de la duración | se cuentan por los **cortes reales de las 22:00 UTC** |

Una operación de 6 horas abierta a las 20:00 cruza el corte; una de 20 horas
abierta a las 23:00 no cruza ninguno.

**O sea que copiar esa línea de la app hermana no es un descuido de escritura:
es traerse una suposición sobre el mercado que aquí es falsa.** Es la misma
lección de la Fase 2, cuando la prueba de costes portada desde Swing falló 5
comprobaciones por exactamente esto.

Las dos tablas se imprimieron **enteras** y reventaron en el último bloque con
«Cannot read properties of undefined»: **112 créditos** en el M15 y **28 y 37
minutos** en el banco.

### 📌 Y la comprobación que escribí para cazarlo miraba UN SOLO archivo

Por eso no vio la segunda, media hora después. Ahora `prueba-lss-banco.mjs`
recorre **todos** los guiones que llaman a `barridoSwap` y exige que ninguno
nombre `b.mediana` ni `b.media`. **Un error recién cometido en un sitio es
exactamente el que se va a cometer en el de al lado.**

Se excluye a sí misma a propósito —lleva esos nombres dentro del patrón que
busca— y lleva guarda para que no se adapte a lo que encuentre: si nadie llama
ya a `barridoSwap`, falla en vez de quedarse en verde sin mirar nada.

⚠️ Y comprueba lo que el archivo **DICE**, no solo lo que la librería devuelve.
Guardar solo el conocimiento no habría evitado el fallo: el guion podía seguir
pidiendo el campo malo. Misma forma que `prueba-costes.mjs` usa para las
etiquetas «(hoy)».

---

## 📌 Esta app tenía razón en algo que a Swing le faltaba

El cajón de `otros` en `resumir` —el que recoge un `tipo` que nadie ha
inventado todavía para que no desaparezca de todos los desgloses— **se arregló
aquí el 2026-09-16 y a Swing nunca llegó**, porque `historialCalc.js` es PRIMO.

Salió a la luz el 2026-09-20 al añadir allí una regla nueva: sus resultados no
habrían caído en ningún cubo. Ya está arreglado en las dos.

⚠️ **La lección va en las dos direcciones:** `gemelos.mjs` vigila los
idénticos; **a los primos no los vigila nadie**, y ahí es donde se acumulan
estas cosas. Cuando se arregle algo en un archivo PRIMO, mirar si el de la otra
app tiene el mismo agujero — en cualquiera de los dos sentidos.

---

# LA APP en velas de 15 minutos: NO (2026-09-28)

Néstor preguntó de frente: **«¿hemos hecho alguna prueba con la app de Intradía
con velas de 15 minutos, tomando en cuenta todas las herramientas de
información más mi indicador NFX-LSS?»**.

La respuesta era **no**, y había que decirlo aunque el M15 ya se hubiera
medido: lo del 2026-09-20 fue el **NFX-LSS**, no la app. Su propio guion lo
decía —«NO hay fila "la app" aquí»— y aun así era fácil leer aquella tabla como
si la app estuviera dentro.

```
scripts/lib/marco.mjs            las ventanas + el barrido con marco   PRIMO
scripts/lib/preregistro-m15.mjs  el listón, fecha 2026-09-28 dentro    PRIMO
scripts/medir-m15.mjs            la medición                           PRIMO
scripts/prueba-m15.mjs           60 comprobaciones, sin internet       PRIMO
.github/workflows/medir-m15.yml  solo a mano, 112 créditos
```

## ⚠️⚠️ CERO CAMBIOS EN LA APP, Y ESO LO PIDIÓ NÉSTOR

La primera versión **sí** tocaba `src/lib/marketCalc.js` para sacarle las
ventanas a un parámetro. La app habría hecho exactamente lo mismo —los valores
por omisión eran los de hoy— y él lo frenó: **«no quiero que cambies la app; lo
que quiero es que hagamos las pruebas, pero sin cambiarle o quitarle nada»**.

Tenía razón y se revirtió entero. Medir una idea no justifica tocar el archivo
que corre en producción.

📌 **Y salió MEJOR así.** `marco.mjs` rearma el barrido en el banco de pruebas
con dos defensas contra lo único que puede fallar (que esa copia se separe de la
app y mida otra cosa pareciendo medir la app):

1. **Las cuentas no se copian, se IMPORTAN** — `emaLast`, `rsi`, `atrWilder`,
   `adxWilder`, `CCY` y `PAIRS` salen de la app.
2. **`prueba-m15.mjs` compara contra la app de verdad**: la copia en H1 y el
   `computarBarrido` real sobre el mismo mercado, idénticos campo por campo (18
   campos por par, pivotes, las tres series, la fuerza de las 8 divisas, el
   factor por hora de las 24 casillas) **y las mismas señales**.

Eso es un guardia **más fuerte** que parametrizar la app: el día que la app
cambie, esto se pone rojo solo en vez de seguir midiendo lo de ayer.

## El número

79.691 velas de 15 minutos (2023-10-13 a 2026-09-28, casi tres años), vara
neutra 1:1, spread por par. El H1 sale de **reagrupar esas mismas velas**, así
que son los mismos días y la misma descarga.

| | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| **la app en M15** | 44.704 | 1.148 | 49 % | **−0,178** | −0,166 | −0,194 |
| la app en H1, mismos días | 7.851 | 202 | 49 % | **−0,097** | −0,106 | −0,078 |
| M15 + 0,5 de swap | 44.704 | 1.148 | 49 % | −0,185 | −0,173 | −0,199 |

Geometría real (comprobación, no criterio): 30 % de acierto, −160.778 pips,
−0,235. Apunta al mismo lado, al revés que en el caso del COT.

**NO PASA el listón: falla 4 de 6** (gana, mitades, mejorQueH1, swap). Pasa
solo el mínimo de operaciones y la concentración (el par mayor aporta 8,4 %).

## 📌 El mecanismo, y por una vez se deduce de la tabla

**El acierto es el MISMO, 49 %, en las dos temporalidades.** Con la vara neutra
1:1 eso significa que la diferencia entera no está en acertar la dirección:
está en **lo que cuesta operar**. El objetivo y el stop se encogen al bajar de
temporalidad; **el spread no**.

| | stop típico | 2 pips de spread pesan |
|---|---:|---:|
| Swing (velas de un día) | ~120 pips | 1,8 % del riesgo |
| Intradía (velas de una hora) | ~30 pips | 7 % |
| M15 | más pequeño aún | peor todavía |

Es el mismo mecanismo ya escrito entre las dos apps, un escalón más abajo. Y
**no es una hipótesis**: sale de la propia tabla (mismo acierto, peor por 1R),
que es justo lo que este archivo lleva meses exigiendo antes de creerse un
mecanismo.

⚠️ Y un dato que sobra para descartarlo aunque hubiera funcionado: **1.148
señales al mes son 38 al día.** Nadie opera eso.

## Lo que esto cierra y lo que NO

✅ **Cierra la pregunta de la temporalidad.** Intradía en velas de una hora es
la decisión correcta, y ahora con número. **No volver a proponer M15 para la
app** sin un argumento nuevo que no sea «más granularidad, más señales».

✅ **Segunda medición independiente en M15 que sale peor.** El NFX-LSS dio −0,16
en M15 contra −0,14 en H1 (2026-09-20). Dos reglas distintas apuntando al mismo
lado es más fuerte que cualquiera sola.

⚠️ **NO dice que operar en 15 minutos no funcione.** Dice que **las reglas de
esta app** no funcionan en 15 minutos. Son dos afirmaciones distintas y solo la
segunda está medida.

⚠️ **Las herramientas de información NO entraron en esta medición**, y no es un
olvido: hoy no apagan ni una señal, así que no hay nada que medir. Para entrar
en la decisión pasarían a ser FILTROS, y un filtro va al banco con su propio
listón escrito antes. Van **siete familias de filtros medidas y las siete
fallaron**. Además, en M15 la mayoría no puede aportar nada: el COT es semanal
con 3-10 días de retraso, las tasas cambian cada varias semanas, y la ventana
de la correlación son 60 velas = 15 horas. **El calendario es la única que
podría** — y sería un filtro.

## Lecciones de esta tarea

⚠️ **Se midió UNA configuración, no veinte.** Las ventanas escaladas por RELOJ
(la EMA de 9 horas pasa a 36 velas; el periodo de Wilder de 14 horas, a 56).
Barrer ventanas sobre estos mismos años sería volver al pozo con el que ya se
eligieron las reglas de hoy, y eso devuelve el mejor número por construcción.

⚠️ **El H1 se obtiene reagrupando, y POR EL RELOJ.** Agrupar de cuatro en cuatro
desde el principio, con una descarga que empieza en `:15`, daría «horas» de
`:15` a `:15`: números creíbles midiendo otra cosa. Hay un caso dedicado, y con
el daño puesto el caso alineado **seguía pasando** — por eso existe el torcido.

📌 **Dos fallos propios que las pruebas cazaron:** `marcoEscalado(0.5)` se
redondeaba a 1 en silencio (media vela por hora no es un marco: ahora exige un
entero), y el guion de medición hacía una pasada entera duplicada.

📌 **Y un rótulo mío que mentía por un factor de SEIS.** La casilla del workflow
decía «16 tandas ≈ 5 meses y medio» y son **casi tres años**. El número estaba
bien; el rótulo mandaba a elegir mal. Es la enésima vez en este proyecto: **una
etiqueta equivocada es un error de medición.** Corregido con el número medido
dentro, igual que la duración real (31:18 de los 90 del límite).

---

# La pregunta de Swing, que a esta app nunca se le había hecho (2026-10-01)

Néstor lo señaló con estas palabras: **«allí medí "¿se hunde el ATR del
lunes?", no "¿cuánto sube al quitar las horas cerradas?". Son preguntas
distintas y el "no" de Intradía solo contesta la primera»**. Tenía razón.

```
app/scripts/lib/preregistro-rejilla.mjs   el listón de la pregunta nueva
app/scripts/lib/rejilla-atr.mjs           cuantoSubeElATR · huecoDeApertura · cuantil
app/scripts/medir-rejilla.mjs             dos secciones nuevas del informe
app/scripts/prueba-rejilla.mjs            110 comprobaciones (eran 85), sin red
```

**No toca ni un archivo de la app.** El workflow sigue con
`permissions: contents: read` y sigue siendo el mismo botón de 7 créditos.

## Las dos preguntas, que no son la misma

| | qué compara | respuesta |
|---|---|---|
| «¿se HUNDE el ATR al abrir la semana?» | un momento de la serie contra otro (POSICIÓN) | `noSeMueve`, 7 de 7 (2026-09-30) |
| «¿cuánto SUBE al quitar las horas cerradas?» | la misma serie con y sin ellas (NIVEL) | **esto** |

En Swing la segunda salió **+18,5 % de mediana** y 12 de 14 pares por encima
del umbral. Aquí no se había preguntado.

📌 Y el `atrMedioHoy` contra `atrMedioLimpia` que ya se imprimía —±2 %— **no
servía de respuesta**, y está escrito en este mismo repositorio por qué: esa
medida es **insensible a propósito**. Usarla habría sido el error que ese texto
documenta para evitarlo.

## El umbral es 7 % y en Swing 2 %. DERIVADO, no copiado

| | stop típico | spread | el spread pesa | umbral |
|---|---:|---:|---:|---:|
| Swing | ~155 pips | ~2 | 1,3 % | 2 % |
| **Intradía** | **~30 pips** | ~2 | **6,7 %** | **7 %** |

El mismo bróker y el mismo spread, cuatro veces más peso (ya medido el
2026-09-07). Copiar el 2 % habría sido traerse una suposición sobre el mercado
que aquí es falsa — la lección de `barridoSwap`.

## ⚠️⚠️ EL ESTADÍSTICO QUE DECIDE NO ES LA MEDIANA, y me corrigió el mercado sintético

Escribí la mediana del cociente como «la que decide». El mercado sintético de
`prueba-rejilla.mjs` —escrito para TENER el efecto— la desmintió **antes de
correr nada real**:

| | |
|---|---:|
| mediana del cociente | **1,000 EXACTO** |
| p90 del cociente | 1,32 |
| velas que suben más del 7 % | **23,9 %** |
| techo estructural (las que PUEDEN cambiar) | **46,7 %** |

Con el efecto delante, la mediana dice que no pasa nada. **No es un fallo: es
aritmética de esta app.** `atrWilder` aquí tiene una **ventana DURA de 60
velas**, así que solo cambian las velas con horas cerradas DENTRO de su
ventana. Más de la mitad de las velas de mercado no puede cambiar, y una
mediana sobre todas se queda clavada en 1.

📌 **Y AHÍ ESTÁ LA DIFERENCIA DE FONDO CON SWING**, que es lo que hacía falta
entender para hacer bien la pregunta: allá `atrWilder` recorre **la serie
ENTERA**, así que quitar velas cambia TODOS los valores y una mediana los ve.
Aquí el efecto es **LOCAL**. La misma pregunta, el mismo estadístico, y no
significa lo mismo en las dos apps.

**Decide `proporcionAfectada`**, con mínimo del **15 %**: la app puede dar
señal en cualquier hora de mercado y en cada una pone el stop con el ATR de esa
hora, así que lo que importa es en qué fracción de esas horas el stop sale
desviado más de lo que cuesta entrar. Un 15 % es, en horas de mercado,
aproximadamente una señal por semana con el stop desviado más que el spread.

⚠️ Corregir una medida tras verla fallar en un mercado **SINTÉTICO** no es
corregir un umbral tras ver un resultado: lo sintético enseñó que la medida
estaba mal elegida, no cuál es la respuesta. Es exactamente lo que ya pasó con
`atrMedioGlobal` en este mismo archivo, y hay una comprobación dedicada a que
nadie vuelva a elegir la mediana —ni a colarla por la puerta de atrás pasando
un objeto que solo la traiga—.

## ⚠️⚠️ Y MI MECANISMO CANDIDATO ERA FALSO. EL DÉCIMO DEL PROYECTO

Quedaba algo que explicar y que de entrada parece imposible: el 25,8 % de las
velas son 5,2× más estrechas y aun así el ATR apenas se mueve. Propuse: al
limpiar, la primera vela de la semana mide su rango contra el cierre del
**VIERNES** y se come el hueco del fin de semana.

**Falso, y lo desmintió la comprobación que escribí para sostenerlo.** En la
rejilla limpia de esta app **la FRONTERA se conserva** —domingo 21:00-23:00
UTC, donde el cambio de hora decide si hubo mercado—, así que **la vela
anterior a la apertura es LA MISMA en las dos rejillas**: 0 de 19 arranques con
el cierre previo distinto. No hay ningún hueco que comerse: la frontera hace
de puente.

Es el **décimo** mecanismo convincente de este proyecto que resulta falso al
medirlo, y **el segundo en dos días** — el anterior fue el derrumbe del lunes,
del 2026-09-30.

📌 La medición **se queda** y el informe imprime **LAS DOS FECHAS** del cierre
previo. Si algún día la fuente dejara de emitir las horas de frontera, el
puente desaparecería y el mecanismo volvería a estar en juego; un cociente
solo lo esconderría.

## Y lo que YA se sabía de la otra mitad, dicho en vez de callado

En la corrida del 2026-09-30, el ATR del **arranque** sube **+9 % (GBP),
+11 % (CHF), +8 % (AUD) y +14 % (NZD)**, y **baja** en EUR, JPY y CAD. O sea
**4 de 7 por encima del umbral: sin mayoría.** Esa parte de la pregunta de
Swing ya tenía respuesta y estaba impresa en el log; el informe la nombra
ahora para que no se lea como si no se hubiera mirado.

## Cómo se verificó

Lint, build y las 24 pruebas sin internet. **Comprobado que las nuevas
MUERDEN**, con el daño verificado en el archivo antes de darlo por bueno:
decidir con la mediana tumba 1 · tirar la frontera al limpiar tumba 2.

Y el informe se corrió **de punta a punta con un mercado inventado**, no solo
compilando: se sustituyó el lector de velas por uno falso y se leyeron las dos
secciones enteras. Mereció la pena — una línea larga salía sin cortar, y la
columna de la mediana seguía rotulada como «la que decide» cuando ya no lo era.

## Lo que esto NO autoriza

Nada. **El paso 3 del preregistro anterior sigue sin hacerse** y eso no
cambia: el derrumbe del lunes midió 1,28× contra el 1,50 pedido, y **el umbral
no se vuelve a tocar**. Para eso se escribió antes.

Lo siguiente es un botón: **Actions → «Diagnóstico de la rejilla (ATR por
semana)» → Run workflow**, 7 créditos, sin escribir nada.

---

# El reloj de GitHub: MEDIDO, EXPLICADO y ARREGLADO (2026-10-06)

Néstor: **«quiero que busques una solución definitiva para ese problema de
GitHub que no dispara los crones que le toca, me parece que de alguna manera
afecta la calidad de la información y en consecuencia el criterio para tomar
decisiones»**.

Tenía razón, y la medición dice en qué exactamente. Pero lo importante de este
día no es el síntoma —ya estaba anotado desde el 2026-08-09 como «el reloj se
salta horas»— sino que **por primera vez se midió la CAUSA**, y la causa tiene
arreglo.

## 1. El número, sobre 22 días hábiles seguidos (2026-09-04 a 2026-10-05)

| | debería disparar | disparó | % |
|---|---:|---:|---:|
| **vigía por hora** (`20 * * * 1-5`) | 528 | **110** | **21 %** |
| **publicador** (2 crones horarios) | 1.056 | **222** | **21 %** |

O sea **5,0 revisiones al día en vez de 24**, con huecos de **mediana 5 horas y
máximo 9**, y un retraso sobre el minuto programado de **mediana 29 minutos,
máximo 59**.

⚠️ **Y EMPEORANDO.** Horas vistas al día por semana: 12,4 (W34) · 10,8 (W35) ·
5,4 · 5,6 · 5,4 · 5,2 · **4,0 (W40)**. Así que el historial de agosto y el de
octubre **no son comparables entre sí**, que es lo peor que le puede pasar a un
registro que se está acumulando hacia 150 operaciones.

## 2. ⚠️⚠️ LA CAUSA: el freno es POR ENTRADA DE CRON, no por workflow

Es el hallazgo del día y es lo que convierte el problema en arreglable. Medido
sobre los ocho workflows programados de las dos apps, mismo periodo:

| lo que dispara cada ENTRADA | % que de verdad dispara | quién |
|---|---:|---|
| 1 vez al día | **100 %** | COT y tasas de Swing (22 de 22) |
| 1 vez al día × 3 entradas | **94 %** | vigía de Swing (62 de 66) |
| 6 veces al día (cada 4 h) | **70 %** | los dos calendarios (93 de 132) |
| 24 veces al día (cada hora) | **21 %** | vigía de Intradía |
| 24 veces al día × 2 entradas | **21 %** | publicador de Intradía |

📌 **La última fila descarta la otra explicación posible.** Si el freno fuera
por disparos TOTALES del workflow, el publicador (48 al día) tendría que ir
peor que el vigía (24). Va **igual de mal por entrada y justo el DOBLE en
total** (10,1 contra 5,0 corridas al día). El freno no mira el workflow: mira
cada entrada, y **cuanto más a menudo dispara una entrada, menos veces
dispara**.

## 3. El arreglo: 24 entradas DIARIAS en vez de una horaria

`20 * * * 1-5` pasa a ser `20 0 * * 1-5` … `20 23 * * 1-5`. Y el publicador
igual, al minuto 5. No hay código nuevo: es la forma del cron.

⚠️ **ES UNA PREDICCIÓN, NO UN HECHO.** Lo medido es la tabla. Lo que NO está
medido es que 24 entradas diarias se comporten como las 3 de Swing. Si GitHub
frena por algo más, esto se queda como estaba (5 corridas al día) y no se
pierde nada. **Se comprueba contando las corridas dentro de una semana:**

```
gh api "repos/Nestor-forex/Nestor-forex-intradia/actions/workflows/vigia.yml/runs?per_page=100" \
  --jq '.workflow_runs[] | [.created_at,.event] | @tsv'
```

## 3b. ⚠️⚠️ EL PEAJE MEDIDO QUE VA CON EL ARREGLO, y no hay que esconderlo

Las entradas diarias disparan casi siempre **y llegan muy tarde**. Medido en el
vigía de Swing, que ya las usa (84 corridas programadas):

| | |
|---|---:|
| corridas con **más de 2 horas** de retraso | **74 de 84** |
| retraso mediano | **~3 h 20 min** |
| máximo | **6 h 24 min** |

Las horarias de aquí llegaban con **29 minutos** de mediana. O sea que esto
cambia **«pocas y puntuales» por «casi todas y muy tarde»**.

📌 **Para el HISTORIAL da igual, y el motivo es concreto:** lo que cuenta es
cuántas HORAS DISTINTAS se miran al día, no qué entrada causó cada mirada. Una
corrida que llega con 5 horas de retraso mira la vela cerrada de ESE momento,
así que 24 llegadas repartidas siguen cubriendo ~23 horas distintas, solo
desplazadas.

⚠️ **Para los AVISOS AL CELULAR sí importa:** un aviso de una señal de hace
cinco horas vale poco. No se arregla cambiando el cron —el reloj es de GitHub—
pero conviene saberlo antes de prometerle a nadie que los avisos son
inmediatos.

⚠️ **Y el riesgo que la medición de la semana tiene que mirar DE VERDAD:** si
los retrasos amontonan varias entradas en la misma hora, `concurrency` las pone
en cola y GitHub cancela la pendiente cuando llega otra, así que la cobertura
podría quedar por debajo de 23. **Lo que hay que contar no es «cuántas corridas
hubo» sino «cuántas horas distintas se miraron».**

## 4. ⚠️ NO LLEVA GUARDIÁN tipo `yaCorrioHoy`, y es deliberado

En Swing el vigía trabaja **una vez al día**, así que los tres intentos
necesitan un guardián o harían el trabajo tres veces. Aquí el trabajo ES por
hora, y los dos errores no valen lo mismo:

| equivocarse hacia… | cuesta |
|---|---|
| **correr de más** | 7 créditos de 800 — y `compararConAnterior` descarta las señales que ya estaban, así que **no anota nada dos veces** |
| **saltarse una hora** | una hora de historial que no vuelve |

Misma asimetría que `esSombra` y `yaCorrioHoy`, resuelta hacia el otro lado
porque aquí lo barato es repetir.

## 5. El publicador pasa a UNA por hora, no a dos

Tenía dos entradas horarias (minutos 5 y 35) para tener dos oportunidades. Con
entradas diarias esa redundancia deja de hacer falta: **una publicación por
hora que de verdad ocurra vale más que dos que no.** La app calcula sobre velas
de una hora YA CERRADAS y ésas no se mueven; lo único que se pierde frente a
dos por hora es el precio de la hora en curso.

⚠️ Y queda dicho qué parte de la nota anterior ya NO vale: decía que el vigía y
el publicador fallaban de forma INDEPENDIENTE y que por eso sumar horarios
ayudaba. Sigue siendo cierto y **deja de ser lo que sostiene la cobertura**.

## 6. EL GASTO REAL DE CRÉDITOS, que era otra pregunta de Néstor

📌 **Este archivo decía 511 al día y CLAUDE.md de Swing decía 89. Los dos
estaban mal.** El de aquí suponía que los crones disparan; el de Swing salió de
una medición mía con las cifras de corridas equivocadas (4,2 y 7,5 en vez de
5,0 y 10,1).

| | corridas/día medidas | créditos |
|---|---:|---:|
| publicador | 10,1 | 71 |
| vigía | 5,0 | 35 |
| reporte diario | 1,0 | 7 |
| **real HOY de los 800** | | **≈ 113** |

Y el techo si la predicción se cumple: 168 (publicador) + 168 (vigía) + 7 =
**343 de 800**, con ~457 libres — cabe el banco de pruebas (28) o incluso el
M15 (112).

⚠️ **La holgura de hoy es holgura mientras el reloj falle.** Arreglar la
cadencia TRIPLICA el gasto, a propósito, y esa es la cuenta que hay que hacer
ANTES de añadir cualquier fuente nueva.

## 7. Lo que esto NO arregla, y hay que decirlo

**Los números ya medidos de Intradía no cambian.** Los −0,13 por unidad de
riesgo, las 8.000 operaciones del banco, el filtro de RSI en 70, el ADX
aflojado a 10: todo eso sale del **banco de pruebas**, que se baja las velas él
mismo y no depende del reloj ni de una sola corrida del vigía. Lo que el reloj
estropea es el **registro hacia adelante**, no la medición histórica.

⚠️ **Y lo que estropeaba, dicho con el mecanismo:** una señal que dura una hora
solo queda anotada si el vigía mira justo esa hora —21 % de probabilidad—;
una que dura seis horas queda anotada casi siempre. Así que el historial de
Intradía **sobre-representa las señales lentas y sub-representa las rápidas**.
No es ruido: es un sesgo con dirección, en una app cuyo horizonte es de horas.

📌 Las 74 señales anotadas en 58 días son las que sobrevivieron a ese filtro.
No hay forma de saber cuántas se perdieron, y **rellenarlas sería inventar**
—el registro vale porque anota lo que la app dijo ESA hora—. Lo único que se
puede hacer es que de aquí en adelante no se pierdan.

## 8. La pregunta de la rejilla, contestada el mismo día

Néstor pidió **«quita sábados y funde domingo con lunes»**, que es lo que Swing
acaba de encender (su PR #106). **Aquí la respuesta medida es NO**, y el botón
que lo decidió ya se pulsó: `rejilla.yml`, 7 créditos.

```
VEREDICTO: 7 de 7 → noSeMueve
% de velas AFECTADAS: EUR 13,0 · GBP 12,7 · JPY 17,8 · CHF 15,7 · AUD 8,8 · NZD 14,4 · CAD 11,2
umbral: 7 % de cambio en el ATR, en al menos el 15 % de las velas · mayoría 5 de 7 → pasan 2
stop final: JPY 0.19601 → 0.19402 (−1 %), el resto igual hasta el cuarto decimal
```

⚠️ **Y NO es una contradicción con Swing, está medido por qué:** aquí
`atrWilder` tiene una **ventana DURA de 60 velas**, así que solo cambian las
velas con horas cerradas dentro de su ventana — el **46,7 % como techo
estructural**. Más de la mitad NO PUEDE cambiar. En Swing `atrWilder` recorre
**la serie ENTERA**, así que quitar velas mueve todos los valores. **El mismo
estadístico no significa lo mismo en las dos apps**, que es la regla de siempre
de este proyecto con una cara nueva.


---

# La «estrategia Fase 1» NO pasa, y el camino destapó tres fallos míos (2026-10-09)

Néstor pidió el 2026-10-07 parametrizar su forma de operar en reglas fijas y
medirlas. Esto es el resultado. **Cero archivos de `src/` tocados.**

```
app/scripts/lib/preregistro-fase1.mjs   el listón, fecha 2026-10-07 dentro
app/scripts/medir-fase1.mjs             la medición, 28 créditos
app/scripts/prueba-fase1.mjs            9 bloques, sin internet
.github/workflows/fase1.yml             solo a mano, permiso de LECTURA
```

## ⚠️⚠️ LO PRIMERO: LA ENTRADA YA EXISTÍA Y YA CORRE

`clasificarRetroceso` en `src/lib/marketCalc.js` es, **línea por línea**, los
puntos 3, 4 y 5 de la especificación: medias ordenadas, el precio devuelto a la
EMA9 sin romper la EMA21, con la fuerza acompañando. Lleva anotándose en la
sombra desde semanas ANTES de que se escribiera la especificación.

📌 **Quinta vez en el proyecto que se diseña algo ya construido** (el puente de
MT5, el botón de borrar, la calculadora de riesgo…). Aquí al menos se encontró
antes de escribir código duplicado. **Buscarlo en el repositorio ANTES de
diseñarlo** sigue siendo la regla.

Así que esto no mide «una estrategia nueva»: mide **las DOS cosas que la
especificación añade** encima de una regla que ya existe.

## ⚠️ EL ORO NO ENTRA, y el motivo es ESTRUCTURAL

La regla decide por `p.dif`, la **diferencia de fuerza relativa entre las dos
divisas del par**, y esa fuerza se calcula sobre las **ocho divisas del
barrido**. El oro no es una de ellas, así que `dif` **no existe** para XAU/USD:
no hay «fuerza del oro» que restar.

Aplicarle la Fase 1 **no es añadir un símbolo**: es inventar una medida de
fuerza nueva para un activo que no participa en el sistema de fuerzas. Eso es
un diseño aparte, con su propia medición. Decirlo así es más útil que medir el
oro con media regla y entregar un número.

## El resultado — vara neutra 1:1, spread por par, 34,7 meses

19.898 velas H1, de 2023-10-31 a 2026-10-09. Corte en 2025-06-27.

| | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit | con swap |
|---|---:|---:|---:|---:|---:|---:|---:|
| **0. CONTROL: la app tal cual** | 7.743 | 222,9 | 48 % | **−0,097** | −0,104 | −0,082 | −0,106 |
| **1. El retroceso (lo que ya corre)** | 314 | 9,0 | 40 % | **−0,232** | −0,285 | −0,016 | −0,236 |
| 2. + solo ventana de Nueva York | **54** | 1,6 | 33 % | **−0,381** | −0,475 | −0,053 | −0,387 |
| 3. + solo rechazar RSI extendido | 311 | 9,0 | 41 % | −0,224 | −0,287 | **+0,034** | −0,228 |
| **4. LA FASE 1 (ventana + RSI)** | **54** | 1,6 | 33 % | **−0,381** | −0,475 | −0,053 | −0,387 |

Geometría real (comprobación): app −0,139 · retroceso −0,210 · Fase 1 −0,435.
**Coinciden en el signo**, así que no hubo que elegir vara.

**❌ NO PASA, y falla los SEIS criterios.** Lo que más decide:

- **la ventana de Nueva York se lleva 260 de las 314 señales** y empeora el
  resultado de −0,232 a −0,381. Deja **1,6 señales/mes** contra las 8 pedidas:
  a ese ritmo, 150 operaciones son **ocho años**;
- **el RSI no hace prácticamente nada**: −0,232 → −0,224, o sea +0,008 contra
  el +0,02 pedido. Es el mismo retrato del ADX (entre 0 y 10 había seis señales
  de diferencia en cinco años): ceremonia que no cambia el número.

## ⚠️⚠️ EL HALLAZGO QUE NO SE BUSCABA, Y ES MÁS GRANDE QUE LA FASE 1

**El retroceso —la regla que YA corre en la sombra de esta app— mide −0,232**,
más del DOBLE de malo que la app (−0,097), y pierde en las dos mitades.

**Ese número no existía en esta memoria.** La regla se encendió en la sombra
sin medirla a tres años, y **no tiene preregistro** (sí lo tienen «comprar la
caída» y la ruptura de estructura, las dos de Swing).

Y choca con su historial real, que el 2026-09-16 iba **5 de 9 ganadas, +74
pips**. **Nueve operaciones no son nada contra 314** —el margen del peor caso
con n=9 es ±33 puntos—, así que lo que manda es el banco. Es el caso ESPEJO de
la reversión de Swing: allá el backtest da positivo y la realidad va en contra;
aquí al revés.

⚠️ **PERO ESTO ES UN SUBPRODUCTO, NO UNA MEDICIÓN DEL RETROCESO.** Es la fila
de referencia de otra pregunta: no lleva barrido de umbrales vecinos, ni
concentración por par, ni listón propio escrito antes. **Apagar la sombra con
este número sería decidir con una medición que no se diseñó para eso** — justo
lo contrario de lo que el proyecto hace con los controles que salen bien
(la confluencia, el barrido de liquidez). Lo que corresponde es **anotarlo y
que tenga su medición propia**, no tocar nada hoy.

📌 Y lo que NO cambia mientras tanto: la sombra **no manda avisos y no se
propone**. Equivocarse hacia «sigo anotando una regla mala» cuesta unas líneas
en un archivo; hacia «apago la que iba a salir bien» cuesta el registro hacia
adelante, que es lo único limpio que tiene el proyecto.

## ⚠️⚠️ LOS TRES FALLOS DEL GUION, TODOS DE LA MISMA FAMILIA

Ninguno dio error. Los tres imprimieron una tabla que se leía como un
resultado. **Y los tres son constantes o nombres traídos de SWING.**

**1. `s.cierre` en vez de `s.vela`.** En swing el campo de fecha se llama
`cierre`; aquí `vela`, y `backtest-nucleo.mjs` lo dice por escrito dentro del
propio objeto. Con `s.cierre` —que aquí es `undefined`— las comparaciones
`< CORTE` y `>= CORTE` son **las dos falsas**, así que **las dos mitades
salieron vacías a la vez**: `n/d` en las dos columnas de las cinco filas.

**2. Faltaba `paginas`.** Twelve Data devuelve **como mucho 5.000 velas por
consulta**, y 5.000 velas H1 son **196 días**. `backtest.mjs` pide 4 páginas
desde siempre. Con una sola, la primera corrida midió **6,4 meses** y dejó la
Fase 1 en **DOS operaciones** — con las que no se puede decir nada.

**3. `TOP_N = 5` en vez de 3.** Swing se queda con los 5 mejores por lado; aquí
`derivarVista` y `backtest.mjs` usan 3. Con 5, la fila rotulada **«CONTROL: la
app tal cual» no era la app tal cual**, y dejaba de ser comparable con la tabla
ya publicada de esta app — que es la única razón por la que el control existe.

📌 **El listón hizo su trabajo** y se negó a juzgar («faltan las mitades: sin
ellas no se puede juzgar»). Pero la tabla ya se leía bien, y es lo que casi se
reportó como «la Fase 1 no funciona» con dos operaciones detrás.

## Los cuatro guardianes, que es lo que queda de los tres fallos

Porque «tener más cuidado» no es un arreglo:

| | qué vigila |
|---|---|
| el guion **REVIENTA** si el corte pierde señales (`a + b !== senales.length`) | el fallo 1, y cualquier nombre de campo equivocado que venga |
| la prueba lee los campos que `generarSenales` **empuja de verdad** | ídem, incluso si algún día se renombra allá |
| `TOP_N` se compara contra **las dos fuentes**: `derivarVista` y `backtest.mjs` | el fallo 3 |
| la cabecera del `.yml` se compara contra las páginas (7 × páginas = créditos) | que el coste escrito envejezca solo |

⚠️ El primero **a propósito no salta** cuando una regla legítimamente tiene
todas sus señales en una mitad: eso es un resultado flojo, no un guion roto.
Solo salta cuando el reparto **PIERDE** señales.

**Comprobado que los cuatro muerden**, con el daño verificado en el archivo
antes de darlo por bueno: devolver `s.cierre` tumba 1 · quitar las páginas
tumba 1 · quitar el guardián tumba 1 · `TOP_N = 5` tumba 2 · dejar la cabecera
en 7 créditos tumba 1.

## 📌 La regla que este día deja escrita

**Un guion de medición portado de la app hermana trae sus constantes dentro, y
ninguna de ellas falla al correr.** El campo de fecha, el número de páginas y
el `topN` son tres cosas que no dan error, no rompen el build, no las ve el
linter y **cambian lo que la tabla dice**. Tres en dos días.

La defensa no es leerlo con cuidado: es que **cada constante se compare contra
la fuente que la define de verdad** — el objeto que el banco empuja, el valor
por defecto de la app, el otro guion que ya la usa.

---

# ⚠️ La escala 0-10 de la fuerza es un ORDEN, no una magnitud (2026-10-12)

Esto salió leyendo **el reporte de ESTA app**, aunque la lección completa quedó
escrita en el `CLAUDE.md` de Swing (es el mismo `esc` en las dos, y
`marketCalc.js` es PRIMO, así que a nadie le avisa una máquina si se arregla
solo en una).

```js
esc[c] = ((raw[c] - mn) / (mx - mn)) * 10
```

**La divisa más débil del día vale 0 y la más fuerte vale 10, SIEMPRE**, por
pequeña que sea la diferencia real. Un «CAD 10.0 · CHF 0.0» no dice que haya
divergencia: dice cuál es la primera y cuál la última, y eso es verdad todos los
días.

Medido ese día sobre el barrido real de las 15:23 UTC, con `USD 10,0` y
`CHF 0,0` en pantalla:

| | |
|---|---:|
| mayor `dif` cruda de los 18 pares (USD/CHF) | **0,31** |
| umbral a esa hora (`thr` 0,5 × factor 1,19) | **0,59** |

El par más divergente del día iba a la mitad de lo que se pide. **Por eso los
tres reportes de ese lunes salieron sin una sola señal, y sin nada «En
vigilancia» tampoco** — `clasificar` devuelve `VIGILAR` con solo pasar el umbral
de fuerza, así que un «ninguno en vigilancia» significa que **falla la primera
condición**, no una segunda.

⚠️ **Y no confundir `clasificar` con `clasificarRetroceso`.** La segunda es la
regla de la SOMBRA (pide que el precio retroceda hasta la EMA9 sin romper la
EMA21) y **no es lo que decide lo que la app propone**. Están en el mismo
archivo y se parecen; yo las confundí en el chat con Néstor y le di una
explicación falsa de por qué no había señales.

📌 Antes de afirmar «hay diferencia de fuerza», mirar `dif`. La escala no sirve
para eso.

---

# El umbral de fuerza ya no está escrito en trece sitios (2026-10-12)

El caso nació **en esta app**: tres reportes seguidos salieron sin una sola
señal y no había forma de distinguir «el mercado está plano» de «la app está
atascada». La lección larga está en el `CLAUDE.md` de Swing; aquí va lo propio.

PR #91, emparejado con el #118 de Swing. **No cambia ni una señal.**

## La línea del reporte

```
_Ningún par llegó al umbral de fuerza: el más separado iba a 0.31 y hacía falta 0.59. Por eso no hay señales._
```

Ese 0,59 es el caso real del 2026-10-12 a las 15 UTC, con `CAD 10,0 · CHF 0,0`
en pantalla. La escala 0-10 no lo podía decir: normaliza de mínimo a máximo, así
que el más débil vale 0 y el más fuerte 10 **siempre**.

## ⚠️⚠️ La mitad que solo existe aquí: el umbral NO es la constante

`derivarVista` multiplica `UMBRAL_FUERZA` por el **factor de la hora** — en el
solape de Londres con Nueva York sube ~19 %, a propósito, porque a esa hora todo
se separa más y una divergencia pequeña significa menos.

Lo que se enseña es el **EFECTIVO** (`vista.umbral`), nunca la constante. En
Swing son el mismo número y aquí no, así que copiar de allá «enseña
`UMBRAL_FUERZA`» diría 0,50 a una hora en la que se exigía 0,59. **Es la regla
de siempre —lo de una app no vale en la otra— con el mismo nombre de variable
significando dos cosas.**

📌 **Y esto llevaba meses invisible.** Que la app sea más exigente a la hora de
más movimiento es una decisión correcta que nunca se le dijo a nadie. Ahora se
lee en el reporte.

## 📌 La comprobación NO MORDÍA, y por poco se queda así

El bloque nuevo de `prueba-barrido-publicado` pasaba igual si alguien devolvía
la constante: **el mercado inventado cae en una hora cuyo factor es ~1,000**, o
sea que `0,5 × 1,000` y `0,5` son indistinguibles. Hubo que **forzar el 1,19**
para que la comprobación separara los dos casos. Comprobado con el daño puesto:
con el factor forzado falla, sin forzarlo no.

⚠️ Si se toca ese bloque, el caso del factor forzado es el único que vale. Los
otros dos son contexto.

## Trece copias a mano, y por qué importaba

El vigía, el reporte, `comparar-reglas` y cada guion del banco de pruebas
llevaban su propio `0.5`. Nada fallaba — y el día que alguien cambiara uno, el
**vigía habría anotado el historial con un criterio distinto del que la app
enseña**. El historial es lo único irrecuperable del proyecto.

`comparar-reglas` conserva su aritmética (`UMBRAL_FUERZA * fViejo / f`), que es
lo que mide: lo que cambió es de dónde sale el número, no la cuenta.

## El guardián

`prueba-umbral.mjs`, 19 comprobaciones y **GEMELO** (65 ahora). Es gemelo
aunque el valor efectivo difiera, y el motivo está dentro: lo que tiene que ser
igual en las dos apps es **la disciplina**, no el número.

⚠️ Y sigue en pie que **lo medido aquí no vale allá**: Intradía mide −0,13 por
unidad de riesgo y esto no lo mueve ni un centavo. Es información.

---

# ¿Apagar el modo tendencia? El listón, escrito ANTES (2026-10-12)

Néstor lo pidió tras ver el desglose del registro real. **Está construido y NO
ha corrido todavía**: lo que hay es el listón, la medición y las comprobaciones.
Cero archivos de `src/` tocados y el workflow lleva `permissions: contents:
read` — no puede escribir aunque quisiera.

```
app/scripts/lib/preregistro-modos.mjs    el listón, fecha 2026-10-12 dentro
app/scripts/medir-modos.mjs              la medición, 7 créditos
app/scripts/prueba-preregistro-modos.mjs  33 comprobaciones, sin internet
.github/workflows/modos.yml              solo a mano, permiso de LECTURA
```

## De dónde sale la pregunta

El registro REAL del 2026-10-12, con la lógica de `historialCalc.js`:

| modo | ops | acierto | equilibrio | pips |
|---|---:|---:|---:|---:|
| **rango** | 39 | **54 % ±16** | 40 % | **+353** |
| **tendencia** | 40 | **20 % ±15** | 37 % | **−985** |

**34 puntos · z = +3,32 · p = 0,0009** — una vez de cada 1.100 por azar, con los
márgenes sin solaparse. Y contra el backtest (38 %) cada uno se desvía en
dirección contraria: rango z = +2,04, tendencia z = −2,35.

⚠️ **Pero son 79 operaciones Y van sesgadas.** El 2026-10-06 se midió que el
reloj hacía que el vigía mirara solo 4,3 de las 24 horas, y que ese sesgo tiene
DIRECCIÓN: sobre-representa las señales lentas. Si los dos modos duran cosas
distintas, les afecta distinto. **Por eso el registro real no decide** — decide
el banco de pruebas, que se baja las velas él mismo.

## ⚠️ Esto NO es un filtro, y la diferencia es mecánica

Van ocho familias de filtros medidas y ocho fallando. Un filtro **no quita
señales: las cambia por otras**, porque la app se queda con los N mejores por
lado y al rechazar uno sube el siguiente (medido el 2026-08-25).

Aquí no pasa: `rangosRaw` sale de `paresRaw` por su cuenta y `clasificarRango`
exige ADX por debajo de `ADX_MAX_RANGO`, lo contrario de lo que pide una señal
de tendencia. **Apagar tendencia es una resta limpia.**

⚠️ **Y eso se COMPRUEBA, no se supone.** El guion cruza las señales de rango con
las del resto por par, lado y hora, y **se para con salida 1** si alguna
coincide. Si algún día dejaran de ser independientes, esta medición dejaría de
contestar la pregunta que dice contestar.

## Los cinco criterios

Mejora de al menos **+0,02** sobre la app · **en las DOS mitades** · al menos
**8 señales/mes** · sigue mejor **pagando 0,5 de swap** · ningún par aporta más
del **40 %** de la ventaja.

⚠️ El de las señales/mes no es un adorno: el 2026-09-04 se AFLOJARON dos puertas
justamente para que las apps hablaran más, aceptando que el resultado por
operación no mejorara. Dar marcha atrás a ciegas sería deshacer esa decisión sin
decirlo.

⚠️ El del swap tampoco sobra por llamarse Intradía: está medido que el **52 %**
de sus operaciones reales cruzan al menos una noche, y los dos modos pueden
durar cosas distintas.

## ⚠️⚠️ EL FALLO QUE CAZÓ EL HUMO, Y ERA UN FALSO VERDE

Antes de gastar un crédito se corrió todo con un mercado inventado. En ese
mercado no salía **ni una** señal de rango, `medir()` devolvía `null`, el guion
lo convertía en 0 con un `?? 0`… y **«+0,000» le ganaba a «−1,356»**. O sea que
el criterio más importante PASABA sobre un grupo vacío.

Es la asimetría de siempre entrando por la puerta de atrás: **«no se pudo
medir» y «midió cero» no son lo mismo**, y de los dos errores el caro es
confundirlos a favor de la propuesta. Misma decisión que `pearson` devolviendo
`null` y nunca 0, `difMax`, `edadEnMinutos` y `veredictoBusqueda`.

Ahora `juzgar()` **se niega a dar veredicto** si falta un número o si un grupo
no llega a `MIN_OPS = 150`, y lo dice con esas palabras: «NO SE PUDO MEDIR — eso
no es *no pasa el listón*». Con seis comprobaciones dedicadas, incluido el caso
exacto del fallo (un 0 con cero operaciones).

📌 Y el humo cazó además un error de plomería: `generarSenales` devuelve la
LISTA, no un objeto con `senales` dentro. Reventaba con «senales is not
iterable» — el mismo tipo de fallo que ya está documentado para esa función
(los argumentos cambiados, 2026-09-02), y que sin el humo no habría aparecido
hasta después de gastar los créditos.

## Comprobado que el listón MUERDE

Ocho resultados inventados que fallan un criterio cada uno, y se exige que
`juzgar()` los rechace **por ÉSE y no por otro**. Más los bordes exactos
(+0,020 pasa, +0,0199 no; 8 señales/mes pasa, 7,9 no; empatar en una mitad NO
cuenta como mejorar) y el caso de coma flotante, que en este proyecto ya decidió
un veredicto una vez.

**Con el daño verificado en el archivo antes de darlo por bueno:** quitar el
mínimo de operaciones tumba 1 · devolver el `?? 0` que inventaba ceros tumba 1.

## ⚠️ Lo que NINGÚN veredicto autoriza

- **Apagar el modo RANGO si saliera al revés.** El listón está escrito en una
  sola dirección a propósito. Probar las dos y quedarse con la que gane es lo
  que tumbó al COT, donde en una mitad ganaba «seguir a los fondos» y en la otra
  «ir en contra» — la firma de una moneda al aire.
- **Usar el registro real de 79 operaciones como confirmación.** Va sesgado por
  el reloj y es la razón de que esta medición exista, no su respaldo.
- **Aflojar un criterio porque el resultado quede a un pelo.**
- **Y pasar el listón TAMPOCO apaga nada.** Sería una propuesta, con su propio
  PR y su verificación en navegador, y la decisión es de Néstor.

## Lo siguiente

**Actions → «¿Conviene apagar el modo tendencia?» → Run workflow.** 7 créditos.

---

# El botón de avisos en pausa, y la EMA 200 con 700 velas (2026-11-14)

Cambio emparejado con Swing (ver su CLAUDE.md, mismo día). Aquí:

- **`AvisosCard.jsx` (GEMELO) ya no esconde el interruptor** cuando los avisos
  de la app están en pausa: «Mis alertas» usan el mismo permiso y NO están en
  pausa, y desde el 2026-10-31 un miembro nuevo no tenía dónde activarlo.
- **Las medias del Analizador piden 700 velas en la MISMA consulta** del vigía y
  del publicador (cero créditos de más). El barrido, las señales y el historial
  salen de las 300 de siempre, idénticos (`recortarUltimas`); solo las medias
  usan la serie larga (`cierresLargos`), y solo si termina en la misma vela.
  `prueba-medias-largas.mjs` lo exige.
- **«Comprar la caída» NO existe aquí**: midió −0,08 plano con velas de una
  hora. La tarjeta destacada y los avisos de experimento son solo de Swing.

---

# Interruptores de avisos por experimento, solo administrador (2026-11-15)

Cambio emparejado con Swing (ver su CLAUDE.md, misma fecha). Aquí la tarjeta
«Avisos de los experimentos» tiene tres interruptores —modo tendencia, modo
rango y retroceso— y **por defecto ninguno está encendido**: antes esta app no
le mandaba ningún experimento al administrador. Se guarda en
`users/{uid}.avisosExp_intradia` y `enviarAvisosExperimento` (en
`scripts/lib/push-envio.mjs`, llamado al final del vigía con TODAS las nuevas)
se lo manda **solo al administrador**. Las de tendencia y rango solo van por
ahí mientras `AVISOS_PAUSADOS` sea `true`.

📌 «Comprar la caída» no está aquí: midió −0,08 plano con velas de una hora.

---

# Los interruptores de experimentos, ABIERTOS A TODOS (2026-11-15, tarde). En las dos apps

Néstor, el mismo día: **«ahora sí quiero que la vean todos, no solo el
desarrollador»**. Lo de «solo administrador» de la sección anterior ya NO es
verdad.

- La tarjeta «Avisos de los experimentos» la ve **todo miembro aprobado**
  (`App.jsx` ya no la esconde tras `esAdmin`; le pasa `esAdmin` como prop).
- `enviarAvisosExperimento` recorre **todas las fichas aprobadas** (más el
  administrador por correo) y a cada una le manda **lo que ella encendió**, a
  sus aparatos de esa app, con el presupuesto `MS_PRESUPUESTO` y contando
  `sinTiempo`.
- ⚠️ **Un suscriptor que no toca nada NO recibe ninguno**: `defectoPara(esAdmin)`
  da la lista vacía a los miembros. Solo el administrador conserva su defecto de
  antes (Swing: «comprar la caída»; Intradía: nada). Encenderlo tiene que ser
  una decisión de cada uno, después de leer «Esto NO son señales».
- ⚠️ Sin encontrar al administrador **ya no se para**: se manda lo que cada uno
  encendió y nadie recibe el defecto del administrador.
- ⚠️ Retirados y pendientes no reciben nada aunque tengan todo encendido.
- **`firestore.rules`** deja a cada miembro escribir `avisosExp_swing` y
  `avisosExp_intradia` (lista blanca + tope de 10). **Hay que publicar las
  reglas** (`reglas.yml` con «aplicar») o guardar dice «No hay permiso».
- Título y descripción en los 13 idiomas: fuera «(solo administrador)» y «a los
  suscriptores no les llega nunca»; ahora «solo suenan los que tú enciendas».

📌 Sigue en pie lo que no cambia: el aviso dice «Experimento · no es una
señal», no pasa por `RB_MINIMO`, y las señales de la app solo van por aquí
mientras sus avisos estén en pausa.

---

# El precio con su fuente, la vista horizontal y la práctica de verdad (2026-11-17)

Cambio emparejado con Swing (misma rama). El detalle completo está en el
`CLAUDE.md` de Swing; aquí lo propio de Intradía:

- El rótulo «Vela H1 más reciente: 8:00 p. m.» se leía como una hora de atraso:
  era la hora en que EMPEZÓ la vela en curso. Ahora dice «la que empezó a las…»,
  y debajo `FuentePrecio` dice si el precio es el de MT5 (con la hora de la
  foto) o el de Twelve Data (una vez por hora) y por qué.
- `abiertos20` nuevo en el barrido: la apertura de los cruces se deriva EXACTA
  (las dos aperturas son del mismo instante), al revés que el máximo y el mínimo.
- Una entrada de práctica con el precio de MT5 cae en la vela de la HORA EN
  CURSO (`velaDeEntradaMt5`), con el formato del barrido.

## La página web del curso, también aquí (2026-11-21)

`app/curso.html` + `src/web/` (gemelos de Swing): la misma app con otra puerta,
en `nestor-forex.github.io/Nestor-forex-intradia/curso.html`. Sin suscripción
activa solo se ve la vista previa (temario y tres capturas de lecciones hechas
con ESTA app, en `public/curso/vista-*.png`); con la ficha aprobada, el curso
entero con los videos de Intradía. El nombre de la app sale bajo el título.
⚠️ Es una puerta, no una caja fuerte: los repositorios son públicos.

---

# El recorrido de bienvenida y la cabecera de 390 px (2026-12-02)

Cambio emparejado con Swing, misma rama. `src/lib/recorrido.js`,
`src/components/Recorrido.jsx` y `scripts/prueba-recorrido.mjs` son GEMELOS
(158 en total). Seis pantallas la primera vez en cada aparato (qué es la app,
que nada es una señal, las pestañas, el perfil de riesgo, el Paso a paso y el
curso), y se vuelve a ver desde el curso. La cabecera ya no empuja «Salir»
fuera de la pantalla: el correo se recorta y el nombre baja de línea. El
detalle está en el `CLAUDE.md` de Swing.

---

# Los botones de Qwen (2026-12-06)

«Explícamelo con Qwen» en el calendario, las tasas y las noticias, y «Analizar
con Qwen» y «Pregúntale a Qwen» en el Analizador. Hablan con el MISMO puente que
Swing (`nf-qwen.nesdian2204.workers.dev`). Todo es GEMELO (`qwen.js`,
`qwenValidar.js`, `useQwen.js`, `BotonQwen.jsx`, `RespuestaQwen.jsx`,
`QwenAnalizador.jsx`, `prueba-qwen-app.mjs`). Aquí no hay COT, así que no lleva
ese botón; y al análisis se le dice que esta app no tiene tendencia en D1 ni en
H4, solo en H1. El detalle está en el `CLAUDE.md` de Swing.

---

# Las opiniones de la IA, anotadas y medidas (2026-12-06)

Cambio emparejado con Swing (misma rama). Cuando Qwen da su opinión de
dirección en el Analizador y la app la enseña, se anota en
`users/{uid}/opinionesIA` con la vara neutra (1,5 ATR, 1:1) y la tarjeta
«Opiniones de la IA (Qwen)» del Historial enseña el resumen que publica el
robot de Swing en `publico/opinionesIA`. Archivos gemelos: `opinionesIA.js`,
`useOpinionesIA.js`, `OpinionesIA.jsx`, `prueba-opiniones-ia.mjs`. El robot
vive solo en Swing. Detalle en el `CLAUDE.md` de Swing.

---

# El «Asistente Nestor» y la búsqueda en internet (2026-12-07)

Cambio emparejado con Swing (misma rama). En pantalla, «Qwen» pasa a llamarse
«Asistente Nestor» en los 13 idiomas, con una explicación de qué es (una IA
integrada en las apps que funciona con un modelo de un proveedor externo). En
el Analizador, cada botón del asistente tiene la casilla «Buscar también en
internet»; sus opiniones se anotan con `internet: true` y se cuentan aparte en
la tarjeta del Historial. El puente vive en Swing (`puente-qwen/worker.js`, v4)
y hay que volver a pegarlo en Cloudflare. El detalle está en el `CLAUDE.md` de
Swing.

---

# Lo que contó Qwen de sus competencias, y los tres experimentos que salieron (2026-12-07)

Néstor le preguntó a Qwen por sus competencias de trading y trajo dos respuestas.
Se comprobaron contra las fuentes (la página de Alpha Arena, el informe de la
Universidad de Hong Kong y una auditoría independiente) antes de opinar.

| | Alpha Arena (oct. 2025) | Univ. de Hong Kong (abr. 2026) |
|---|---|---|
| mercado | criptomonedas | **Forex**, oro e índice |
| duración | **17 días** | **6 semanas** |
| dinero | real (10.000 USD) | **simulado** (模拟交易) con precios reales |
| Qwen | +22 % (1.º) | +9,9 % (1.º), **Qwen 3.5 Plus**, caída máxima ~30 % |

⚠️ **Qwen dijo cosas falsas con total seguridad**: «no fueron simulados» (lo de
Hong Kong sí), «limité las pérdidas de manera estricta» (allí cayó ~30 %; el que
mejor manejó el riesgo fue Kimi), «duplicando la cuenta» (fue +22 %), y no
mencionó que la temporada siguiente (acciones) la ganó Grok. Las dos respuestas
se contradicen en las reglas de riesgo; esas reglas no aparecen en las fuentes.
**Nada de lo que Qwen proponga entra sin medirse.**

⚠️ **Una auditoría independiente de Alpha Arena: ningún modelo se distingue de la
suerte** (el ganador, t = 0,54). En 17 días haría falta un Sharpe imposible. Es
el mismo argumento que el ± y las 150 operaciones de estas apps.

⚠️ **Para la web: no decir «usamos la IA que ganó las competencias».** No se
puede demostrar que ganó por saber, y además no se nombra a Qwen.

Néstor pidió los tres experimentos: **«las quiero todas para que las probemos»**.

## 1. El MACD — listón escrito ANTES (solo Swing)

`src/lib/macd.js` · `scripts/lib/preregistro-macd.mjs` · `scripts/medir-macd.mjs`
· `scripts/prueba-macd.mjs` · `.github/workflows/macd.yml` (a mano, 14 créditos).

Se juzga el cruce de la línea MACD con su señal, **12·26·9**, a favor. Se miden
como información el cruce del cero y **otros dos juegos de parámetros (8·17·9 y
19·39·9)**, que Néstor quería ver, y el CONTROL (el mismo disparo al revés). Que
un juego de parámetros salga mejor **no lo asciende**: elegir el mejor de varios
sobre los mismos días es el sobreajuste de siempre. Prior en contra: es seguir la
tendencia con otro nombre, y en Swing todo lo de tendencia ha perdido.

⚠️ Los cierres completos NO viajan en `p` (solo `serie20`), así que el guion los
arma con la misma fórmula de `computarBarrido` y los recorta al largo de
`p.highs` (solo el pasado). **Antes de medir comprueba que sus últimos 20
coinciden con los del barrido**, y si no, no mide.

📌 Una recta no sirve de mercado de prueba para el MACD: el histograma se queda
pegado al cero con ruido de ±1e-16 y no hay un cruce de verdad. Se usa una onda.

## 2. El stop móvil (trailing stop) — listón escrito ANTES (solo Swing)

`scripts/lib/trailing.mjs` · `scripts/lib/preregistro-trailing.mjs` ·
`scripts/medir-trailing.mjs` · `scripts/prueba-trailing.mjs` ·
`.github/workflows/trailing.yml` (a mano, 14 créditos).

Mismas señales de la app con la vara neutra; se juzga el **stop a 1 riesgo del
mejor precio, desde el primer día, sin objetivo**, contra el objetivo fijo 1:1
**que sale del mismo código** con el stop móvil apagado. Tres vecinas (1,5 y 2
riesgos; 1 riesgo activado tras +1) entran en un criterio: hacen falta 2 de 3.
Peor caso dentro de la vela (el stop solo se mueve al terminarla), y la salida se
cuenta en el precio del stop (no hay apertura para descontar huecos: va a favor).

⚠️ **El swap juega EN CONTRA aquí** (alarga las operaciones), al revés que en el
breakeven. Y **mejorar a la app no es ganar**: la app parte de −0,04.

📌 La primera comprobación de «el stop no retrocede» NO mordía: con distancia 1 el
mejor precio nunca baja, así que el stop no puede retroceder. Se vio rompiendo el
código a propósito; ahora usa distancia 2, donde «2 riesgos detrás» cae por
debajo del stop inicial.

## 3. El agente de IA que decide solo — «la Alpha Arena honesta» (las dos apps)

```
src/lib/agenteIA.js                 qué se le da, qué vale y cómo se cuenta   GEMELO
src/lib/useAgenteIA.js · src/components/AgenteIA.jsx   la tarjeta            GEMELO
scripts/prueba-agente-ia.mjs                                                 GEMELO
scripts/agente-ia.mjs · scripts/lib/agente-ia-instrucciones.mjs    solo Swing
scripts/lib/practica-robot.mjs      `resolverLista` + `resolverColeccionPlana`
.github/workflows/agente-ia.yml     13:10 UTC lun-vie (+2 respaldos)
```

Cada día el Asistente Nestor recibe la tabla de cada app (sacada del barrido
publicado, sin internet) y decide SOLO hasta 3 pares y su lado, o ninguno.
`agenteIA/{id}` guarda cada operación y `agenteIA_dias/{app_dia}` el día; el robot
de la práctica las resuelve con el mismo bucle (`resolverLista`, extraído para no
tener dos copias) y publica `publico/agenteIA`. Tarjeta en el Historial de las dos.

⚠️ Las decisiones que no se ablandan:
- **La IA elige par y lado, NO los niveles**: vara neutra 1,5 ATR (1:1).
- **«Ninguna» se anota** como día sin operar; si no, no se vería cuántas veces se
  quedó fuera.
- **Una respuesta mal hecha NO se arregla**: si una operación está mal, el día
  entero queda no válido (quedarse con las buenas sería decidir por la IA).
- **Una decisión por app y día**: mira `agenteIA_dias` ANTES de preguntar.
- **No decide con un barrido viejo** (26 h Swing, 2 h Intradía).
- **Sus instrucciones NO viven en el puente**: el puente prohíbe decir compra o
  venta; el agente existe para decirlo y medirlo. `VERSION_AGENTE` aparte.
- **Ningún teléfono puede leer ni tocar** `agenteIA` ni `agenteIA_dias` (no hay
  regla); `publico/agenteIA` solo se lee.
- El reloj de fuera NO lo pulsa (está en su lista con el motivo).

Cuesta ~0,4 centavos por pregunta, ~1 centavo al día. Usa `OPENROUTER_KEY` (la
llave de la sonda, tope 2 USD/mes) y `FIREBASE_SERVICE_ACCOUNT`.

⚠️ **Hay que publicar las reglas de Firestore** o la tarjeta no puede leer el
resumen. Y un workflow nuevo **no se puede lanzar desde una rama**: el MACD, el
stop móvil y el agente se pulsan después de fusionar.

---

# Los «niveles razonables», también en Intradía (2026-12-07)

Néstor eligió la «opción 2»: medirlo aquí con su propio listón y anotarlo en la
sombra. En el registro real de esta app el problema es más pequeño que en
Swing: **42 de 171 señales del modo tendencia (25 %) por debajo de 1:1, y 0 de
127 del modo rango**. Por eso la regla solo toca el modo tendencia.

```
src/lib/marketCalc.js                          nivelesRazonablesDe · obstaculosDe · setupsRazonables
scripts/lib/geometrias.mjs                     `razonable` (importa la MISMA función)
scripts/lib/preregistro-niveles-razonables.mjs el listón, fecha 2026-12-07     PRIMO
scripts/medir-niveles.mjs + niveles.yml        la medición de partida (28 créditos)   PRIMO
scripts/prueba-niveles-razonables.mjs          39 comprobaciones
```

- **Mismas entradas que el modo tendencia** (3 por lado), Stop-loss al mismo
  1,5 ATR (`RIESGO_ATR_RAZONABLE = ATR_STOP`), Take-profit en el obstáculo más
  cercano por delante —máximo/mínimo de 20 velas, R1/R2 o S1/S2, los mismos de
  `objetivo`— acotado a 1:1–1:3. **Sin obstáculo por delante, 1:1**.
- ⚠️ **No es la función de Swing**: allí los niveles son los extremos de 10 y
  20 días. Firma distinta (`{ precio, atr, niveles }`).
- ⚠️ **Puede salir MÁS corta que la de la app**: cuando no hay obstáculo a más
  de 1 ATR la app inventa 2,5 ATR (1:1,67) y ésta pone 1:1; y un obstáculo a
  menos de 1 ATR la app lo salta y ésta lo toma (y lo lleva a 1:1). Visto con
  datos reales el 2026-12-07: tres señales de la app a 1:1,67, 1:1,67 y 1:2,11
  salieron las tres a 1:1.
- `tipo: 'razonable'`, `vara: 'razonable'`, sombra (`TIPOS_EN_SOMBRA`). Se ve en
  el tablero (sección propia, sin «Ver detalle»: el detalle se busca por par y
  lado y abriría la de la app), en el Historial (su bloque con `AvisoSombra`),
  en «Lo que señalaron las reglas en pruebas», en el reporte y en los avisos de
  experimentos (`razonable`).
- `historialCalc.resumir` parte la sombra en `retroceso` y `razonable`; `sombra`
  sigue siendo la suma. El bloque del retroceso lee ahora `resumen.retroceso`.
- `crudo.pivots` viaja para que el banco mida con los mismos obstáculos.
- La tarjeta de setup del tablero salió a `SetupCard` para no copiar el JSX.

⚠️ **El veredicto sale del registro hacia adelante** (150 operaciones reales,
gana con costes y en las dos mitades, aguanta 0,5 de swap, mide mejor que el
modo tendencia, ≥15 señales al mes, todas entre 1:1 y 1:3). Prior escrito
antes: lo más probable es que no gane — el modo tendencia mide −0,13 y aquí el
spread pesa mucho.

## La medición de partida (run 47897999417, 2026-12-07, 28 créditos)

19.916 velas de una hora (2024-01-24 a 2026-12-07), 34,4 meses, mitades
partidas en 2025-09-10, spread por par. **Solo el modo tendencia.**

| geometría | ops | acierto | hace falta | sin costes | con costes | 1ª mit | 2ª mit | +swap 0,5 | R/B < 1:1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A. La de la app | 5.124 | 38 % | 43 % | −0,092 | **−0,152** | −0,154 | −0,148 | −0,165 | **952 de 5.125** |
| **R. Niveles razonables** | 5.124 | 47 % | 52 % | −0,041 | **−0,102** | −0,105 | −0,093 | −0,111 | **0** |
| N. Vara neutra 1:1 | 5.124 | 48 % | 53 % | −0,041 | −0,102 | −0,103 | −0,098 | −0,111 | 0 |

- **Cumple la protección**: ninguna de 5.125 señales arriesga más de lo que
  busca. La geometría de la app lo hacía en 952 (19 %).
- **Habla igual que el modo tendencia**: 148,8 señales al mes.
- **Pierde MENOS que la app: −0,102 contra −0,152**, o sea 0,05 por unidad de
  riesgo. En Swing la diferencia fue de 0,006; aquí la geometría de la app
  hacía más daño.
- **No gana**, en ninguna mitad ni pagando swap. Veredicto de referencia del
  listón: NO PASA (falla «gana», «las dos mitades», «aguanta el swap» y el
  reparto, que no aplica porque el total pierde).
- ⚠️ **En la práctica es la vara neutra**: 4.662 de 5.125 salen justo a 1:1,
  458 entre 1:1 y 1:3 y 5 a 1:3. Mide igual que la vara 1:1 (−0,102).

⚠️ **Lo que esto NO autoriza:** cambiar la geometría del modo tendencia. Mide
mejor que la de la app, pero los dos pierden; sería una propuesta con su propio
PR y la decide Néstor. El veredicto del experimento sale del registro hacia
adelante.

---

# Todo lo que está en pruebas, en Historial → «Experimentos» (2026-12-11). En las dos apps

Mismo cambio que en Swing (ver su `CLAUDE.md`). Aquí «Experimentos» junta el
retroceso, los niveles razonables (sus bloques y lo que señalan hoy), las
señales que dieron, Opiniones de la IA, el agente de IA y los interruptores de
avisos de experimentos. Historial se queda con la app (tendencia y rango) y el
tablero completo lleva una tarjeta con «Ver Experimentos». No cambia ninguna
señal. `SelectorHistorial`, `EnlaceExperimentos` e `historialEstilos` son
GEMELOS; `ExperimentosTab`, `HistorialPiezas` y `SetupCard` son PRIMOS.

---

# La comunidad (2026-12-12)

El muro (lo aprueba Néstor antes de que se vea) y «Tu opinión sobre la app»
(el correo es privado; a la web va solo con permiso). Los archivos son
GEMELOS de Swing (`comunidad.js`, `useComunidad.js`, `Comunidad.jsx`,
`EnlaceComunidad.jsx`, `OpinionesPublicas.jsx`, `prueba-comunidad.mjs`) y la
misma colección sirve a las dos apps. El detalle está en el `CLAUDE.md` de
Swing. El Historial ya dice «Medición de la app» en vez de «Señales de la app».

---

# Videos de Experimentos, Comunidad y Soporte (2026-12-15)

`h-experimentos`, `h-comunidad` y `h-soporte`, con voz, grabados en esta app.
El detalle (los dobles de la comunidad y el soporte, sin publicaciones de otros
miembros, y la respuesta de soporte de EJEMPLO) está en el `CLAUDE.md` de Swing.
Los audios se generaron allí y se copiaron a `google-es-US-Studio-B/`.

---

# El aviso que se acepta al entrar (2026-12-16)

Igual que en Swing (el detalle está en el `CLAUDE.md` de allí): una pantalla que
no se puede saltar, con casilla, que se guarda en `users/{uid}.aviso` con la hora
del servidor. GEMELOS: `aceptacion.js`, `useAceptarAviso.js`, `AceptarAviso.jsx`,
`prueba-aceptacion.mjs`. Las dos apps comparten la ficha, así que aceptarlo en
una vale para la otra.

---

# Ejercicios del curso con los datos de hoy (2026-12-16)

Cambio emparejado con Swing (misma rama). `src/lib/ejercicios.js`,
`src/components/EjercicioCurso.jsx` y `scripts/prueba-ejercicios.mjs` son
GEMELOS. Cuatro lecciones (m5-2, m2-3, m6-3, m11-1) llevan un ejercicio con
los números de hoy del par que elija la persona. Aquí el Stop-loss del
ejercicio es `ATR_STOP` (1,5 ATR de velas de una hora). El detalle está en el
`CLAUDE.md` de Swing.

---

# El número de radicado en el soporte (2026-12-24)

Cambio emparejado con Swing (gemelos: `soporte.js`, `useSoporte.js`,
`Soporte.jsx`, `prueba-soporte.mjs`, `dobles.js` y `firestore.rules`). Cada
solicitud de soporte recibe un número `PQR-<año>-<6 cifras>` con la fecha y la
hora del servidor (Ley 2439 de 2024), de un contador único `contadores/pqr`
subido en la misma transacción que el mensaje. Se cierra con «Marcar como
atendida»; si la persona vuelve a escribir, abre otra con otro número. El
detalle está en el `CLAUDE.md` de Swing. ⚠️ Hay que publicar las reglas de
Firestore (desde Swing) después de fusionar.


---

# La autorización de enviar los datos a otros países (2026-12-25). En las dos apps

El punto 5 de la cuarta parte de `notas/terminos-y-privacidad-propuesta.md`. El
aviso que se acepta al entrar lleva un punto nuevo, `datos`: la persona autoriza
que sus datos se guarden y se procesen en Estados Unidos y en otros países, con
los proveedores que hacen funcionar la app (la base de datos, el alojamiento y el
proveedor de inteligencia artificial del Asistente), solo para prestar el
servicio, y que al Asistente no se le envían su nombre ni su correo.

- **La casilla misma dice «autorizo»**: una autorización expresa no se da por
  leída (art. 26, lit. a, Ley 1581 de 2012; el proveedor del modelo puede estar
  fuera de la lista de la SIC).
- **`VERSION_AVISO` pasó a `2026-12-25`**: todos los miembros lo vuelven a
  aceptar una vez al abrir la app. No hace falta publicar reglas: las de
  `aviso` no cambiaron.
- **No nombra la empresa del modelo de IA** (decisión de Néstor);
  `prueba-aceptacion.mjs` falla si aparece.
- El banco de grabación acepta `?aviso=pendiente` para ver la pantalla.

---

# Revisión de seguridad, segunda vuelta (2026-12-25)

El informe está en `notas/revision-seguridad-2026-12-25.md` del repositorio de
Swing. Aquí cambiaron los gemelos (`opinionesIA.js`, que no cuenta las opiniones
de lados desiguales; `Noticias.jsx`, que solo abre enlaces http(s);
`firestore.rules`; y sus pruebas), y seis workflows quedaron en «solo leer».

## La opción B, parte 1: el espejo en Storage (2026-12-25)

El mismo espejo que Swing: `espejar-datos.mjs` y `lib/espejo-datos.mjs`
(GEMELOS) copian la rama `datos` a `datos/intradia/` de Storage cada vez que
termina un programa que escribe en ella (`espejo-datos.yml`, `workflow_run`).
El detalle está en el `CLAUDE.md` de Swing.

## La opción B, parte 2: las apps leen de Storage (2026-12-25). En las dos apps

```
src/lib/datosApp.js    pedirDato(app, ruta, { limiteMs }) con getBytes   GEMELO (nuevo)
src/lib/datosRuta.js   rutaDato y respuestaDeError, puras                 GEMELO (nuevo)
```

Son **213 gemelos**. Los diez lectores de Swing (y los ocho de Intradía) piden
con `pedirDato` en vez de `fetch` a `raw.githubusercontent.com`. El espejo de
la parte 1 subía los datos con un PATCH aparte que daba 403: ahora los
metadatos van en la misma subida (multipart), y una copia sin «no-store» se
vuelve a subir.

- **`getBytes`, nunca una dirección de descarga**: así cada descarga lleva la
  sesión y la regla se mira cada vez.
- **Devuelve un `Response`** (404, 403…), un fallo de red como `TypeError` y el
  tiempo agotado como `TimeoutError`: los lectores solo cambiaron la línea que
  pide el archivo, y la copia guardada y los avisos de fallo siguen igual.
- **Espera a que haya sesión** y el reloj del límite empieza después: varios
  lectores arrancan antes de iniciar sesión.
- **Firebase se carga dentro de la función**: las pruebas importan los lectores
  en Node, donde `firebase.js` no se puede arrancar.
- El banco de grabación dobla `datosApp` (no tiene sesión) y sigue sirviendo los
  archivos de `--bajar`.
- `prueba-espejo-datos.mjs` falla si un lector vuelve a la rama pública, si se
  usa `getDownloadURL` o si la app y el espejo nombran sitios distintos.
- Comprobado: sin aprobar, Firebase contesta 403 con la librería de verdad
  (cuenta temporal, borrada). ⚠️ Con un miembro aprobado no se pudo comprobar
  desde aquí: es la misma regla que los videos del curso, que sí se comprobó el
  2026-12-18. **Después de fusionar, Néstor abre las dos apps y mira.**
- 📌 Mi prueba de «que muerda» no mordía al principio: para quitar comentarios
  borraba todo lo que va detrás de `//`, y eso incluye `https://`.
- ⚠️ La rama `datos` sigue pública hasta la parte 3, y los programas de GitHub
  la siguen leyendo.

## La opción B, parte 3: los datos, en un repositorio privado (2026-12-25). En las dos apps

Los datos (barrido, historial, historia, calendario, tasas, COT, oro, noticias,
estacionalidad, precio del puente, reporte) dejan la rama `datos` PÚBLICA y
pasan a **`Nestor-forex/nestor-forex-datos`** (privado): ramas `swing` e
`intradia`, y las copias semanales en `respaldos-swing` y `respaldos-intradia`.

- **Escriben** con la llave `DATOS_TOKEN` (secreto en los DOS repositorios,
  Contents de lectura y escritura SOLO sobre el privado). Su token de Actions
  pasa a solo lectura.
- **Leen** desde GitHub con `app/scripts/lib/datos-privados.mjs` (solo Swing):
  API de contenidos con `Accept: application/vnd.github.raw`. ⚠️ Sin la llave
  falla diciendo «falta DATOS_TOKEN»; nunca cae a la rama pública, que ya no se
  actualiza y daría datos viejos con cara de buenos.
- **El puente de MT5** (`bridge_mt5.py`) escribe en la rama `swing` del
  privado; la llave de su `token.txt` tiene que incluir ese repositorio.
- `prueba-espejo-datos.mjs` (gemelo), bloque «Parte 3»: falla si un workflow
  vuelve a traer o escribir `datos`/`respaldos` públicos, si una app escribe en
  la rama de la otra, o si un guion vuelve a leer la rama pública.
- ⚠️ **El orden de la mudanza** (el historial es irrecuperable): copiar las
  ramas públicas al privado CON su historia antes de fusionar; fusionar; volver
  a copiar lo escrito entre medias. Borrar las ramas públicas solo con permiso
  de Néstor. Detalle en `notas/revision-seguridad-2026-12-25.md` §5.

---

# Las cuentas abandonadas (2026-12-29). Mitad de Intradía

Cambio emparejado con Swing (misma rama). Aquí van las piezas GEMELAS:
`src/lib/abandono.js`, `src/lib/useUltimaVisita.js`,
`src/components/CuentasPorBorrar.jsx`, `scripts/prueba-abandono.mjs`, más
`firestore.rules` (`ultimaVisita`), `MiembrosTab.jsx` y `useMembers.js`.

**El robot que borra vive SOLO en Swing** (`borrar-abandonadas.mjs`), como el
de vencimientos: las dos apps comparten la colección `users`. Está APAGADO
(`BORRADO_ENCENDIDO = false`). El detalle está en el `CLAUDE.md` de Swing.

---

# El R:R promedio en «Tus números por grupos» (2026-12-30)

Mitad de Intradía del cambio emparejado (detalle en el `CLAUDE.md` de Swing).
`rrPromedio` (`diagnostico.js`, gemelo) es el R:R REALIZADO: ganancia media de
las ganadas ÷ pérdida media de las perdidas, porque el Diario no guarda el
Stop-loss. Al lado, el acierto para no perder y el real con su ±.
