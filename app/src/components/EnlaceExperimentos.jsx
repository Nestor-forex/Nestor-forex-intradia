import { useT } from '../lib/i18n'

// El camino hasta «Experimentos», en el Barrido (2026-12-07).
//
// Aquí vivía la tarjeta de los avisos de los experimentos. Se mudó con todo lo
// demás que está en pruebas a Historial → Experimentos, y sin este enlace
// quien la buscara donde siempre creería que se perdió. Es una línea y un
// botón: no enseña ninguna regla ni ningún número, a propósito — eso es lo que
// se quiso sacar del Barrido.
export default function EnlaceExperimentos({ onIr }) {
  const t = useT()
  if (!onIr) return null
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <p style={{ margin: 0, flex: 1, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {t('experimentos.enlaceBarrido')}
      </p>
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
        {t('experimentos.ver')}
      </button>
    </div>
  )
}
