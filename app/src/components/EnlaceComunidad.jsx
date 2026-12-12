import { useT } from '../lib/i18n'
import { usePendientesMuro } from '../lib/useComunidad'

// El camino a la Comunidad, en el Barrido (2026-12-12). Al administrador le
// dice además cuántas publicaciones esperan su revisión: nada se ve en el
// muro hasta que él lo aprueba, y sin este número tendría que ir a mirar.
export default function EnlaceComunidad({ onIr, uid, esAdmin }) {
  const t = useT()
  const pendientes = usePendientesMuro(uid, esAdmin)
  if (!onIr) return null
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{t('comunidad.enlace')}</p>
        {esAdmin && pendientes > 0 && (
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber)' }}>{t('comunidad.pendientesAdmin', { n: pendientes })}</span>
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
        {t('comunidad.ver')}
      </button>
    </div>
  )
}
