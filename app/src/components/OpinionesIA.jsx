import { useIdioma } from '../lib/i18n'
import { APP } from '../lib/identidad'
import { cifras } from '../lib/opinionesIA'
import { useResumenOpiniones } from '../lib/useOpinionesIA'
import AvisoSombra from './AvisoSombra'
import TarjetaPlegable from './TarjetaPlegable'

// LAS OPINIONES DE LA IA, MEDIDAS Y A LA VISTA (2026-12-06).
//
// Néstor decidió el 2026-11-14 que la medición de Qwen va A LA VISTA, no en la
// sombra, y el 2026-12-06 que sus opiniones de dirección se enseñan «rotuladas
// y medidas». Esta tarjeta es la segunda mitad: lo que dijo la IA y si acertó.
//
// ⚠️ EL AVISO VA ANTES DE CUALQUIER NÚMERO: una opinión de la IA no es una señal
// de la app, y todas se miden con la misma vara (1:1, así que hace falta más
// del 50 % para no perder).
//
// ⚠️ Lleva `AvisoSombra`: con pocas resueltas el porcentaje no significa nada,
// igual que el de las reglas en pruebas, y el aviso dice cuántas faltan.
//
// ⚠️ El acierto NO va de color; el resultado en R sí (es lo que significa algo
// en plata). Misma decisión que el Diario.
//
// ⚠️ No dice de quién es cada opinión: el resumen que publica el robot no lo
// lleva.
//
// Es GEMELO.
const N = ({ children, color }) => (
  <span className="mono" dir="ltr" style={{ fontWeight: 700, color: color ?? 'var(--text-primary)' }}>
    {children}
  </span>
)

export default function OpinionesIA() {
  const { t, locale } = useIdioma()
  // Una sola lectura al abrir el Historial: cambia como mucho cada 15 minutos.
  const r = useResumenOpiniones()
  const res = r.datos?.[APP] ?? null
  const c = cifras(res)

  const TXT = { margin: 0, fontSize: 12.5, lineHeight: 1.55, color: 'var(--text-secondary)' }
  const ROT = { fontSize: 11, color: 'var(--text-muted)' }
  const celda = (rotulo, valor) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={ROT}>{rotulo}</span>
      {valor}
    </div>
  )
  const signo = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toFixed(1)} R`
  const colorR = (x) => (x > 0 ? 'var(--green)' : x < 0 ? 'var(--red)' : 'var(--text-primary)')
  const fecha = typeof r.datos?.actualizadoEl === 'string' ? new Date(r.datos.actualizadoEl) : null

  let cuerpo
  if (r.estado === 'cargando') cuerpo = <p style={TXT}>{t('opIA.cargando')}</p>
  else if (r.estado === 'fallo') cuerpo = <p style={{ ...TXT, color: 'var(--amber)' }}>{t('opIA.fallo')}</p>
  else if (!res || !res.anotadas) cuerpo = <p style={TXT}>{t('opIA.vacio')}</p>
  else {
    const tareas = ['libre', 'escenarios'].filter((k) => res.porTarea?.[k] && res.porTarea[k].ganadas + res.porTarea[k].perdidas > 0)
    // Con internet y sin internet, cada una por su lado (2026-12-07). Los dos
    // renglones salen aunque uno esté en cero: esconderlo dejaría solo el que
    // parece decir algo.
    const red = res.porInternet && ['con', 'sin'].some((k) => res.porInternet[k] && res.porInternet[k].ganadas + res.porInternet[k].perdidas > 0)
    cuerpo = (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {celda(t('opIA.anotadas'), <N>{res.anotadas}</N>)}
          {celda(t('opIA.abiertas'), <N>{res.abiertas}</N>)}
          {celda(t('opIA.resueltas'), <N>{c.resueltas}</N>)}
          {celda(t('opIA.acertadas'), <N>{res.ganadas}</N>)}
          {celda(t('opIA.falladas'), <N>{res.perdidas}</N>)}
          {celda(
            t('opIA.acierto'),
            <N>{c.acierto === null ? '—' : `${c.acierto} %${c.margen !== null ? ` ±${c.margen}` : ''}`}</N>
          )}
          {celda(t('opIA.resultado'), <N color={colorR(res.sumaR)}>{signo(res.sumaR)}</N>)}
          {celda(t('opIA.empatar'), <N>{`> ${c.empatar} %`}</N>)}
          {celda(t('opIA.descartadas'), <N>{res.descartadas}</N>)}
        </div>
        <AvisoSombra ops={c.resueltas} />
        {tareas.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={ROT}>{t('opIA.porTarea')}</span>
            {tareas.map((k) => {
              const g = res.porTarea[k].ganadas
              const p = res.porTarea[k].perdidas
              return (
                <p key={k} style={TXT}>
                  {t(`opIA.tarea.${k}`)}: <N>{`${g}/${g + p}`}</N> · <N>{`${Math.round((g / (g + p)) * 100)} %`}</N>
                </p>
              )
            })}
          </div>
        )}
        {red && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={ROT}>{t('opIA.porInternet.titulo')}</span>
            {['sin', 'con'].map((k) => {
              const g = res.porInternet[k]?.ganadas ?? 0
              const p = res.porInternet[k]?.perdidas ?? 0
              const cc = cifras({ ganadas: g, perdidas: p })
              return (
                <p key={k} style={TXT}>
                  {t(`opIA.porInternet.${k}`)}: <N>{`${g}/${g + p}`}</N>
                  {cc?.acierto !== null && cc?.acierto !== undefined && (
                    <>
                      {' · '}
                      <N>{`${cc.acierto} %${cc.margen !== null ? ` ±${cc.margen}` : ''}`}</N>
                    </>
                  )}
                </p>
              )
            })}
          </div>
        )}
        {Array.isArray(res.recientes) && res.recientes.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={ROT}>{t('opIA.recientes')}</span>
            {res.recientes.map((x, i) => (
              <p key={i} style={{ ...TXT, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <N>{`${x.par} ${t(`lado.${x.lado}`)}`}</N>
                <span>{t(`opIA.estado.${x.estado}`)}</span>
                <span style={ROT}>
                  {t(`opIA.tarea.${x.tarea}`)}
                  {x.internet ? ` · ${t('opIA.porInternet.con')}` : ''} · <bdi dir="ltr">{x.vela}</bdi>
                </span>
              </p>
            ))}
          </div>
        )}
        {fecha && !Number.isNaN(fecha.getTime()) && (
          <p style={{ ...TXT, fontSize: 11, color: 'var(--text-muted)' }}>
            {t('opIA.actualizado', { t: fecha.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) })}
          </p>
        )}
      </>
    )
  }

  return (
    <TarjetaPlegable titulo={t('opIA.titulo')} desc={t('opIA.desc')} paraQue={t('opIA.paraQue')}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ ...TXT, color: 'var(--amber)' }}>{t('opIA.aviso')}</p>
        {cuerpo}
        <p style={{ ...TXT, fontSize: 11.5, color: 'var(--text-muted)' }}>{t('opIA.pie')}</p>
      </div>
    </TarjetaPlegable>
  )
}
