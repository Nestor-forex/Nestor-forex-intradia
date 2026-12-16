// El ejercicio de una lección, con los datos de HOY (2026-12-16).
//
// Va dentro de la lección, después de «Hazlo tú». La persona elige un par, ve
// los números de hoy, hace la cuenta y la app le dice si le salió y cómo se
// hace. Las cuentas son las de `ejercicios.js`, que usa las mismas funciones
// que el Analizador y la calculadora.
//
// ⚠️ SIN DIRECCIÓN, SIN NOTA, Y NO SE GUARDA NADA.
// ⚠️ La respuesta no se pinta de verde ni de rojo, que en esta app son dinero:
// el color de la marca si salió, ámbar si no.
// ⚠️ Sin datos de mercado (la página web del curso, o mientras cargan) no se
// inventa nada: se dice que el ejercicio se hace dentro de la app.
//
// GEMELO.

import { useMemo, useState } from 'react'
import { PAR_INICIAL, comprobar, datosDelPar, ejercicioDe } from '../lib/ejercicios'

const TEXTO = { margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }
// ⚠️ La lección va entera de izquierda a derecha (su contenido es español), pero
// los rótulos de esta tarjeta están traducidos: con `dir="auto"` cada uno toma la
// dirección de su idioma. Sin eso, en árabe los dos puntos y el punto final
// saltaban al principio de la línea (lo vio la captura).
const AUTO = { dir: 'auto' }

export default function EjercicioCurso({ idLeccion, mercado, perfil, onAnalizar, t }) {
  const ej = ejercicioDe(idLeccion)
  const fichas = mercado?.fichas
  const pares = useMemo(() => (Array.isArray(fichas) ? fichas.map((f) => f.name).filter(Boolean) : []), [fichas])
  const [par, setPar] = useState(null)
  const [escrito, setEscrito] = useState('')
  const [resultado, setResultado] = useState(null)
  const [verPista, setVerPista] = useState(false)

  if (!ej) return null

  const elegido = par && pares.includes(par) ? par : pares.includes(PAR_INICIAL) ? PAR_INICIAL : pares[0]
  const ficha = Array.isArray(fichas) ? fichas.find((f) => f.name === elegido) : null
  const datos = ficha ? datosDelPar(ficha, { tasas: mercado?.tasas, mt5: mercado?.mt5, perfil }) : null
  const respuesta = datos ? ej.respuesta(datos) : null

  const cambiarPar = (p) => {
    setPar(p)
    setEscrito('')
    setResultado(null)
    setVerPista(false)
  }

  let cuerpo
  if (!pares.length) {
    cuerpo = <p {...AUTO} style={TEXTO}>{t('ejer.sinMercado')}</p>
  } else if (!datos || !respuesta) {
    cuerpo = (
      <>
        <SelectorPar pares={pares} elegido={elegido} onCambiar={cambiarPar} t={t} />
        <p {...AUTO} style={{ ...TEXTO, color: 'var(--amber)' }}>{t('ejer.sinDato')}</p>
      </>
    )
  } else {
    cuerpo = (
      <>
        <SelectorPar pares={pares} elegido={elegido} onCambiar={cambiarPar} t={t} />
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {ej.datos(datos).map(([rotulo, valor]) => (
            <div key={rotulo} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>{rotulo}</span>
              <span className="mono" dir="ltr" style={{ color: 'var(--text)', textAlign: 'end' }}>{valor}</span>
            </div>
          ))}
        </div>
        <p style={{ ...TEXTO, color: 'var(--text)', fontWeight: 600 }}>{ej.pregunta(datos)}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setResultado(comprobar(ej, datos, escrito))
          }}
          style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            inputMode="decimal"
            value={escrito}
            onChange={(e) => {
              setEscrito(e.target.value)
              setResultado(null)
            }}
            aria-label={t('ejer.tuRespuesta')}
            placeholder={t('ejer.tuRespuesta')}
            dir="ltr"
            className="mono"
            style={{ flex: '1 1 120px', minWidth: 0, minHeight: 40, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--bg-input)', color: 'var(--text)', font: 'inherit', fontSize: 14 }}
          />
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{ej.unidad}</span>
          <button type="submit" style={{ minHeight: 40, padding: '0 14px', borderRadius: 10, border: 'none', background: 'var(--cta)', color: 'var(--cta-tinta)', fontWeight: 700, font: 'inherit', cursor: 'pointer' }}>
            {t('ejer.comprobar')}
          </button>
        </form>
        {!verPista && !resultado && (
          <button {...AUTO} type="button" className="btn-ghost" onClick={() => setVerPista(true)} style={{ alignSelf: 'flex-start' }}>
            {t('ejer.pista')}
          </button>
        )}
        {verPista && !resultado && <p style={{ ...TEXTO, fontSize: 12.5 }}>{ej.pista(datos)}</p>}
        {resultado && <Resultado r={resultado} ej={ej} datos={datos} t={t} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <strong {...AUTO} style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{t('ejer.noDice')}</strong>
          <p style={{ ...TEXTO, fontSize: 12.5, color: 'var(--text-muted)' }}>{ej.noDice}</p>
        </div>
        {onAnalizar && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p {...AUTO} style={{ ...TEXTO, fontSize: 12.5 }}>{t('ejer.llevar')}</p>
            <div>
              <button {...AUTO} type="button" className="btn-ghost" onClick={() => onAnalizar(elegido)} style={{ color: 'var(--cta)', borderColor: 'var(--cta)' }}>
                {t('ejer.alAnalizador', { par: elegido })} →
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderColor: 'var(--cta)' }}>
      <div {...AUTO} style={{ fontSize: 12, fontWeight: 700, color: 'var(--cta)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{t('ejer.titulo')}</div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{ej.titulo}</div>
      <p {...AUTO} style={{ ...TEXTO, fontSize: 12.5 }}>{t('ejer.desc')}</p>
      {cuerpo}
    </section>
  )
}

function SelectorPar({ pares, elegido, onCambiar, t }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
      <span {...AUTO}>{t('ejer.par')}</span>
      <select
        value={elegido}
        onChange={(e) => onCambiar(e.target.value)}
        dir="ltr"
        className="mono"
        style={{ minHeight: 36, padding: '4px 8px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--bg-input)', color: 'var(--text)', font: 'inherit', fontSize: 13.5 }}
      >
        {pares.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
    </label>
  )
}

function Resultado({ r, ej, datos, t }) {
  if (r.estado === 'vacio') return <p {...AUTO} style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>{t('ejer.vacio')}</p>
  if (r.estado === 'nolee') return <p {...AUTO} style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>{t('ejer.nolee')}</p>
  if (r.estado === 'sinDato') return <p {...AUTO} style={{ ...TEXTO, fontSize: 12.5, color: 'var(--amber)' }}>{t('ejer.sinDato')}</p>
  const bien = r.estado === 'bien'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, borderInlineStart: `3px solid ${bien ? 'var(--cta)' : 'var(--amber)'}`, paddingInlineStart: 10 }}>
      <p {...AUTO} style={{ ...TEXTO, fontSize: 13, color: bien ? 'var(--cta)' : 'var(--amber)', fontWeight: 700 }}>
        {bien ? t('ejer.bien') : t('ejer.lejos')} <span className="mono" dir="ltr">{r.respuesta.texto}</span>
      </p>
      <p dir="ltr" lang="es" style={{ ...TEXTO, fontSize: 12.5 }}>{ej.porque(datos, r.respuesta)}</p>
    </div>
  )
}
