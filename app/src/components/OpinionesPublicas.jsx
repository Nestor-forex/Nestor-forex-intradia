import { useT, useIdioma } from '../lib/i18n'
import { useOpinionesPublicas } from '../lib/useComunidad'
import { msDe } from '../lib/comunidad'

// Las opiniones que salen en la página web (2026-12-12). Solo las que la
// persona autorizó y el desarrollador aprobó, con la firma que ella eligió y
// nunca su correo (el documento público no lo trae).
//
// Sin ninguna publicada, no se pinta nada: una sección vacía de «lo que dicen
// los suscriptores» diría justo lo contrario de lo que se quiere.
const NOMBRE_APP_CORTO = { swing: 'Swing', intradia: 'Intradía' }

export default function OpinionesPublicas() {
  const t = useT()
  const { locale } = useIdioma()
  const lista = useOpinionesPublicas()
  if (!lista || lista.length === 0) return null
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t('comunidad.webTitulo')}</h2>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{t('comunidad.webNota')}</p>
      {lista.map((o) => (
        <figure key={o.id} className="card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {o.estrellas && <span dir="ltr" style={{ color: 'var(--cta)', fontSize: 15 }}>{'★'.repeat(o.estrellas)}</span>}
          <blockquote dir="auto" style={{ margin: 0, fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{o.texto}</blockquote>
          <figcaption style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            <span dir="auto">{o.firma}</span>
            {o.app && ` · ${NOMBRE_APP_CORTO[o.app] || o.app}`}
            {msDe(o.fecha) > 0 && ` · ${new Date(msDe(o.fecha)).toLocaleDateString(locale, { month: 'short', year: 'numeric' })}`}
          </figcaption>
        </figure>
      ))}
    </section>
  )
}
