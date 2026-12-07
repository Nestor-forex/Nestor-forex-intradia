import { useIdioma } from '../lib/i18n'
import { quedan } from '../lib/qwen'

// LO QUE CONTESTÓ QWEN, EN PANTALLA (2026-12-06).
//
// Lo usan los tres botones: «Explícamelo con Qwen», la pregunta libre y el
// análisis con dos escenarios. Recibe el estado de `useQwen()`.
//
// ⚠️ LO QUE NO SE ABLANDA:
//   · Va rotulado como respuesta de la IA, no de la app.
//   · Si rompió una regla grave (`juicio.mostrar === false`), NO se enseña: se
//     dice que no cumplió las reglas y que la consulta se gastó.
//   · La opinión de la IA, cuando la hay, va en su propia caja y SIEMPRE con el
//     rótulo «Opinión de la IA, sin medir: no es una señal de la app» delante
//     (lo eligió Néstor el 2026-12-06: «opinión rotulada y medida»).
//   · La app pone SIEMPRE su aviso al final, en el idioma de quien mira: el de
//     Qwen va en español y no todos lo leen.
//   · Qwen contesta en español. Su texto va con `lang="es"` y `dir="ltr"`: en
//     árabe, si no, los puntos saltarían al principio (pasó con el curso).
//   · Ni verde ni rojo: un Stop-loss no es malo ni un objetivo bueno.
//
// Es GEMELO.
export default function RespuestaQwen({ q, tarea }) {
  const { t, idioma } = useIdioma()
  if (!q || q.estado === 'quieto') return null

  const caja = {
    marginTop: 8,
    padding: '10px 12px',
    borderInlineStart: '3px solid var(--cta)',
    background: 'var(--bg-input)',
    borderRadius: 6,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    fontSize: 12.5,
    lineHeight: 1.55,
    color: 'var(--text-secondary)',
  }
  const pie = { margin: 0, fontSize: 11.5, color: 'var(--text-muted)' }

  if (q.estado === 'pensando') {
    return (
      <div style={caja} role="status" aria-live="polite">
        <p style={{ margin: 0 }}>{t('qwen.pensando')}</p>
      </div>
    )
  }

  if (q.estado === 'error') {
    const c = q.codigo ?? 'otro'
    return (
      <div style={caja} role="status">
        <p style={{ margin: 0, color: 'var(--amber)' }}>
          {t(`qwen.error.${c}`)}
        </p>
      </div>
    )
  }

  const j = q.juicio
  const r = q.resp
  const n = quedan(r)
  const contador = r?.guardada ? t('qwen.guardada') : n === null ? t('qwen.sinLimite') : t('qwen.quedan', { n, limite: r.limite })

  if (!j?.mostrar) {
    return (
      <div style={caja} role="status">
        <p style={{ margin: 0, color: 'var(--amber)' }}>{t('qwen.noCumple')}</p>
        <p style={pie}>{contador}</p>
      </div>
    )
  }

  return (
    <div style={caja}>
      <p style={{ ...pie, fontWeight: 600 }}>{t('qwen.deQwen')}</p>
      {j.internet && <p style={{ ...pie, fontWeight: 600, color: 'var(--text-secondary)' }}>{t('qwen.internet.con')}</p>}
      {idioma !== 'es' && <p style={pie}>{t('qwen.enEspanol')}</p>}

      {tarea === 'escenarios' ? (
        <Escenarios a={j.analisis} t={t} />
      ) : (
        <p lang="es" dir="ltr" style={{ margin: 0, whiteSpace: 'pre-wrap', textAlign: 'start' }}>
          {j.texto}
        </p>
      )}

      {tarea === 'escenarios' && j.internet && typeof j.analisis?.internet === 'string' && j.analisis.internet.trim() && (
        <div style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{t('qwen.internet.contraste')}</p>
          <p lang="es" dir="ltr" style={{ margin: '4px 0 0', textAlign: 'start' }}>
            {j.analisis.internet}
          </p>
        </div>
      )}
      {j.internet && <Fuentes t={t} fuentes={j.fuentes} />}

      {tarea === 'libre' && j.opinion && (
        <Opinion t={t}>
          <bdi dir="ltr">{j.opinion.par}</bdi> · {t(`lado.${j.opinion.lado}`)}
        </Opinion>
      )}
      {tarea === 'escenarios' && j.opinion && (
        <Opinion t={t}>
          {t('qwen.esc.opinionElige', { e: j.opinion.escenario })} · {t(`lado.${j.opinion.lado}`)}
          <span lang="es" dir="ltr" style={{ display: 'block', marginTop: 4 }}>
            {j.opinion.por_que}
          </span>
        </Opinion>
      )}

      <p style={{ ...pie, paddingTop: 8, borderTop: '1px solid var(--border)' }}>{t('qwen.aviso')}</p>
      <p style={pie}>{contador}</p>
    </div>
  )
}

// Las páginas de internet que leyó, como enlaces. ⚠️ Solo direcciones http(s)
// (`fuentesSeguras`), se abren aparte y sin pasarle a la página de quién viene.
function Fuentes({ t, fuentes }) {
  const xs = Array.isArray(fuentes) ? fuentes : []
  if (!xs.length) return <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)' }}>{t('qwen.internet.sinFuentes')}</p>
  return (
    <div>
      <p style={{ margin: 0, fontWeight: 600 }}>{t('qwen.internet.fuentes')}</p>
      <ul style={{ margin: '4px 0 0', paddingInlineStart: 18 }}>
        {xs.map((f) => (
          <li key={f.url} style={{ fontSize: 12 }}>
            <a href={f.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cta)', wordBreak: 'break-word' }}>
              <bdi dir="ltr">{f.sitio}</bdi>
            </a>
            {f.titulo ? (
              <span style={{ color: 'var(--text-muted)' }}>
                {' '}
                — {f.titulo}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

// La opinión de la IA: el rótulo va delante, en negrita, y dentro de la misma
// caja que la opinión, para que no se pueda leer una sin el otro.
function Opinion({ t, children }) {
  return (
    <div style={{ padding: '8px 10px', border: '1px dashed var(--amber)', borderRadius: 6 }}>
      <p style={{ margin: 0, fontWeight: 700, color: 'var(--amber)' }}>{t('qwen.rotuloOpinion')}</p>
      <p style={{ margin: '4px 0 0' }}>{children}</p>
    </div>
  )
}

function Escenarios({ a, t }) {
  if (!a) return null
  const fila = { display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }
  const es = { lang: 'es', dir: 'ltr', style: { margin: 0, textAlign: 'start' } }
  const lista = (xs) =>
    Array.isArray(xs) && xs.length > 0 ? (
      <ul lang="es" dir="ltr" style={{ margin: 0, paddingInlineStart: 18, textAlign: 'start' }}>
        {xs.map((x, i) => (
          <li key={i}>{String(x)}</li>
        ))}
      </ul>
    ) : null
  return (
    <>
      <p style={{ margin: 0 }}>
        <bdi>{t('qwen.esc.estructura')}</bdi>: <bdi lang="es" dir="ltr">{a.estructura}</bdi> · <bdi>{t('qwen.esc.liquidez')}</bdi>: <bdi lang="es" dir="ltr">{a.liquidez}</bdi>
      </p>
      <p {...es}>{a.resumen}</p>
      {[
        ['A', a.escenario_a],
        ['B', a.escenario_b],
      ].map(([k, e]) => (
        <div key={k} style={fila}>
          <p style={{ margin: 0, fontWeight: 700 }}>
            {t('qwen.esc.escenario', { e: k })} · {t(`lado.${e.lado}`)}
          </p>
          <p {...es}>{e.nombre}</p>
          <p className="mono" dir="ltr" style={{ margin: 0, textAlign: 'start' }}>
            <bdi>{t('setup.entrada')}</bdi> {e.entrada} · SL {e.sl} · TP {e.tp}
          </p>
          <p style={{ margin: 0 }}>
            <bdi>{t('qwen.esc.condicion')}</bdi> <bdi lang="es" dir="ltr">{e.condicion}</bdi>
          </p>
          <p style={{ margin: 0 }}>
            <bdi>{t('setup.invalida')}</bdi> <bdi lang="es" dir="ltr">{e.invalida}</bdi>
          </p>
        </div>
      ))}
      {lista(a.que_vigilar) && (
        <div>
          <p style={{ margin: 0, fontWeight: 600 }}>{t('qwen.esc.vigilar')}</p>
          {lista(a.que_vigilar)}
        </div>
      )}
      {lista(a.datos_que_faltan) && (
        <div>
          <p style={{ margin: 0, fontWeight: 600 }}>{t('qwen.esc.faltan')}</p>
          {lista(a.datos_que_faltan)}
        </div>
      )}
    </>
  )
}
