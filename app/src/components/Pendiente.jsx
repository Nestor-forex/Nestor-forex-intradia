import { useState } from 'react'
import { useT } from '../lib/i18n'
import SelectorIdioma from './SelectorIdioma'
import AyudaSoporte from './AyudaSoporte'

export default function Pendiente({ nombreApp, onSalir, uid, email, correoConfirmado, onReenviar, onComprobar }) {
  const t = useT()
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const hacer = async (fn, siOk) => {
    setOcupado(true)
    setNota('')
    const r = await fn()
    setOcupado(false)
    setNota(r.ok ? t(siOk) : r.sinConfirmar ? t('pendiente.sinConfirmar') : r.msg || t('errores.generico'))
  }

  return (
    <div style={{ flex: 1, padding: '48px 24px 40px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div className="eyebrow" style={{ fontSize: 11 }}>
            {t('comun.eyebrow')}
          </div>
          <h1 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 700 }}>{nombreApp}</h1>
        </div>
        <div style={{ marginInlineStart: 'auto' }}>
          <SelectorIdioma compacto />
        </div>
      </div>

      <div className="card" style={{ marginTop: 12, borderColor: 'oklch(0.4 0.06 85)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--amber)' }}>{t('pendiente.titulo')}</div>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{t('pendiente.mensaje')}</p>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('pendiente.nota')}</p>

      {/* Confirmar el correo (2026-12-16). Solo sale si todavía no está
          confirmado: quien entró con Google lo trae confirmado. No es una
          condición para entrar — lo decide el desarrollador al aprobar —,
          pero le dice que la solicitud es de verdad. El correo va en su
          propio renglón con `ltr` fijo: dentro de una frase en árabe se
          daría la vuelta. */}
      {!correoConfirmado && onComprobar && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{t('pendiente.confirmaTitulo')}</div>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{t('pendiente.confirmaTexto')}</p>
          {email && (
            <div className="mono" dir="ltr" style={{ fontSize: 13, color: 'var(--text)', overflowWrap: 'anywhere' }}>
              {email}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" disabled={ocupado} style={{ flex: '1 1 140px' }} onClick={() => hacer(onComprobar, 'pendiente.confirmado')}>
              {t('pendiente.yaConfirme')}
            </button>
            <button className="btn-ghost" disabled={ocupado} style={{ flex: '1 1 140px' }} onClick={() => hacer(onReenviar, 'pendiente.reenviado')}>
              {t('pendiente.reenviar')}
            </button>
          </div>
          {nota && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{nota}</p>}
        </div>
      )}

      {/* El soporte (2026-12-15): quien está aquí es justo quien más necesita
          escribir — por un pago, por un plan, por una duda. */}
      <AyudaSoporte uid={uid} email={email} />

      <button className="btn-ghost" style={{ marginTop: 'auto' }} onClick={onSalir}>
        {t('comun.salir')}
      </button>
    </div>
  )
}
