"""Genera la plataforma (es), la página de espera en inglés (en) y src/config.js. Uso: python3 build.py"""
import json
from html import escape as e
from pathlib import Path

RAIZ = Path(__file__).parent
OUT = RAIZ / "public"

NOMBRE = "Lo probamos"  # Provisional: falta elegir el nombre internacional.

# Responsable de los datos. Con los tres campos rellenos la web pasa a ser el servicio real.
# Hasta entonces es una demostración: ejemplos marcados como tales, todo queda en el navegador
# de quien la mira, no se envía nada y los buscadores no la indexan.
RESPONSABLE = dict(nombre="", direccion="", email="")
VERSION_CONSENTIMIENTO = "2026-12-25"  # Cambiar si cambia el texto de la casilla o de «Tus datos».
ABIERTO = all(RESPONSABLE.values())

PAISES = [("ES", "España", "Spain"), ("DE", "Alemania", "Germany"), ("BE", "Bélgica", "Belgium"), ("FR", "Francia", "France"),
          ("IT", "Italia", "Italy"), ("NL", "Países Bajos", "Netherlands"), ("PT", "Portugal", "Portugal"), ("ZZ", "Otro país", "Another country")]

TOPS = "https://hra.nhs.uk/about-us/committees-and-services/the-over-volunteering-prevention-system"

T = {
"en": dict(
    otro="Español", desc="Waiting page for people who want to take part in scientific studies. It explains how the service will work and lets visitors leave an email to hear when it opens.",
    h1="Find scientific studies you can take part in",
    intro="We are building a single profile that shows you the studies you could join. We will start in Spain. Leave your email and we will tell you when we open.",
    form="Tell me when you open", email="Email address", pais="Country you live in", elige="Choose a country",
    mayor="I am 18 or older.", consiente="You may keep my email and country to tell me when you open.", ver="What we do with your data",
    boton="Join the list", cerrado="Sign-up is not open yet. You can look at the form, but it will not save anything.",
    ok="You are on the list. We will write to you when we open.", nook="Sign-up is not open yet. We have not saved your email.",
    mal="We could not save your email. Please try again in a few minutes.", enviando="Saving…",
    como="How it will work",
    pasos=[("Fill in your profile", "A few questions about you, your health and your availability. It will take less than five minutes."),
           ("See where you fit", "We will explain what each study requires in plain words."),
           ("Decide if you are interested", "If you want to take part, we will send your details to that centre and it will call you for a screening visit.")],
    seg="Your safety comes before any study",
    reglas=[("The centre decides who joins", "We inform you and put you in touch. The study team always makes the medical selection."),
            ("Every study must be approved", "In Spain, a medicine trial needs a favourable opinion from an ethics committee and authorisation from the medicines agency."),
            ("You give permission each time", "No centre will receive your details without your consent for that study."),
            ("You need a break between studies", f'Trials too close together can mix medicines or <a href="{TOPS}">cause anaemia from giving blood samples</a>. If it is too soon for you to return, we will tell you and will not send your request.')],
    puertas="Two ways to take part",
    p1=("First, official studies", "Hospitals and research centres run them. Many look for healthy people, because most medicines are tested in them first."),
    p2=("Later, open experiments", "Simple, low-risk tests of everyday habits that you do at home. A doctor will approve each one and we will publish the results."),
    datos="Your data",
    dl=[("What we ask for", "Your email and country. We also keep the language, the date and the version of the text you accepted. We do not ask for health data."),
        ("What for", "Only to tell you when we open, with your consent."),
        ("How long", "Until we tell you we are open, and for 12 months at most."),
        ("Where", "In a Cloudflare database located in the European Union. We do not sell your data or give it to any centre."),
        ("Your rights", "You can ask to see, correct or delete your data, withdraw your consent at any time, and complain to the Spanish data protection agency (AEPD).")],
    resp="Who is responsible", sinresp="We will state it here before sign-up opens.",
    pie="This site does not give medical advice or use cookies. Joining the list does not commit you to any study."),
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


def pagina(idioma, base, otro):
    t = T[idioma]
    opciones = "".join(f'<option value="{c}">{en}</option>' for c, _, en in PAISES)
    r = RESPONSABLE
    quien = f'{e(r["nombre"])}, {e(r["direccion"])}. <a href="mailto:{e(r["email"])}">{e(r["email"])}</a>' if ABIERTO else t["sinresp"]
    dl = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in [(t["resp"], quien), *t["dl"]])
    textos = json.dumps({k: t[k] for k in ("ok", "nook", "mal", "enviando", "boton")} | {"idioma": idioma, "abierto": ABIERTO}, ensure_ascii=False)
    return f'''<!DOCTYPE html>
<html lang="{idioma}"><head><meta charset="utf-8"><title>{e(NOMBRE)}</title>
<meta name="claude:search" content="{t["desc"]}">
<meta name="description" content="{t["desc"]}"><meta name="viewport" content="width=device-width,initial-scale=1">{"" if ABIERTO else '<meta name="robots" content="noindex">'}
<link rel="stylesheet" href="{base}estilo.css"></head><body>
<div class="hero"><header class="band top"><b>{e(NOMBRE)}</b><a href="{otro}" lang="{"en" if idioma == "es" else "es"}">{t["otro"]}</a></header>
<main class="band lead"><div><h1>{t["h1"]}</h1><p>{t["intro"]}</p></div>
<form id="lista" novalidate><h2>{t["form"]}</h2>{"" if ABIERTO else f'<p class="aviso">{t["cerrado"]}</p>'}
<label for="email">{t["email"]}</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" required>
<label for="pais">{t["pais"]}</label><select id="pais" name="pais" autocomplete="country" required><option value="">{t["elige"]}</option>{opciones}</select>
<div class="trampa" aria-hidden="true"><input id="web" name="web" tabindex="-1" autocomplete="off"></div>
<label class="si"><input id="mayor" type="checkbox" required><span>{t["mayor"]}</span></label>
<label class="si"><input id="consiente" type="checkbox" required><span>{t["consiente"]}</span></label>
<p class="mini"><a href="#datos">{t["ver"]}</a></p><button id="enviar">{t["boton"]}</button><p id="estado" role="status"></p></form></main>{MANOS}</div>
<section class="band"><h2>{t["como"]}</h2><ol class="steps">{"".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a, b in t["pasos"])}</ol></section>
<section class="band blue"><h2>{t["seg"]}</h2><div class="reglas">{"".join(f"<div><h3>{a}</h3><p>{b}</p></div>" for a, b in t["reglas"])}</div></section>
<section class="band"><h2>{t["puertas"]}</h2><div class="reglas">{"".join(f"<div><h3>{a}</h3><p>{b}</p></div>" for a, b in (t["p1"], t["p2"]))}</div></section>
<section class="band yellow" id="datos"><h2>{t["datos"]}</h2><dl>{dl}</dl></section>
<footer class="band"><b>{e(NOMBRE)}</b><p>{t["pie"]}</p></footer>
<script>{{
const t={textos},f=document.getElementById('lista'),s=document.getElementById('estado'),b=document.getElementById('enviar'),$=i=>document.getElementById(i);
f.addEventListener('submit',async ev=>{{
  ev.preventDefault();
  if(!f.reportValidity())return;
  if(!t.abierto){{s.textContent=t.nook;return}}
  b.disabled=true;b.textContent=t.enviando;s.textContent='';
  try{{
    const r=await fetch('/api/lista-espera',{{method:'POST',headers:{{'content-type':'application/json'}},body:JSON.stringify({{email:$('email').value,pais:$('pais').value,web:$('web').value,mayor:$('mayor').checked,consiente:$('consiente').checked,idioma:t.idioma}})}});
    if(!r.ok)throw 0;
    s.textContent=t.ok;f.reset();
  }}catch{{s.textContent=t.mal}}
  b.disabled=false;b.textContent=t.boton;
}});
}}</script></body></html>
'''


def plataforma(base):
    """Página única en español. Las pantallas las dibuja public/app/app.js."""
    desc = "Plataforma de estudios ciudadanos sobre hábitos: duchas frías, ayuno, sueño, deporte. Permite apuntarse, anotar datos cada día, ver resultados y crear estudios propios. Ciencia ciudadana y autoexperimentos."
    demo = "" if ABIERTO else '<p class="cinta"><b>Demostración.</b> Los participantes, votos y resultados son de ejemplo. Lo que hagas se queda en tu navegador.</p>'
    return f'''<!DOCTYPE html>
<html lang="es" data-modo="{"real" if ABIERTO else "demo"}"><head><meta charset="utf-8"><title>{e(NOMBRE)}</title>
<meta name="claude:search" content="{desc}">
<meta name="description" content="{desc}"><meta name="viewport" content="width=device-width,initial-scale=1">{"" if ABIERTO else '<meta name="robots" content="noindex">'}
<link rel="stylesheet" href="{base}estilo.css"><link rel="stylesheet" href="{base}app/app.css"></head><body>
{demo}<header class="band top"><b><a href="#inicio">{e(NOMBRE)}</a></b><nav aria-label="Principal"><a href="#estudios">Estudios</a><a href="#resultados">Resultados</a><a href="#crear">Crear</a><a href="#mi-panel">Mi panel</a></nav></header>
<main><section class="band"><h1>Estudios sobre hábitos, hechos entre todos</h1><p>Cargando…</p></section></main>
<footer class="band"><b>{e(NOMBRE)}</b><p>Esto no es consejo médico. Si tienes una enfermedad, habla con tu médico antes de cambiar un hábito.</p><p><a href="#seguridad">Seguridad</a> · <a href="#privacidad">Tus datos</a> · <a href="{base}en/index.html" lang="en">English</a></p></footer>
<p id="aviso" role="status" hidden></p><template id="manos">{MANOS}</template>
<script type="application/json" id="responsable">{json.dumps(RESPONSABLE, ensure_ascii=False).replace("<", "\\u003c")}</script>
<script type="module" src="{base}app/app.js"></script></body></html>
'''


for i in ("es", "en"):
    (OUT / i).mkdir(exist_ok=True)
(OUT / "en/index.html").write_text(pagina("en", "../", "../es/index.html"), encoding="utf-8")
(OUT / "es/index.html").write_text(plataforma("../"), encoding="utf-8")
# La raíz la redirige el Worker según el idioma; esta copia sirve para verla sin él.
(OUT / "index.html").write_text(plataforma(""), encoding="utf-8")
(RAIZ / "src/config.js").write_text(f'''// Generado por build.py. No editar.
export const ABIERTO = {json.dumps(ABIERTO)};
export const VERSION = {json.dumps(VERSION_CONSENTIMIENTO)};
export const PAISES = {json.dumps([p[0] for p in PAISES])};
''', encoding="utf-8")
