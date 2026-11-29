#!/usr/bin/env python3
"""Ensambla src/ en un único HTML.
   index.html  -> documento completo (abrir en el navegador o publicar en GitHub Pages / Cloudflare)
   artifact.html (en la ruta indicada por argumento) -> mismo contenido sin <html>/<head>, para Claude Artifacts."""
import pathlib, sys
here = pathlib.Path(__file__).parent
src = here / "src"
page = (src / "page.html").read_text()
for key, f in [("LEAFLET_CSS", "leaflet.css"), ("GEO", "geo.js"), ("DATA", "data.js"), ("DATA_STATES", "data-states.js"), ("DATA_CITIES", "data-cities.js"), ("DATA_POIS", "data-pois.js"), ("DATA_GEO", "data-geo.js"), ("DATA_TRAVEL", "data-travel.js"), ("APP", "app.js")]:
    page = page.replace("{{%s}}" % key, (src / f).read_text().replace("</script", "<\\/script"))
full = ('<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n'
        '</head>\n<body>\n' + page + '\n</body>\n</html>\n')
(here / "index.html").write_text(full)
if len(sys.argv) > 1:
    pathlib.Path(sys.argv[1]).write_text(page)
print("ok", len(full))
