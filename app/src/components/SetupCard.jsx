// Una tarjeta de señal, con su etiqueta de regla. Vive en su propio archivo
// desde el 2026-12-07 porque la pintan DOS pantallas: el tablero completo (las
// señales de la app) y «Experimentos» (las reglas en pruebas).

export function Chip({ children, color }) {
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


// La tarjeta de una señal. Sale de dentro del tablero (2026-12-07) para poder
// usarla también en la sección de los niveles razonables sin copiar el JSX.
// `marca` = la etiqueta ámbar de un experimento; sin ella, una señal de la app.
export default function SetupCard({ s, t, onVerSetup, marca = null }) {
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
