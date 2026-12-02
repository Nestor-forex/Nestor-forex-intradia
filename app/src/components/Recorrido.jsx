// El recorrido de bienvenida (2026-12-02). La lógica y las razones están en
// `src/lib/recorrido.js`; aquí solo se pinta.
//
// ⚠️ Los botones de avanzar van en el color de la marca (`--cta`) y NO en verde:
// en esta app el verde significa dinero. Un botón solo afirma que es un botón.
// ⚠️ El nombre de cada pestaña se LEE de `nav.*`, el mismo texto que sale en la
// barra de abajo: si se cambia allí, el recorrido no queda diciendo otro.

import { useEffect, useId, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { NOMBRE_APP } from '../lib/identidad'
import { OPS_PARA_CREER } from '../lib/sombra'
import { DESTINOS_RECORRIDO, PASOS_RECORRIDO, PESTANAS_RECORRIDO, marcarRecorrido } from '../lib/recorrido'

const BOTON_MARCA = { background: 'var(--cta)', color: 'var(--cta-tinta)', padding: '0 16px', minHeight: 44 }
const TEXTO = { margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }

export default function Recorrido({ onCerrar, onIr }) {
  const t = useT()
  const [i, setI] = useState(0)
  const idTitulo = useId()
  const caja = useRef(null)
  const id = PASOS_RECORRIDO[i]
  const ultimo = i === PASOS_RECORRIDO.length - 1

  // Los nombres que las frases nombran, sacados de los mismos textos que se ven
  // en la barra de abajo, en el botón del curso y en la tarjeta del Paso a paso.
  const nombres = {
    app: NOMBRE_APP,
    liston: OPS_PARA_CREER,
    riesgo: t('nav.riesgo'),
    barrido: t('nav.barrido'),
    pasos: t('pasos.titulo'),
    curso: t('curso.aprender'),
  }

  const cerrar = (destino) => {
    marcarRecorrido()
    onCerrar()
    if (destino) onIr?.(destino)
  }

  useEffect(() => {
    caja.current?.focus()
    const tecla = (e) => {
      if (e.key === 'Escape') cerrar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cerrar solo usa props estables
  }, [])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'oklch(0.08 0.01 255 / 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        ref={caja}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="card"
        style={{
          width: '100%',
          maxWidth: 420,
          maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          padding: 20,
          outline: 'none',
          // La pantalla del aviso lleva el borde ámbar: es la que no hay que saltarse.
          borderColor: id === 'noSenales' ? 'var(--amber)' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {t('recorrido.deTotal', { n: i + 1, total: PASOS_RECORRIDO.length })}
          </span>
          {!ultimo && (
            <button type="button" className="btn-ghost" onClick={() => cerrar()} style={{ minHeight: 36 }}>
              {t('recorrido.saltar')}
            </button>
          )}
        </div>

        <h2 id={idTitulo} style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.3, color: id === 'noSenales' ? 'var(--amber)' : 'var(--text)' }}>
          {t(`recorrido.${id}T`, nombres)}
        </h2>

        {id === 'pestanas' ? (
          <ul style={{ margin: 0, paddingInlineStart: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PESTANAS_RECORRIDO.map((p) => (
              <li key={p.nav} style={TEXTO}>
                <strong style={{ color: 'var(--text)' }}>{t(`nav.${p.nav}`)}</strong> · {t(`recorrido.${p.texto}`)}
              </li>
            ))}
          </ul>
        ) : (
          <p style={TEXTO}>{t(`recorrido.${id}X`, nombres)}</p>
        )}

        {/* Los puntitos dicen cuánto falta, sin tener que leer el «3 de 6». */}
        <div aria-hidden="true" style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
          {PASOS_RECORRIDO.map((p, k) => (
            <span key={p} style={{ width: 7, height: 7, borderRadius: 99, background: k === i ? 'var(--cta)' : 'var(--border-strong)' }} />
          ))}
        </div>

        {ultimo ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DESTINOS_RECORRIDO.map((d) => (
              <button key={d.tab} type="button" className="btn" style={BOTON_MARCA} onClick={() => cerrar(d.tab)}>
                {t(`recorrido.${d.texto}`, nombres)}
              </button>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-ghost" onClick={() => setI(i - 1)}>
                ← {t('recorrido.atras')}
              </button>
              <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => cerrar()}>
                {t('recorrido.terminar')}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            {i > 0 && (
              <button type="button" className="btn-ghost" onClick={() => setI(i - 1)}>
                ← {t('recorrido.atras')}
              </button>
            )}
            <button type="button" className="btn" style={{ ...BOTON_MARCA, flex: 1 }} onClick={() => setI(i + 1)}>
              {t('recorrido.siguiente')} →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
