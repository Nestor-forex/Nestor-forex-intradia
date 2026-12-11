// Los estilos que comparten las dos vistas del Historial —«Señales de la app» y
// «Experimentos»— desde el 2026-12-07. Son iguales en las dos apps.

// ⚠️ LA RAYA DE ARRIBA NO ES DECORACIÓN. Separa cada experimento de los demás
// números. Sin algo que los separe, los porcentajes se leen como una lista
// corrida y deja de verse de quién es cada uno — y confundir el acierto de una
// regla con el de otra es el único error grave que puede cometer esta pantalla.
//
// Se vio al revisarla en un navegador de verdad; compilando no se ve.
export const BLOQUE_EXPERIMENTO = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  paddingTop: 14,
  borderTop: '1px solid rgba(255,255,255,.10)',
}

export const TEXTO = { fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }
