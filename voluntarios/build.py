"""Genera la plataforma en español (es) e inglés (en y raíz), public/app/en/ y src/config.js. Uso: python3 build.py"""
import json
from html import escape as e
from pathlib import Path

import en

RAIZ = Path(__file__).parent
OUT = RAIZ / "public"

# Provisionales. En Habit Trials falta comprobar la marca; en diciembre de 2026 habittrials.com y .org no aparecían registrados.
NOMBRE = dict(es="Comprobao", en="Habit Trials")

# Responsable de los datos. Con los cuatro campos rellenos la web pasa a ser el servicio real.
# Hasta entonces es una demostración: ejemplos marcados como tales, todo queda en el navegador
# de quien la mira, no se envía nada, los buscadores no la indexan y estos datos no se publican.
RESPONSABLE = dict(
    nombre="Driveestate Solutions SL",  # Confirmar: escribir la razón social exacta, como en el Registro Mercantil.
    nif="",
    direccion="",
    email="privacy@habittrials.com",  # Crearlo en Cloudflare, Email Routing, cuando esté el dominio.
)
DOMINIO = "habittrials.com"
ABIERTO = all(RESPONSABLE.values())


T = {
"es": dict(
    desc="Plataforma de estudios ciudadanos sobre hábitos: duchas frías, ayuno, sueño, deporte. Permite apuntarse, anotar datos cada día, ver resultados y crear estudios propios. Ciencia ciudadana y autoexperimentos.",
    corta="Únete a estudios sobre hábitos desde casa, anota un par de datos al día y descubre qué funciona.",
    demo="<b>Demostración.</b> Los participantes, votos y resultados son de ejemplo. Lo que hagas se queda en tu navegador.",
    nav=[("estudios", "Estudios"), ("resultados", "Resultados"), ("crear", "Crear"), ("mi-panel", "Mi panel")], principal="Principal", inicio="inicio",
    lema="Opina con fundamento.", h1="¿La ducha fría funciona o es puro cuento? Lo probamos juntos", carga="Cargando…",
    pie="Esto no es consejo médico. Si tienes una enfermedad, habla con tu médico antes de cambiar un hábito.",
    enlaces=[("seguridad", "Seguridad"), ("privacidad", "Tus datos"), ("opina", "Danos tu opinión")], otro=("en", "English", "EN")),
"en": dict(
    desc="Citizen science platform for everyday habits: coffee timing, sleep, cold showers, fasting, exercise. Join a study from home, log a couple of numbers a day, see the results and create your own study. Self-experiments with real comparison groups.",
    corta="Is that wellness hack real? Join a study from home, log a couple of numbers a day and help find out.",
    demo="<b>Demo.</b> Participants, votes and results are examples. What you do stays in your browser.",
    nav=[("studies", "Studies"), ("results", "Results"), ("create", "Create"), ("my-studies", "My studies")], principal="Main", inicio="home",
    lema="Opinions, backed by evidence.", h1="Do cold showers work, or is it just hype? Let’s test it together", carga="Loading…",
    pie="This is not medical advice. If you have a health condition, talk to your doctor before changing a habit.",
    enlaces=[("safety", "Safety"), ("privacy", "Your data"), ("feedback", "Give feedback")], otro=("es", "Español", "ES")),
}


def mano(x, alto, piel, sombra, manga, giro=0, tirita=False):
    """Un brazo levantado. (x, alto) es el centro de la palma; el brazo sale por debajo del dibujo."""
    dedos = "".join(f'<path d="M{dx} -8L{dx*1.35:.0f} -{l}"/>' for dx, l in [(-27, 78), (-9, 96), (10, 92), (28, 70)])
    apos = '<g transform="translate(0 122) rotate(-14)"><rect x="-32" y="-12" width="64" height="24" rx="12" fill="#fff"/><rect x="-11" y="-12" width="22" height="24" fill="#d9dbe0"/></g>' if tirita else ""
    return f'''<g transform="translate({x} {alto}) rotate({giro} 0 300)"><path fill="{piel}" d="M-30 20h60l8 420h-76z"/><path fill="{sombra}" d="M12 40h18l8 400h-22z"/>
<g stroke="{piel}" stroke-width="18" stroke-linecap="round">{dedos}<path d="M26 34L62 0" stroke-width="20"/></g><rect x="-37" y="-22" width="74" height="78" rx="28" fill="{piel}"/><path d="M-20 14q20 14 42-2" fill="none" stroke="{sombra}" stroke-width="5" stroke-linecap="round"/>{apos}
<path fill="{manga}" d="M-52 190h104l12 260h-128z"/><path fill="#191b22" opacity=".16" d="M22 190h30l12 260h-34z"/><rect x="-57" y="180" width="114" height="26" rx="9" fill="{manga}"/><rect x="-57" y="198" width="114" height="8" rx="4" fill="#191b22" opacity=".2"/></g>'''


MANOS = '<svg class="manos" viewBox="0 0 1200 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + "".join([
    mano(95, 190, "#8a5638", "#6f4229", "#f3a712", -4), mano(400, 200, "#f0c19b", "#dba47b", "#f3a712", 3), mano(690, 195, "#c98d62", "#ad744b", "#f3a712", -3), mano(1010, 200, "#5b3826", "#472a1c", "#f3a712", 2),
    mano(245, 125, "#f3cdae", "#dfae89", "#2f7fc1", 3), mano(545, 115, "#7a4a30", "#613822", "#cf2a27", -2, True), mano(850, 130, "#e3ac82", "#c98f64", "#fff", 4), mano(1125, 135, "#f3cdae", "#dfae89", "#2f7fc1", -3),
]) + "</svg>"


def plataforma(idioma, base, elige=""):
    """Página única. Las pantallas las dibuja app.js, el de public/app/ o el de public/app/en/."""
    t, nombre = T[idioma], e(NOMBRE[idioma])
    cod, lengua, corto = t["otro"]
    demo = "" if ABIERTO else f'<p class="cinta">{t["demo"]}</p>'
    enlaces = lambda l: "".join(f'<a href="#{r}">{x}</a>' for r, x in l)
    otro = lambda x: f'<a data-otro="{base}{cod}/index.html" href="{base}{cod}/index.html" hreflang="{cod}" lang="{cod}"'+x
    buscadores = f'<link rel="canonical" href="https://{DOMINIO}/{idioma}/"><link rel="alternate" hreflang="es" href="https://{DOMINIO}/es/"><link rel="alternate" hreflang="en" href="https://{DOMINIO}/en/"><link rel="alternate" hreflang="x-default" href="https://{DOMINIO}/en/">'
    return f'''<!DOCTYPE html>
<html lang="{idioma}" data-modo="{"real" if ABIERTO else "demo"}"><head><meta charset="utf-8"><title>{nombre}</title>
<meta name="claude:search" content="{t["desc"]}">
<meta name="description" content="{t["corta"]}"><meta name="viewport" content="width=device-width,initial-scale=1">{"" if ABIERTO else '<meta name="robots" content="noindex">'}{elige}{buscadores if ABIERTO else ""}
<meta property="og:title" content="{nombre}"><meta property="og:description" content="{t["corta"]}"><meta property="og:type" content="website">
<link rel="stylesheet" href="{base}estilo.css"><link rel="stylesheet" href="{base}app/app.css"></head><body>
{demo}<header class="band top"><b><a href="#{t["inicio"]}">{nombre}</a></b><nav aria-label="{t["principal"]}">{enlaces(t["nav"])}{otro(f' aria-label="{lengua}">{corto}</a>')}</nav></header>
<main><section class="band"><h1>{t["h1"]}</h1><p>{t["carga"]}</p></section></main>
<footer class="band"><b>{nombre}</b><p>{t["lema"]}</p><p>{t["pie"]}</p><p>{" · ".join(enlaces([x]) for x in t["enlaces"])} · {otro(f'>{lengua}</a>')}</p></footer>
<p id="aviso" role="status" hidden></p><template id="manos">{MANOS}</template>
<script type="application/json" id="responsable">{json.dumps(RESPONSABLE if ABIERTO else dict.fromkeys(RESPONSABLE, ""), ensure_ascii=False).replace("<", "\\u003c")}</script>
<script type="module" src="{base}app/{"en/" if idioma == "en" else ""}app.js"></script></body></html>
'''


en.genera()
for i in T:
    (OUT / i).mkdir(exist_ok=True)
    (OUT / i / "index.html").write_text(plataforma(i, "../"), encoding="utf-8")
# La raíz la redirige el Worker según el idioma; sin él (en el artefacto) lo hace la propia página.
ELIGE = '<script>if(/^(es|ca|gl|eu)\\b/i.test(navigator.language))location.replace("es/index.html"+location.hash)</script>'
(OUT / "index.html").write_text(plataforma("en", "", ELIGE), encoding="utf-8")
(RAIZ / "src/config.js").write_text(f'''// Generado por build.py. No editar.
export const ABIERTO = {json.dumps(ABIERTO)};
''', encoding="utf-8")
