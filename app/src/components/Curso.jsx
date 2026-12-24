// El curso, dentro de la app (punto 8 del plan, 2026-11-18).
//
// Tres pantallas: la lista de módulos, las lecciones de un módulo y una
// lección. Cada lección tiene siempre las mismas partes y en el mismo orden;
// «Lo que esto NO te dice» va siempre.
//
// ⚠️ EL AVISO DE QUE NO ES ASESORÍA VA ANTES DE TODO.
// ⚠️ LAS PREGUNTAS NO TIENEN NOTA: se contestan para comprobar que se entendió,
// y al contestar se ve por qué. La respuesta no va en verde ni en rojo, que en
// esta app significan dinero.
// ⚠️ EL CONTENIDO ESTÁ SOLO EN ESPAÑOL POR AHORA, y en los otros idiomas se dice.

import { useState } from 'react'
import { useIdioma } from '../lib/i18n'
import { EN_PRUEBA, LECCION_GUIA, LECCIONES, MODULOS, PROXIMOS, PRUEBA_EXTRA, URL_VIDEOS, abiertaEnPrueba, esPago, moduloDe, progresoModulo, siguiente, texto, TODAS, URL_GUIA, videoDePrueba, videoEsCerrado } from '../lib/curso'
import { planDe } from '../lib/planes'
import { useLeccionesPago } from '../lib/useLeccionesPago'
import { useVideoCerrado } from '../lib/videoCerrado'
import { useCurso } from '../lib/useCurso'
import { herramientasDe } from '../lib/curso/herramientas'
import { APP } from '../lib/identidad'
import EjercicioCurso from './EjercicioCurso'

// Las herramientas de ESTA app (el COT, el oro y la correlación solo están en
// la de swing). Cada app enseña sus propios videos.
const HERRAMIENTAS_APP = herramientasDe(APP)

// ⚠️ El contenido está en español aunque la app esté en árabe: va siempre de
// izquierda a derecha y marcado como español, o los puntos saltan al principio
// de la línea. Los rótulos traducidos sí siguen el idioma.
const ES = { dir: 'ltr', lang: 'es' }

const TEXTO = { margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }
const TITULO_PARTE = { fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }

function Parte({ titulo, children, borde }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8, ...(borde ? { borderInlineStart: `3px solid ${borde}`, paddingInlineStart: 10 } : null) }}>
      <div style={TITULO_PARTE}>{titulo}</div>
      {children}
    </section>
  )
}

function Parrafos({ lista }) {
  return (lista || []).map((p, i) => (
    <p key={i} style={TEXTO}>
      {p}
    </p>
  ))
}

// El video de una lección o de una herramienta. Desde el 2026-11-21 lleva
// voz (Google Studio-B, la que eligió Néstor) que dice lo mismo que el texto
// escrito encima, así que ya no va silenciado: se puede mirar con o sin
// sonido. Dos formatos del mismo video: WebM (Chrome, Android) y MP4 (iPhone,
// Safari).
function VideoCurso({ video, t, enPrueba = false }) {
  // Los de las lecciones de pago y los de las herramientas viven cerrados en
  // Firebase Storage (2026-12-18, la caja fuerte A): solo los ve un miembro
  // aprobado. Los de las lecciones gratis siguen en la página pública.
  const cerrado = videoEsCerrado(video.archivo)
  // En la prueba gratis solo se abren los de las herramientas y los de las
  // seis lecciones de `PRUEBA_EXTRA`: los demás ni se piden (2026-12-19).
  const soloPago = cerrado && enPrueba && !videoDePrueba(video.archivo)
  const vc = useVideoCerrado(video.archivo, cerrado && !soloPago)
  if (soloPago) {
    return (
      <p className="card" dir="auto" style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>
        {t('curso.video_soloPago')}
      </p>
    )
  }
  if (cerrado && vc.estado !== 'listo') {
    return (
      <p className="card" dir="auto" style={{ ...TEXTO, fontSize: 12.5, color: vc.estado === 'cargando' ? 'var(--text-muted)' : 'var(--amber)' }}>
        {t(`curso.video_${vc.estado}`)}
      </p>
    )
  }
  const webm = cerrado ? vc.webm : `${URL_VIDEOS}${video.archivo}.webm`
  const mp4 = cerrado ? vc.mp4 : `${URL_VIDEOS}${video.archivo}.mp4`
  return (
    <>
      <video
        controls
        playsInline
        preload="metadata"
        style={{ width: '100%', maxWidth: 420, borderRadius: 12, border: '1px solid var(--border)', background: '#000' }}
      >
        {webm && <source src={webm} type="video/webm" />}
        {mp4 && <source src={mp4} type="video/mp4" />}
      </video>
      <p style={{ ...TEXTO, fontSize: 12.5, color: 'var(--text-muted)' }}>{video.desc}</p>
    </>
  )
}

// Una herramienta: qué es, el video, lo que NO te dice y dónde probarla.
function Herramienta({ h, onIr, t, enPrueba = false }) {
  return (
    <article {...ES} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{h.titulo}</h2>
      <Parte titulo={t('curso.objetivo')} borde="var(--cta)">
        <p style={{ ...TEXTO, color: 'var(--text)' }}>{h.que}</p>
      </Parte>
      <Parte titulo={t('curso.video')}>
        <VideoCurso video={h.video} t={t} enPrueba={enPrueba} />
      </Parte>
      <Parte titulo={t('curso.noDice')} borde="var(--amber)">
        <Parrafos lista={h.noDice} />
      </Parte>
      <Parte titulo={t('curso.hazlo')}>
        <p style={TEXTO}>{h.hazlo.texto}</p>
        <div>
          <button type="button" className="btn-ghost" onClick={() => onIr(h.hazlo.tab)} style={{ color: 'var(--cta)', borderColor: 'var(--cta)' }}>
            {h.hazlo.boton} →
          </button>
        </div>
      </Parte>
    </article>
  )
}

// La lista de herramientas en video, debajo de los módulos.
function ListaHerramientas({ onAbrir, t, compacta }) {
  if (!HERRAMIENTAS_APP.length) return null
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: compacta ? 4 : 8, marginTop: compacta ? 10 : 6 }}>
      <div style={{ fontSize: compacta ? 12 : 15, fontWeight: 700, color: compacta ? 'var(--text-muted)' : 'var(--text)' }}>{t('curso.herramientas')}</div>
      {!compacta && <p style={{ ...TEXTO, fontSize: 12.5 }}>{t('curso.herramientasDesc')}</p>}
      {HERRAMIENTAS_APP.map((h) => (
        <button
          key={h.id}
          type="button"
          onClick={() => onAbrir(h.id)}
          className={compacta ? undefined : 'card'}
          style={compacta
            ? { textAlign: 'start', border: 'none', background: 'none', borderRadius: 8, padding: '6px 8px', color: 'var(--text)', font: 'inherit', fontSize: 13.5, cursor: 'pointer' }
            : { textAlign: 'start', cursor: 'pointer', color: 'var(--text)', font: 'inherit', display: 'flex', gap: 10, alignItems: 'center' }}
        >
          {!compacta && <span className="mono" style={{ color: 'var(--cta)', minWidth: 18 }}>▶</span>}
          <span {...ES} style={{ fontSize: compacta ? 13.5 : 14, fontWeight: compacta ? 400 : 600 }}>{h.titulo}</span>
        </button>
      ))}
    </section>
  )
}

// La guía gratis en PDF (2026-12-24). Un enlace a un archivo estático: no
// guarda nada ni pide nada. Sale en la lista del curso y en la lección del lote.
function GuiaPDF({ t }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--cta)' }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{t('curso.guiaTitulo')}</div>
      <p style={{ ...TEXTO, fontSize: 12.5 }}>{t('curso.guiaDesc')}</p>
      <div>
        <a
          href={URL_GUIA}
          target="_blank"
          rel="noopener noreferrer"
          download="guia-lote-nestor-forex.pdf"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 40, padding: '0 14px', borderRadius: 10, background: 'var(--cta)', color: 'var(--cta-tinta)', fontWeight: 700, textDecoration: 'none' }}
        >
          {t('curso.guiaBoton')} ↓
        </a>
      </div>
    </div>
  )
}

function Pregunta({ q, t }) {
  const [elegida, setElegida] = useState(null)
  const ok = elegida === q.correcta
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <p style={{ ...TEXTO, color: 'var(--text)', fontWeight: 600 }}>{q.p}</p>
      {q.opciones.map((o, i) => {
        const marcada = elegida === i
        return (
          <button
            key={i}
            type="button"
            onClick={() => setElegida(i)}
            aria-pressed={marcada}
            style={{
              textAlign: 'start',
              minHeight: 40,
              padding: '8px 12px',
              borderRadius: 10,
              border: `1px solid ${marcada ? 'var(--cta)' : 'var(--border-strong)'}`,
              background: marcada ? 'var(--bg-input)' : 'none',
              color: 'var(--text)',
              cursor: 'pointer',
              font: 'inherit',
              fontSize: 13.5,
            }}
          >
            {o}
          </button>
        )
      })}
      {elegida !== null && (
        <p style={{ ...TEXTO, fontSize: 12.5, color: ok ? 'var(--cta)' : 'var(--amber)' }}>
          <strong>{ok ? t('curso.correcto') : t('curso.incorrecto')}</strong> {q.porque}
        </p>
      )}
    </div>
  )
}

// `muestra`: la lección se ve SIN suscripción (página web). No se guarda nada:
// en vez de «Marcar como terminada» sale la invitación a suscribirse, y
// «Siguiente» solo lleva a otra lección gratis (`muestra.siguiente`).
export function Leccion({ id, hecha, onTerminar, onSiguiente, onIr, t, muestra = null, mercado = null, perfil = null, onAnalizar = null, enPrueba = false }) {
  // Una lección de pago solo trae su título aquí: el cuerpo se lee de Firebase
  // (2026-12-18, la caja fuerte A), y solo lo abre un miembro aprobado.
  // En la prueba gratis se abren solo las de `EN_PRUEBA` (2026-12-19): las
  // demás ni se piden, y se dice que se abren al suscribirse.
  const pago = esPago(id)
  const soloPago = pago && enPrueba && !abiertaEnPrueba(id)
  const pagas = useLeccionesPago(pago && !soloPago, PRUEBA_EXTRA.includes(id) ? 'prueba' : 'pago')
  const cuerpo = pago ? pagas.lecciones?.[id] : LECCIONES[id]
  const [estado, setEstado] = useState(null)
  if (!cuerpo) {
    const e = soloPago ? 'soloPago' : pago ? (pagas.estado === 'listo' ? 'sinPublicar' : pagas.estado) : 'fallo'
    return (
      <article {...ES} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{LECCIONES[id]?.titulo}</h2>
        <p className="card" dir="auto" style={{ ...TEXTO, color: e === 'cargando' ? 'var(--text-muted)' : 'var(--amber)' }}>
          {t(`curso.leccion_${e}`, { n: EN_PRUEBA.length })}
        </p>
      </article>
    )
  }
  const l = cuerpo
  const sig = muestra ? muestra.siguiente : siguiente(id)
  const terminar = async () => {
    setEstado('guardando')
    const r = await onTerminar(id)
    setEstado(r?.ok ? null : r?.codigo === 'sinPermiso' ? 'sinPermiso' : 'error')
  }
  return (
    <article {...ES} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{l.titulo}</h2>
      <Parte titulo={t('curso.objetivo')} borde="var(--cta)">
        <p style={{ ...TEXTO, color: 'var(--text)' }}>{texto(l.objetivo)}</p>
      </Parte>
      <Parte titulo={t('curso.explicacion')}>
        <Parrafos lista={l.explicacion} />
      </Parte>
      <Parte titulo={t('curso.ejemplo')}>
        <Parrafos lista={l.ejemplo} />
      </Parte>
      {l.formula && (
        <Parte titulo={t('curso.formula')}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="mono" dir="ltr" style={{ fontSize: 13.5, color: 'var(--text)' }}>
              {l.formula.texto}
            </div>
            <div className="mono" dir="ltr" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {l.formula.conNumeros}
            </div>
          </div>
        </Parte>
      )}
      <Parte titulo={t('curso.noDice')} borde="var(--amber)">
        <Parrafos lista={l.noDice} />
      </Parte>
      {l.video && (
        <Parte titulo={t('curso.video')}>
          <VideoCurso video={l.video} t={t} enPrueba={enPrueba} />
        </Parte>
      )}
      <Parte titulo={t('curso.hazlo')}>
        <p style={TEXTO}>{l.hazlo.texto}</p>
        <div>
          <button type="button" className="btn-ghost" onClick={() => onIr(l.hazlo.tab)} style={{ color: 'var(--cta)', borderColor: 'var(--cta)' }}>
            {l.hazlo.boton} →
          </button>
        </div>
      </Parte>
      {id === LECCION_GUIA && <GuiaPDF t={t} />}
      {/* El ejercicio con los datos de hoy (2026-12-16), solo en las lecciones que lo tienen. */}
      <EjercicioCurso idLeccion={id} mercado={mercado} perfil={perfil} onAnalizar={muestra ? null : onAnalizar} t={t} />
      <Parte titulo={t('curso.preguntas')}>
        {l.preguntas.map((q, i) => (
          <Pregunta key={`${id}-${i}`} q={q} t={t} />
        ))}
      </Parte>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        {muestra ? (
          <p style={{ ...TEXTO, color: 'var(--text)', fontWeight: 600 }}>{t('cursoWeb.muestraFin')}</p>
        ) : hecha ? (
          <p style={{ ...TEXTO, color: 'var(--cta)', fontWeight: 600 }}>✓ {t('curso.terminada')}</p>
        ) : (
          <button
            type="button"
            onClick={terminar}
            disabled={estado === 'guardando'}
            style={{ minHeight: 44, borderRadius: 10, border: 'none', background: 'var(--cta)', color: 'var(--cta-tinta)', fontWeight: 700, font: 'inherit', cursor: 'pointer' }}
          >
            {estado === 'guardando' ? t('curso.guardando') : t('curso.marcar')}
          </button>
        )}
        {(estado === 'sinPermiso' || estado === 'error') && (
          <p style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>{t(estado === 'sinPermiso' ? 'curso.sinPermiso' : 'curso.error')}</p>
        )}
        {sig && (
          <button type="button" className="btn-ghost" onClick={() => onSiguiente(sig)}>
            {t('curso.siguiente')} → {LECCIONES[sig].titulo}
          </button>
        )}
      </div>
    </article>
  )
}

// `web`: la página del curso para computador y tableta (curso.html). La lista de
// módulos va a la izquierda y la lección a la derecha, con el ancho de lectura
// acotado. En el teléfono no se pasa y todo va en una columna, como siempre.
export default function Curso({ uid, ficha, onIr, onRecorrido, web = false, mercado = null, onAnalizar = null }) {
  const { t, idioma } = useIdioma()
  const curso = useCurso(uid, ficha)
  // ¿Está en la prueba gratis? Entonces hay lecciones que se abren al pagar.
  const enPrueba = planDe(ficha) === 'prueba'
  const cerradaAqui = (id) => enPrueba && esPago(id) && !abiertaEnPrueba(id)
  const [moduloId, setModuloId] = useState(null)
  const [leccionId, setLeccionId] = useState(null)
  const [herramientaId, setHerramientaId] = useState(null)
  const herramienta = herramientaId ? HERRAMIENTAS_APP.find((h) => h.id === herramientaId) : null

  const modulo = moduloId ? MODULOS.find((m) => m.id === moduloId) : null
  const volver = () => {
    if (herramientaId) setHerramientaId(null)
    else if (leccionId) setLeccionId(null)
    else setModuloId(null)
  }
  const abrirLeccion = (id) => {
    setHerramientaId(null)
    setModuloId(moduloDe(id)?.id || null)
    setLeccionId(id)
    window.scrollTo?.(0, 0)
  }
  const abrirHerramienta = (id) => {
    setLeccionId(null)
    setModuloId(null)
    setHerramientaId(id)
    window.scrollTo?.(0, 0)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {!web && (modulo || leccionId || herramienta) && (
          <button type="button" className="btn-ghost" onClick={volver}>
            ← {t('curso.volver')}
          </button>
        )}
        {/* En la web el título ya va en la cabecera de la página. */}
        {!web && <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{t('curso.titulo')}</h1>}
      </div>

      {/* ⚠️ PRIMERO el aviso, antes de cualquier lección. */}
      <p style={{ ...TEXTO, fontSize: 12.5, color: 'var(--text-muted)' }}>{t('curso.aviso')}</p>
      {idioma !== 'es' && <p style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>{t('curso.soloEspanol')}</p>}
      {/* Volver a ver la bienvenida (2026-12-02): solo en la lista, no dentro de una lección. */}
      {!web && onRecorrido && !modulo && !leccionId && !herramienta && (
        <button type="button" className="btn-ghost" onClick={onRecorrido} style={{ alignSelf: 'flex-start' }}>
          {t('recorrido.verOtraVez')}
        </button>
      )}

      {web ? (
        <div className="curso-web">
          <nav className="curso-web-indice" aria-label={t('curso.titulo')}>
            {MODULOS.map((m) => (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('curso.modulo', { n: m.n })} · <span className="mono" dir="ltr">{progresoModulo(curso.hechas, m).n} / {m.lecciones.length}</span>
                </div>
                <div {...ES} style={{ fontSize: 14, fontWeight: 700 }}>{m.titulo}</div>
                {m.lecciones.map((id) => {
                  const hecha = curso.hechas.includes(id)
                  const activa = id === leccionId
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => abrirLeccion(id)}
                      aria-current={activa ? 'page' : undefined}
                      style={{ textAlign: 'start', border: 'none', background: activa ? 'var(--bg-input)' : 'none', borderRadius: 8, padding: '6px 8px', color: 'var(--text)', font: 'inherit', fontSize: 13.5, cursor: 'pointer', display: 'flex', gap: 8 }}
                    >
                      <span className="mono" style={{ color: hecha ? 'var(--cta)' : 'var(--text-muted)', minWidth: 14 }}>{hecha ? '✓' : '·'}</span>
                      <span {...ES}>{LECCIONES[id].titulo}</span>
                      {cerradaAqui(id) && <span style={{ color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>· {t('curso.alSuscribirte')}</span>}
                    </button>
                  )
                })}
              </div>
            ))}
            {PROXIMOS.map((p) => (
              <div key={`p${p.n}`} style={{ fontSize: 13, color: 'var(--text-muted)', opacity: 0.7 }}>
                {t('curso.modulo', { n: p.n })} · <span {...ES}>{p.titulo}</span> · {t('curso.proximamente')}
              </div>
            ))}
            <ListaHerramientas onAbrir={abrirHerramienta} t={t} compacta />
          </nav>
          <div className="curso-web-leccion">
            {herramienta ? (
              <Herramienta key={herramienta.id} h={herramienta} onIr={onIr} t={t} enPrueba={enPrueba} />
            ) : leccionId ? (
              <Leccion key={leccionId} id={leccionId} hecha={curso.hechas.includes(leccionId)} onTerminar={curso.terminar} onSiguiente={abrirLeccion} onIr={onIr} t={t} mercado={mercado} perfil={ficha?.perfilRiesgo} onAnalizar={onAnalizar} enPrueba={enPrueba} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={TEXTO}>{t('curso.desc')}</p>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {t('curso.llevas')} <strong className="mono" dir="ltr" style={{ color: 'var(--text)' }}>{curso.hechas.length} / {TODAS.length}</strong>
                </div>
                <div>
                  <button type="button" className="btn-ghost" onClick={() => abrirLeccion(TODAS.find((id) => !curso.hechas.includes(id)) || TODAS[0])} style={{ color: 'var(--cta)', borderColor: 'var(--cta)' }}>
                    {t('curso.empezar')} →
                  </button>
                </div>
                <GuiaPDF t={t} />
              </div>
            )}
          </div>
        </div>
      ) : herramienta ? (
        <Herramienta key={herramienta.id} h={herramienta} onIr={onIr} t={t} enPrueba={enPrueba} />
      ) : leccionId ? (
        <Leccion
          key={leccionId}
          id={leccionId}
          hecha={curso.hechas.includes(leccionId)}
          onTerminar={curso.terminar}
          onSiguiente={abrirLeccion}
          onIr={onIr}
          t={t}
          mercado={mercado}
          perfil={ficha?.perfilRiesgo}
          onAnalizar={onAnalizar}
          enPrueba={enPrueba}
        />
      ) : modulo ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{t('curso.modulo', { n: modulo.n })}</div>
          <h2 {...ES} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{modulo.titulo}</h2>
          <p {...ES} style={TEXTO}>{modulo.desc}</p>
          {modulo.lecciones.map((id, i) => {
            const hecha = curso.hechas.includes(id)
            return (
              <button key={id} type="button" onClick={() => abrirLeccion(id)} className="card" style={{ textAlign: 'start', cursor: 'pointer', color: 'var(--text)', font: 'inherit', display: 'flex', gap: 10, alignItems: 'center' }}>
                <span className="mono" style={{ color: hecha ? 'var(--cta)' : 'var(--text-muted)', minWidth: 18 }}>{hecha ? '✓' : i + 1}</span>
                <span {...ES} style={{ fontSize: 14, fontWeight: 600 }}>{LECCIONES[id].titulo}</span>
                {cerradaAqui(id) && <span style={{ color: 'var(--text-muted)', fontSize: 12, marginInlineStart: 'auto', whiteSpace: 'nowrap' }}>{t('curso.alSuscribirte')}</span>}
              </button>
            )
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={TEXTO}>{t('curso.desc')}</p>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {t('curso.llevas')} <strong className="mono" dir="ltr" style={{ color: 'var(--text)' }}>{curso.hechas.length} / {TODAS.length}</strong>
          </div>
          {[...MODULOS.map((m) => ({ ...m, listo: true })), ...PROXIMOS.map((p) => ({ ...p, listo: false }))]
            .sort((a, b) => a.n - b.n)
            .map((m) =>
              m.listo ? (
                <button key={m.id} type="button" onClick={() => setModuloId(m.id)} className="card" style={{ textAlign: 'start', cursor: 'pointer', color: 'var(--text)', font: 'inherit', display: 'flex', flexDirection: 'column', gap: 4, borderColor: 'var(--cta)' }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                    <span>{t('curso.modulo', { n: m.n })}</span>
                    <span className="mono" dir="ltr">
                      {progresoModulo(curso.hechas, m).n} / {m.lecciones.length}
                    </span>
                  </span>
                  <span {...ES} style={{ fontSize: 15, fontWeight: 700 }}>{m.titulo}</span>
                  <span {...ES} style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{m.desc}</span>
                </button>
              ) : (
                <div key={`p${m.n}`} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4, opacity: 0.6 }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                    <span>{t('curso.modulo', { n: m.n })}</span>
                    <span>{t('curso.proximamente')}</span>
                  </span>
                  <span {...ES} style={{ fontSize: 14, fontWeight: 600 }}>{m.titulo}</span>
                </div>
              )
            )}
          <GuiaPDF t={t} />
          <ListaHerramientas onAbrir={abrirHerramienta} t={t} />
        </div>
      )}
    </div>
  )
}
