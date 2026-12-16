// El nombre con el que se crea la solicitud de quien entra con Google
// (2026-12-16). Sin React ni Firebase, para poder probarlo sin navegador.
//
// Las reglas de Firestore exigen un nombre de 1 a 80 letras. Google casi
// siempre trae uno, pero no siempre: una cuenta sin nombre usa la parte del
// correo antes de la arroba, y si tampoco hay correo, «Sin nombre». Nunca
// vacío: una ficha sin nombre la rechazarían las reglas y la persona se
// quedaría sin poder entrar sin saber por qué.

export const LARGO_NOMBRE = 80

export function nombreDeGoogle(user) {
  const limpio = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '')
  const deNombre = limpio(user?.displayName)
  const deCorreo = limpio((user?.email || '').split('@')[0])
  const nombre = deNombre || deCorreo || 'Sin nombre'
  return Array.from(nombre).slice(0, LARGO_NOMBRE).join('')
}
