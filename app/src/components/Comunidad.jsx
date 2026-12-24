import { useState } from 'react'
import { useT, useIdioma } from '../lib/i18n'
import { useMuro, useOpiniones } from '../lib/useComunidad'
import Votaciones from './Votaciones'
import { DIAS_BONO_OPINION, MAX_FIRMA, MAX_MOTIVO, MAX_TEXTO_MURO, MAX_TEXTO_OPINION, MAX_CORREO, TIPOS_OPINION, msDe } from '../lib/comunidad'

// La comunidad (2026-12-12): el muro de análisis y las opiniones sobre la app.
//
// ⚠️ EL AVISO VA ANTES DE CUALQUIER CONTROL. Lo caro aquí no es leer mal un
// número: es que una publicación con «compra en tal precio» se lea como una
// señal de la app aunque la haya escrito otro. Por eso nada se ve hasta que
// el desarrollador lo aprueba, y la app frena al momento lo que parece una
// operación para copiar (`revisarPublicacion`), diciendo por qué.
//
// ⚠️ El correo de una opinión es PRIVADO: aquí solo lo ve el administrador, y
// a la página web se copia sin él (`camposPublicos`).

const TEXTO = { fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }
const NOMBRE_APP_CORTO = { swing: 'Swing', intradia: 'Intradía' }

function boton(apagado, secundario) {
  return {
    minHeight: 38,
    padding: '0 14px',
    borderRadius: 6,
    border: secundario ? '1px solid var(--border)' : 'none',
    cursor: apagado ? 'default' : 'pointer',
    fontSize: 13,
    fontWeight: 700,
    background: secundario ? 'transparent' : 'var(--cta)',
    color: secundario ? 'var(--text-primary)' : 'var(--cta-tinta)',
    opacity: apagado ? 0.6 : 1,
    alignSelf: 'flex-start',
  }
}

function fechaDe(f, locale) {
  const ms = msDe(f)
  if (!ms) return ''
  return new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

// El motivo de un aviso en pantalla: los de la revisión y los de escribir.
function textoMotivo(t, r) {
  if (!r || r.ok) return ''
  if (r.motivo === 'largo') return t('comunidad.motivo.largo', { max: r.max })
  if (r.motivo === 'sinPermiso') return t('comunidad.sinPermiso')
  if (r.motivo === 'error') return t('comunidad.error')
  return t(`comunidad.motivo.${r.motivo}`)
}

function Etiqueta({ children, color }) {
  return (
    <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.3, textTransform: 'uppercase', color: color || 'var(--text-muted)' }}>
      {children}
    </span>
  )
}

function Publicacion({ p, locale, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 0', borderTop: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 700 }} dir="auto">{p.autor || p.firma}</span>
        {p.app && <Etiqueta>{NOMBRE_APP_CORTO[p.app] || p.app}</Etiqueta>}
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fechaDe(p.creado, locale)}</span>
      </div>
      <p dir="auto" style={{ ...TEXTO, color: 'var(--text-primary)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.texto}</p>
      {children}
    </div>
  )
}

// ─────────────────────────────── EL MURO ───────────────────────────────
function Muro({ uid, esAdmin, nombre }) {
  const t = useT()
  const { locale } = useIdioma()
  const m = useMuro(uid, esAdmin)
  const [texto, setTexto] = useState('')
  const [firma, setFirma] = useState(nombre || '')
  const [estado, setEstado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [motivos, setMotivos] = useState({})

  const enviar = async () => {
    setEnviando(true)
    const r = await m.publicar({ texto, firma })
    setEnviando(false)
    setEstado(r)
    if (r.ok) setTexto('')
  }

  return (
    <>
      {esAdmin && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--amber)' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.revisarTitulo', { n: m.pendientes.length })}</div>
          {m.pendientes.length === 0 && <p style={TEXTO}>{t('comunidad.sinPendientes')}</p>}
          {m.pendientes.map((p) => (
            <Publicacion key={p.id} p={p} locale={locale}>
              <textarea
                className="field"
                rows={2}
                dir="auto"
                maxLength={MAX_MOTIVO}
                placeholder={t('comunidad.motivoPh')}
                value={motivos[p.id] || ''}
                onChange={(e) => setMotivos({ ...motivos, [p.id]: e.target.value })}
                style={{ resize: 'vertical', fontFamily: 'inherit' }}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" style={boton(false)} onClick={() => m.moderar(p.id, true)}>{t('comunidad.aprobar')}</button>
                <button type="button" style={boton(false, true)} onClick={() => m.moderar(p.id, false, motivos[p.id])}>{t('comunidad.rechazar')}</button>
              </div>
            </Publicacion>
          ))}
        </div>
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.nuevo')}</div>
        <textarea
          className="field"
          rows={4}
          dir="auto"
          maxLength={MAX_TEXTO_MURO}
          value={texto}
          placeholder={t('comunidad.placeholder')}
          onChange={(e) => { setTexto(e.target.value); setEstado(null) }}
          style={{ resize: 'vertical', fontFamily: 'inherit' }}
        />
        <label style={{ ...TEXTO, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {t('comunidad.firmaComo')}
          <input className="field" dir="auto" maxLength={MAX_FIRMA} value={firma} placeholder={t('comunidad.firmaPh')} onChange={(e) => setFirma(e.target.value)} />
        </label>
        <button type="button" style={boton(enviando || !texto.trim())} disabled={enviando || !texto.trim()} onClick={enviar}>
          {enviando ? t('comunidad.enviando') : t('comunidad.publicar')}
        </button>
        {estado && (
          <p style={{ ...TEXTO, color: estado.ok ? 'var(--text-secondary)' : 'var(--amber)' }}>
            {estado.ok ? t('comunidad.enviado') : textoMotivo(t, estado)}
          </p>
        )}
      </div>

      {m.mias.length > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.misTitulo')}</div>
          {m.mias.map((p) => (
            <Publicacion key={p.id} p={p} locale={locale}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <Etiqueta color={p.estado === 'rechazado' ? 'var(--amber)' : undefined}>{t(`comunidad.estado.${p.estado}`)}</Etiqueta>
                {p.estado === 'rechazado' && p.motivo && <span dir="auto" style={{ ...TEXTO, fontSize: 12 }}>{t('comunidad.motivoRechazo', { m: p.motivo })}</span>}
                <button type="button" style={{ ...boton(false, true), minHeight: 30, fontSize: 12 }} onClick={() => m.borrar(p.id)}>{t('comunidad.borrar')}</button>
              </div>
            </Publicacion>
          ))}
        </div>
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.muroTitulo')}</div>
        {m.cargando && <p style={TEXTO}>{t('comunidad.cargando')}</p>}
        {!m.cargando && m.aprobadas.length === 0 && <p style={TEXTO}>{t('comunidad.vacioMuro')}</p>}
        {m.aprobadas.map((p) => (
          <Publicacion key={p.id} p={p} locale={locale}>
            {esAdmin && (
              <button type="button" style={{ ...boton(false, true), minHeight: 30, fontSize: 12 }} onClick={() => m.borrar(p.id)}>{t('comunidad.borrar')}</button>
            )}
          </Publicacion>
        ))}
      </div>
    </>
  )
}

// ─────────────────────────── LAS OPINIONES ───────────────────────────
function Estrellas({ valor, cambiar }) {
  return (
    <div style={{ display: 'flex', gap: 4 }} dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={String(n)}
          onClick={() => cambiar(valor === n ? null : n)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, padding: 2, color: n <= (valor || 0) ? 'var(--cta)' : 'var(--text-muted)' }}
        >
          ★
        </button>
      ))}
    </div>
  )
}

function Opiniones({ uid, esAdmin, nombre, perfil }) {
  const t = useT()
  const { locale } = useIdioma()
  const o = useOpiniones(uid, esAdmin)
  const [tipo, setTipo] = useState('sugerencia')
  const [firma, setFirma] = useState(nombre || '')
  const [correo, setCorreo] = useState('')
  const [texto, setTexto] = useState('')
  const [estrellas, setEstrellas] = useState(null)
  const [autoriza, setAutoriza] = useState(false)
  const [estado, setEstado] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    setEnviando(true)
    const r = await o.enviar({ tipo, firma, correo, texto, estrellas, autoriza })
    setEnviando(false)
    setEstado(r)
    if (r.ok) {
      setTexto('')
      setEstrellas(null)
      setAutoriza(false)
    }
  }

  return (
    <>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{t('comunidad.opinionTitulo')}</div>
        <p style={TEXTO}>{t('comunidad.opinionIntro')}</p>
        <p style={TEXTO}>{t('comunidad.peticiones')}</p>
        {/* Los días de regalo por opinar: solo a quien está en la prueba. Los da
            el robot (`bonosPorOpinion`), no esta pantalla. */}
        {perfil?.plan === 'prueba' && (
          <p style={{ ...TEXTO, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--cta)', color: 'var(--text-primary)' }}>
            {perfil?.bonoOpinion ? t('comunidad.bonoRecibido', { dias: DIAS_BONO_OPINION }) : t('comunidad.bonoPrueba', { dias: DIAS_BONO_OPINION })}
          </p>
        )}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TIPOS_OPINION.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTipo(k)}
              style={{
                minHeight: 34,
                padding: '0 12px',
                borderRadius: 999,
                border: `1px solid ${tipo === k ? 'var(--cta)' : 'var(--border)'}`,
                background: tipo === k ? 'var(--cta)' : 'transparent',
                color: tipo === k ? 'var(--cta-tinta)' : 'var(--text-primary)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t(`comunidad.tipo.${k}`)}
            </button>
          ))}
        </div>
        {/* La calificación, en cualquier tipo de opinión (2026-12-24). */}
        <label style={{ ...TEXTO, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {t('comunidad.estrellas')}
          <Estrellas valor={estrellas} cambiar={setEstrellas} />
        </label>
        <textarea
          className="field"
          rows={4}
          dir="auto"
          maxLength={MAX_TEXTO_OPINION}
          value={texto}
          placeholder={t('comunidad.opinionPh')}
          onChange={(e) => { setTexto(e.target.value); setEstado(null) }}
          style={{ resize: 'vertical', fontFamily: 'inherit' }}
        />
        <label style={{ ...TEXTO, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {t('comunidad.firmaComo')}
          <input className="field" dir="auto" maxLength={MAX_FIRMA} value={firma} placeholder={t('comunidad.firmaPh')} onChange={(e) => setFirma(e.target.value)} />
        </label>
        <label style={{ ...TEXTO, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {t('comunidad.correo')}
          <input className="field" dir="ltr" type="email" maxLength={MAX_CORREO} value={correo} onChange={(e) => setCorreo(e.target.value)} />
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('comunidad.correoNota')}</span>
        </label>
        <label style={{ ...TEXTO, display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
          <input type="checkbox" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0 }} />
          <span>{t('comunidad.autoriza')}</span>
        </label>
        <button type="button" style={boton(enviando || !texto.trim())} disabled={enviando || !texto.trim()} onClick={enviar}>
          {enviando ? t('comunidad.enviando') : t('comunidad.enviarOpinion')}
        </button>
        {estado && (
          <p style={{ ...TEXTO, color: estado.ok ? 'var(--text-secondary)' : 'var(--amber)' }}>
            {estado.ok ? t('comunidad.gracias') : textoMotivo(t, estado)}
          </p>
        )}
      </div>

      {o.mias.length > 0 && !esAdmin && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.misOpiniones')}</div>
          {o.mias.map((op) => (
            <Publicacion key={op.id} p={op} locale={locale}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <Etiqueta>{t(`comunidad.tipo.${op.tipo}`)}</Etiqueta>
                <Etiqueta>{op.publicada ? t('comunidad.publicadaWeb') : t('comunidad.noPublicada')}</Etiqueta>
                <button type="button" style={{ ...boton(false, true), minHeight: 30, fontSize: 12 }} onClick={() => o.borrar(op.id)}>{t('comunidad.borrar')}</button>
              </div>
            </Publicacion>
          ))}
        </div>
      )}

      {esAdmin && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4, borderColor: 'var(--amber)' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('comunidad.recibidasTitulo', { n: o.todas.length })}</div>
          {o.todas.length === 0 && <p style={TEXTO}>{t('comunidad.sinOpiniones')}</p>}
          {o.todas.map((op) => (
            <Publicacion key={op.id} p={op} locale={locale}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <Etiqueta>{t(`comunidad.tipo.${op.tipo}`)}</Etiqueta>
                {op.estrellas && <span dir="ltr" style={{ color: 'var(--cta)', fontSize: 13 }}>{'★'.repeat(op.estrellas)}</span>}
                {op.correo && <span dir="ltr" className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{op.correo}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                {!op.autoriza && <Etiqueta>{t('comunidad.sinAutorizacion')}</Etiqueta>}
                {op.autoriza && !op.publicada && (
                  <button type="button" style={{ ...boton(false), minHeight: 30, fontSize: 12 }} onClick={() => o.publicarEnWeb(op)}>{t('comunidad.publicarWeb')}</button>
                )}
                {op.publicada && (
                  <>
                    <Etiqueta>{t('comunidad.publicadaWeb')}</Etiqueta>
                    <button type="button" style={{ ...boton(false, true), minHeight: 30, fontSize: 12 }} onClick={() => o.quitarDeWeb(op)}>{t('comunidad.quitarWeb')}</button>
                  </>
                )}
                <button type="button" style={{ ...boton(false, true), minHeight: 30, fontSize: 12 }} onClick={() => o.borrar(op.id)}>{t('comunidad.borrar')}</button>
              </div>
            </Publicacion>
          ))}
        </div>
      )}
    </>
  )
}

export default function Comunidad({ uid, esAdmin, nombre, perfil }) {
  const t = useT()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{t('comunidad.titulo')}</div>
        <p style={{ ...TEXTO, color: 'var(--amber)' }}>{t('comunidad.aviso')}</p>
      </div>
      <Votaciones uid={uid} esAdmin={esAdmin} perfil={perfil} />
      <Muro uid={uid} esAdmin={esAdmin} nombre={nombre} />
      <Opiniones uid={uid} esAdmin={esAdmin} nombre={nombre} perfil={perfil} />
    </div>
  )
}
