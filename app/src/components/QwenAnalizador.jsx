import { useState } from 'react'
import { useT } from '../lib/i18n'
import { LIMITE_DIARIO, MAX_PREGUNTA, datosEscenarios, datosLibre } from '../lib/qwen'
import { useQwen } from '../lib/useQwen'
import RespuestaQwen from './RespuestaQwen'

// QWEN EN EL ANALIZADOR (2026-12-06): dos botones.
//
// 1. «Analizar con Qwen»: el Prompt 2 con TODAS las herramientas de la app, la
//    forma de operar de la persona y su perfil. Qwen arma DOS escenarios
//    opuestos (uno de compra y otro de venta) con niveles que tienen que estar
//    en los datos de la app, y puede decir cuál ve más probable, rotulado
//    (Néstor, 2026-12-06: «escenarios + opinión rotulada»).
// 2. «Pregúntale a Qwen»: lo que la persona quiera, hasta 1.000 letras, con
//    lo básico del par que está mirando.
//
// ⚠️ La dirección del Analizador la sigue eligiendo la persona: esto no toca la
// tarjeta de arriba ni sus niveles.
//
// `armar()` devuelve `armarAnalisis({ lado: null, … })` con todas las
// herramientas: se calcula al pulsar, no en cada pintada.
//
// Es GEMELO.
export default function QwenAnalizador({ ficha, armar, estilo = null, perfil = null }) {
  const t = useT()
  const esc = useQwen()
  const libre = useQwen()
  const [pregunta, setPregunta] = useState('')
  if (!ficha) return null

  const par = ficha.name
  const ROT = { fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.4 }
  const TXT = { margin: 0, fontSize: 12.5, lineHeight: 1.55, color: 'var(--text-secondary)' }
  const boton = (ocupado) => ({
    font: 'inherit',
    fontSize: 13,
    fontWeight: 700,
    minHeight: 44,
    padding: '0 14px',
    borderRadius: 10,
    border: '1px solid var(--cta)',
    background: 'var(--cta)',
    color: 'var(--cta-tinta)',
    cursor: ocupado ? 'wait' : 'pointer',
    alignSelf: 'flex-start',
  })

  const analizar = () => {
    const { datos, analisis } = datosEscenarios({ crudo: armar(), ficha, estilo, perfil })
    esc.preguntar('escenarios', datos, analisis)
  }

  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={ROT}>{t('qwen.an.titulo')}</span>
      <p style={TXT}>{t('qwen.an.desc', { limite: LIMITE_DIARIO })}</p>

      <p style={{ ...TXT, fontWeight: 600, color: 'var(--text-primary)' }}>{t('qwen.esc.titulo', { par })}</p>
      <p style={TXT}>{t('qwen.esc.desc')}</p>
      <button type="button" style={boton(esc.estado === 'pensando')} disabled={esc.estado === 'pensando'} onClick={analizar}>
        {t('qwen.esc.boton')}
      </button>
      <RespuestaQwen q={esc} tarea="escenarios" />

      <div style={{ borderTop: '1px solid var(--border)', marginTop: 4 }} />

      <p style={{ ...TXT, fontWeight: 600, color: 'var(--text-primary)' }}>{t('qwen.libre.titulo')}</p>
      <p style={TXT}>{t('qwen.libre.desc', { par })}</p>
      <textarea
        className="field"
        rows={3}
        dir="auto"
        maxLength={MAX_PREGUNTA}
        value={pregunta}
        placeholder={t('qwen.libre.ejemplo')}
        onChange={(e) => setPregunta(e.target.value)}
        style={{ resize: 'vertical', fontFamily: 'inherit' }}
      />
      <p dir="ltr" style={{ ...TXT, fontSize: 11, color: 'var(--text-muted)', textAlign: 'start' }}>{t('qwen.libre.letras', { n: pregunta.length, max: MAX_PREGUNTA })}</p>
      <button
        type="button"
        style={boton(libre.estado === 'pensando')}
        disabled={libre.estado === 'pensando' || !pregunta.trim()}
        onClick={() => libre.preguntar('libre', datosLibre(pregunta, ficha))}
      >
        {t('qwen.libre.boton')}
      </button>
      <RespuestaQwen q={libre} tarea="libre" />
    </div>
  )
}
