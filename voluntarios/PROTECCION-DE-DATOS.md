# Protección de datos: borrador para el abogado

Preparado el 2 de enero de 2027. Describe lo que hace el código. Nada de esto está validado por un abogado. Lo marcado con **[ ]** hay que completarlo o decidirlo.

## Antes de abrir

1. **[ ]** Razón social exacta, NIF, domicilio y datos registrales de la responsable. Ahora pone «Driveestate Solutions SL», sin confirmar.
2. **[ ]** Terminar y firmar la evaluación de impacto (abajo hay una base). Tratamos datos de salud de forma organizada, así que damos por hecho que es obligatoria.
3. **[ ]** Decidir si hace falta delegado de protección de datos. Con datos de salud de mucha gente, lo prudente es nombrarlo. Si se nombra, su contacto va en «Tus datos».
4. **[ ]** Decidir qué estudios necesitan un comité de ética. **Que no haga falta un médico no significa que no haga falta un comité.** Preguntarlo sobre todo para los que asignan por sorteo qué hacer.
5. **[ ]** Seguro de responsabilidad civil: confirmar que cubre estudios con personas.
6. **[ ]** Estados Unidos: un abogado de allí tiene que ver si hace falta un comité (IRB) y qué piden las leyes estatales de datos de salud, como la de Washington. Hasta entonces, no anunciar los estudios allí para captar participantes.
7. **[ ]** Reino Unido: ver si hace falta un representante.
8. **[ ]** Aceptar los contratos de encargado de Cloudflare y Resend y guardar copia.
9. **[ ]** Contrato con el médico que revisa: nombre, número de colegiado, qué aprueba y confidencialidad.
10. **[ ]** Decidir si quien crea un estudio es responsable junto con la empresa, y qué condiciones acepta.

## Registro de actividades

| | Cuentas | Estudios | Avisos de problemas | Opiniones |
| --- | --- | --- | --- | --- |
| Para qué | Entrar en la web | Hacer el estudio y publicar el resultado de grupo | Proteger a los participantes | Mejorar la web |
| Base | Prestar el servicio **[ ]** | Consentimiento explícito (art. 6.1.a y 9.2.a del RGPD) | **[ ]** Consentimiento o interés vital | Interés legítimo **[ ]** |
| Datos | Correo | Lo que se anota: ánimo, sueño, tensión, glucosa, etc. | Texto libre, puede incluir salud | Texto libre, sin identificar |
| Quién los ve | La persona y, si es del equipo, su correo | Quien creó el estudio, al cerrarlo y con código; el equipo | El equipo y el médico | El equipo |
| Cuánto tiempo | Hasta borrarla o 2 años sin entrar | 1 año desde el cierre o hasta retirarse | 1 año desde el cierre del estudio | 1 año |

**Encargados**

- **Cloudflare:** aloja la web y la base de datos. La base se crea con jurisdicción de la UE, que no se puede cambiar después. Su documentación no aclara si las copias de seguridad también se quedan en la UE. **[ ]** Preguntarlo.
- **Resend:** envía los códigos de acceso. Guarda los correos en Estados Unidos, 30 días en los planes normales, aunque se envíen desde Irlanda. Usa cláusulas contractuales tipo y está en el Marco de Privacidad UE-EE. UU.

## Medidas que ya están en el código

- El correo y los datos de salud se cifran (AES-256-GCM) antes de llegar a la base de datos. La clave no está en la base ni en el código.
- El correo está separado de los registros. Los registros llevan solo un código aleatorio.
- No se pide el nombre. Las respuestas para saber si alguien encaja no se guardan.
- Se entra con un código de un solo uso que caduca en 10 minutos. Hay tope de intentos por conexión y por correo, sin guardar la dirección IP.
- El equipo tiene que entrar de nuevo cada 12 horas. Cada vez que alguien abre datos de participantes queda escrito.
- Quien crea un estudio no ve valores hasta que se cierra. Nunca ve textos libres ni correos.
- No se publica ninguna media con menos de 5 personas por grupo.
- Cada persona puede descargar sus datos, retirarse y borrar su cuenta sin pedirlo.
- El borrado por plazos es automático, cada madrugada.
- La web no carga nada de terceros y no usa cookies de seguimiento.

## Base para la evaluación de impacto

| Riesgo | Qué lo reduce | Qué queda |
| --- | --- | --- |
| Se filtra la base de datos | Cifrado propio, clave aparte | Se vería cuántas personas internas hay en cada estudio, y los votos y propuestas, que no van cifrados |
| Roban el correo de alguien del equipo | Sesión corta, accesos anotados | Con ese correo se entra. Ese correo debe tener verificación en dos pasos |
| Se reconoce a una persona en los datos de un estudio pequeño | Mínimo de 5, sin edad, sexo ni textos | Quien crea el estudio puede conocer a los participantes |
| Alguien se hace daño siguiendo una pauta | Exclusiones, revisión, aviso de problemas y botón de parar | El equipo tiene que leer los avisos a diario |
| Se pierde la clave de cifrado | Copia fuera de Cloudflare | Sin copia, los datos no se recuperan |
| Participa un menor | Declaración de 18 años y edad en cada estudio | No se comprueba la edad |

## Si hay una brecha

1. Cerrar el acceso: cambiar `RESEND_API_KEY`, borrar las sesiones (`DELETE FROM sesiones`) y, si hace falta, apagar el Worker.
2. Anotar la hora en que se supo, qué datos y cuántas personas.
3. Si hay riesgo para las personas, avisar a la AEPD **en 72 horas** desde que se supo.
4. Si el riesgo es alto, avisar también a las personas afectadas.
5. Ver si hay que avisar en otros países.
6. Guardar por escrito qué pasó y qué se hizo, aunque no haya que avisar.

## Si cambia algo

Los plazos de `src/limpieza.js` y los de «Tus datos» tienen que decir lo mismo. Si cambia el texto del consentimiento o de «Tus datos», cambiar también `VERSION_CONSENTIMIENTO` en `public/app/servicio.js`: cada persona queda ligada a la versión que aceptó.
