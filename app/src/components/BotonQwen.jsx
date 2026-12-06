import { useT } from '../lib/i18n'
import { useQwen } from '../lib/useQwen'
import RespuestaQwen from './RespuestaQwen'

// «EXPLÍCAMELO CON QWEN» (2026-12-06).
//
// Va dentro de «¿Qué significa?» del calendario, las tasas y el COT, y debajo
// de cada noticia de los bancos centrales. Lo pidió Néstor el 2026-11-13: «si
// el suscriptor no entiende las noticias, Qwen se la pueda explicar en
// términos sencillos».
//
// ⚠️ La primera persona que pide una explicación gasta una de sus consultas del
// día; a las demás se les entrega guardada y no les cuenta (la caja del puente,
// elegida por Néstor el 2026-12-06). Por eso el botón no avisa de que gasta:
// puede no gastar. Lo dice la respuesta.
//
// Es GEMELO.
export default function BotonQwen({ datos }) {
  const t = useT()
  const q = useQwen()
  if (!datos) return null
  const abierto = q.estado !== 'quieto'
  return (
    <div>
      <button
        type="button"
        disabled={q.estado === 'pensando'}
        onClick={() => (abierto && q.estado !== 'pensando' ? q.cerrar() : q.preguntar('explica', datos))}
        style={{
          font: 'inherit',
          fontSize: 11.5,
          fontWeight: 600,
          color: 'var(--cta-tinta)',
          background: 'var(--cta)',
          border: '1px solid var(--cta)',
          borderRadius: 999,
          padding: '3px 10px',
          cursor: q.estado === 'pensando' ? 'wait' : 'pointer',
        }}
      >
        {abierto && q.estado !== 'pensando' ? t('qwen.cerrar') : t('qwen.boton')}
      </button>
      <RespuestaQwen q={q} tarea="explica" />
    </div>
  )
}
