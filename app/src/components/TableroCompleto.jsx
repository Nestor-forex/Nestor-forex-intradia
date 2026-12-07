import { useMemo } from 'react'
import { limitaciones } from '../lib/fakeData'
import { sesgoColor, tendColor, rsiColor, fmtDif } from '../lib/display'
import { fmtFechaHoy, fmtFechaHora, claveSesionActiva } from '../lib/format'
import { useIdioma } from '../lib/i18n'
import { generarReporteMd, descargarMd } from '../lib/reporte'
import BarraFuerza from './BarraFuerza'
import Sparkline from './Sparkline'
import Glosario from './Glosario'
import Frescura from './Frescura'
import FuentePrecio from './FuentePrecio'

function Chip({ children, color }) {
  return (
    <span
      className="mono"
      style={{
        fontSize: 12,
        fontWeight: 600,
        padding: '3px 10px',
        borderRadius: 4,
        color: 'oklch(0.15 0.01 255)',
        background: color,
      }}
    >
      {children}
    </span>
  )
}

function RazonList({ items, emptyText }) {
  if (!items.length) {
    return <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{emptyText}</div>
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((it) => (
        <div key={it.name} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="mono" dir="ltr" style={{ fontWeight: 600 }}>
            {it.name}
          </span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{it.razon}</span>
        </div>
      ))}
    </div>
  )
}

// La tarjeta de una señal. Sale de dentro del tablero (2026-12-07) para poder
// usarla también en la sección de los niveles razonables sin copiar el JSX.
// `marca` = la etiqueta ámbar de un experimento; sin ella, una señal de la app.
function SetupCard({ s, t, onVerSetup, marca = null }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span className="mono" style={{ fontWeight: 600, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span dir="ltr">{s.name}</span>
          {marca && (
          <span style={{ fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--amber)', border: '1px solid var(--amber)', borderRadius: 5, padding: '1px 6px' }}>
            {marca}
          </span>
        )}
        {s.tipo === 'rango' && (
            <span style={{ fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'oklch(0.72 0.11 255)', border: '1px solid oklch(0.36 0.06 255)', borderRadius: 5, padding: '1px 6px' }}>
              {t('setup.badgeRango')}
            </span>
          )}
        </span>
        <Chip color={s.lado === 'COMPRA' ? 'var(--green)' : 'var(--red)'}>{t(`lado.${s.lado}`)}</Chip>
      </div>
      <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', fontSize: 12.5 }}>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.soporte')}</span>
        <span dir="ltr">{s.sup}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.resistencia')}</span>
        <span dir="ltr">{s.res}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.entrada')}</span>
        <span dir="ltr">{s.entrada}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.stopLoss')}</span>
        <span dir="ltr">{s.sl}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.takeProfit')}</span>
        <span dir="ltr">{s.tp}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.rb')}</span>
        <span dir="ltr" style={{ color: s.rrOk ? 'var(--green)' : 'var(--amber)' }}>{s.rr}</span>
      </div>
      <div className="mono" style={{ marginTop: 10, fontSize: 11.5, color: 'var(--text-muted)' }}>
        {t('setup.pivotes', { s2: s.pivots.s2, s1: s.pivots.s1, p: s.pivots.p, r1: s.pivots.r1, r2: s.pivots.r2 })}
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{t('setup.invalida')} {s.inval}</p>
      {onVerSetup && (
        <button
          type="button"
          className="btn"
          style={{ marginTop: 12, width: '100%' }}
          onClick={() => onVerSetup(s)}
        >
          {t('setup.verDetalle')}
        </button>
      )}
    </div>
  )
}

export default function TableroCompleto({ onVolver, onVerSetup, filtro = null, loading, error, sinConfigurar, stale, guardadoEl, monedas, pares, compras, ventas, vigilancia, rangos = [], setups, setupsRazonables = [], corte, fp = null, mt5Hora = null, generadoEl, horasViejo, costePorAntiguedad, sesion: sesionDatos }) {
  const { t, locale } = useIdioma()
  const fecha = useMemo(() => fmtFechaHoy(locale), [locale])
  // La sesión sale de la hora de la última vela (la calcula el barrido); si
  // todavía no hay datos, se cae al reloj del dispositivo.
  const sesion = sesionDatos?.claves?.length
    ? sesionDatos.claves.map((c) => t(c)).join(' + ') + (sesionDatos.solape ? ` — ${t('sesion.solape')}` : '')
    : t(claveSesionActiva())

  const descargar = () => {
    const md = generarReporteMd({ fecha, sesion, corte, monedas, pares, compras, ventas, vigilancia, rangos, setups, limitaciones })
    descargarMd(md, `reporte-forex-${new Date().toISOString().slice(0, 10)}.md`)
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 5,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
          padding: '10px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <button onClick={onVolver} className="btn-ghost" style={{ padding: '0 12px', minHeight: 36, fontSize: 13, flexShrink: 0 }}>
          {t('tablero.volver')}
        </button>
        <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {t('barrido.tituloLargo')}
        </div>
      </header>

      <main className="nf-main" style={{ flex: 1, padding: '20px 18px 48px', '--nf-gap': '32px' }}>
        {/* El mismo control que en la pestaña Barrido, y con el mismo estado:
            quien filtra allí llega aquí filtrado, y lo ve dicho. Si el
            contador solo saliera en una de las dos pantallas, la otra
            enseñaría tres filas de dieciocho sin explicar por qué. */}
        {filtro}

        <section>
          <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700 }}>{fecha}</h1>
          <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div>
              {t('tablero.sesionActiva')} <span style={{ color: 'var(--text)' }}>{sesion}</span>
            </div>
            {sesionDatos?.factor != null && Math.abs(sesionDatos.factor - 1) > 0.05 && (
              <div style={{ color: 'var(--text-muted)' }}>{t('tablero.factorHora', { factor: sesionDatos.factor.toFixed(2) })}</div>
            )}
            <div>{loading ? '…' : corte}</div>
            <FuentePrecio fp={fp} actualizadoEl={mt5Hora} style={{ fontSize: 12.5 }} />
            {/* Cuándo se CALCULÓ, que no es la hora de la vela. Ver `Frescura`. */}
            <Frescura generadoEl={generadoEl} horasViejo={horasViejo} costePorAntiguedad={costePorAntiguedad} style={{ fontSize: 12.5 }} />
          </div>
        </section>

        <Glosario />

        {sinConfigurar && (
          <div style={{ padding: '14px 18px', border: '1px solid var(--amber)', borderRadius: 6, color: 'var(--amber)', fontSize: 13.5, lineHeight: 1.5 }}>
            {t('barrido.sinConfigurarLargo')}
          </div>
        )}

        {stale && (
          <div style={{ padding: '12px 14px', border: '1px solid var(--amber)', borderRadius: 6, color: 'var(--amber)', fontSize: 13, lineHeight: 1.5 }}>
            {t('barrido.sinConexion', { fecha: fmtFechaHora(guardadoEl, locale) })}
          </div>
        )}

        {error && (
          <div style={{ padding: '14px 18px', border: '1px solid oklch(0.62 0.13 25)', borderRadius: 6, color: 'oklch(0.8 0.1 25)', fontSize: 14 }}>
            {error}
          </div>
        )}
        {loading && (
          <div className="mono" style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            {t('barrido.descargandoLargo')}
          </div>
        )}

        {!loading && !error && !sinConfigurar && (
        <>
        <section>
          <h2 className="section-title">{t('tablero.fuerzaRelativa')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {monedas.map((m) => (
              <BarraFuerza key={m.cod} cod={m.cod} score={m.score} />
            ))}
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t('tablero.pieFuerza')}
          </p>
        </section>

        <section>
          <h2 className="section-title">{t('tablero.pares')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pares.map((p) => (
              <div key={p.name} className="card" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className="mono" dir="ltr" style={{ fontWeight: 600, fontSize: 14 }}>
                    {p.name}
                  </span>
                  <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: sesgoColor(p.sesgo) }}>
                    {t(`sesgo.${p.sesgo}`)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <Sparkline values={p.serie20} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className="mono" dir="ltr" style={{ fontSize: 16, fontWeight: 700 }}>
                      {p.precio.toFixed(p.dec)}
                    </span>
                    <span className="mono" dir="ltr" style={{ fontSize: 12, fontWeight: 600, color: p.cambio20 >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {p.cambio20 >= 0 ? '+' : ''}
                      {p.cambio20.toFixed(2)}% · {t('tablero.sufijoVelas')}
                    </span>
                  </div>
                </div>
                <div className="mono" style={{ marginTop: 10, fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <span>
                    {t('tablero.dif')} <bdi dir="ltr">{fmtDif(p.dif)}</bdi>
                  </span>
                  <span style={{ color: tendColor(p.tend) }}>{t(`tend.${p.tend}`)}</span>
                  <span dir="ltr" style={{ color: rsiColor(p.rsi) }}>RSI {p.rsi}</span>
                  <span dir="ltr">{t('tablero.atrPorHora', { v: p.atr.toFixed(2) })}</span>
                </div>
                <div className="mono" style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                  {t('tablero.pivoteLinea', { p: p.pivots.p.toFixed(p.dec), s1: p.pivots.s1.toFixed(p.dec), r1: p.pivots.r1.toFixed(p.dec) })}
                </div>
              </div>
            ))}
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            {t('tablero.pieParesGrafico')}
          </p>
        </section>

        <section className="card" style={{ borderColor: 'oklch(0.32 0.05 155)' }}>
          <h2 className="section-title" style={{ color: 'var(--green)', marginBottom: 12 }}>
            {t('tablero.mejoresComprar')}
          </h2>
          <RazonList items={compras} emptyText={t('tablero.sinCompras')} />
        </section>

        <section className="card" style={{ borderColor: 'oklch(0.35 0.06 25)' }}>
          <h2 className="section-title" style={{ color: 'var(--red)', marginBottom: 12 }}>
            {t('tablero.mejoresVender')}
          </h2>
          <RazonList items={ventas} emptyText={t('tablero.sinVentas')} />
        </section>

        {vigilancia.length > 0 && (
          <section className="card" style={{ borderColor: 'oklch(0.4 0.06 85)' }}>
            <h2 className="section-title" style={{ color: 'var(--amber)', marginBottom: 12 }}>
              {t('tablero.enVigilancia')}
            </h2>
            <RazonList items={vigilancia} emptyText="" />
          </section>
        )}

        {rangos.length > 0 && (
          <section className="card" style={{ borderColor: 'oklch(0.36 0.06 255)' }}>
            <h2 className="section-title" style={{ color: 'oklch(0.72 0.11 255)', marginBottom: 6 }}>
              {t('tablero.rangoTitulo')}
            </h2>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {t('tablero.rangoPie')}
            </p>
            <RazonList
              items={rangos.map((r) => ({ name: `${r.name} · ${t(`lado.${r.lado}`)}`, razon: r.razon }))}
              emptyText=""
            />
          </section>
        )}

        <section>
          <h2 className="section-title">{t('tablero.setups')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {setups.map((s) => (
              <SetupCard key={s.name + s.lado + s.tipo} s={s} t={t} onVerSetup={onVerSetup} />
            ))}
          </div>
        </section>

        {/* ⚠️ LOS NIVELES RAZONABLES, LA SEGUNDA REGLA EN PRUEBAS (2026-12-07).
            Las MISMAS entradas que el modo tendencia de arriba, con el R/B
            siempre entre 1:1 y 1:3, así que pueden repetir par y lado: la
            diferencia son los niveles, y el texto lo dice. Sin «Ver detalle»:
            el detalle se busca por par y lado y abriría la señal de la app. */}
        {setupsRazonables.length > 0 && (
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
        </>
        )}

        <section style={{ borderTop: '1px solid var(--border)', paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>
              <strong style={{ color: 'var(--text)' }}>{t('tablero.riesgoTitulo')}</strong> {t('tablero.riesgoTexto')}
            </div>
            <div>
              <strong style={{ color: 'var(--text)' }}>{t('tablero.limitacionesTitulo')}</strong> {t('tablero.limitaciones')}
            </div>
            <div>{t('tablero.educativo')}</div>
          </div>
          {!loading && !error && (
            <button
              onClick={descargar}
              className="mono"
              style={{
                fontSize: 13,
                fontWeight: 600,
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid oklch(0.45 0.05 155)',
                background: 'oklch(0.24 0.03 155)',
                color: 'oklch(0.85 0.08 155)',
                cursor: 'pointer',
              }}
            >
              {t('tablero.descargarMd')}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}
