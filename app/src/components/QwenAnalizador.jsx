import { useState } from 'react'
import { useT } from '../lib/i18n'
import { APP } from '../lib/identidad'
import { fichaOpinion, opinionDeRespuesta } from '../lib/opinionesIA'
import { MAX_PREGUNTA, datosEscenarios, datosLibre } from '../lib/qwen'
import { ADMIN_EMAIL } from '../lib/firebase'
import { consultasDe, internetPermitido } from '../lib/planes'
import { anotarOpinion } from '../lib/useOpinionesIA'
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
// LA OPINIÓN SE ANOTA PARA MEDIRLA (2026-12-06): si Qwen da su opinión y la app
// la enseña, se anota con la vara neutra (ver `opinionesIA.js`) y debajo se
// dice qué pasó: anotada, ya estaba, o por qué no se puede medir. Sin `uid` o
// sin `vela` no se anota nada, y se dice.
//
// EL NOMBRE (Néstor, 2026-12-07): en pantalla es el «Asistente Nestor», no el
// nombre del modelo. Arriba se explica qué es: una IA integrada en las apps,
// que funciona con un modelo de un proveedor externo.
//
// INTERNET (2026-12-07): cada botón tiene su casilla «Buscar también en
// internet». Gasta la MISMA consulta, tarda algo más, y lo que opine con
// internet se mide APARTE (ver `opinionesIA.js`).
//
// Es GEMELO.
export default function QwenAnalizador({ ficha, armar, estilo = null, perfil = null, fichas = [], vela = null, uid = null, cuenta = null }) {
  const t = useT()
  const esc = useQwen()
  const libre = useQwen()
  const [pregunta, setPregunta] = useState('')
  // Qué pasó al anotar la opinión de cada botón.
  const [medirEsc, setMedirEsc] = useState(null)
  const [medirLibre, setMedirLibre] = useState(null)
  // Las dos casillas de internet, cada una la suya.
  const [webEsc, setWebEsc] = useState(false)
  const [webLibre, setWebLibre] = useState(false)
  if (!ficha) return null
  // LOS PLANES (2026-12-15): cuántas preguntas tiene esta persona y si puede
  // buscar en internet salen de su plan (`cuenta` es su ficha de `users`). El
  // que manda es el puente; esto es lo que se dice ANTES de preguntar.
  const admin = Boolean(ADMIN_EMAIL && (cuenta?.email || '').toLowerCase() === ADMIN_EMAIL)
  const limite = admin ? null : consultasDe(cuenta)
  const conInternet = admin || internetPermitido(cuenta)

  // Anota la opinión de una respuesta ya juzgada. Devuelve el estado que se
  // enseña debajo, o null si la respuesta no traía opinión.
  const medir = async (tarea, r, poner) => {
    poner(null)
    const op = opinionDeRespuesta(tarea, r?.juicio, ficha.name)
    if (!op) return
    // Si buscó en internet lo dice el PUENTE, no la casilla: si el puente no lo
    // admitió, esa opinión se hizo sin internet y cuenta como tal.
    const f = fichaOpinion({ app: APP, tarea, opinion: op, fichas, vela, modelo: r.resp?.modelo, version: r.resp?.version, internet: r.juicio?.internet === true })
    if (!f) return
    if (f.motivo) return poner(f.motivo)
    if (!uid) return poner('error')
    poner('anotando')
    poner(await anotarOpinion(uid, f.op))
  }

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

  const analizar = async () => {
    setMedirEsc(null)
    const { datos, analisis } = datosEscenarios({ crudo: armar(), ficha, estilo, perfil })
    const r = await esc.preguntar('escenarios', datos, analisis, { internet: webEsc && conInternet })
    if (r) await medir('escenarios', r, setMedirEsc)
  }
  const preguntarLibre = async () => {
    setMedirLibre(null)
    const datos = datosLibre(pregunta, ficha)
    const r = await libre.preguntar('libre', datos, datos, { internet: webLibre && conInternet })
    if (r) await medir('libre', r, setMedirLibre)
  }
  // El estado de la medición, debajo de la respuesta. Ámbar si no se pudo.
  const medicion = (q, estado) =>
    estado && q.estado === 'listo' ? (
      <p style={{ ...TXT, fontSize: 12, color: ['anotando', 'ok', 'yaEstaba'].includes(estado) ? 'var(--text-muted)' : 'var(--amber)' }}>
        {t(`qwenMedir.${estado}`)}
      </p>
    ) : null

  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={ROT}>{t('qwen.an.titulo')}</span>
      <QueEs t={t} txt={TXT} />
      <p style={TXT}>{limite === null ? t('qwen.sinLimite') : t('qwen.an.desc', { limite })}</p>
      {!conInternet && <p style={{ ...TXT, color: 'var(--amber)' }}>{t('qwen.internet.noEnPrueba')}</p>}

      <p style={{ ...TXT, fontWeight: 600, color: 'var(--text-primary)' }}>{t('qwen.esc.titulo', { par })}</p>
      <p style={TXT}>{t('qwen.esc.desc')}</p>
      {conInternet && <CasillaInternet t={t} txt={TXT} marcada={webEsc} cambiar={setWebEsc} />}
      <button type="button" style={boton(esc.estado === 'pensando')} disabled={esc.estado === 'pensando'} onClick={analizar}>
        {t('qwen.esc.boton')}
      </button>
      <RespuestaQwen q={esc} tarea="escenarios" />
      {medicion(esc, medirEsc)}

      <div style={{ borderTop: '1px solid var(--border)', marginTop: 4 }} />

      <p style={{ ...TXT, fontWeight: 600, color: 'var(--text-primary)' }}>{t('qwen.libre.titulo')}</p>
      <p style={TXT}>{t(conInternet ? 'qwen.libre.desc' : 'qwen.libre.descPrueba', { par })}</p>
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
      {conInternet && <CasillaInternet t={t} txt={TXT} marcada={webLibre} cambiar={setWebLibre} />}
      <button
        type="button"
        style={boton(libre.estado === 'pensando')}
        disabled={libre.estado === 'pensando' || !pregunta.trim()}
        onClick={preguntarLibre}
      >
        {t('qwen.libre.boton')}
      </button>
      <RespuestaQwen q={libre} tarea="libre" />
      {medicion(libre, medirLibre)}
    </div>
  )
}

// Qué es el Asistente Nestor, plegado para no ocupar la pantalla, pero con el
// título a la vista: sin él, el nombre no dice que es una inteligencia
// artificial (Néstor, 2026-12-07).
function QueEs({ t, txt }) {
  return (
    <details style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
      <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{t('qwen.queEs.titulo')}</summary>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
        {['p1', 'p2', 'p3', 'p4'].map((k) => (
          <p key={k} style={txt}>
            {t(`qwen.queEs.${k}`)}
          </p>
        ))}
      </div>
    </details>
  )
}

// «Buscar también en internet»: gasta la misma consulta y se mide aparte.
function CasillaInternet({ t, txt, marcada, cambiar }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
      <input type="checkbox" checked={marcada} onChange={(e) => cambiar(e.target.checked)} style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0 }} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ ...txt, fontWeight: 600, color: 'var(--text-primary)' }}>{t('qwen.internet.casilla')}</span>
        <span style={{ ...txt, fontSize: 11.5, color: 'var(--text-muted)' }}>{t('qwen.internet.nota')}</span>
      </span>
    </label>
  )
}
