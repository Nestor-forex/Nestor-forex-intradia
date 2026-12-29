import { useEffect, useMemo, useState } from 'react'
import Splash from './components/Splash'
import CargandoApp from './components/CargandoApp'
import Auth from './components/Auth'
import Pendiente from './components/Pendiente'
import SinPlan from './components/SinPlan'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import BarridoTab from './components/BarridoTab'
import AvisosCard from './components/AvisosCard'
import AvisosExperimentos from './components/AvisosExperimentos'
import MisAvisos from './components/MisAvisos'
import FiltroPares from './components/FiltroPares'
import CotizacionesVivo from './components/CotizacionesVivo'
import Calendario from './components/Calendario'
import Noticias from './components/Noticias'
import Compresion from './components/Compresion'
import Tasas from './components/Tasas'
import Estacionalidad from './components/Estacionalidad'
import HistorialTab from './components/HistorialTab'
import ExperimentosTab from './components/ExperimentosTab'
import EnlaceExperimentos from './components/EnlaceExperimentos'
import EnlaceComunidad from './components/EnlaceComunidad'
import Comunidad from './components/Comunidad'
import EnlaceSoporte from './components/EnlaceSoporte'
import Soporte from './components/Soporte'
import TableroCompleto from './components/TableroCompleto'
import Curso from './components/Curso'
import Recorrido from './components/Recorrido'
import { recorridoVisto } from './lib/recorrido'
import AceptarAviso from './components/AceptarAviso'
import { avisoAceptado } from './lib/aceptacion'
import { useConstancia } from './lib/useConstancia'
import { useUltimaVisita } from './lib/useUltimaVisita'
import { useEstilo } from './lib/useEstilo'
import MiEstilo from './components/MiEstilo'
import SetupDetalle from './components/SetupDetalle'
import AnalizadorTab from './components/AnalizadorTab'
import PasoAPaso, { EntradaPasoAPaso } from './components/PasoAPaso'
import { useT } from './lib/i18n'
import DiarioTab from './components/DiarioTab'
import CalculadoraTab from './components/CalculadoraTab'
import MiembrosTab from './components/MiembrosTab'
import { firebaseListo } from './lib/firebase'
import { useAuthUser } from './lib/useAuthUser'
import { useMembers } from './lib/useMembers'
import { useTrades } from './lib/useTrades'
import { usePractica } from './lib/usePractica'
import { useMarketData } from './lib/useMarketData'
import { usePrecioMt5 } from './lib/usePrecioMt5'
import { fuenteDePrecios } from './lib/precioVivo'
import { useCalendario } from './lib/useCalendario'
import { decidirModo, filtrarMercado, guardarModo, leerModo, resumenVista } from './lib/vistaPares'
import { useAvisos } from './lib/useAvisos'
import { leerPerfil } from './lib/perfilRiesgo'
import { PAIR_NAMES } from './lib/pairs'

const NOMBRE_APP = 'NESTOR FOREX INTRADÍA'

function SinConfigurar() {
  return (
    <div style={{ flex: 1, padding: '48px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="eyebrow" style={{ fontSize: 11 }}>
        TRADING · FX
      </div>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{NOMBRE_APP}</h1>
      <div className="card" style={{ borderColor: 'oklch(0.4 0.06 85)' }}>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Esta copia de la app todavía no tiene configuradas las claves de Firebase, así que el ingreso y el registro no van a
          funcionar. Configura las variables <code>VITE_FIREBASE_*</code> y vuelve a publicar.
        </p>
      </div>
    </div>
  )
}

// Una notificación puede abrir la app en una pestaña concreta (`./?tab=avisos`,
// `./?tab=soporte`). Hasta el 2026-12-15 nadie leía ese `?tab=` y el aviso
// abría siempre el Barrido. Solo estas pestañas: cualquier otra cosa en la
// dirección se ignora.
const TABS_DESDE_URL = ['avisos', 'soporte', 'admin', 'comunidad']
function tabInicial() {
  try {
    const v = new URLSearchParams(window.location.search).get('tab')
    return TABS_DESDE_URL.includes(v) ? v : 'barrido'
  } catch {
    return 'barrido'
  }
}

export default function App() {
  const t = useT()
  const {
    authUser, cargandoAuth, perfil, perfilEstado, esAdmin,
    registrar, ingresar, ingresarConGoogle, reenviarConfirmacion, comprobarConfirmacion, salir,
  } = useAuthUser()
  const mercado = useMarketData()
  // De dónde sale el precio que se ve: MT5 si el puente está encendido y su
  // foto es reciente, Twelve Data si no. Ver `lib/precioVivo.js`.
  // Al segundo cuando el puente nuevo está encendido (`usePrecioMt5`). La
  // cabecera solo se redibuja cada 15 s; la escucha es una sola igual.
  const mt5 = usePrecioMt5({ cadaMs: 15_000 })
  const fp = fuenteDePrecios(mt5)
  // El calendario va en su propio archivo y con su propio horario: el barrido
  // se publica cada 30 minutos y el calendario cada cuatro horas TODOS los
  // días, porque el feed cubre la semana en curso y cambia de semana el domingo.
  const calendario = useCalendario()
  const miembros = useMembers(esAdmin)
  const diario = useTrades(authUser?.uid)
  // El modo práctica (2026-11-16): operaciones sin dinero que la app sigue sola.
  const practica = usePractica(authUser?.uid)

  const [screen, setScreen] = useState('splash')
  const [tab, setTab] = useState(tabInicial)
  // El recorrido de bienvenida (2026-12-02): sale solo la primera vez en cada
  // aparato, y desde el curso se puede volver a abrir. Ver `lib/recorrido.js`.
  const [verRecorrido, setVerRecorrido] = useState(() => !recorridoVisto())
  // El aviso que se acepta al entrar (2026-12-16): va ANTES que el recorrido y
  // no se puede saltar. `avisoLocal` solo se enciende si guardar falló por
  // falta de permiso (reglas sin publicar): deja entrar esta vez y se vuelve a
  // pedir la próxima. Ver `lib/aceptacion.js`.
  const [avisoLocal, setAvisoLocal] = useState(false)
  // Lo que el «Paso a paso» le pasa al Analizador (par y dirección ya elegidos).
  // `n` cambia en cada salto para que el Analizador arranque de nuevo con ellos.
  const [inicioAnalizador, setInicioAnalizador] = useState(null)
  const [msgAuth, setMsgAuth] = useState('')
  // Setup abierto en la pantalla de detalle, guardado por nombre + lado en vez
  // de por objeto: así, cuando llega precio en vivo, el detalle se actualiza
  // solo en lugar de quedarse con los números del momento en que se abrió.
  const [detalleId, setDetalleId] = useState(null)
  // «Analista constante»: apunta el día al abrir el tablero completo (una vez al día).
  useConstancia(authUser?.uid, perfil, perfilEstado === 'aprobado' && tab === 'tablero')
  // La última visita, para saber qué cuentas llevan 24 meses sin uso (2026-12-29).
  useUltimaVisita(authUser?.uid, perfil)
  // Datos con los que llega precargado el formulario del Diario cuando se
  // anota un setup desde su detalle.
  const [prellenarDiario, setPrellenarDiario] = useState(null)

  // VER TODOS LOS PARES O SOLO LOS MÍOS.
  //
  // La preferencia vive en el TELÉFONO y no en Firestore, a propósito: es una
  // conveniencia de quien mira, como el idioma. Guardarla en la ficha
  // obligaría a ampliar otra vez las reglas de seguridad para algo que no es
  // un dato, y haría que cambiar la vista en el celular cambiara la del
  // computador. La LISTA de pares sí es de la persona y sí va en Firestore.
  //
  // ⚠️ El filtro es solo de PINTADO: `mercado` sigue entero y es lo que se
  // usa para abrir el detalle de una señal y para la calculadora. Si filtrara
  // el cálculo, el ranking de fuerza cambiaría de valor y dejaría de medir lo
  // que dice medir.
  const [modoVista, setModoVista] = useState(leerModo)
  const seguimiento = perfil?.seguimiento
  const modo = decidirModo(modoVista.valor, seguimiento, { pudoLeer: modoVista.pudoLeer })
  const vista = useMemo(() => filtrarMercado(mercado, seguimiento, modo), [mercado, seguimiento, modo])
  const resumenPares = useMemo(() => resumenVista(mercado, seguimiento, modo), [mercado, seguimiento, modo])
  const cambiarVista = (m) => {
    guardarModo(m)
    setModoVista({ valor: m, pudoLeer: true })
  }
  // El arranque guiado guarda la lista con el MISMO `seguir` que la pestaña de
  // avisos: dos formas de escribir `seguimiento` se separarían sin avisar.
  const avisosUsuario = useAvisos(authUser?.uid, perfil)
  // «¿Cómo operas?»: la tarjeta sale en el Barrido mientras no haya respondido.
  const miEstilo = useEstilo(authUser?.uid, perfil)
  const filtroPares = (
    <FiltroPares
      resumen={resumenPares}
      modo={modo}
      onModo={cambiarVista}
      onIrAvisos={() => setTab('avisos')}
      pares={PAIR_NAMES}
      onSeguir={(lista) => avisosUsuario.seguir(lista)}
      seguimiento={seguimiento}
    />
  )

  useEffect(() => {
    if (authUser) setScreen('app')
  }, [authUser])

  // Al tocar un aviso del celular, el service worker abre la app con el par y
  // el lado en la dirección. Aquí se recogen para ir directo a esa señal en
  // vez de dejar a la persona buscándola en el tablero.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const par = params.get('par')
    const lado = params.get('lado')
    if (!par || !lado) return

    // El detalle se resuelve contra `mercado.setups`, que puede no haber
    // llegado todavía; guardar el identificador basta, la pantalla aparece
    // sola en cuanto carguen los datos. Si para entonces la señal ya no
    // existe, no pasa nada: se queda en la pestaña normal.
    setDetalleId(par + lado)

    // Se limpia la dirección para que recargar la página, o cerrarla y
    // volver a abrirla desde el ícono, no reabra el mismo detalle.
    window.history.replaceState({}, '', window.location.pathname)
  }, [])

  useEffect(() => {
    if (perfilEstado === 'retirado') {
      setMsgAuth(t('pendiente.retirado'))
      salir()
      setScreen('auth')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- salir() no cambia de identidad de forma relevante aquí
  }, [perfilEstado])

  if (!firebaseListo) {
    return (
      <div className="app-frame">
        <div className="app-screen">
          <SinConfigurar />
        </div>
      </div>
    )
  }

  if (cargandoAuth) {
    return (
      <div className="app-frame">
        <div className="app-screen">
          <CargandoApp nombreApp={NOMBRE_APP} />
        </div>
      </div>
    )
  }

  const registrarYSeguir = async (nombre, email, clave) => {
    const r = await registrar(nombre, email, clave)
    if (r.ok) setMsgAuth('')
    return r
  }

  const detalle = detalleId ? mercado.setups.find((s) => s.name + s.lado === detalleId) : null

  // Pasa el setup al Diario: llena el par, la dirección y una nota con los
  // niveles, y lo deja como operación abierta. El lote y el resultado los pone
  // Néstor, que son lo único que la app no puede saber.
  const anotarEnDiario = (s) => {
    const c = s.crudo
    const niveles = c ? ` · entrada ${c.precio.toFixed(c.dec)} · SL ${c.sl.toFixed(c.dec)} · TP ${c.tp.toFixed(c.dec)} · R/B 1:${c.rr.toFixed(1)}` : ''
    setPrellenarDiario({
      par: s.name,
      dir: s.lado === 'COMPRA' ? 'Compra' : 'Venta',
      nota: t('detalle.notaDiario', { niveles }),
      abierta: true,
    })
    setDetalleId(null)
    setTab('diario')
  }

  const ingresarYSeguir = async (email, clave) => {
    const r = await ingresar(email, clave)
    if (r.ok) setMsgAuth('')
    return r
  }

  const googleYSeguir = async () => {
    const r = await ingresarConGoogle()
    if (r.ok) setMsgAuth('')
    return r
  }

  const salirYVolver = () => {
    salir()
    setScreen('splash')
    setTab('barrido')
  }

  return (
    <div className="app-frame">
      <div className="app-screen">
        {screen === 'splash' && !authUser && (
          <Splash
            nombreApp={NOMBRE_APP}
            onEntrar={() => {
              setScreen('auth')
              setMsgAuth('')
            }}
          />
        )}

        {screen === 'auth' && !authUser && (
          <Auth nombreApp={NOMBRE_APP} msg={msgAuth} onRegistrar={registrarYSeguir} onIngresar={ingresarYSeguir} onGoogle={googleYSeguir} />
        )}

        {authUser && perfilEstado === 'cargando' && <CargandoApp nombreApp={NOMBRE_APP} />}

        {authUser && perfilEstado === 'pendiente' && (
          <Pendiente
            nombreApp={NOMBRE_APP}
            onSalir={salirYVolver}
            uid={authUser.uid}
            email={authUser.email}
            correoConfirmado={authUser.emailVerified || perfil?.correoConfirmado === true}
            onReenviar={reenviarConfirmacion}
            onComprobar={comprobarConfirmacion}
          />
        )}

        {/* Aprobado, pero su plan es de la OTRA app (2026-12-15). */}
        {authUser && perfilEstado === 'sinPlan' && (
          <SinPlan nombreApp={NOMBRE_APP} ficha={perfil} onSalir={salirYVolver} uid={authUser.uid} email={authUser.email} />
        )}

        {authUser && perfilEstado === 'aprobado' && !detalle && tab !== 'tablero' && (
          <>
            <Header nombreApp={NOMBRE_APP} saludo={esAdmin ? t('comun.administrador') : authUser.email || ''} onSalir={salirYVolver} onAprender={() => { setTab('curso'); window.scrollTo?.(0, 0) }} />
            <main className="nf-main" style={{ flex: 1, padding: '18px 18px 96px' }}>
              {tab === 'barrido' && (
                <>
                  <EntradaPasoAPaso onEmpezar={() => { setTab('pasos'); window.scrollTo?.(0, 0) }} />
                  {filtroPares}
                  {miEstilo.sabido && <MiEstilo estilo={miEstilo.estilo} guardar={miEstilo.guardar} />}
                  <BarridoTab
                    loading={vista.loading}
                    error={vista.error}
                    sinConfigurar={vista.sinConfigurar}
                    stale={vista.stale}
                    guardadoEl={vista.guardadoEl}
                    generadoEl={vista.generadoEl}
                    horasViejo={vista.horasViejo}
                    costePorAntiguedad={vista.costePorAntiguedad}
                    monedas={vista.monedas}
                    pares={vista.pares}
                    corte={vista.corte}
                    fp={fp}
                    mt5Hora={mt5.actualizadoEl}
                    onVerTablero={() => setTab('tablero')}
                  />
                  {/* Va aquí y no en una pestaña propia porque es donde
                      aparecen las señales: el aviso es para no tener que
                      volver a esta pantalla a mirar. */}
                  <AvisosCard uid={authUser.uid} />
                  {/* Los avisos de los experimentos se mudaron a Historial →
                      Experimentos (2026-12-07), con todo lo demás que está en
                      pruebas. Aquí queda el camino para llegar. */}
                  <EnlaceExperimentos onIr={() => { setTab('experimentos'); window.scrollTo?.(0, 0) }} />
                  <EnlaceComunidad uid={authUser.uid} esAdmin={esAdmin} onIr={() => { setTab('comunidad'); window.scrollTo?.(0, 0) }} />
                  {/* El soporte (2026-12-15): una conversación privada con Néstor. */}
                  <EnlaceSoporte esAdmin={esAdmin} onIr={() => { setTab('soporte'); window.scrollTo?.(0, 0) }} />
                  {/* ⚠️ EL CALENDARIO SE MUDÓ AQUÍ DESDE EL TABLERO COMPLETO
                      (2026-09-15). Néstor, en Swing, preguntó «¿dónde está el
                      calendario?» — estaba detrás de «Ver tablero completo →»
                      mientras el spread y las tasas vivían en esta pestaña. El
                      dueño de la app no lo encontraba; nadie más iba a hacerlo.

                      Y aquí pesa MÁS que en Swing, con la causa medida: una
                      operación de intradía empieza y termina dentro de esas
                      horas, así que saber que hay Fed a las 18:00 decide si se
                      abre algo AHORA. Un aviso que hay que ir a buscar dos
                      pantallas más adentro no es un aviso. */}
                  <Calendario cal={calendario} />
                  {/* Justo debajo del calendario: aquél dice qué se va a
                      publicar; éste, qué publicaron ya los bancos centrales. Lee el
                      archivo que publica Swing (ver `useNoticias.js`). */}
                  <Noticias />
                  {/* Debajo de los avisos y no arriba del barrido: el barrido
                      es lo que se viene a mirar, y esto es una herramienta de
                      apoyo para el momento de entrar. */}
                  <CotizacionesVivo />
                  {/* Justo DEBAJO de las cotizaciones, y no en el tablero:
                      son las dos mitades del peaje. Aquella enseña el spread,
                      que se paga UNA VEZ al entrar; ésta, de dónde sale lo que
                      se paga (o se cobra) CADA NOCHE que siga abierta.

                      ⚠️ Y aquí NO sobra por llamarse Intradía: está medido que
                      el 52 % de las operaciones reales de esta app cruzaron al
                      menos una noche (Fase 2, 2026-09-02). La intención era no
                      pagar swap; lo que pasa de verdad es otra cosa. */}
                  <Tasas />
                  {/* Después de las tasas y antes de la estacionalidad: las de
                      arriba dicen lo que CUESTA la operación, ésta dice de qué
                      tamaño es el movimiento AHORA — y de ahí sale el stop.

                      ⚠️ Y aquí la compresión NO es solo información: este
                      número YA decide las señales de rango
                      (`COMPRESION_MIN`). La tarjeta lo rotula así, porque en
                      la app hermana no decide nada. */}
                  <Compresion pares={mercado.compresionPares} />
                  {/* LA ÚLTIMA. Las de arriba dicen algo del AHORA; ésta dice
                      qué suele pasar a esta HORA y en este mes, que es lo único
                      que no cambia de un día para otro.

                      ⚠️ Mide CUÁNTO se mueve, nunca hacia dónde, y no apaga ni
                      reordena ninguna señal. Y sus 11 cruces salen sin panel
                      mensual de recorrido a propósito: esta app los deriva, y
                      derivar extremos en velas diarias dio un ATR 400 % mayor
                      del real. */}
                  <Estacionalidad />
                </>
              )}
              {tab === 'diario' && (
                <DiarioTab
                  trades={diario.trades}
                  cargando={diario.cargando}
                  onGuardar={diario.guardar}
                  onBorrar={diario.borrar}
                  onCerrar={diario.cerrar}
                  prellenar={prellenarDiario}
                  onPrellenado={() => setPrellenarDiario(null)}
                  onVerSenales={() => setTab('barrido')}
                  perfilRiesgo={perfil?.perfilRiesgo}
                  ficha={perfil}
                  onIrAlPerfil={() => setTab('calc')}
                  practica={practica.ops}
                  onBorrarPractica={practica.borrar}
                  onIrAnalizar={() => setTab('analizar')} velasPractica={mercado.velasPractica}
                />
              )}
              {tab === 'analizar' && (
                <AnalizadorTab
                  key={inicioAnalizador?.n ?? 0}
                  parInicial={inicioAnalizador?.par ?? null}
                  ladoInicial={inicioAnalizador?.lado ?? null}
                  fichas={mercado.fichas}
                  ratesUSD={mercado.ratesUSD}
                  uid={authUser.uid}
                  ficha={perfil}
                  trades={diario.trades}
                  cal={calendario}
                  onAnotar={(pre) => {
                    setPrellenarDiario(pre)
                    setTab('diario')
                  }}
                  onIrAlPerfil={() => setTab('calc')}
                  vela={mercado.ultima}
                  onPracticar={practica.crear}
                  onVerPractica={() => setTab('diario')}
                />
              )}
              {tab === 'pasos' && (
                <PasoAPaso
                  monedas={mercado.monedas}
                  pares={mercado.pares}
                  fichas={mercado.fichas}
                  cal={calendario}
                  trades={diario.trades}
                  perfil={leerPerfil(perfil?.perfilRiesgo)}
                  quotes={mt5.quotes}
                  onIr={(destino) => { setTab(destino); window.scrollTo?.(0, 0) }}
                  onAnalizar={(par, lado) => {
                    setInicioAnalizador((x) => ({ par, lado, n: (x?.n ?? 0) + 1 }))
                    setTab('analizar')
                    window.scrollTo?.(0, 0)
                  }}
                />
              )}
              {tab === 'curso' && (
                <Curso
                  uid={authUser.uid}
                  ficha={perfil}
                  onIr={(destino) => { setTab(destino); window.scrollTo?.(0, 0) }}
                  onRecorrido={() => setVerRecorrido(true)}
                  // Los ejercicios con los datos de hoy (2026-12-16): el par y
                  // sus números, y el camino al Analizador con ese par elegido.
                  mercado={{ fichas: mercado.fichas, tasas: mercado.ratesUSD, mt5 }}
                  onAnalizar={(par) => {
                    setInicioAnalizador((x) => ({ par, lado: null, n: (x?.n ?? 0) + 1 }))
                    setTab('analizar')
                    window.scrollTo?.(0, 0)
                  }}
                />
              )}
              {tab === 'historial' && <HistorialTab onTab={setTab} />}
              {/* TODO lo que está en pruebas, junto (2026-12-07). Ver
                  `ExperimentosTab.jsx`. La barra de abajo marca «Historial». */}
              {tab === 'experimentos' && (
                <ExperimentosTab
                  onTab={setTab}
                  cargandoMercado={vista.loading || !!vista.error}
                  setupsRazonables={vista.setupsRazonables}
                  // Cada miembro elige qué experimentos le suenan (2026-11-15). Lo
                  // que no toque, no le suena.
                  avisos={<AvisosExperimentos uid={authUser.uid} ficha={perfil} esAdmin={esAdmin} />}
                />
              )}
              {tab === 'avisos' && <MisAvisos uid={authUser.uid} perfil={perfil} />}
              {tab === 'comunidad' && <Comunidad uid={authUser.uid} esAdmin={esAdmin} nombre={perfil?.nombre} perfil={perfil} />}
              {tab === 'soporte' && <Soporte uid={authUser.uid} email={authUser.email} esAdmin={esAdmin} usuarios={miembros.usuarios} />}
              {tab === 'calc' && (
                <CalculadoraTab
                  ratesUSD={mercado.ratesUSD}
                  loadingTasas={mercado.loading}
                  errorTasas={mercado.sinConfigurar ? t('barrido.sinConfigurar') : mercado.error}
                  uid={authUser.uid}
                  ficha={perfil}
                />
              )}
              {tab === 'admin' && esAdmin && (
                <MiembrosTab usuarios={miembros.usuarios} cargando={miembros.cargando} onAprobar={miembros.aprobar} onRetirar={miembros.retirar} onFijarVence={miembros.fijarVence} onFijarPlan={miembros.fijarPlan} onDarPrueba={miembros.darPrueba} onFundador={miembros.fijarFundador} onAvisoBorrado={miembros.marcarAvisoBorrado} onIrSoporte={() => { setTab('soporte'); window.scrollTo?.(0, 0) }} />
              )}
            </main>
            <BottomNav tab={tab} onTab={setTab} esAdmin={esAdmin} />
          </>
        )}

        {/* Encima de todo y solo para quien ya está aprobado: a quien espera
            aprobación no le sirve un recorrido por pestañas que no puede abrir. */}
        {authUser && perfilEstado === 'aprobado' && !avisoAceptado(perfil) && !avisoLocal && (
          <AceptarAviso uid={authUser.uid} onSalir={salirYVolver} onAceptadoLocal={() => setAvisoLocal(true)} />
        )}

        {authUser && perfilEstado === 'aprobado' && (avisoAceptado(perfil) || avisoLocal) && verRecorrido && (
          <Recorrido
            onCerrar={() => setVerRecorrido(false)}
            onIr={(destino) => {
              setDetalleId(null)
              setTab(destino)
              window.scrollTo?.(0, 0)
            }}
          />
        )}

        {authUser && perfilEstado === 'aprobado' && detalle && (
          <SetupDetalle setup={detalle} corte={mercado.corte} onVolver={() => setDetalleId(null)} onAnotar={anotarEnDiario} />
        )}

        {authUser && perfilEstado === 'aprobado' && !detalle && tab === 'tablero' && (
          <TableroCompleto
            onVolver={() => setTab('barrido')}
            onVerSetup={(s) => setDetalleId(s.name + s.lado)}
            filtro={filtroPares}
            loading={vista.loading}
            error={vista.error}
            sinConfigurar={vista.sinConfigurar}
            stale={vista.stale}
            guardadoEl={vista.guardadoEl}
            generadoEl={vista.generadoEl}
            horasViejo={vista.horasViejo}
            costePorAntiguedad={vista.costePorAntiguedad}
            monedas={vista.monedas}
            pares={vista.pares}
            compras={vista.compras}
            ventas={vista.ventas}
            vigilancia={vista.vigilancia}
            rangos={vista.rangos}
            sesion={vista.sesion}
            setups={vista.setups}
            onIrExperimentos={() => { setTab('experimentos'); window.scrollTo?.(0, 0) }}
            corte={vista.corte}
                    fp={fp}
                    mt5Hora={mt5.actualizadoEl}
          />
        )}
      </div>
    </div>
  )
}
