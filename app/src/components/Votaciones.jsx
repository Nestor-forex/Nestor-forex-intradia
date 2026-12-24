import { useState } from 'react'
import { useT } from '../lib/i18n'
import { useVotaciones } from '../lib/useVotaciones'
import { CLASES_VOTACION, FORMAS_PAGO, MAX_MINIMO, MAX_PRECIO_VOT, MAX_TEXTO_VOT, MAX_TITULO_VOT, puedeVotar, resultadoVotacion } from '../lib/votaciones'

// Las votaciones (2026-12-24), dentro de Comunidad.
//
// ⚠️ Lo que no hay que ablandar:
//   · cada votación dice QUÉ HACE y QUÉ NO HACE la mejora, y ningún texto
//     promete que haga ganar más;
//   · quien vota lo decide `puedeVotar` (planes de pago, fundadores incluidos).
//     Quien está en la prueba la ve y no vota;
//   · se ve cuántos votaron cada cosa, nunca quién. Solo el administrador ve
//     quiénes quieren un complemento, para activárselo;
//   · los fundadores reciben todas las mejoras; el aumento mínimo solo se les
//     cobra si lo aceptan;
//   · ⚠️ ninguna mejora le sube la mensualidad a quien no la pide: un
//     complemento se hace solo si se llega a su mínimo, y una mejora general
//     dice quién la paga y su voto decide qué se hace primero. Ningún texto
//     invita a irse por no estar de acuerdo.

const TEXTO = { fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }
const CAMPO = { width: '100%', boxSizing: 'border-box' }

function boton(activo, secundario) {
  return {
    minHeight: 40,
    padding: '0 16px',
    borderRadius: 8,
    border: secundario ? '1px solid var(--border)' : `1px solid ${activo ? 'var(--cta)' : 'var(--border)'}`,
    background: activo ? 'var(--cta)' : 'transparent',
    color: activo ? 'var(--cta-tinta)' : 'var(--text-primary)',
    fontSize: 13.5,
    fontWeight: 700,
    cursor: 'pointer',
  }
}

const usd = (n) => (Number.isFinite(n) ? n.toFixed(2) : '—')

function Votacion({ v, perfil, esAdmin, acciones }) {
  const t = useT()
  const [estado, setEstado] = useState(null)
  const [lista, setLista] = useState(null)
  const puede = puedeVotar(perfil)
  const res = resultadoVotacion(v, v.cuenta)
  const comp = v.clase === 'complemento'
  const votar = async (voto) => setEstado(await acciones.votar(v.id, voto))
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
        <div style={{ fontSize: 14, fontWeight: 700 }} dir="auto">{v.titulo}</div>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: v.abierta ? 'var(--cta)' : 'var(--text-muted)' }}>{v.abierta ? t('votacion.abierta') : t('votacion.cerrada')}</span>
      </div>
      <p style={TEXTO}>{v.clase === 'complemento' ? t('votacion.claseComplemento') : t('votacion.claseGeneral')}</p>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{t('votacion.que')}</div>
        <p style={{ ...TEXTO, whiteSpace: 'pre-line' }} dir="auto">{v.que}</p>
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{t('votacion.noHace')}</div>
        <p style={{ ...TEXTO, whiteSpace: 'pre-line' }} dir="auto">{v.noHace}</p>
      </div>
      {comp ? (
        <>
          <p style={{ ...TEXTO, color: 'var(--text-primary)', fontWeight: 600 }}>{t('votacion.precio', { p: usd(v.precioMes) })}</p>
          <p style={TEXTO}>{v.precioFundador > 0 ? t('votacion.fundador', { p: usd(v.precioFundador) }) : t('votacion.fundadorGratis')}</p>
          {res.minimo != null && <p style={TEXTO}>{t('votacion.minimo', { n: res.minimo })}</p>}
        </>
      ) : (
        <p style={{ ...TEXTO, color: 'var(--text-primary)', fontWeight: 600 }}>
          {v.pago === 'nuevos' ? t('votacion.pagoNuevos', { p: usd(v.precioMes) }) : v.pago === 'espera' ? t('votacion.pagoEspera') : t('votacion.pagoDesarrollador')}
        </p>
      )}
      <p style={TEXTO}>{comp ? t('votacion.siComplemento') : t('votacion.siGeneral')}</p>

      {v.abierta && puede && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" style={boton(v.miVoto === 'si')} onClick={() => votar('si')}>{t('votacion.quiero')}</button>
          <button type="button" style={boton(v.miVoto === 'no')} onClick={() => votar('no')}>{t('votacion.noQuiero')}</button>
        </div>
      )}
      {v.abierta && !puede && <p style={{ ...TEXTO, color: 'var(--amber)' }}>{t('votacion.soloPago')}</p>}
      {v.miVoto && <p style={TEXTO}>{v.miVoto === 'si' ? t('votacion.tuVotoSi') : t('votacion.tuVotoNo')}{v.abierta ? ` ${t('votacion.puedesCambiar')}` : ''}</p>}
      {estado === 'sinPermiso' && <p style={{ ...TEXTO, color: 'var(--red)' }}>{t('votacion.sinPermiso')}</p>}
      {estado === 'error' && <p style={{ ...TEXTO, color: 'var(--red)' }}>{t('votacion.fallo')}</p>}

      <p style={{ ...TEXTO, color: 'var(--text-primary)' }}>{t('votacion.cuenta', { si: v.cuenta.si, no: v.cuenta.no })}</p>
      {comp && res.minimo != null && <p style={{ ...TEXTO, color: 'var(--text-primary)' }}>{t('votacion.llevan', { si: res.interesados, n: res.minimo })}</p>}
      {!v.abierta && comp && res.minimo != null && <p style={{ ...TEXTO, fontWeight: 700 }}>{res.seHace ? t('votacion.seHace') : t('votacion.noSeHace')}</p>}
      {!v.abierta && !comp && <p style={{ ...TEXTO, fontWeight: 700 }}>{res.prioridad ? t('votacion.aprobada') : t('votacion.noAprobada')}</p>}

      {esAdmin && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          {v.abierta && <button type="button" style={boton(false, true)} onClick={() => acciones.cerrar(v.id)}>{t('votacion.cerrar')}</button>}
          <button type="button" style={boton(false, true)} onClick={async () => setLista(await acciones.quienes(v))}>{t('votacion.verQuienes')}</button>
        </div>
      )}
      {esAdmin && lista && (
        lista.length ? (
          <ul style={{ ...TEXTO, paddingInlineStart: 18 }}>
            {lista.map((p) => (
              <li key={p.uid}>{p.numero ? `${p.numero} · ` : ''}{p.nombre || p.uid}{p.email ? ` · ${p.email}` : ''}{p.fundador ? ` · ${t('votacion.esFundador')}` : ''}</li>
            ))}
          </ul>
        ) : <p style={TEXTO}>{t('votacion.nadie')}</p>
      )}
    </div>
  )
}

const VACIO = { titulo: '', que: '', noHace: '', clase: 'complemento', precioMes: '', precioFundador: '', minimo: '', pago: 'desarrollador' }
const numero = (x) => (x === '' ? NaN : Number(x))

function Abrir({ abrir }) {
  const t = useT()
  const [d, setD] = useState(VACIO)
  const [estado, setEstado] = useState(null)
  const cambiar = (k) => (e) => { setD({ ...d, [k]: e.target.value }); setEstado(null) }
  const comp = d.clase === 'complemento'
  const enviar = async () => {
    const datos = comp
      ? { ...d, precioMes: numero(d.precioMes), precioFundador: numero(d.precioFundador), minimo: numero(d.minimo), pago: undefined }
      : { ...d, precioMes: d.pago === 'nuevos' ? numero(d.precioMes) : 0, precioFundador: 0, minimo: undefined }
    const r = await abrir(datos)
    setEstado(r)
    if (r === 'ok') setD(VACIO)
  }
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 14, fontWeight: 700 }}>{t('votacion.nueva')}</div>
      <p style={TEXTO}>{t('votacion.nuevaAyuda')}</p>
      <input className="field" style={CAMPO} maxLength={MAX_TITULO_VOT} placeholder={t('votacion.campoTitulo')} value={d.titulo} onChange={cambiar('titulo')} />
      <textarea className="field" style={CAMPO} rows={3} maxLength={MAX_TEXTO_VOT} placeholder={t('votacion.campoQue')} value={d.que} onChange={cambiar('que')} />
      <textarea className="field" style={CAMPO} rows={3} maxLength={MAX_TEXTO_VOT} placeholder={t('votacion.campoNoHace')} value={d.noHace} onChange={cambiar('noHace')} />
      <select className="field" style={CAMPO} value={d.clase} onChange={cambiar('clase')}>
        {CLASES_VOTACION.map((c) => <option key={c} value={c}>{c === 'complemento' ? t('votacion.claseComplemento') : t('votacion.claseGeneral')}</option>)}
      </select>
      {comp ? (
        <>
          <input className="field" style={CAMPO} type="number" min="0" max={MAX_PRECIO_VOT} step="0.01" placeholder={t('votacion.campoPrecio')} value={d.precioMes} onChange={cambiar('precioMes')} />
          <input className="field" style={CAMPO} type="number" min="0" max={MAX_PRECIO_VOT} step="0.01" placeholder={t('votacion.campoPrecioFundador')} value={d.precioFundador} onChange={cambiar('precioFundador')} />
          <input className="field" style={CAMPO} type="number" min="1" max={MAX_MINIMO} step="1" placeholder={t('votacion.campoMinimo')} value={d.minimo} onChange={cambiar('minimo')} />
        </>
      ) : (
        <>
          <label style={{ fontSize: 12, fontWeight: 700 }}>{t('votacion.campoPago')}</label>
          <select className="field" style={CAMPO} value={d.pago} onChange={cambiar('pago')}>
            {FORMAS_PAGO.map((f) => <option key={f} value={f}>{t(`votacion.opcion.${f}`)}</option>)}
          </select>
          {d.pago === 'nuevos' && <input className="field" style={CAMPO} type="number" min="0" max={MAX_PRECIO_VOT} step="0.01" placeholder={t('votacion.campoPrecioNuevos')} value={d.precioMes} onChange={cambiar('precioMes')} />}
        </>
      )}
      <button type="button" style={{ ...boton(true), alignSelf: 'flex-start' }} onClick={enviar}>{t('votacion.abrir')}</button>
      {estado === 'ok' && <p style={{ ...TEXTO, color: 'var(--cta)' }}>{t('votacion.abiertaOk')}</p>}
      {estado && estado !== 'ok' && <p style={{ ...TEXTO, color: 'var(--red)' }}>{estado === 'sinPermiso' ? t('votacion.sinPermiso') : t('votacion.revisar')}</p>}
    </div>
  )
}

export default function Votaciones({ uid, esAdmin, perfil }) {
  const t = useT()
  const v = useVotaciones(uid)
  const abiertas = v.lista.filter((x) => x.abierta)
  const cerradas = v.lista.filter((x) => !x.abierta)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{t('votacion.titulo')}</div>
        <p style={TEXTO}>{t('votacion.explica')}</p>
        {!v.cargando && !abiertas.length && <p style={TEXTO}>{t('votacion.sinAbiertas')}</p>}
      </div>
      {esAdmin && <Abrir abrir={v.abrir} />}
      {abiertas.map((x) => <Votacion key={x.id} v={x} perfil={perfil} esAdmin={esAdmin} acciones={v} />)}
      {cerradas.slice(0, 5).map((x) => <Votacion key={x.id} v={x} perfil={perfil} esAdmin={esAdmin} acciones={v} />)}
    </div>
  )
}
