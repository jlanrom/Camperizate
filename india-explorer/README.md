# Mirador de India

Mapa interactivo para aprender del lugar que estás mirando. La "lente" del centro del mapa decide qué ficha se muestra: India entera, un estado o una ciudad de la ruta (Delhi → Agra → Jodhpur → Ranakpur → Udaipur).

- **Explorar**: 10 temas por lugar (geografía, demografía, historia, estadísticas, empresas, política, naturaleza, animales, religión, eventos) y 34 monumentos con dato curioso y enlace a Google Maps.
- **Retos**: test por lugar, «¿Dónde está?» (tocar en el mapa), ciudades en el mapa, línea del tiempo y, dentro de Claude, retos generados al momento.
- **Pasaporte**: XP, niveles y sellos (80% en el test). Se guarda en el navegador.

## Uso

Abre `index.html` en el navegador (sin servidor). Fuera de Claude, carga además las teselas de OpenStreetMap al acercarte y el botón ◎ usa el GPS.

## Editar

El contenido está en `src/data.js` y la lógica en `src/app.js`. Después de editar:

    python3 build.py

Fronteras y ríos: Natural Earth (dominio público). Mapa: Leaflet 1.9.4.
