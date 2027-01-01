# Comprobao (Habit Trials en inglés): plataforma de estudios ciudadanos

Catálogo de estudios, inscripción con requisitos, registro diario, creador de estudios, revisión médica y resultados. No depende de las webs de Camperízate.

- `/en/`: en inglés, para todo el mundo. `/es/`: en español. La raíz redirige según el idioma del navegador. Las dos comparten estudios, participantes y base de datos.
- `python3 build.py` regenera los HTML, `public/app/en/app.js`, `public/app/en/servicio.js` y `src/config.js`. No editarlos a mano.
- `node test/test.mjs` recorre todo el servicio, de la inscripción al resultado.

## Dos modos

- **Demostración** (ahora): `RESPONSABLE` está vacío en `build.py`. Los participantes, votos y resultados son inventados y la web lo dice. Todo queda en el navegador de quien la mira y la API está cerrada.
- **Servicio real**: se activa al rellenar `RESPONSABLE`. Empieza sin participantes ni votos: solo cuenta los de verdad.

## Código

| Archivo | Qué hace |
| --- | --- |
| `public/app/servicio.js` | Reglas: validación, sorteo, permisos, estadística. Lo usan el navegador (demostración) y el Worker (servicio real) |
| `public/app/banco.js` | Los 50 estudios de la base de Notion «Estudios por confirmar», con su código (`ref`), diseño y estado: 26 listos para revisar, 23 en preparación y 1 descartado |
| `public/app/semilla.js` | Otros 13 estudios de partida con sus fuentes, y los datos de la demostración |
| `public/app/app.js`, `dibujos.js`, `app.css` | Pantallas e ilustraciones |
| `textos-en.txt`, `en.py` | Textos de pantalla en inglés. `build.py` los aplica y se detiene si falta alguno |
| `public/app/en/estudios.js` | Los 63 estudios en inglés, con su dirección pública |
| `public/app/idioma.js`, `en/idioma.js` | Lo que cambia con el idioma: direcciones, teléfonos de ayuda y unidades |
| `public/app/unidades.js` | °F, mmol/L y lb. Se guarda siempre en la unidad del estudio |
| `src/index.js`, `src/almacen-d1.js` | API, acceso por código de correo y base de datos D1 |

## Cambiar textos

Si cambias un texto de `app.js` o `servicio.js`, cambia su línea en `textos-en.txt`. Si cambias o añades un estudio, hazlo también en `en/estudios.js`. `build.py` y las pruebas avisan de lo que falte. Los estudios que crea la gente se ven en el idioma en que se escribieron.

## Abrir el servicio real

1. El asesor médico revisa los estudios. El abogado revisa el consentimiento y «Tus datos» en los dos idiomas, la evaluación de impacto y si hace falta comité de ética. Para admitir gente de Estados Unidos hace falta también un abogado de allí (comité IRB y leyes estatales de datos de salud).
2. Poner los nombres definitivos en `NOMBRE`, rellenar `RESPONSABLE` y ejecutar `python3 build.py`.
3. `npx wrangler d1 create voluntarios --jurisdiction eu` y pegar el `database_id` en `wrangler.jsonc`.
4. `npx wrangler d1 migrations apply voluntarios --remote`
5. Crear una cuenta en Resend, verificar el dominio y guardar la clave: `npx wrangler secret put RESEND_API_KEY`
6. En `wrangler.jsonc`, `vars`: `REMITENTE` (correo que envía los códigos) y `ADMIN_EMAILS` (quién aprueba estudios, separados por comas).
7. `npx wrangler deploy`. Entrar con un correo de `ADMIN_EMAILS`, ir a Revisión, cargar los estudios de partida y aprobarlos uno a uno.
