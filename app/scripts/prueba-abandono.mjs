// Comprobaciones de las cuentas abandonadas (`src/lib/abandono.js`), sin
// internet. GEMELO: igual en las dos apps.
//
// Lo que no se puede romper: borrar no tiene vuelta atrás, así que ninguna
// cuenta puede llegar a `borrar` sin un aviso anotado DESPUÉS de su última
// actividad y 30 días de espera, y lo dudoso queda protegido.

import { readFileSync, existsSync } from 'node:fs'
import {
  MESES_ABANDONO, DIAS_AVISO, aDia, sumarMeses, sumarDias, ultimaActividad,
  estadoAbandono, cuentasPorBorrar, tocaApuntarVisita, textoAvisoBorrado,
} from '../src/lib/abandono.js'

let fallos = 0
const ok = (cond, msg) => { if (cond) console.log(`  ✓ ${msg}`); else { fallos++; console.log(`  ✗ ${msg}`) } }

console.log('\n1. Lo que promete la Privacidad')
ok(MESES_ABANDONO === 24, '24 meses sin pago y sin entrar')
ok(DIAS_AVISO === 30, 'aviso 30 días antes')

console.log('\n2. Leer fechas sin inventarlas')
ok(aDia('2026-03-05') === '2026-03-05', 'un día AAAA-MM-DD pasa tal cual')
ok(aDia('2026-02-31') === null, 'un día que no existe es null')
ok(aDia('2026-12-29T23:59:00Z') === '2026-12-29', 'el texto ISO de la API REST')
ok(aDia({ seconds: Date.UTC(2026, 0, 2) / 1000 }) === '2026-01-02', 'un Timestamp plano')
ok(aDia({ toDate: () => new Date(Date.UTC(2026, 4, 6)) }) === '2026-05-06', 'un Timestamp del SDK')
ok(aDia(null) === null && aDia('') === null && aDia('basura') === null, 'lo que no se entiende es null')

console.log('\n3. Sumar meses y días')
ok(sumarMeses('2024-01-31', 1) === '2024-02-29', 'el 31 cae en el último día del mes')
ok(sumarMeses('2025-03-10', 24) === '2027-03-10', '24 meses')
ok(sumarDias('2027-03-10', -30) === '2027-02-08', '30 días antes')

console.log('\n4. La última actividad es la más reciente de todas')
ok(ultimaActividad({ creado: '2025-01-01', venceEl: '2025-06-01', ultimaVisita: '2025-03-01' }) === '2025-06-01', 'cuenta lo pagado')
ok(ultimaActividad({ creado: '2025-01-01', ultimaVisita: '2025-09-01T10:00:00Z' }) === '2025-09-01', 'cuenta la última visita')
ok(ultimaActividad({ creado: '2025-01-01', diasTablero: ['2025-10-01', '2025-10-02'] }) === '2025-10-02', 'cuenta el tablero')
ok(ultimaActividad({}) === null, 'sin fechas, null')

console.log('\n5. Los estados')
const vieja = { email: 'a@b.co', estado: 'retirado', creado: '2024-01-01', venceEl: '2024-06-01' }
// borrarDesde = 2026-06-01, avisarDesde = 2026-05-02
ok(estadoAbandono(vieja, '2026-05-01').estado === 'activa', 'un día antes del aviso: activa')
ok(estadoAbandono(vieja, '2026-05-02').estado === 'avisar', 'desde el día del aviso: avisar')
ok(estadoAbandono({ ...vieja, avisoBorrado: '2026-05-03' }, '2026-06-01').estado === 'avisada', 'avisada hace 29 días: todavía no se borra')
ok(estadoAbandono({ ...vieja, avisoBorrado: '2026-05-03' }, '2026-06-02').estado === 'borrar', 'avisada hace 30 días y con 24 meses: borrar')
const tarde = estadoAbandono({ ...vieja, avisoBorrado: '2026-07-01' }, '2026-07-15')
ok(tarde.estado === 'avisada' && tarde.borrarEl === '2026-07-31', 'avisada tarde: espera sus 30 días enteros')

console.log('\n6. ⚠️ Lo que NUNCA se borra')
ok(estadoAbandono({ ...vieja, avisoBorrado: '2026-05-03' }, '2027-01-01', 'A@B.co').motivo === 'admin', 'el administrador (sin importar mayúsculas)')
ok(estadoAbandono({ email: 'x@y.co', estado: 'aprobado', creado: '2020-01-01', avisoBorrado: '2026-01-01' }, '2027-01-01').motivo === 'manual', 'un aprobado sin fecha de vencimiento: acceso dado a mano')
ok(estadoAbandono({ email: 'x@y.co', estado: 'retirado', avisoBorrado: '2026-01-01' }, '2027-01-01').motivo === 'sinDato', 'sin ninguna fecha legible')
ok(estadoAbandono(vieja, 'hoy').motivo === 'sinDato', 'con un «hoy» que no se entiende')
ok(estadoAbandono(vieja, '2030-01-01').estado === 'avisar', 'sin aviso anotado no se borra nunca, pasen los años que pasen')
const volvio = { ...vieja, avisoBorrado: '2026-05-03', ultimaVisita: '2026-05-20' }
ok(estadoAbandono(volvio, '2026-06-10').estado === 'activa', 'si volvió a entrar después del aviso, el aviso ya no vale')
ok(estadoAbandono({ ...vieja, avisoBorrado: '2024-01-01' }, '2026-07-01').estado === 'avisar', 'un aviso VIEJO, anotado antes de la última actividad, no vale: hay que avisar otra vez')
ok(estadoAbandono({ ...vieja, venceEl: '2027-01-01', avisoBorrado: '2026-05-03' }, '2026-06-10').estado === 'activa', 'con el plan al día, activa')

console.log('\n7. La lista de Miembros')
const lista = cuentasPorBorrar([
  vieja,
  { ...vieja, email: 'c@d.co', avisoBorrado: '2026-05-03' },
  { email: 'e@f.co', estado: 'retirado', creado: '2026-01-01' },
], '2026-06-05')
ok(lista.length === 2, 'solo salen las que hay que avisar o ya se avisaron')
ok(lista[0].abandono.estado === 'borrar' && lista[1].abandono.estado === 'avisar', 'primero las que ya se van a borrar')

console.log('\n8. La última visita, una vez al día')
ok(tocaApuntarVisita({ ultimaVisita: '2026-12-28T10:00:00Z' }, '2026-12-29'), 'otro día: se apunta')
ok(!tocaApuntarVisita({ ultimaVisita: '2026-12-29T01:00:00Z' }, '2026-12-29'), 'el mismo día: no')
ok(tocaApuntarVisita({}, '2026-12-29'), 'sin visita anotada: se apunta')
ok(!tocaApuntarVisita(null, '2026-12-29'), 'sin ficha todavía: no')

console.log('\n8b. El correo de aviso')
const correo = textoAvisoBorrado({ nombre: 'Ana', borrarEl: '2027-03-10', correo: 'soporte@ejemplo.com' })
ok(/10 de marzo de 2027/.test(correo), 'dice la fecha en que se borraría')
ok(/entra a la app antes de esa fecha/.test(correo) && /No tienes que pagar nada/.test(correo), 'dice cómo conservarla, sin pagar')
ok(/Hola Ana:/.test(correo) && /soporte@ejemplo\.com/.test(correo), 'con el nombre y el correo de soporte')
ok(!/compr|vend|señal/i.test(correo), 'no habla de operaciones ni de señales')

console.log('\n9. Las reglas de Firestore y la app')
const reglas = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
ok(/'ultimaVisita'/.test(reglas), 'la persona puede escribir su última visita')
ok(/ultimaVisita\s*==\s*request\.time/.test(reglas), 'y la hora la pone el servidor')
ok(!/hasOnly\(\[[^\]]*'avisoBorrado'/.test(reglas), 'la marca del aviso NO está en la lista de la persona: solo la escribe el administrador')
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
ok(/useUltimaVisita\(/.test(app), 'la app apunta la última visita')
const miembros = readFileSync(new URL('../src/components/MiembrosTab.jsx', import.meta.url), 'utf8')
ok(/<CuentasPorBorrar\b/.test(miembros), 'la pestaña Miembros enseña las cuentas por borrar')
const comp = readFileSync(new URL('../src/components/CuentasPorBorrar.jsx', import.meta.url), 'utf8')
ok(/cuentasPorBorrar\(/.test(comp), 'con la MISMA cuenta que el robot')
ok(/onAvisoBorrado\(/.test(comp), 'y el botón «Avisado» escribe la marca')
const robot = new URL('./borrar-abandonadas.mjs', import.meta.url)
if (existsSync(robot)) {
  const r = readFileSync(robot, 'utf8')
  ok(/estadoAbandono/.test(r) && !/function estadoAbandono/.test(r), 'el robot usa la MISMA cuenta que la pantalla')
  ok(/BORRADO_ENCENDIDO\s*=\s*(true|false)/.test(r), 'el robot tiene su interruptor')
  ok(!/console\.(log|error)\([^)]*\.email/.test(r), 'el robot no imprime correos (los registros de Actions son públicos)')
}

console.log(fallos ? `\n✗ ${fallos} comprobación(es) fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)
