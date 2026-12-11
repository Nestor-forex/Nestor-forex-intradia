import { useIdioma } from '../lib/i18n'
import AvisoSombra from './AvisoSombra'
import OpinionesIA from './OpinionesIA'
import AgenteIA from './AgenteIA'
import SenalesSombra from './SenalesSombra'
import SelectorHistorial from './SelectorHistorial'
import SetupCard from './SetupCard'
import { Aviso, Etiqueta, Resumen } from './HistorialPiezas'
import { BLOQUE_EXPERIMENTO, TEXTO } from '../lib/historialEstilos'
import { useHistorial } from '../lib/useHistorial'
// El listón se LEE de donde vive, nunca se escribe en el texto.
import { OPS_PARA_CREER } from '../lib/sombra'

// «EXPERIMENTOS»: TODO LO QUE ESTÁ EN PRUEBAS, EN UN SOLO SITIO (2026-12-07).
//
// Néstor: «para mí es un poco confuso ver todos los experimentos incluyendo
// los nuevos… que opinas si todo lo que es experimentos se encuentren en un
// solo lugar». Antes estaban repartidos en tres pantallas: los niveles
// razonables de hoy en el tablero completo (al lado de las señales de la app),
// los resultados en el Historial y los avisos en el Barrido. Ahora:
//
//   1. el aviso de que NADA de esto es una señal, ANTES de cualquier número;
//   2. los resultados de cada regla, con cuántas operaciones lleva de las 150;
//   3. lo que señalan HOY, con sus niveles;
//   4. lo último que anotó cada regla y la IA (opiniones y agente);
//   5. al final, qué experimentos le suenan a cada persona.
//
// ⚠️ NO CAMBIA NADA DE CÓMO FUNCIONAN: ni una señal, ni una medición, ni un
// aviso. Solo dónde se ven. El retroceso no tiene sección «hoy» porque sus
// señales del día no llegan a la pantalla (`NO_SE_PASAN` en
// `prueba-cableado.mjs`): las que anotó el vigía salen en «Lo que señalaron
// las reglas en pruebas».
export default function ExperimentosTab({ onTab, cargandoMercado = false, setupsRazonables = [], avisos = null }) {
  const { t } = useIdioma()
  const { cargando, error, senales, resumen } = useHistorial()

  return (
    <>
      <SelectorHistorial tab="experimentos" onTab={onTab} />
      <div>
        <h2 className="section-title" style={{ marginBottom: 4 }}>
          {t('experimentos.titulo')}
        </h2>
        <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.intro')}</p>
      </div>

      {/* ⚠️ EL AVISO VA ANTES DE CUALQUIER NÚMERO. Aquí lo caro no es leer
          mal un dato: es creer que una regla en pruebas es lo que la app
          propone. Mismo criterio que las tasas y la actividad. */}
      <div className="card" style={{ borderColor: 'var(--amber)' }}>
        <p style={{ ...TEXTO, margin: 0, color: 'var(--amber)' }}>{t('experimentos.aviso', { liston: OPS_PARA_CREER })}</p>
      </div>

      {cargando ? (
        <Aviso>{t('historial.cargando')}</Aviso>
      ) : error ? (
        <Aviso ambar>{t('historial.error')}</Aviso>
      ) : (
        <>
          <h3 style={SUBTITULO}>{t('experimentos.resultadosTitulo')}</h3>
          {/* ⚠️ LO QUE CORRE EN LA SOMBRA, QUE HASTA HOY NO SE VEÍA.
              Néstor: «noté que en Intradía no tengo los experimentos». Tenía
              razón a medias, y la mitad que faltaba es la que importa:

              · La REVERSIÓN y COMPRAR LA CAÍDA no están aquí a propósito —
                están medidas en ESTA app y pierden (la caída, −0,08 plano en
                los tres tamaños). No es un olvido: portarlas sería traer una
                regla que ya se sabe que no funciona con velas de una hora.
              · Pero Intradía SÍ tiene su propio experimento, el RETROCESO, y
                `resumir()` devuelve su cubo desde siempre — **sin que nadie lo
                pintara**. Un experimento acumulando operaciones reales durante
                semanas sin que se pudiera ver ni una. Es exactamente el mismo
                descuido que se arregló en Swing el 2026-09-07 con `filasTodas`.

              ⚠️ Sus números NUNCA se suman a los de arriba. Son reglas
              distintas y un promedio no describiría a ninguna.

              ⚠️ Y solo sale cuando hay algo resuelto que enseñar: un bloque
              permanente en cero se volvería decorado y dejaría de leerse. */}
          {resumen.retroceso.total > 0 && (
            <div style={BLOQUE_EXPERIMENTO}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.sombraTitulo')}</span>
                <Etiqueta>{t('historial.esSombra')}</Etiqueta>
              </div>
              {/* `aproximadas: 0` a propósito: el aviso de los cruces lo pone
                  el bloque de arriba una vez, y repetirlo aquí sería la misma
                  advertencia dos veces en la misma pantalla. */}
              <Resumen resumen={{ todas: resumen.retroceso, exactas: resumen.retroceso, aproximadas: 0 }} t={t} />
              <AvisoSombra ops={resumen.retroceso.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.sombraIntro')}</p>
            </div>
          )}

          {/* La SEGUNDA regla en la sombra, desde el 2026-12-07: los niveles
              razonables. Las mismas entradas que el modo tendencia, con el R/B
              siempre entre 1:1 y 1:3. Se compara con «Modo tendencia» de
              arriba: mismas entradas, otros niveles. Va en su propio bloque y
              no se suma a nada. */}
          {resumen.razonable.total > 0 && (
            <div style={BLOQUE_EXPERIMENTO}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.razonableTitulo')}</span>
                <Etiqueta>{t('historial.esRazonable')}</Etiqueta>
              </div>
              <Resumen resumen={{ todas: resumen.razonable, exactas: resumen.razonable, aproximadas: 0 }} t={t} />
              <AvisoSombra ops={resumen.razonable.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.razonableIntro')}</p>
            </div>
          )}

        </>
      )}

      {/* ⚠️ LO QUE SEÑALAN HOY. Los niveles razonables vivían en el tablero
          completo, al lado de las señales del modo tendencia (desde el
          2026-12-07 ya no). Sin «Ver detalle»: el detalle se busca por par y
          lado y abriría la señal de la app. */}
      <div style={{ ...BLOQUE_EXPERIMENTO }}>
        <h3 style={SUBTITULO}>{t('experimentos.hoyTitulo')}</h3>
        <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.hoyIntro')}</p>
        {cargandoMercado && <p style={{ ...TEXTO, margin: 0 }}>…</p>}
        {!cargandoMercado && !setupsRazonables.length && <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.hoyVacio')}</p>}
      </div>
      {!cargandoMercado && setupsRazonables.length > 0 && (
        <section>
          <h2 className="section-title">{t('razonable.titulo')}</h2>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{t('razonable.explica')}</p>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--amber)', lineHeight: 1.6 }}>{t('razonable.ojo')}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {setupsRazonables.map((s) => (
              <SetupCard key={s.name + s.lado + s.tipo} s={s} t={t} marca={t('historial.esRazonable')} />
            ))}
          </div>
        </section>
      )}

      {!cargando && !error && (
        <>
          {/* Lo que señaló la regla en pruebas en su última vela. Va AQUÍ
              —entre su porcentaje y la lista histórica— y no en el Barrido a
              propósito: el Barrido es donde está lo que la app PROPONE, y esto
              no se propone. Ver `SenalesSombra.jsx`. */}
          <SenalesSombra senales={senales} />

          {/* Las opiniones de la IA, medidas y a la vista (2026-12-06). Van
              junto a las reglas en pruebas porque son lo mismo: algo que se
              anota y se resuelve con precios reales, y que todavía no es una
              señal. Ver `OpinionesIA.jsx`. */}
          <OpinionesIA />

          {/* El agente de IA que decide solo (2026-12-07): cada día elige él
              solo en qué pares entraría, o en ninguno, y se mide igual que las
              opiniones. Ver `AgenteIA.jsx`. */}
          <AgenteIA />

        </>
      )}

      {/* Al final: qué experimentos le suenan a cada uno. Vivía en el Barrido
          (hasta el 2026-12-07); en el Barrido queda un enlace hasta aquí. */}
      {avisos}
    </>
  )
}

const SUBTITULO = { margin: '6px 0 0', fontSize: 14, fontWeight: 700 }
