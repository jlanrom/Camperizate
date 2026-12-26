# Lo probamos: plataforma de estudios ciudadanos

Catálogo de estudios, inscripción con requisitos, registro diario, creador de estudios, revisión médica y resultados. No depende de las webs de Camperízate.

- `/es/`: la plataforma. `/en/`: página de espera en inglés.
- `python3 build.py` regenera los HTML y `src/config.js`. No editarlos a mano.
- `node test/test.mjs` recorre todo el servicio, de la inscripción al resultado.

## Dos modos

- **Demostración** (ahora): `RESPONSABLE` está vacío en `build.py`. Los participantes, votos y resultados son inventados y la web lo dice. Todo queda en el navegador de quien la mira y la API está cerrada.
- **Servicio real**: se activa al rellenar `RESPONSABLE`. Empieza sin participantes ni votos: solo cuenta los de verdad.

## Código

| Archivo | Qué hace |
| --- | --- |
| `public/app/servicio.js` | Reglas: validación, sorteo, permisos, estadística. Lo usan el navegador (demostración) y el Worker (servicio real) |
| `public/app/semilla.js` | Los 18 estudios de partida (ocho con hipótesis y regla de conclusión), con sus fuentes, y los datos de la demostración |
| `public/app/app.js`, `dibujos.js`, `app.css` | Pantallas e ilustraciones |
| `src/index.js`, `src/almacen-d1.js` | API, acceso por código de correo y base de datos D1 |

## Abrir el servicio real

1. El asesor médico revisa los estudios. El abogado revisa el consentimiento, «Tus datos», la evaluación de impacto y si hace falta comité de ética.
2. Poner el nombre definitivo en `NOMBRE`, rellenar `RESPONSABLE` y ejecutar `python3 build.py`.
3. `npx wrangler d1 create voluntarios --jurisdiction eu` y pegar el `database_id` en `wrangler.jsonc`.
4. `npx wrangler d1 migrations apply voluntarios --remote`
5. Crear una cuenta en Resend, verificar el dominio y guardar la clave: `npx wrangler secret put RESEND_API_KEY`
6. En `wrangler.jsonc`, `vars`: `REMITENTE` (correo que envía los códigos) y `ADMIN_EMAILS` (quién aprueba estudios, separados por comas).
7. `npx wrangler deploy`. Entrar con un correo de `ADMIN_EMAILS`, ir a Revisión, cargar los estudios de partida y aprobarlos uno a uno.
