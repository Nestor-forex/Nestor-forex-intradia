import { useT } from '../lib/i18n'

// El selector de arriba del Historial: «Señales de la app» | «Experimentos».
//
// ⚠️ POR QUÉ DOS VISTAS Y NO UNA PESTAÑA NUEVA (2026-12-07). Néstor: «para mí
// es un poco confuso ver todos los experimentos… que opinas si todo lo que es
// experimentos se encuentren en un solo lugar». Se juntaron aquí y no en una
// pestaña propia porque la barra de abajo ya tiene siete con el administrador
// (55 px cada una en un teléfono de 390 px): una octava apretaría los nombres
// en los 13 idiomas.
//
// ⚠️ Lo de la APP va primero. Es lo que la app de verdad propone; lo otro son
// pruebas, y la página de las pruebas empieza diciendo que no son señales.
//
// Las dos vistas son pestañas de `App.jsx` ('historial' y 'experimentos'), y
// la barra de abajo marca «Historial» en las dos.
export default function SelectorHistorial({ tab, onTab }) {
  const t = useT()
  if (!onTab) return null
  const opciones = [
    ['historial', t('experimentos.selApp')],
    ['experimentos', t('experimentos.selExperimentos')],
  ]
  return (
    <div role="tablist" style={{ display: 'flex', gap: 6, padding: 4, borderRadius: 8, background: 'var(--bg-input)' }}>
      {opciones.map(([id, texto]) => {
        const activo = tab === id
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => {
              if (!activo) {
                onTab(id)
                window.scrollTo?.(0, 0)
              }
            }}
            style={{
              flex: 1,
              minHeight: 38,
              borderRadius: 6,
              border: 'none',
              cursor: activo ? 'default' : 'pointer',
              fontSize: 13,
              fontWeight: 700,
              // El color de la marca y no el verde: aquí el verde significa
              // dinero, y un botón solo afirma que es un botón.
              background: activo ? 'var(--cta)' : 'transparent',
              color: activo ? 'var(--cta-tinta)' : 'var(--text-secondary)',
            }}
          >
            {texto}
          </button>
        )
      })}
    </div>
  )
}
