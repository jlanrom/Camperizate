# Mirador de India

Mapa interactivo para aprender del lugar que estás mirando. La "lente" del centro del mapa decide qué ficha se muestra: India entera, un estado o una ciudad de la ruta (Delhi → Agra → Jodhpur → Ranakpur → Udaipur).

- **Explorar**: fichas de los 36 estados y territorios y de 24 ciudades, con hasta 10 temas cada una (se cambia de tema deslizando a los lados). 126 lugares (monumentos, parques nacionales, lagos) y 55 elementos de geografía física (picos, cordilleras, regiones y ríos), todos con su ficha.
- **Tu ubicación**: botón ◎. Con GPS en la versión independiente; dentro de Claude se marca tocando el mapa o pegando coordenadas o un enlace de Google Maps.
- **Retos**: test por lugar, «¿Dónde está?» (tocar en el mapa), ciudades en el mapa, línea del tiempo y, dentro de Claude, retos generados al momento.
- **Pasaporte**: XP, niveles y sellos (80% en el test). Se guarda en el navegador. Dentro de Claude incluye el ranking del grupo de viaje.
- **Precios y Consejos**: precios orientativos por zona, comprobador «¿me cobran de más?», cambio a euros y, dentro de Claude, lo que ha pagado el grupo (`src/data-travel.js`).

## Uso

Abre `index.html` en el navegador (sin servidor). Fuera de Claude, carga además las teselas de OpenStreetMap al acercarte y el botón ◎ usa el GPS.

## Editar

El contenido está en `src/data*.js` (país y ruta, estados, ciudades, lugares y geografía) y la lógica en `src/app.js`. Después de editar:

    python3 build.py

Fronteras y ríos: Natural Earth (dominio público). Mapa: Leaflet 1.9.4.
