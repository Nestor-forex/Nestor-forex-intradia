# La voz de los videos de Intradía

⚠️ **Desde el 2026-12-18 los textos y los audios NO están en este repositorio.**
Son el contenido de los videos de pago, así que viven en el repositorio privado
`nestor-forex-curso`, carpeta `voz/` (un solo `textos.json` y una sola carpeta
de audios para las dos apps). Aquí están en `.gitignore`.

Los audios se generan desde el repositorio de Swing (workflow «Generar la voz de
los videos», con los secretos `GOOGLE_TTS_KEY` y `CURSO_VOZ_TOKEN`). Ese
workflow trae `voz/` del repositorio privado, genera lo que falte y lo devuelve
allí.

Para regrabar un video con voz (desde `app/`):

1. Copiar del repositorio privado:
   - `voz/textos.json` y `voz/google-es-US-Studio-B/` → `scripts/videos/voz/`
   - `videos-escenas/intradia/escenas-pago.mjs` y
     `videos-escenas/escenas-herramientas-pago.mjs` → `scripts/videos/`
2. `node scripts/videos/grabar.mjs --bajar <carpeta>`
3. `npx vite build --config scripts/videos/vite.config.js`
4. `node scripts/videos/grabar.mjs --textos --pronunciacion natural <carpeta> <ids>`
5. Llevar el `textos.json` al repositorio privado y lanzar el workflow en Swing.
6. Traer los `.ogg` nuevos y grabar:
   `node scripts/videos/grabar.mjs --voz google-es-US-Studio-B --pronunciacion natural <carpeta> <ids>`
7. Un video de PAGO va al repositorio privado (`videos/intradia/`), nunca a
   `public/curso/videos/`, y después se vuelve a publicar el curso cerrado.

⚠️ La misma carpeta de datos en los pasos 4 y 6: los rótulos leen números de
la pantalla, y si cambian, el rótulo se queda mudo (se avisa).
