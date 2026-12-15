import { useState } from 'react'
import { useT } from '../lib/i18n'
import Soporte from './Soporte'

// El soporte, plegado, para las pantallas de «pendiente» y «tu plan no incluye
// esta app» (2026-12-15). GEMELO. Sin sesión no se pinta: las reglas no dejan
// escribir sin ella.
export default function AyudaSoporte({ uid, email }) {
  const t = useT()
  const [abierto, setAbierto] = useState(false)
  if (!uid) return null
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ flex: 1, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{t('soporte.ayudaPregunta')}</span>
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          style={{ flexShrink: 0, minHeight: 36, padding: '0 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, background: abierto ? 'none' : 'var(--cta)', color: abierto ? 'var(--text)' : 'var(--cta-tinta)', outline: abierto ? '1px solid var(--border)' : 'none' }}
        >
          {t(abierto ? 'soporte.cerrar' : 'soporte.abrir')}
        </button>
      </div>
      {abierto && <Soporte uid={uid} email={email} compacto />}
    </div>
  )
}
