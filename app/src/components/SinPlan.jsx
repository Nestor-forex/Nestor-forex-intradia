import { useT } from '../lib/i18n'
import { planDe } from '../lib/planes'
import SelectorIdioma from './SelectorIdioma'
import AyudaSoporte from './AyudaSoporte'

// La cuenta está aprobada, pero su plan no incluye ESTA app (2026-12-15). Por
// ejemplo, alguien con el plan de Swing que abre Intradía.
//
// ⚠️ No se cierra la sesión, al revés que con un retirado: la persona no ha
// hecho nada mal, solo entró a la app que no es. Se le dice qué plan tiene y
// con quién hablar si quiere las dos.
//
// GEMELO: el nombre de esta app sale de `nombreApp`.
export default function SinPlan({ nombreApp, ficha, onSalir, uid, email }) {
  const t = useT()
  const plan = planDe(ficha)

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
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--amber)' }}>{t('planes.sinPlan.titulo')}</div>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {plan === null ? t('planes.sinPlan.desconocido') : t('planes.sinPlan.mensaje', { plan: t(`planes.nombre.${plan}`) })}
        </p>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('planes.sinPlan.nota')}</p>

      {/* El soporte (2026-12-15): quien está aquí es justo quien más necesita
          escribir — por un pago, por un plan, por una duda. */}
      <AyudaSoporte uid={uid} email={email} />

      <button className="btn-ghost" style={{ marginTop: 'auto' }} onClick={onSalir}>
        {t('comun.salir')}
      </button>
    </div>
  )
}
