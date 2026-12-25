# Plataforma de voluntarios: página de espera (fase 0 del plan v2)

Página en español (`/es/`) e inglés (`/en/`) para apuntarse a la lista de espera. No depende de las webs de Camperízate.

- `python3 build.py` regenera `public/` y `src/config.js`. Los textos están en ese script; no editar el HTML a mano.
- `src/index.js`: Worker que redirige `/` según el idioma y guarda los registros en D1.
- `node test/test.mjs` prueba el registro.

## Abrir el registro

1. El abogado revisa los textos de la casilla y de «Tus datos» (incluido el plazo de 12 meses).
2. Poner el nombre definitivo en `NOMBRE` y rellenar `RESPONSABLE`. Con eso se abre el registro. Ejecutar `python3 build.py`.
3. `npx wrangler d1 create voluntarios --jurisdiction eu` y pegar el `database_id` en `wrangler.jsonc`.
4. `npx wrangler d1 migrations apply voluntarios --remote`
5. `npx wrangler deploy`

La web de la v1 (experimentos piloto) está en el commit 6f641a2; sus protocolos pueden servir para la fase 2.
