import SelectorHistorial from './SelectorHistorial'
import { Aviso, Desglose, Fila, Resumen } from './HistorialPiezas'
import { TEXTO } from '../lib/historialEstilos'
import TarjetaPlegable from './TarjetaPlegable'
import { useIdioma } from '../lib/i18n'
import { fmtFecha } from '../lib/format'
import { MEDICION } from '../lib/medicion'
import { useHistorial } from '../lib/useHistorial'

// La pantalla que responde la única pregunta que importa: ¿esto acierta?
//
// Los datos salen de la rama `datos` del repositorio, donde el vigía va
// anotando cada señal y, cuando el precio llega al objetivo o al stop, cómo
// terminó. Ver `lib/useHistorial.js`.


// ⚠️ DESDE EL 2026-12-07 ESTA VISTA ENSEÑA SOLO LO DE LA APP. Néstor: «para mí
// es un poco confuso ver todos los experimentos». Las reglas en pruebas, lo que
// señalan hoy, la IA y sus avisos viven juntos en «Experimentos»
// (`ExperimentosTab.jsx`), a un toque con el selector de arriba.
export default function HistorialTab({ onTab }) {
  const { t, locale } = useIdioma()
  const { cargando, error, filas, resumen } = useHistorial()

  if (cargando) return <><SelectorHistorial tab="historial" onTab={onTab} /><Aviso>{t('historial.cargando')}</Aviso></>
  if (error) return <><SelectorHistorial tab="historial" onTab={onTab} /><Aviso ambar>{t('historial.error')}</Aviso></>

  return (
    <>
      <SelectorHistorial tab="historial" onTab={onTab} />
      <div>
        <h2 className="section-title" style={{ marginBottom: 4 }}>
          {t('historial.titulo')}
        </h2>
        <p style={{ ...TEXTO, margin: 0 }}>{t('historial.intro')}</p>
      </div>

      {!filas.length ? (
        <div className="card">
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
            {t('historial.vacio')}
          </div>
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.vacioLargo')}</p>
        </div>
      ) : (
        <>
          {/* ⚠️ EL TÍTULO NO ES UN ADORNO (2026-09-16). Sin él, este
              porcentaje se lee como «el total de todo lo que hay abajo», y no
              lo es: cuenta SOLO lo que la app propuso de verdad. Ya pasó en
              Swing — un lector externo y yo mismo leímos mal la misma captura
              justo por esto. */}
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.appTitulo')}</div>
          <Resumen resumen={resumen} t={t} />

          {/* ⚠️ EL DESGLOSE POR MODO, QUE NO ES UN ADORNO (2026-09-16).
              Néstor lo pidió, y los números reales de producción dicen por qué
              hacía falta: la app tiene DOS comportamientos opuestos escondidos
              dentro del promedio de arriba — tendencia 6 de 27 con −629 pips,
              rango 10 de 24 con +43. Ese promedio no describe a ninguno.

              ⚠️ Estos dos SÍ suman al número de arriba (son las dos mitades de
              lo mismo), al revés que el retroceso. Por eso van pegados y en
              filas compactas, y la sombra va separada con su raya: la forma
              tiene que decir cuál suma y cuál no. */}
          <Desglose
            filas={[
              ['historial.modoTendencia', resumen.tendencia],
              ['historial.modoRango', resumen.rango],
              // Solo si existe. Es el cajón de un `tipo` que nadie ha visto
              // todavía: mejor que salga raro a que desaparezca en silencio.
              ...(resumen.otros?.total ? [['historial.modoOtros', resumen.otros]] : []),
            ]}
            t={t}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filas.map((f) => (
              <Fila key={`${f.id}@${f.vistoEl}`} f={f} t={t} locale={locale} />
            ))}
          </div>

          {/* ⚠️⚠️ ESTE PIE NO ES UN ADORNO LEGAL: dice por dónde cojea el
              número que se acaba de leer, y cojea por los DOS lados.

              · OPTIMISTA en los costes. Los pips salen del objetivo y el stop
                que puso la app (`resolver.mjs`: «pips: ganada ? pipBeneficio :
                −pipRiesgo»), sin restar spread ni swap. Y aquí eso pesa MÁS
                que en Swing, con la causa medida el 2026-09-07: el stop típico
                es de ~30 pips contra los ~120 de allá, así que los mismos 2
                pips de spread son el 7 % del riesgo en vez del 1,8 %.
              · PESIMISTA en el orden. Si una misma vela toca el stop y el
                objetivo se cuenta como PERDIDA, porque la vela no guarda cuál
                de los dos pasó primero.

              Portado de Swing el 2026-09-15 con texto propio. Allí es PRIMO, no
              gemelo, justo porque estas dos razones no se escriben igual en las
              dos apps.

              ⚠️ Va DESPUÉS de los números y no antes — al revés que en las
              tasas o el COT. Allí el aviso previene de LEER MAL el dato y lo
              caro es leerlo tarde; esto es la letra pequeña de cómo está
              calculado, y delante de una tabla que todavía no se ha visto no
              orienta a nadie. */}
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.pie')}</p>

          <Mediciones t={t} locale={locale} />
        </>
      )}
    </>
  )
}

// EL BACKTEST, DENTRO DE LA APP.
//
// Hasta el 2026-09-16 esta app no tenía esta pantalla y Swing sí, así que sus
// números vivían solo en el registro de un workflow, donde no los ve nadie.
// Néstor lo preguntó de frente y la respuesta honesta era que aquí no estaban.
//
// La sigla va arriba porque quien opera conoce la palabra BACKTEST —probar una
// regla sobre el pasado— y esa palabra le dice de una vez qué es esto.
function Mediciones({ t, locale }) {
  const { app, neutra, tendencia, rango, retroceso } = MEDICION
  // Sin signo: la frase ya dice «pierde», así que pasarle el valor con el suyo
  // daría «pierde −0.14», un doble negativo que se lee como lo contrario.
  const signo = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(3)}`
  const color = (v) => (v >= 0 ? 'var(--green)' : 'var(--red)')

  return (
    <TarjetaPlegable
      sigla="BACKTEST"
      titulo={t('medicion.titulo')}
      desc={t('medicion.desc')}
      paraQue={t('medicion.paraQue')}
      // ⚠️ EL ADELANTO VA SIN SIGNO Y SOLO SI SE PIERDE. Si algún día midiera
      // POSITIVO la frase sería falsa, así que entonces no se pinta:
      // equivocarse hacia «falta un adelanto» cuesta un adelanto; hacia «se
      // afirma que pierde cuando gana» cuesta la credibilidad, que es lo único
      // que este proyecto vende. Misma asimetría que `esSombra`.
      avance={
        app.porRiesgoConSpread < 0
          ? t('medicion.avance', {
              acierto: app.acierto,
              valor: Math.abs(app.porRiesgoConSpread).toFixed(2),
            })
          : null
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ ...TEXTO, margin: 0 }}>
          {t('medicion.intro', {
            velas: MEDICION.velas,
            desde: fmtFecha(MEDICION.desde, locale),
            hasta: fmtFecha(MEDICION.hasta, locale),
          })}
        </p>

        {/* ⚠️ QUE LOS GASTOS YA ESTÁN DENTRO SE DICE ANTES DE LOS NÚMEROS.
            Néstor lo pidió con estas palabras el 2026-09-16 («que ya están
            incluidos los gastos de spread»), y tiene razón: un número sin
            decir si lleva los gastos dentro se lee mal en las dos direcciones
            —o se cree mejor de lo que es, o se descuenta el peaje dos veces—.
            Va en ámbar y arriba porque es la condición para leer la tabla, no
            una nota al pie de ella. */}
        <p style={{ ...TEXTO, margin: 0, color: 'var(--amber)' }}>{t('medicion.conSpread')}</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            [t('medicion.laApp'), app],
            [t('medicion.varaNeutra'), neutra],
            [t('medicion.tendencia'), tendencia],
            [t('medicion.rango'), rango],
            [t('medicion.retroceso'), retroceso],
          ].map(([nombre, m]) => (
            <Linea
              key={nombre}
              t={t}
              nombre={nombre}
              ops={m.operaciones}
              acierto={m.acierto}
              valor={signo(m.porRiesgoConSpread)}
              color={color(m.porRiesgoConSpread)}
            />
          ))}
        </div>

        {/* Lee el acierto de MEDICION en vez de llevarlo escrito: cambiar la
            medición mueve la frase sola. En Swing esta misma frase se quedó
            diciendo un número que ya no era el de la app. */}
        <p style={{ ...TEXTO, margin: 0 }}>{t('medicion.queSignifica', { acierto: app.acierto })}</p>
        <p style={{ ...TEXTO, margin: 0 }}>{t('medicion.porQueLoContamos')}</p>
        <p style={{ ...TEXTO, margin: 0, color: 'var(--text-muted)', fontSize: 11.5 }}>
          {t('medicion.fechado', { fecha: fmtFecha(MEDICION.fecha, locale) })}
        </p>
      </div>
    </TarjetaPlegable>
  )
}

function Linea({ t, nombre, ops, acierto, valor, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 10,
        paddingBottom: 6,
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{nombre}</div>
        {/* ⚠️ SIN `dir`: esto es una FRASE TRADUCIDA («7861 operaciones · 38%
            acertadas»), no un dato suelto, así que debe seguir al idioma. Se
            le había puesto `ltr` y en árabe reordenaba los trozos de la frase
            — el error contrario al que este repo arregla una y otra vez. No lo
            cazó ninguna comprobación (las de dirección se saltan a propósito
            lo que lleva letras árabes); salió mirando la captura. */}
        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {t('medicion.pieLinea', { ops, acierto })}
        </div>
      </div>
      <div className="mono" dir="ltr" style={{ fontSize: 15, fontWeight: 700, color, whiteSpace: 'nowrap' }}>
        {valor}
      </div>
    </div>
  )
}

