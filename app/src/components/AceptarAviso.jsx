// El aviso que se acepta al entrar (2026-12-16). La lógica y las razones están
// en `src/lib/aceptacion.js`; aquí solo se pinta. GEMELO.
//
// ⚠️ NO SE PUEDE SALTAR: no hay «Saltar», ni Escape, ni se cierra tocando
// fuera. Las dos salidas son aceptar o salir de la cuenta.
// ⚠️ EL BOTÓN NO SE ENCIENDE hasta marcar la casilla.
// ⚠️ Si guardar falla porque las reglas de Firestore todavía no tienen el campo
// (`sinPermiso`), se deja entrar SOLO por esta vez (`onAceptadoLocal`) y se
// vuelve a pedir al próximo arranque. Dejar fuera a todos los miembros porque
// falta publicar una regla sería peor que pedírselo dos veces.
// ⚠️ El botón va en el color de la marca, no en verde: el verde significa dinero.

import { useEffect, useId, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { NOMBRE_APP } from '../lib/identidad'
import { OPS_PARA_CREER } from '../lib/sombra'
import { PUNTOS_AVISO } from '../lib/aceptacion'
import { aceptarAviso } from '../lib/useAceptarAviso'

const TEXTO = { margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }

export default function AceptarAviso({ uid, onSalir, onAceptadoLocal }) {
  const t = useT()
  const [marcada, setMarcada] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(false)
  const idTitulo = useId()
  const idCasilla = useId()
  const caja = useRef(null)
  const datos = { app: NOMBRE_APP, liston: OPS_PARA_CREER }

  useEffect(() => {
    caja.current?.focus()
  }, [])

  const aceptar = async () => {
    if (!marcada || guardando) return
    setGuardando(true)
    setError(false)
    const r = await aceptarAviso(uid)
    setGuardando(false)
    if (r.ok) return // la ficha se actualiza sola y esta pantalla desaparece
    if (r.codigo === 'sinPermiso') {
      onAceptadoLocal?.()
      return
    }
    setError(true)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'oklch(0.08 0.01 255 / 0.9)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        ref={caja}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="card"
        style={{
          width: '100%',
          maxWidth: 440,
          maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: 20,
          outline: 'none',
          borderColor: 'var(--amber)',
        }}
      >
        <h2 id={idTitulo} style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.3, color: 'var(--amber)' }}>
          {t('acepta.titulo')}
        </h2>
        <p style={TEXTO}>{t('acepta.intro', datos)}</p>

        <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {PUNTOS_AVISO.map((p) => (
            <li key={p} style={TEXTO}>
              {t(`acepta.${p}`, datos)}
            </li>
          ))}
        </ul>

        <label
          htmlFor={idCasilla}
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--border-strong)',
            cursor: 'pointer',
            fontSize: 14,
            lineHeight: 1.5,
            color: 'var(--text)',
          }}
        >
          <input
            id={idCasilla}
            type="checkbox"
            checked={marcada}
            onChange={(e) => setMarcada(e.target.checked)}
            style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }}
          />
          <span>{t('acepta.casilla')}</span>
        </label>

        {error && (
          <p role="alert" style={{ ...TEXTO, color: 'oklch(0.72 0.14 25)' }}>
            {t('acepta.error')}
          </p>
        )}

        <button
          type="button"
          className="btn"
          disabled={!marcada || guardando}
          onClick={aceptar}
          style={{
            background: 'var(--cta)',
            color: 'var(--cta-tinta)',
            minHeight: 48,
            opacity: !marcada || guardando ? 0.45 : 1,
            cursor: !marcada || guardando ? 'not-allowed' : 'pointer',
          }}
        >
          {guardando ? t('acepta.guardando') : t('acepta.boton')}
        </button>
        <button type="button" className="btn-ghost" onClick={onSalir} style={{ minHeight: 40 }}>
          {t('acepta.salir')}
        </button>
        <p style={{ ...TEXTO, fontSize: 12, color: 'var(--text-muted)' }}>{t('acepta.nota')}</p>
      </div>
    </div>
  )
}
