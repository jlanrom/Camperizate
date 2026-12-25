# Lo probamos (fase 0)

Web estática de los tres experimentos piloto. No depende de las webs de Camperízate.

- `python3 build.py` regenera `public/`. Los textos y las fuentes están al principio del script; no editar el HTML a mano.
- Despliegue: `npx wrangler deploy` desde esta carpeta.

## Antes de lanzar

1. El asesor científico aprueba los tres protocolos, que ahora son borradores.
2. El abogado revisa el consentimiento, la evaluación de impacto y si hace falta comité de ética.
3. Poner la URL del formulario de cada experimento en `inscripcion` y la de propuestas en `FORM_PREGUNTAS`.
4. Añadir aviso legal y política de privacidad con los datos del responsable, y cambiar la frase del pie y la de «Tus datos» que dicen que no se recogen datos.
5. Cambiar `BORRADOR` a `False` para que los buscadores indexen la web.
