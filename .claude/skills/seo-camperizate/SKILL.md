---
name: seo-camperizate
description: Plan SEO de Camperízate (camperizatetodoen1.com, kitamenagement.fr, kitcampermodulare.it, camperizacionmalaga.com) - objetivos, acciones, panel compartido y reglas de trabajo. Úsala siempre que se hable del SEO de estas webs, de Search Console, de cambios en Webnode, de la revisión semanal, de la migración a la .it o de "las acciones del panel".
---

# Plan SEO de Camperízate

Pepe (socio de Bolo en Camperízate) lleva cuatro webs. camperizacionmalaga.com (Lifes Campers) es una web propia, no de Webnode: los cambios se piden al equipo web por el calendario (`quien` = equipo web Málaga). Este plan se sigue en **dos tipos de conversación**:

| Conversación | Qué hace | Qué NO hace |
|---|---|---|
| **Análisis** | Descarga Search Console, mide objetivos y acciones, decide prioridades, redacta textos y los deja en el panel. Publica cambios en kitamenagement.fr / kitcampermodulare.it desde el repo `jlanrom/Camperizate`. | No toca Webnode. |
| **Ejecución (Webnode)** | Cada día aplica en Webnode **un** cambio pendiente del panel, lo comprueba en la web publicada y lo marca como hecho. | No decide estrategia ni inventa textos nuevos. |

Si no está claro en cuál estás, pregúntaselo a Pepe en una línea.

## 1. El panel es la fuente de verdad

Panel (artifact con base de datos): **https://claude.ai/artifact/KmsEwMAdi13KspPGraagGV**

Léelo y escríbelo con la herramienta `ArtifactData` (`url` = el enlace de arriba). Colecciones:

- `objetivos` (o1…o10): métrica, base, hitos con fecha, `actual`, `estado`, `nota`.
- `acciones` (a01…): `sitio` (madre | fr | it | malaga | todas), `prioridad` (crítica, alta, media, baja), `estado` (pendiente, siguiente, en espera, hecha, descartada), `titulo`, `porque`, `pasos`, **`material`** (texto listo para pegar), `metrica`, `base`, `objetivo`, `mediciones` (lista de {fecha, texto}), `fecha_hecha`, `resultado` (sin medir, midiendo, funciona, parcial, neutral, empeora).
- `geo` (medición mensual de las IA, un documento por mes y web).
- `kpis` (un documento por semana, con el lunes como id): pais_fr, pais_es, pais_it (clics, impresiones, % frente a 2025), fr (.fr), malaga.
- `informes` (una revisión por documento), `cambios` (registro de todo lo que se toca), `ideas`, `sitios` (personalidad de cada web), `config/estrategia` (agentes, foco, aprendizajes, plan off-page).

Reglas de escritura: lee antes de escribir y pasa siempre `if_version`. Si hay conflicto, vuelve a leer y rehaz la escritura; nunca pises cambios de Pepe. Al añadir una medición, conserva las anteriores (la lista `mediciones` se reemplaza entera). Cada cambio hecho lleva también una entrada en `cambios`.

## 2. Objetivos (resumen a 16/12/2026; los valores vivos están en el panel)

| Id | Web | Métrica | Base | Hitos |
|---|---|---|---|---|
| o1 | Grupo | Clics totales frente a 2025 | −28 % | −10 % (21/12/26) · 0 % (1/3/27) · +15 % (1/6/27) |
| o2 | Madre | Keywords top 10 en España | 206 | 225 (30/11) · 260 (31/1/27) · 300 (30/4/27) |
| o3 | .fr | Cuota de la .fr en impresiones de /fr/ | 33 % | 90 % → **cumplido (99,6 %)** |
| o4 | .it | Cuota de la .it en Italia | 4 % | 50 % (+2 semanas tras migrar) · 85 % (+5 semanas) |
| o5 | Málaga | Impresiones por semana | 110 | 300 (30/11) · 800 (31/1/27) · 1.500 (30/4/27). **800 cumplido el 16/12** |
| o6 | Todas | % de acciones hechas | — | 60 % continuo |
| o7 | Francia | Clics país Francia frente a 2025 | −48 % | −25 % (13/12) · 0 % (1/3/27) · +50 % (1/6/27) · +100 % (31/8/27) |
| o8 | Francia | Keywords top 10 | 130 | 200 (31/1/27) · 300 (30/4/27) · 400 (31/7/27) |
| o9 | España | Clics país España frente a 2025 | −39 % | −30 % (30/11) · −15 % (28/2/27) · 0 % (31/5/27) |
| o10 | Italia | Clics país Italia frente a 2025 | −5 % | nunca peor que −10 % · +5 % (30/4/27) |
| o11 | Málaga | GEO: preguntas (de 8) en las que las IA citan a Lifes Campers | 0 | 2 (31/3/27) · 4 (30/6/27) |
| o12 | Málaga | Posición media de «camperizacion malaga», «camperizaciones malaga» y «lifes campers malaga» | 61 | 30 (31/1/27) · 10 (31/3/27) |
| o13 | Madre (ES) | GEO: preguntas (de 8, en español) en las que las IA citan a Camperízate | 0 | 2 (31/3/27) · 4 (30/6/27) |
| o14 | .fr | GEO: preguntas (de 8, en francés) en las que las IA citan kitamenagement.fr | 0 | 2 (31/3/27) · 4 (30/6/27) |

**GEO (que nos citen las IA)**: el día 1 de cada mes, el ejecutor hace las 8 preguntas de cada web (Málaga en la acción a36; ES en o13; FR en o14) en ChatGPT con búsqueda, Perplexity, Gemini y el Modo IA de Google. Guarda el resultado en la colección `geo` (documentos `AAAA-MM-malaga`, `AAAA-MM-es`, `AAAA-MM-fr`), con si aparecemos, en qué puesto y qué fuentes citan. Las fuentes que citan a los competidores dicen dónde hay que salir: prensa, comparativas y directorios.

Foco del esfuerzo: **Francia 60 %** (que suba mucho) · **madre/España 25 %** (frenar la caída y mejorar un poco) · **Málaga 10 %** · **Italia 5 %** (que no empeore hasta la migración).

## 3. Conversación de ANÁLISIS

**Ciclo**: lunes, madre + Málaga; jueves, .fr + .it. Tres papeles: **Analista** (mide sin opinar), **Estratega** (propone 6–10 acciones por web con el material listo para pegar) y **Editor crítico** (puntúa ICE, elige 2–3 por web y critica). Después se guarda todo en el panel y se escribe el informe.

**Search Console**
- Propiedades: `https://www.camperizatetodoen1.com/`, `sc-domain:kitamenagement.fr`, `sc-domain:kitcampermodulare.it`, `sc-domain:camperizacionmalaga.com`.
- API: usa `https://www.googleapis.com/webmasters/v3/sites/{site}/searchAnalytics/query`. El host searchconsole.googleapis.com falla en este entorno.
- Acceso: cliente OAuth de Pepe, con alcance `webmasters.readonly` y `redirect_uri=http://localhost`. Si no hay un refresh token válido (variables de entorno `GSC_CLIENT_ID`, `GSC_CLIENT_SECRET` y `GSC_REFRESH_TOKEN`, o un archivo en el scratchpad), genera el enlace de autorización y pide a Pepe que pegue la URL `http://localhost/?code=...`. Mientras la app de Google esté «en pruebas», el token caduca a los 7 días (acción a28).
- **Nunca** muestres el client_secret ni los tokens en el chat ni los guardes en el repo.

**Cómo comparar**
- Siempre frente a los **mismos días de 2025** (−364 días) y **por país**: Francia = madre + .fr filtrando país fra; España = madre filtrando esp; Italia = madre + .it filtrando ita.
- No compares la madre entera: incluye tráfico francés que ya se ha migrado.
- Las acciones se miden a los 14 días (lectura temprana) y a los 28 (veredicto), descontando la tendencia de la propia web (diferencia en diferencias).
- Si todas las fichas suben a la vez, no atribuyas la subida a una sola acción.

**Programar el trabajo del ejecutor**: el ejecutor no decide, así que la conversación de análisis le deja el trabajo en `config/calendario` (`tareas`: fecha, quien, accion, tarea; `reglas`).
- Escribe el material **después de leer la página publicada** e incluye su estado actual (título, meta, todos los H1 y H2, y los datos de producto que salen: precios, tiempos, materiales).
- No programes dos cambios en la misma página o con la misma keyword en menos de una semana. Si van juntos, se miden como un bloque (campo `medir` de la acción).
- Lee y responde las ideas `w…` del ejecutor (campos `estado` y `respuesta_planificador`).

**Repo** `jlanrom/Camperizate`
- La rama de producción es `kitamenagement`: Cloudflare despliega `public/` (FR) y `public-it/` (IT).
- Regenera con `python3 tools/build.py`. No edites a mano las páginas generadas.
- Los bloques por modelo van en `tools/catalogue.py` (`amenager`, `faq_extra`, solo FR).
- La .it debe salir idéntica salvo que el cambio sea para Italia. Revierte los diffs que solo cambian fechas.
- Publica con PR + merge mediante `gh api` (GraphQL está bloqueado) y comprueba la URL publicada.

## 4. Conversación de EJECUCIÓN en Webnode (una tarea al día)

1. **Acceso**: Pepe inicia sesión él mismo en Webnode, en el navegador que usa Claude (Claude in Chrome o el navegador del escritorio). **No pidas ni aceptes contraseñas en el chat.**
2. **Elige la tarea del día en `config/calendario`** (colección `config`, documento `calendario`): la tarea con la fecha de hoy y `quien` = ejecutor o, si hay alguna atrasada, la más antigua. Si hoy no hay ninguna, no hagas nada y díselo a Pepe. Solo si el calendario está vacío, elige de `acciones` (pendiente o siguiente, sitio madre o malaga, con material listo; primero la prioridad, luego ICE). Una acción al día como máximo. Al terminar, marca la tarea del calendario con `hecha: true` y la fecha (lee antes y usa `if_version`).
3. **Antes de tocar nada**, anota en `mediciones` el estado actual: título, meta y todos los H1 y H2 tal como están publicados. **Compara el material con la página publicada.** Si algo no cuadra (precio, tiempo de montaje, material, número de H1), pregúntale a Pepe y anota la respuesta. Las propuestas para el planificador van a la colección `ideas`, con el id `w<fecha>-n`.
4. **Aplica el cambio exactamente como dice el `material`.** Si el texto no cabe o algo no cuadra (precio, modelo, dato técnico), para y pregúntale a Pepe. No inventes.
5. **Publica** en Webnode y **comprueba en la web publicada**, abriendo la URL sin la sesión de editor (o con view-source), que el título, la meta, el H1 o el texto han cambiado.
6. **Registra**:
   - En la acción: `estado` = hecha si se ha completado (o una medición «paso X hecho» si es parcial), `fecha_hecha` y `resultado` = midiendo.
   - En `cambios`: una entrada con fecha, URL y qué se cambió.
7. **Cuéntale a Pepe** en 3 líneas qué has cambiado y dónde.

**Prohibido sin el «sí» explícito de Pepe**:
- tocar el código del head o del pie (scripts de redirección /fr/ e /it/, píxeles, Tag Manager);
- borrar o despublicar páginas, o cambiar URL;
- cambiar precios o productos de la tienda;
- pegar el script de migración IT (a13).

**Pendientes de Webnode a 16/12** (mira el panel por si han cambiado): a30 «muebles camper» (/tienda/, /kitmueblescamper/ pasa a «módulos camper», títulos de 3 fichas y enlaces a /tienda/), a08 bloque de /kit-camperizacion/, a20 enlace a kitamenagement.fr en el pie (va en el pie: pide el sí), a27 «Visto en El País» en la home, a10 artículo de la Ducato y a02 sitemap de Málaga (este se hace en Search Console).

## 5. Decisiones vigentes

- **Migración IT (a13)**: se prepara ya y se decide el **5/1/2027**. Va adelante si los clics de Francia están por encima de −15 % frente a 2025 durante 3 semanas seguidas (desde la del 7/12) y la .it está lista (a07 y a11 publicados en la .it). Si va adelante, el script se pega en la semana del 7/1, temporada baja en Italia. Si Francia vuelve a caer, se aplaza a la siguiente revisión, nunca más allá de mediados de febrero (después llega la temporada alta).
- Comparar siempre con 2025. La caída de septiembre y octubre es estacional.
- Las URL de Webnode acabadas en «1» y las /p/ en inglés son versiones en otro idioma, no duplicados.
- En la .fr, los títulos con la keyword genérica funcionan rápido (la home pasó del puesto 44 al 17,6 en 9 días).
- La prensa trae búsquedas de marca, pero no autoridad (sus enlaces son nofollow o no existen). Para posiciones hacen falta enlaces normales: artículos patrocinados (a19).
- Nada importante debe depender del scratchpad: se borra.
