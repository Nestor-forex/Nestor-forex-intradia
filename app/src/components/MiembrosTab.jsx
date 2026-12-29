import { useT } from '../lib/i18n'
import { DIAS_CICLO, DIAS_GRACIA, diasRestantes, extender, hoyUTC } from '../lib/vencimientos'
import { DIAS_EXTRA_FUNDADOR, DIAS_PRUEBA, FUNDADORES_MAX, PLANES_ELEGIBLES, contarFundadores, contarMiembros, planDe, quedanPuestosFundador } from '../lib/planes'
import { ADMIN_EMAIL } from '../lib/firebase'
import { avisoAceptado, fechaAceptacion } from '../lib/aceptacion'
import { useBandejaSoporte } from '../lib/useSoporte'
import CuentasPorBorrar from './CuentasPorBorrar'

// El color del aviso de vencimiento. Aquí SÍ hay colores —al revés que en la
// correlación o el COT— porque aquí el color sí afirma algo verdadero y
// accionable: cuánto falta para que esta persona pierda el acceso. No es una
// opinión sobre el mercado, es una cuenta de días.
function colorDe(dias) {
  if (dias === null) return 'var(--text-muted)'
  if (dias < 0) return 'oklch(0.7 0.12 25)'
  if (dias <= 3) return 'var(--amber)'
  return 'var(--text-secondary)'
}

// Una cifra del conteo: el número grande y lo que es debajo.
function Cifra({ n, texto, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span className="mono" dir="ltr" style={{ fontSize: 22, fontWeight: 700, color: color || 'var(--text)' }}>
        {n}
      </span>
      <span style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>{texto}</span>
    </div>
  )
}

export default function MiembrosTab({ usuarios, cargando, onAprobar, onRetirar, onFijarVence, onFijarPlan, onDarPrueba, onFundador, onAvisoBorrado, onIrSoporte }) {
  const t = useT()
  const hoy = hoyUTC()
  const nFundadores = contarFundadores(usuarios)
  const hayPuesto = quedanPuestosFundador(usuarios)
  // Cuántos hay, activos e inactivos (2026-12-15). «Activo» es quien tiene
  // acceso hoy; la prueba gratis y los pendientes van aparte. Ver `contarMiembros`.
  const cuenta = contarMiembros(usuarios, {
    adminEmail: ADMIN_EMAIL,
    diasVencido: (u) => {
      const d = diasRestantes(u.venceEl, hoy)
      return d === null ? null : -d
    },
    diasGracia: DIAS_GRACIA,
  })
  const soporte = useBandejaSoporte(true)

  const retirar = (uid, nombre) => {
    if (confirm(t('miembros.confirmarRetiro', { nombre }))) onRetirar(uid)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t('miembros.titulo')}</h2>

      {/* LO QUE ESPERA RESPUESTA EN SOPORTE (2026-12-15), lo primero: la
          promesa es contestar pronto. */}
      {soporte.pendientes > 0 && onIrSoporte && (
        <button
          type="button"
          onClick={onIrSoporte}
          className="card"
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', borderColor: 'oklch(0.4 0.06 85)', color: 'var(--amber)', fontWeight: 700, fontSize: 13.5, textAlign: 'start' }}
        >
          {t('soporte.bandejaPendientes', { n: soporte.pendientes })}
        </button>
      )}

      {/* CUÁNTOS HAY (2026-12-15). Néstor: «un espacio donde pueda ver la
          cantidad exacta de usuarios activos y usuarios inactivos». */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{t('miembros.conteo.titulo')}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 12 }}>
          <Cifra n={cuenta.activos} texto={t('miembros.conteo.activos')} color="var(--green)" />
          <Cifra n={cuenta.prueba} texto={t('miembros.conteo.prueba', { dias: DIAS_PRUEBA })} />
          <Cifra n={cuenta.pendientes} texto={t('miembros.conteo.pendientes')} color={cuenta.pendientes ? 'var(--amber)' : undefined} />
          <Cifra n={cuenta.inactivos} texto={t('miembros.conteo.inactivos')} />
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {PLANES_ELEGIBLES.map((p) => (
            <span key={p} style={{ display: 'inline-block', marginInlineEnd: 14 }}>
              {t('planes.nombre.' + p)}:{' '}
              <span className="mono" dir="ltr" style={{ fontWeight: 700 }}>
                {cuenta.porPlan[p]}
              </span>
            </span>
          ))}
        </div>
        {cuenta.planInvalido > 0 && (
          <div style={{ fontSize: 12.5, color: 'oklch(0.7 0.12 25)' }}>{t('miembros.conteo.planInvalido', { n: cuenta.planInvalido })}</div>
        )}
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('miembros.conteo.nota', { total: cuenta.total })}</div>
      </div>
      {/* LAS CUENTAS ABANDONADAS (2026-12-29): las que hay que avisar antes de
          borrar. `cuentasPorBorrar` usa la MISMA cuenta que el robot. */}
      {onAvisoBorrado && <CuentasPorBorrar usuarios={usuarios} hoy={hoy} adminEmail={ADMIN_EMAIL} onAvisoBorrado={onAvisoBorrado} />}

      <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {t('miembros.intro')}
      </div>

      {/* ⚠️ Va ARRIBA, antes de la lista. Es la única forma de que Néstor
          entienda por qué unas fichas tienen fecha y otras no antes de
          empezar a tocar botones — y sobre todo, que «sin fecha» NO es un
          error: es acceso abierto. */}
      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.55, padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}>
        {t('miembros.venceAyuda')}
      </div>

      {/* LOS PLANES (2026-12-15): qué abre cada uno, y cuántos fundadores van.
          Va arriba por lo mismo que la ayuda de las fechas: hay que entender
          los botones antes de tocarlos. */}
      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.55, padding: 10, border: '1px solid var(--border)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span>{t('miembros.planesAyuda', { dias: DIAS_PRUEBA })}</span>
        <span>{t('miembros.numeroAyuda')}</span>
        <span>{t('miembros.fundadorAyuda', { dias: DIAS_EXTRA_FUNDADOR })}</span>
        <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{t('miembros.fundadores', { n: nFundadores, max: FUNDADORES_MAX })}</span>
        {/* Con las plazas llenas (2026-12-24) la página web pasa sola a los
            precios normales; aquí se dice para que no sea una sorpresa. */}
        {!hayPuesto && <span style={{ fontWeight: 600, color: 'var(--amber)' }}>{t('miembros.fundadoresLleno', { max: FUNDADORES_MAX })}</span>}
      </div>

      {cargando && (
        <div className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {t('miembros.cargando')}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {usuarios.map((u) => {
          const dias = diasRestantes(u.venceEl, hoy)
          const aprobado = u.estado === 'aprobado'
          const pendiente = u.estado === 'pendiente'
          // Una ficha sin plan es la completa (los miembros de antes); un plan
          // que no se reconoce es `null` y no abre nada.
          const plan = planDe(u)
          const fundador = u.fundador === true

          return (
            <div key={u.uid} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, border: '1px solid var(--border)', borderRadius: 8 }}>
              <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  {/* El número de suscriptor (2026-12-15), si ya lo tiene. */}
                  {u.numero && (
                    <span className="mono" dir="ltr" style={{ color: 'var(--cta)', fontWeight: 700 }}>
                      {u.numero}
                    </span>
                  )}
                  <span>{u.nombre}</span>
                </div>
                <div className="mono" dir="ltr" style={{ fontSize: 12, color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>
                  {u.email}
                </div>
                {/* Si la persona confirmó que el correo es suyo (2026-12-16):
                    con Google viene confirmado; con correo y clave, al abrir
                    el enlace. No impide aprobar: es un dato para decidir. */}
                <div style={{ fontSize: 12, color: u.correoConfirmado === true ? 'var(--text-secondary)' : 'var(--amber)' }}>
                  {t(u.correoConfirmado === true ? 'miembros.correoSi' : 'miembros.correoNo')}
                </div>
                <div style={{ fontSize: 12, marginTop: 2 }}>
                  <span style={{ color: aprobado ? 'var(--green)' : pendiente ? 'var(--amber)' : 'oklch(0.7 0.12 25)' }}>
                    {t(aprobado ? 'miembros.estadoAprobado' : pendiente ? 'miembros.estadoPendiente' : 'miembros.estadoRetirado')}
                  </span>
                  {' · '}
                  {/* Se enseñan la FECHA y los días que faltan, no solo una de
                      las dos: la fecha sola obliga a contar con los dedos, y
                      los días solos no dejan comprobar si lo que se escribió
                      es lo que se quería escribir.

                      ⚠️ La FECHA va en su propio elemento con `ltr` fijo, y no
                      dentro de la frase traducida. Un código como 2026-10-15
                      metido en una frase en árabe se reordena y sale al revés
                      — es el error que ya mordió seis veces en este repo. El
                      número de días SÍ va dentro de la frase, porque ahí es
                      idioma y tiene que seguir al idioma. */}
                  <span style={{ color: colorDe(dias) }}>
                    {dias === null ? (
                      t('miembros.sinVence')
                    ) : (
                      <>
                        <span className="mono" dir="ltr">{u.venceEl}</span>
                        {' · '}
                        {dias === 0
                          ? t('miembros.venceHoy')
                          : dias < 0
                            ? t('miembros.vencioHace', { dias: -dias })
                            : t('miembros.venceEn', { dias })}
                      </>
                    )}
                  </span>
                </div>
                <div style={{ fontSize: 12, marginTop: 2, color: plan === null ? 'oklch(0.7 0.12 25)' : 'var(--text-secondary)' }}>
                  {plan === null ? t('miembros.planDesconocido') : t('planes.nombre.' + plan)}
                  {fundador && <span style={{ color: 'var(--amber)' }}>{' · '}{t('miembros.fundador')}</span>}
                </div>
                {/* El aviso aceptado al entrar (2026-12-16), con la fecha que
                    puso el servidor. Es el registro que se enseña si alguien
                    pregunta quién lo aceptó y cuándo. */}
                <div style={{ fontSize: 12, marginTop: 2, color: avisoAceptado(u) ? 'var(--text-muted)' : 'var(--amber)' }}>
                  {avisoAceptado(u) ? (
                    <>
                      {t('acepta.miembroSi')}{' '}
                      <span className="mono" dir="ltr">{fechaAceptacion(u)?.toISOString().slice(0, 10) ?? '—'}</span>
                    </>
                  ) : (
                    t('acepta.miembroNo')
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto', alignItems: 'center' }}>
                {/* El plan de pago. La prueba no está en la lista: se da con su
                    botón, que pone también la fecha de fin. */}
                {/* ⚠️ Se mira `u.plan` y no `plan`: una ficha SIN plan cuenta como
                    la completa, pero si la lista ya la enseñara elegida, volver
                    a elegirla no haría nada (no hay cambio) y esa persona no
                    recibiría nunca su número de suscriptor. */}
                <select
                  value={PLANES_ELEGIBLES.includes(u.plan) ? u.plan : ''}
                  onChange={(e) => e.target.value && onFijarPlan(u.uid, e.target.value)}
                  aria-label={t('miembros.plan')}
                  style={{ minHeight: 44, padding: '0 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elev)', color: 'var(--text)', fontSize: 13 }}
                >
                  {!PLANES_ELEGIBLES.includes(u.plan) && <option value="">{plan === 'prueba' ? t('planes.nombre.prueba') : t('miembros.plan')}</option>}
                  {PLANES_ELEGIBLES.map((p) => (
                    <option key={p} value={p}>
                      {t('planes.nombre.' + p)}
                    </option>
                  ))}
                </select>
                {/* La prueba gratis: aprueba y pone 7 días desde hoy (`DIAS_PRUEBA`). */}
                <button
                  onClick={() => onDarPrueba(u.uid)}
                  style={{ minHeight: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  {t('miembros.darPrueba', { dias: DIAS_PRUEBA })}
                </button>
                {/* Fundador: precio bajo para siempre, los 100 primeros. Quitar la
                    marca siempre se puede; ponerla, solo si queda puesto. */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 44, fontSize: 13, color: 'var(--text)', cursor: fundador || hayPuesto ? 'pointer' : 'not-allowed' }}>
                  <input
                    type="checkbox"
                    checked={fundador}
                    disabled={!fundador && !hayPuesto}
                    onChange={(e) => onFundador(u.uid, e.target.checked)}
                    style={{ width: 18, height: 18 }}
                  />
                  {t('miembros.fundador')}
                </label>
                {/* El calendario del propio teléfono: sin librerías, y en el
                    idioma del aparato. Lo que viaja a Firestore es siempre
                    'AAAA-MM-DD', que es lo que el robot sabe leer. */}
                <input
                  type="date"
                  value={u.venceEl && /^\d{4}-\d{2}-\d{2}$/.test(u.venceEl) ? u.venceEl : ''}
                  onChange={(e) => onFijarVence(u.uid, e.target.value)}
                  aria-label={t('miembros.fechaVence')}
                  className="mono"
                  dir="ltr"
                  style={{ minHeight: 44, padding: '0 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elev)', color: 'var(--text)', fontSize: 13 }}
                />
                {/* El botón del carril manual: llega el pago por Binance o
                    Pago Móvil y esto es TODO lo que hay que hacer. Suma desde
                    la fecha que ya tenía, así que pagar temprano no cuesta
                    días. */}
                <button
                  onClick={() => onFijarVence(u.uid, extender(u.venceEl, hoy))}
                  style={{ minHeight: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  {t('miembros.masCiclo', { dias: DIAS_CICLO })}
                </button>

                {/* ⚠️ ANTES ESTE BOTÓN SOLO SALÍA SI ESTABA «PENDIENTE», y eso
                    dejaba a los retirados sin forma de volver desde la app.
                    Con el robot cerrando cuentas cada mes, esa puerta tenía
                    que existir: si no, el primer suscriptor que renovara se
                    quedaría fuera para siempre. */}
                {!aprobado && (
                  <button
                    onClick={() => onAprobar(u.uid)}
                    style={{ minHeight: 44, padding: '0 14px', borderRadius: 8, border: 'none', background: 'var(--green)', color: 'oklch(0.15 0.01 255)', fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    {t(pendiente ? 'miembros.aprobar' : 'miembros.reactivar')}
                  </button>
                )}
                {/* También para «pendiente»: rechazar una solicitud es
                    retirarla. Solo sobra en quien YA está retirado. */}
                {u.estado !== 'retirado' && (
                  <button
                    onClick={() => retirar(u.uid, u.nombre)}
                    style={{ minHeight: 44, padding: '0 14px', borderRadius: 8, border: '1px solid oklch(0.45 0.08 25)', background: 'none', color: 'oklch(0.7 0.12 25)', fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    {t('miembros.retirar')}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {!cargando && usuarios.length === 0 && (
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('miembros.vacio')}</div>
      )}
    </div>
  )
}
