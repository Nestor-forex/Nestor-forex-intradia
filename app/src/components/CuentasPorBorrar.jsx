import { useState } from 'react'
import { useT } from '../lib/i18n'
import { DIAS_AVISO, MESES_ABANDONO, cuentasPorBorrar, sumarDias, textoAvisoBorrado } from '../lib/abandono'
import { CORREO_SOPORTE } from '../lib/soporte'

// LAS CUENTAS QUE SE BORRAN PRONTO (2026-12-29). Solo la ve el administrador,
// en la pestaña Miembros. Opción A de Néstor: el aviso lo manda él desde el
// correo de soporte y lo anota con «Avisado»; el robot
// (`scripts/borrar-abandonadas.mjs`) solo borra lo que se avisó hace 30 días
// o más. Si no se avisa, NO se borra nada.
//
// ⚠️ EL CORREO VA EN ESPAÑOL, con la fecha en la que se borraría si se avisa
// hoy. La pantalla va en el idioma del administrador; el correo es para el
// suscriptor, y hoy todos los textos de soporte salen en español.
//
// GEMELO: las dos apps comparten la colección `users`.

const BOTON = { minHeight: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }

export default function CuentasPorBorrar({ usuarios, hoy, adminEmail, onAvisoBorrado }) {
  const t = useT()
  const [copiado, setCopiado] = useState('')
  const [error, setError] = useState('')
  const lista = cuentasPorBorrar(usuarios, hoy, adminEmail)

  const copiar = async (u, texto) => {
    setError('')
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(u.uid)
    } catch {
      setError(t('abandono.noCopia'))
    }
  }

  const avisar = async (uid, si) => {
    setError('')
    try {
      await onAvisoBorrado(uid, si)
    } catch (e) {
      setError(e?.code === 'permission-denied' ? t('abandono.sinPermiso') : t('abandono.error'))
    }
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontWeight: 700, fontSize: 14 }}>{t('abandono.titulo')}</div>
      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>
        {t('abandono.ayuda', { meses: MESES_ABANDONO, dias: DIAS_AVISO })}
      </div>

      {!lista.length && <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t('abandono.ninguna')}</div>}

      {lista.map((u) => {
        const a = u.abandono
        // Si se avisa hoy, se borra cuando pasen los 30 días y los 24 meses.
        const siAvisoHoy = (() => {
          const listo = sumarDias(hoy, DIAS_AVISO)
          return listo > a.borrarDesde ? listo : a.borrarDesde
        })()
        const texto = textoAvisoBorrado({ nombre: u.nombre, borrarEl: siAvisoHoy, correo: CORREO_SOPORTE })
        return (
          <div key={u.uid} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <span>{u.nombre || t('abandono.sinNombre')}</span>
              {u.numero && <span className="mono" dir="ltr" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.numero}</span>}
            </div>
            <div className="mono" dir="ltr" style={{ fontSize: 12.5, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{u.email}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t('abandono.ultima')} <span className="mono" dir="ltr">{a.ultima}</span>
            </div>
            {a.estado === 'avisar' && (
              <>
                <div style={{ fontSize: 12.5, color: 'var(--amber)', fontWeight: 600 }}>{t('abandono.porAvisar')}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" style={BOTON} onClick={() => copiar(u, texto)}>
                    {copiado === u.uid ? t('abandono.copiado') : t('abandono.copiar')}
                  </button>
                  <button type="button" style={BOTON} onClick={() => avisar(u.uid, true)}>
                    {t('abandono.avisado')}
                  </button>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {t('abandono.siAvisas')} <span className="mono" dir="ltr">{siAvisoHoy}</span>
                </div>
              </>
            )}
            {a.estado === 'avisada' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  {t('abandono.avisadaEl')} <span className="mono" dir="ltr">{a.avisoEl}</span> · {t('abandono.seBorra')} <span className="mono" dir="ltr">{a.borrarEl}</span>
                </span>
                <button type="button" style={BOTON} onClick={() => avisar(u.uid, false)}>
                  {t('abandono.deshacer')}
                </button>
              </div>
            )}
            {a.estado === 'borrar' && (
              <div style={{ fontSize: 12.5, color: 'oklch(0.7 0.12 25)', fontWeight: 600 }}>
                {t('abandono.listaParaBorrar')} <span className="mono" dir="ltr">{a.avisoEl}</span>
              </div>
            )}
          </div>
        )
      })}

      {error && <div style={{ fontSize: 12.5, color: 'oklch(0.7 0.12 25)' }}>{error}</div>}
    </div>
  )
}
