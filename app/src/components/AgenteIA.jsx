import { useIdioma } from '../lib/i18n'
import { APP } from '../lib/identidad'
import { cifrasAgente } from '../lib/agenteIA'
import { useResumenAgente } from '../lib/useAgenteIA'
import AvisoSombra from './AvisoSombra'
import TarjetaPlegable from './TarjetaPlegable'

// EL AGENTE DE IA QUE DECIDE SOLO, A LA VISTA (2026-12-07).
//
// Cada día el Asistente Nestor recibe los datos de la app y decide SOLO en qué
// pares entraría y hacia dónde, o que en ninguno. Esta tarjeta enseña si
// acierta. Ver `src/lib/agenteIA.js`.
//
// ⚠️ EL AVISO VA ANTES DE CUALQUIER NÚMERO: es un experimento, no una señal, y
// todas sus operaciones se miden con la misma vara (1:1).
//
// ⚠️ Lleva `AvisoSombra`: con pocas resueltas el porcentaje no significa nada.
//
// ⚠️ Los días sin operar salen con su número: si solo se contaran los días con
// operaciones, no se vería cuántas veces prefirió quedarse fuera.
//
// ⚠️ Los textos que ya existen para las opiniones de la IA (`opIA.*`: acertadas,
// estado…) se REUSAN: dos traducciones de lo mismo se separarían.
//
// Es GEMELO.
const N = ({ children, color }) => (
  <span className="mono" dir="ltr" style={{ fontWeight: 700, color: color ?? 'var(--text-primary)' }}>
    {children}
  </span>
)

export default function AgenteIA() {
  const { t, locale } = useIdioma()
  const r = useResumenAgente()
  const res = r.datos?.[APP] ?? null
  const c = cifrasAgente(res)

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
  if (r.estado === 'cargando') cuerpo = <p style={TXT}>{t('agIA.cargando')}</p>
  else if (r.estado === 'fallo') cuerpo = <p style={{ ...TXT, color: 'var(--amber)' }}>{t('agIA.fallo')}</p>
  else if (!res || !res.dias) cuerpo = <p style={TXT}>{t('agIA.vacio')}</p>
  else {
    const u = res.ultimoDia
    cuerpo = (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {celda(t('agIA.dias'), <N>{res.dias}</N>)}
          {celda(t('agIA.sinOperar'), <N>{res.diasSinOperar}</N>)}
          {celda(t('agIA.noValidos'), <N>{res.diasNoValidos}</N>)}
          {celda(t('opIA.anotadas'), <N>{res.anotadas}</N>)}
          {celda(t('opIA.abiertas'), <N>{res.abiertas}</N>)}
          {celda(t('opIA.resueltas'), <N>{c.resueltas}</N>)}
          {celda(t('opIA.acertadas'), <N>{res.ganadas}</N>)}
          {celda(t('opIA.falladas'), <N>{res.perdidas}</N>)}
          {celda(t('opIA.acierto'), <N>{c.acierto === null ? '—' : `${c.acierto} %${c.margen !== null ? ` ±${c.margen}` : ''}`}</N>)}
          {celda(t('opIA.resultado'), <N color={colorR(res.sumaR)}>{signo(res.sumaR)}</N>)}
          {celda(t('opIA.empatar'), <N>{`> ${c.empatar} %`}</N>)}
          {celda(t('opIA.descartadas'), <N>{res.descartadas}</N>)}
        </div>
        <AvisoSombra ops={c.resueltas} />
        {u && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={ROT}>
              {t('agIA.ultimoDia')} · <bdi dir="ltr">{u.vela || u.dia}</bdi>
            </span>
            <p style={TXT}>{!u.valida ? t('agIA.diaNoValido') : u.n === 0 ? t('agIA.diaNinguna') : t('agIA.diaConOps', { n: u.n })}</p>
            {u.resumen && (
              <p lang="es" dir="ltr" style={{ ...TXT, fontStyle: 'italic' }}>
                «{u.resumen}»
              </p>
            )}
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
                  <bdi dir="ltr">{x.vela}</bdi>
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
    <TarjetaPlegable titulo={t('agIA.titulo')} desc={t('agIA.desc')} paraQue={t('agIA.paraQue')}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ ...TXT, color: 'var(--amber)' }}>{t('agIA.aviso')}</p>
        {cuerpo}
        <p style={{ ...TXT, fontSize: 11.5, color: 'var(--text-muted)' }}>{t('agIA.pie')}</p>
      </div>
    </TarjetaPlegable>
  )
}
