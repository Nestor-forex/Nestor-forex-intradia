import { useEffect, useState } from 'react'
import { useIdioma } from '../lib/i18n'
import { CORREO_SOPORTE, HORAS_RESPUESTA, MAX_TEXTO, formatoRadicado, msDe, quienEs, radicadoDe } from '../lib/soporte'
import { enviarMensaje, marcarAtendida, marcarVisto, responder, useBandejaSoporte, useConversacion } from '../lib/useSoporte'

// EL SOPORTE (2026-12-15). GEMELO.
//
// · Para la persona: su conversación privada con el administrador. La puede
//   usar también quien está pendiente o entró a la app que su plan no abre
//   (`Pendiente.jsx` y `SinPlan.jsx` la abren con `compacto`).
// · Para el administrador: la bandeja, con las que esperan respuesta arriba, y
//   cada conversación con su número de suscriptor y su correo.
//
// ⚠️ LO QUE SE PROMETE ES LO QUE SE CUMPLE: el tiempo de respuesta sale de
// `HORAS_RESPUESTA` y el correo de `CORREO_SOPORTE`, que mientras esté vacío no
// se nombra. Ninguno de los dos se escribe a mano en los textos.
//
// EL NÚMERO DE RADICADO (2026-12-24): cada solicitud lleva el suyo con la fecha
// y la hora del servidor (Ley 2439 de 2024). La persona lo ve arriba de su
// conversación y el administrador en la bandeja. El número va en `ltr` fijo:
// no es idioma.

function fechaHora(f, locale) {
  const ms = msDe(f)
  if (!ms) return ''
  return new Date(ms).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// La fecha completa, con el año: es la que acompaña al radicado.
function fechaHoraCompleta(f, locale) {
  const ms = msDe(f)
  if (!ms) return ''
  return new Date(ms).toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// En qué está la solicitud: abierta esperando respuesta, abierta y contestada,
// o atendida (cerrada).
function estadoSolicitud(ficha) {
  if (ficha?.casoAbierto !== true) return 'cerrada'
  return ficha?.pendiente === true ? 'espera' : 'contestada'
}

function Radicado({ ficha, locale, t, admin = false }) {
  const numero = radicadoDe(ficha)
  if (!numero) return null
  const estado = estadoSolicitud(ficha)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)' }}>
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.3, textTransform: 'uppercase', color: 'var(--text-muted)' }}>{t('soporte.radicado')}</span>
      <span className="mono" dir="ltr" style={{ fontSize: 16, fontWeight: 700, color: 'var(--cta)', alignSelf: 'flex-start' }}>
        {numero}
      </span>
      {fechaHoraCompleta(ficha.radicadoEl, locale) && (
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{t('soporte.recibida', { fecha: fechaHoraCompleta(ficha.radicadoEl, locale) })}</span>
      )}
      <span style={{ fontSize: 12.5, fontWeight: 700, color: estado === 'espera' ? 'var(--amber)' : 'var(--text-secondary)' }}>{t(`soporte.estado.${estado}`)}</span>
      {!admin && <span style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('soporte.radicadoNota')}</span>}
    </div>
  )
}

function boton(secundario = false, apagado = false) {
  return {
    minHeight: 44,
    padding: '0 14px',
    borderRadius: 8,
    border: secundario ? '1px solid var(--border)' : 'none',
    background: secundario ? 'none' : 'var(--cta)',
    color: secundario ? 'var(--text)' : 'var(--cta-tinta)',
    fontWeight: 700,
    fontSize: 13,
    cursor: apagado ? 'not-allowed' : 'pointer',
    opacity: apagado ? 0.6 : 1,
  }
}

function textoMotivo(t, r) {
  if (!r || r.ok) return ''
  if (r.motivo === 'largo') return t('soporte.motivo.largo', { max: r.max })
  return t(`soporte.motivo.${r.motivo}`)
}

// Los mensajes de una conversación. `propio` es quien mira: sus mensajes van a
// un lado y los del otro al otro, como en cualquier chat.
function Hilo({ mensajes, propio, locale, t }) {
  if (!mensajes.length) return <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>{t('soporte.vacio')}</p>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {mensajes.map((m, i) => {
        const mio = m.de === propio
        // Donde empieza una solicitud nueva (el primer mensaje con otro número)
        // va una raya con su radicado. El año sale de la hora del mensaje, que
        // es la misma con la que se abrió la solicitud.
        const anterior = mensajes.slice(0, i).reverse().find((x) => Number.isInteger(x.radicado))
        const abre = Number.isInteger(m.radicado) && m.radicado !== anterior?.radicado
        const ms = msDe(m.creado)
        const numero = abre ? formatoRadicado(m.radicado, ms ? new Date(ms).getUTCFullYear() : new Date().getUTCFullYear()) : null
        return (
          <div key={m.id} style={{ display: 'contents' }}>
          {numero && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--text-muted)' }}>
              <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span>{t('soporte.nuevaSolicitud')}</span>
              <span className="mono" dir="ltr">{numero}</span>
              <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>
          )}
          <div
            style={{
              alignSelf: mio ? 'flex-end' : 'flex-start',
              maxWidth: '86%',
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: mio ? 'var(--bg-input)' : 'var(--bg-elev)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.3, textTransform: 'uppercase', color: m.de === 'admin' ? 'var(--cta)' : 'var(--text-muted)' }}>
              {t(m.de === 'admin' ? 'soporte.de.admin' : mio ? 'soporte.de.tu' : 'soporte.de.usuario')}
            </span>
            {/* Lo que escribió cada uno, tal cual y en su dirección. */}
            <span dir="auto" style={{ fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {m.texto}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fechaHora(m.creado, locale) || t('soporte.enviando')}</span>
          </div>
          </div>
        )
      })}
    </div>
  )
}

// Una frase traducida con el radicado dentro: el número va en un trozo que no
// se parte en dos renglones y que no se da la vuelta en árabe.
function ConRadicado({ texto, radicado }) {
  const i = texto.indexOf(radicado)
  if (i < 0) return texto
  return (
    <>
      {texto.slice(0, i)}
      <bdi className="mono" style={{ whiteSpace: 'nowrap' }}>{radicado}</bdi>
      {texto.slice(i + radicado.length)}
    </>
  )
}

function Escribir({ t, etiqueta, onEnviar }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    setEnviando(true)
    const r = await onEnviar(texto)
    setEnviando(false)
    setEstado(r)
    if (r.ok) setTexto('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <textarea
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          setEstado(null)
        }}
        rows={4}
        maxLength={MAX_TEXTO}
        dir="auto"
        aria-label={etiqueta}
        placeholder={etiqueta}
        style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text)', fontSize: 14, lineHeight: 1.5, resize: 'vertical' }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" onClick={enviar} disabled={enviando || !texto.trim()} style={boton(false, enviando || !texto.trim())}>
          {t(enviando ? 'soporte.enviandoBoton' : 'soporte.enviar')}
        </button>
        <span className="mono" dir="ltr" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {texto.length}/{MAX_TEXTO}
        </span>
      </div>
      {estado && (
        <span style={{ fontSize: 12.5, color: estado.ok ? 'var(--text-secondary)' : 'var(--amber)' }}>
          {estado.ok ? (estado.radicado ? <ConRadicado texto={t(estado.nuevo ? 'soporte.enviadoNuevo' : 'soporte.enviadoMismo', { radicado: estado.radicado })} radicado={estado.radicado} /> : t('soporte.enviado')) : textoMotivo(t, estado)}
        </span>
      )}
    </div>
  )
}

// ─── La vista de la persona ─────────────────────────────────────────────────
function Persona({ uid, email, compacto }) {
  const { t, locale } = useIdioma()
  const { mensajes, ficha, cargando, fallo } = useConversacion(uid)

  // Si ya está mirando la respuesta, no hace falta mandarle el aviso al celular.
  useEffect(() => {
    if (uid && ficha?.avisoUsuario === true) marcarVisto(uid)
  }, [uid, ficha?.avisoUsuario])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {!compacto && <h2 style={{ margin: 0, fontSize: 18 }}>{t('soporte.titulo')}</h2>}
      <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{t('soporte.intro', { horas: HORAS_RESPUESTA })}</p>
      <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('soporte.notaAvisos')}</p>
      {CORREO_SOPORTE && (
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {t('soporte.correo')}{' '}
          <span className="mono" dir="ltr" style={{ color: 'var(--text-secondary)' }}>
            {CORREO_SOPORTE}
          </span>
        </p>
      )}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {radicadoDe(ficha) ? (
          <Radicado ficha={ficha} locale={locale} t={t} />
        ) : (
          !cargando && <span style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('soporte.antesDeEscribir')}</span>
        )}
        {cargando ? (
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('soporte.cargando')}</span>
        ) : fallo ? (
          <span style={{ fontSize: 13, color: 'var(--amber)' }}>{t('soporte.motivo.error')}</span>
        ) : (
          <Hilo mensajes={mensajes} propio="usuario" locale={locale} t={t} />
        )}
        <Escribir t={t} etiqueta={t('soporte.placeholder')} onEnviar={(texto) => enviarMensaje({ uid, email, texto })} />
      </div>
    </div>
  )
}

// ─── La bandeja del administrador ───────────────────────────────────────────
function Conversacion({ conv, usuarios, onVolver }) {
  const { t, locale } = useIdioma()
  const { mensajes, cargando } = useConversacion(conv.uid)
  const q = quienEs(conv, usuarios)
  const [estado, setEstado] = useState(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <button type="button" onClick={onVolver} style={{ ...boton(true), alignSelf: 'flex-start' }}>
        {t('soporte.volver')}
      </button>
      <Identidad q={q} />
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Radicado ficha={conv} locale={locale} t={t} admin />
        {cargando ? (
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('soporte.cargando')}</span>
        ) : (
          <Hilo mensajes={mensajes} propio="admin" locale={locale} t={t} />
        )}
        <Escribir t={t} etiqueta={t('soporte.responder')} onEnviar={(texto) => responder({ uid: conv.uid, texto })} />
        {(conv.pendiente === true || conv.casoAbierto === true) && (
          <button
            type="button"
            onClick={async () => setEstado(await marcarAtendida(conv.uid))}
            style={{ ...boton(true), alignSelf: 'flex-start' }}
          >
            {t('soporte.marcarAtendida')}
          </button>
        )}
        {estado && !estado.ok && <span style={{ fontSize: 12.5, color: 'var(--amber)' }}>{textoMotivo(t, estado)}</span>}
      </div>
    </div>
  )
}

// Quién es: el número de suscriptor si ya lo tiene, y el correo siempre. Los
// dos van en `ltr` fijo: no son idioma.
function Identidad({ q }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
        {q.numero && (
          <span className="mono" dir="ltr" style={{ fontWeight: 700, color: 'var(--cta)' }}>
            {q.numero}
          </span>
        )}
        {q.nombre && <span style={{ fontWeight: 600 }}>{q.nombre}</span>}
        {q.radicado && (
          <span className="mono" dir="ltr" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {q.radicado}
          </span>
        )}
      </span>
      <span className="mono" dir="ltr" style={{ fontSize: 12, color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>
        {q.email}
      </span>
    </div>
  )
}

function Bandeja({ usuarios }) {
  const { t, locale } = useIdioma()
  const { lista, cargando, pendientes } = useBandejaSoporte(true)
  const [abierta, setAbierta] = useState(null)

  const conv = abierta ? lista.find((c) => c.uid === abierta) : null
  if (conv) return <Conversacion conv={conv} usuarios={usuarios} onVolver={() => setAbierta(null)} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t('soporte.titulo')}</h2>
      <p style={{ margin: 0, fontSize: 13.5, color: pendientes ? 'var(--amber)' : 'var(--text-secondary)', fontWeight: pendientes ? 700 : 400 }}>
        {pendientes ? t('soporte.bandejaPendientes', { n: pendientes }) : t('soporte.bandejaAlDia')}
      </p>
      <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('soporte.bandejaNota', { horas: HORAS_RESPUESTA })}</p>
      {cargando && <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('soporte.cargando')}</span>}
      {!cargando && !lista.length && <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('soporte.bandejaVacia')}</span>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {lista.map((c) => (
          <button
            key={c.uid}
            type="button"
            onClick={() => setAbierta(c.uid)}
            className="card"
            style={{ textAlign: 'start', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, color: 'var(--text)', borderColor: c.pendiente === true ? 'oklch(0.4 0.06 85)' : undefined }}
          >
            <Identidad q={quienEs(c, usuarios)} />
            <span dir="auto" style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45, overflowWrap: 'anywhere' }}>
              {c.ultimoTexto}
            </span>
            <span style={{ fontSize: 11.5, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: c.pendiente === true ? 'var(--amber)' : 'var(--text-muted)' }}>
                {radicadoDe(c) ? t(`soporte.estado.${estadoSolicitud(c)}`) : t(c.pendiente === true ? 'soporte.sinContestar' : 'soporte.contestada')}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>{fechaHora(c.ultimoEl, locale)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Soporte({ uid, email, esAdmin, usuarios, compacto = false }) {
  if (esAdmin) return <Bandeja usuarios={usuarios} />
  return <Persona uid={uid} email={email} compacto={compacto} />
}
