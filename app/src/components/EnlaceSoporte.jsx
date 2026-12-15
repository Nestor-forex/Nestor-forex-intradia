import { useT } from '../lib/i18n'
import { HORAS_RESPUESTA } from '../lib/soporte'
import { useBandejaSoporte } from '../lib/useSoporte'

// El camino al soporte, en el Barrido (2026-12-15). GEMELO.
//
// Al administrador le dice además cuántas conversaciones esperan respuesta: la
// promesa es contestar pronto, y sin este número tendría que ir a mirar.
export default function EnlaceSoporte({ onIr, esAdmin }) {
  const t = useT()
  const { pendientes } = useBandejaSoporte(esAdmin)
  if (!onIr) return null
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {esAdmin ? t('soporte.enlaceAdmin') : t('soporte.enlace', { horas: HORAS_RESPUESTA })}
        </p>
        {esAdmin && pendientes > 0 && (
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber)' }}>{t('soporte.bandejaPendientes', { n: pendientes })}</span>
        )}
      </div>
      <button
        type="button"
        onClick={onIr}
        style={{
          flexShrink: 0,
          minHeight: 36,
          padding: '0 12px',
          borderRadius: 6,
          border: 'none',
          cursor: 'pointer',
          fontSize: 12.5,
          fontWeight: 700,
          background: 'var(--cta)',
          color: 'var(--cta-tinta)',
        }}
      >
        {t('soporte.abrir')}
      </button>
    </div>
  )
}
