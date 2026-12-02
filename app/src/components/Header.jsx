import { useT } from '../lib/i18n'
import SelectorIdioma from './SelectorIdioma'
import SelectorVista from './SelectorVista'

export default function Header({ nombreApp, saludo, onSalir, onAprender }) {
  const t = useT()

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '14px 18px',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        background: 'var(--bg-surface)',
        zIndex: 5,
      }}
    >
      {/* ⚠️ `minWidth: 0` y los puntos suspensivos (2026-12-02): sin ellos este
          bloque no podía encogerse, y con un correo largo empujaba los botones
          fuera de la pantalla en un teléfono de 390 px — el de «Salir» salía
          cortado. Ahora el correo se recorta y el nombre baja de línea; un
          botón nunca. */}
      <div style={{ minWidth: 0, flex: 1 }}>
        {/* El nombre pasa a dos líneas en vez de cortarse: «NESTOR FOR…» no dice qué app es. */}
        <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{nombreApp}</div>
        <div className="mono" title={saludo} style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {saludo}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {/* El curso (2026-11-18): un botón siempre a mano, en todas las pestañas. */}
        {onAprender && (
          <button
            type="button"
            className="btn-ghost"
            onClick={onAprender}
            aria-label={t('curso.aprender')}
            title={t('curso.aprender')}
            style={{ padding: '0 10px', color: 'var(--cta)', borderColor: 'var(--cta)' }}
          >
            {t('curso.aprender')}
          </button>
        )}
        <SelectorVista />
        <SelectorIdioma compacto />
        <button className="btn-ghost" onClick={onSalir}>
          {t('comun.salir')}
        </button>
      </div>
    </header>
  )
}
