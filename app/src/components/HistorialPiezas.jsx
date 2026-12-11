import { TEXTO } from '../lib/historialEstilos'

// Las piezas que comparten las dos vistas del Historial —«Señales de la app» y
// «Experimentos»— desde el 2026-12-07. Viven aquí para que el mismo bloque de
// números, la misma etiqueta y la misma fila no existan dos veces.

const COLOR = {
  ganada: 'var(--green)',
  perdida: 'var(--red)',
  abierta: 'var(--text-muted)',
  caducada: 'var(--text-muted)',
}

export function Resumen({ resumen, t }) {
  const { todas, exactas, aproximadas } = resumen

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, textAlign: 'center' }}>
        <Dato
          valor={todas.acierto === null ? '—' : `${todas.acierto}%`}
          etiqueta={t('historial.acierto')}
        />
        <Dato valor={todas.total || '—'} etiqueta={t('historial.operaciones')} />
        <Dato
          valor={todas.total ? `${todas.pips >= 0 ? '+' : ''}${todas.pips}` : '—'}
          etiqueta={t('historial.pips')}
          color={todas.total ? (todas.pips >= 0 ? 'var(--green)' : 'var(--red)') : undefined}
        />
      </div>

      {!todas.total && <p style={{ ...TEXTO, margin: 0 }}>{t('historial.sinJuzgar')}</p>}

      {/* El aviso solo aparece si de verdad hay algún cruce contado: si todas
          las operaciones son de pares contra el dólar, las cuentas son
          exactas y sacar la advertencia solo confundiría. */}
      {aproximadas > 0 && (
        <>
          <p style={{ ...TEXTO, margin: 0, fontSize: 11.5 }}>{t('historial.avisoCruces')}</p>
          {exactas.total > 0 && (
            <div style={{ ...TEXTO, margin: 0, fontWeight: 600 }}>
              {t('historial.soloExactas')}: {exactas.acierto}% ({exactas.ganadas}/{exactas.total})
            </div>
          )}
        </>
      )}
    </div>
  )
}

export function Dato({ valor, etiqueta, color }) {
  return (
    <div style={{ flex: 1 }}>
      <div className="mono" dir="ltr" style={{ fontSize: 20, fontWeight: 700, color: color || 'var(--text)' }}>
        {valor}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{etiqueta}</div>
    </div>
  )
}

export function Fila({ f, t, locale }) {
  const estado = f.resultado
  const fecha = new Date(f.vistoEl).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="card" style={{ padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <div className="mono" dir="ltr" style={{ fontSize: 13.5, fontWeight: 700 }}>
          {f.par} {t('lado.' + f.lado)}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: COLOR[estado] }}>
          {t('historial.' + estado)}
          {typeof f.pips === 'number' && (
            <span className="mono" dir="ltr" style={{ marginInlineStart: 6 }}>
              {f.pips >= 0 ? '+' : ''}
              {f.pips}
            </span>
          )}
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
        {fecha} · R/B 1:{f.rr}
        {/* Se marca la operación concreta, no solo el resumen: si alguien
            mira una fila suelta también tiene que saber si es aproximada. */}
        {f.exacto === false && ' ·  ~'}
      </div>
    </div>
  )
}

// Las dos mitades de la app, una línea cada una: operaciones, acertadas y
// pips. Compacto a propósito — son partes del número de arriba, no bloques
// independientes, y darles el mismo tamaño que aquél haría pensar que son
// tres reglas distintas.
//
// ⚠️ El acierto NO se pinta de color y los pips SÍ, que es la regla de toda la
// app: está medido aquí mismo que se puede acertar más y perder dinero, así
// que pintar el porcentaje de verde afirmaría algo que el número no dice. El
// dinero sí significa algo en plata.
//
// ⚠️ Un grupo con CERO operaciones se sigue enseñando. Esconderlo dejaría en
// pantalla solo lo que parece significar algo, que es cómo se fabrica un
// espejismo — la misma decisión que en `Diagnostico`.
export function Desglose({ filas, t }) {
  return (
    <div className="card" style={{ padding: '4px 12px' }}>
      {filas.map(([clave, c]) => (
        <div
          key={clave}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 8,
            padding: '8px 0',
            borderTop: '1px solid var(--border)',
          }}
        >
          <span style={{ fontSize: 12.5, flex: 1, minWidth: 0 }}>{t(clave)}</span>
          {/* ⚠️ El total NO se repite: «6/27» ya lleva las 27 operaciones
              dentro. La primera versión ponía «27 ops» al lado y el mismo
              número salía dos veces en la misma fila — se vio en la captura,
              no compilando. */}
          <span className="mono" dir="ltr" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 96, textAlign: 'end' }}>
            {c.acierto === null ? `0 ${t('historial.ops')}` : `${c.ganadas}/${c.total} · ${c.acierto}%`}
          </span>
          <span
            className="mono"
            dir="ltr"
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              minWidth: 46,
              textAlign: 'end',
              color: !c.total ? 'var(--text-muted)' : c.pips >= 0 ? 'var(--green)' : 'var(--red)',
            }}
          >
            {c.total ? `${c.pips >= 0 ? '+' : ''}${c.pips}` : '—'}
          </span>
        </div>
      ))}
    </div>
  )
}

// La etiqueta ámbar que marca un experimento. Ámbar y no verde ni rojo: no
// dice si va bien o mal, dice «esto está en pruebas».
export function Etiqueta({ children }) {
  // ⚠️ SIN `dir`: lo que va dentro es una palabra TRADUCIDA («retroceso»,
  // «ارتداد»), no jerga invariante, así que sigue al idioma. Llevaba `ltr`
  // forzado desde que se portó este bloque; en Swing, que es PRIMO, estaba
  // bien. No lo cazó ninguna comprobación: las de dirección se saltan a
  // propósito lo que lleva letras árabes, así que hizo falta la comprobación
  // CONTRARIA — que una frase traducida no esté forzada a ltr.
  return (
    <span
      className="mono"
      style={{
        fontSize: 9.5,
        fontWeight: 600,
        letterSpacing: '.06em',
        padding: '1px 5px',
        borderRadius: 3,
        color: 'var(--amber)',
        border: '1px solid var(--amber)',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}


export function Aviso({ children, ambar }) {
  return (
    <div className="card" style={ambar ? { borderColor: 'var(--amber)' } : undefined}>
      <p style={{ ...TEXTO, margin: 0 }}>{children}</p>
    </div>
  )
}
