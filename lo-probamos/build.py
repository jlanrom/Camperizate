"""Genera la web de Lo probamos en public/. Uso: python3 build.py"""
from html import escape as e
from pathlib import Path

OUT = Path(__file__).parent / "public"

# True: los buscadores no indexan la web. Pasar a False el día del lanzamiento.
BORRADOR = True
# Contacto o formulario para proponer preguntas (URL https). Vacío: la web dice que aún no se reciben.
FORM_PREGUNTAS = ""

DOI = "https://doi.org/"
CAFE = ("Antonio y otros, 2024", DOI + "10.1080/15502783.2024.2323919")
MOVIL = ("He y otros, 2020", DOI + "10.1371/journal.pone.0228756")
LISTA = ("Scullin y otros, 2018", DOI + "10.1037/xge0000374")

# inscripcion: URL del formulario con consentimiento. Rellenar SOLO cuando el asesor
# científico haya aprobado el protocolo y el abogado el consentimiento.
EXPERIMENTOS = [
    dict(slug="cafe", inscripcion="", titulo="¿Esperar 90 minutos para el café evita el bajón de la tarde?",
         a="Primer café en los 30 minutos después de levantarte", b="Primer café 90 minutos después de levantarte",
         porque="Es un consejo muy repetido en redes. Una revisión de 2024 no encontró pruebas de que funcione.",
         evidencia="La revisión concluye que no hay evidencia de que tomar cafeína al despertar cause el bajón de la tarde, ni de que retrasarla lo evite. Varios de sus autores declaran vínculos con el sector de los suplementos.",
         fuente=CAFE, medida="Somnolencia a las 16:00, del 1 (muy despierto) al 9 (luchando contra el sueño).",
         extra="Hora de levantarte, hora del primer café y cuántos cafés has tomado.",
         diario="Un minuto al día, a las 16:00.",
         no=["No tomas café a diario: nadie debe empezar por el experimento.", "Tomas medicación o tienes una enfermedad que desaconseje la cafeína."],
         limite="Cada persona sabe en qué grupo está, y sus expectativas pueden influir en lo que anota."),
    dict(slug="movil", inscripcion="", titulo="¿Dejar el móvil 30 minutos antes de acostarte te ayuda a dormir?",
         a="Sin móvil desde 30 minutos antes de acostarte", b="Tu rutina de siempre con el móvil",
         porque="Hay un ensayo piloto con buenos resultados, pero solo participaron 38 personas.",
         evidencia="En ese ensayo, quienes dejaron el móvil 30 minutos antes de acostarse durante cuatro semanas tardaron menos en dormirse y durmieron más. Con 19 personas por grupo hace falta repetirlo.",
         fuente=MOVIL, medida="Minutos que crees que tardaste en dormirte, anotados al despertar.",
         extra="Hora de acostarte, hora de levantarte y calidad del sueño del 1 al 5.",
         diario="Un minuto al día, al despertar.",
         no=["Necesitas tener el móvil a mano por la noche, por trabajo o para cuidar de alguien.", "Tienes un trastorno del sueño diagnosticado o tomas medicación para dormir."],
         limite="El tiempo que tardas en dormirte es una estimación tuya, no una medición de laboratorio."),
    dict(slug="lista", inscripcion="", titulo="¿Escribir las tareas de mañana te ayuda a dormirte antes?",
         a="Cinco minutos escribiendo lo que tienes pendiente", b="Cinco minutos escribiendo lo que ya has hecho",
         porque="Funcionó en un laboratorio con 57 jóvenes. Falta saber si pasa lo mismo en casa.",
         evidencia="Los participantes, de 18 a 30 años, durmieron una noche en el laboratorio. Quienes escribieron sus tareas pendientes se durmieron antes que quienes escribieron las ya terminadas.",
         fuente=LISTA, medida="Minutos que crees que tardaste en dormirte, anotados al despertar.",
         extra="Si escribiste la lista, a qué hora te acostaste y calidad del sueño del 1 al 5.",
         diario="Cinco minutos por la noche y uno al despertar. No tienes que enseñarnos la lista.",
         no=["Tienes un trastorno del sueño diagnosticado o tomas medicación para dormir.", "Repasar tus pendientes por la noche te genera mucha ansiedad."],
         limite="Los dos grupos escriben, así que el resultado no dirá si es mejor escribir que no hacer nada."),
]

# (afirmación, veredicto, explicación, [(fuente, url)], experimento o None)
PREGUNTAS = [
    ("Esperar 90 minutos para tomar café evita el bajón de la tarde", "Sin evidencia", "Una revisión de 2024 no encontró pruebas a favor.", [CAFE], "cafe"),
    ("Dejar el móvil antes de acostarte mejora el sueño", "En discusión", "Un ensayo piloto de cuatro semanas con 38 personas dice que sí. Es una muestra muy pequeña.", [MOVIL], "movil"),
    ("Escribir la lista de tareas ayuda a dormirse antes", "En discusión", "Así ocurrió en un estudio de laboratorio de una noche con 57 jóvenes.", [LISTA], "lista"),
    ("No enjuagarse después de cepillarse protege los dientes", "En discusión", "Enjuagarse influye en el flúor que queda en la saliva. Pero un estudio de tres años con niños que usaban pasta fluorada no encontró una diferencia significativa en caries.",
     [("Albahrani y otros, 2022", DOI + "10.1186/s12903-022-02086-5"), ("Machiulskiene y otros, 2002", DOI + "10.1159/000065955")], None),
    ("Caminar un poco después de comer baja el azúcar en sangre", "Probado", "Siete ensayos de un día coinciden: interrumpir el tiempo sentado con paseos cortos y suaves reduce la subida de glucosa tras comer. La mayoría de participantes tenía sobrepeso u obesidad, y no se midió el efecto a largo plazo.",
     [("Buffey y otros, 2022", DOI + "10.1007/s40279-022-01649-4")], None),
]


def taza(fondo, sol, hora, minuto, llena):
    """Ilustración: la misma cocina a dos horas distintas."""
    import math
    def aguja(grados, largo, ancho):
        r = math.radians(grados)
        return f'<path d="M455 105L{455+largo*math.sin(r):.1f} {105-largo*math.cos(r):.1f}" stroke="#191b22" stroke-width="{ancho}" stroke-linecap="round"/>'
    reloj = aguja(hora * 30 + minuto / 2, 27, 8) + aguja(minuto * 6, 42, 5)
    marcas = "".join(f'<path d="M455 50v9" stroke="#191b22" stroke-width="4" transform="rotate({i*30} 455 105)"/>' for i in range(12))
    humo = '<g fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"><path d="M262 190c-22-26 20-42 0-72"/><path d="M304 184c-22-28 20-46 0-80"/><path d="M346 190c-22-26 20-42 0-72"/></g>' if llena else ""
    dentro = '<ellipse cx="304" cy="225" rx="78" ry="13" fill="#4a2618"/>' if llena else '<path d="M226 225a78 13 0 0 1 156 0a78 9 0 0 0-156 0" fill="#c9ccd3"/>'
    return f'''<svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<path fill="{fondo}" d="M0 0h600v420H0z"/><path fill="#fff" d="M50 34h150v190H50z"/><path fill="{sol[0]}" d="M60 44h130v170H60z"/><circle cx="125" cy="{sol[1]}" r="32" fill="#fff6cf"/><path fill="{sol[2]}" d="M60 180q40-28 75-8t55-6v48H60z"/><path fill="#fff" d="M121 44h8v170h-8zM42 220h166v12H42z"/>
<circle cx="461" cy="112" r="66" fill="#191b22" opacity=".18"/><circle cx="455" cy="105" r="66" fill="#cf2a27"/><circle cx="455" cy="105" r="56" fill="#fff"/>{marcas}{reloj}<circle cx="455" cy="105" r="6" fill="#191b22"/>
<path fill="#fff" d="M0 340h600v80H0z"/><path fill="#191b22" opacity=".1" d="M0 340h600v10H0z"/>
<ellipse cx="350" cy="374" rx="170" ry="17" fill="#191b22" opacity=".16"/><ellipse cx="304" cy="366" rx="142" ry="17" fill="#e9ebef"/><ellipse cx="304" cy="361" rx="142" ry="15" fill="#f8f9fb"/>
<path d="M382 250c70-14 72 74-14 68" fill="none" stroke="#a81f1d" stroke-width="20"/><path fill="#cf2a27" d="M214 222h180c0 82-22 138-56 138h-68c-34 0-56-56-56-138z"/><path fill="#a81f1d" d="M350 222h44c0 82-22 138-56 138h-24c26-30 36-82 36-138z"/><path d="M234 246c3 38 12 68 22 86" fill="none" stroke="#ef6a60" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="304" cy="222" rx="90" ry="19" fill="#e6504a"/><ellipse cx="304" cy="223" rx="79" ry="14" fill="#8a1816"/>{dentro}{humo}</svg>'''


def pagina(fichero, titulo, descripcion, cuerpo, guion=""):
    robots = '<meta name="robots" content="noindex">' if BORRADOR else ""
    html = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>{e(titulo)}</title>
<meta name="claude:search" content="{e(descripcion)}">
<meta name="description" content="{e(descripcion)}"><meta name="viewport" content="width=device-width,initial-scale=1">{robots}
<link rel="stylesheet" href="estilo.css"></head><body>
<header class="band top"><b><a href="index.html">Lo probamos</a></b><a href="index.html#experimentos">Experimentos</a><a href="index.html#preguntas">Preguntas</a><a href="reglas.html">Reglas</a></header>
<main>{cuerpo}</main>
<footer class="band"><p><b>Lo probamos</b></p><p>Esto no es consejo médico. Si tienes alguna enfermedad, consulta a tu médico antes de cambiar un hábito.</p><p>Esta web no recoge datos personales ni usa cookies. <a href="reglas.html">Reglas científicas y de seguridad</a></p></footer>
{guion}</body></html>
'''
    (OUT / fichero).write_text(html, encoding="utf-8")


def enlaces(fuentes):
    return ", ".join(f'<a href="{e(u)}">{e(n)}</a>' for n, u in fuentes)


def ab(x):
    return f'<div class="ab"><div><b>Grupo A</b>{e(x["a"])}</div><div><b>Grupo B</b>{e(x["b"])}</div></div>'


def portada():
    tests = "".join(f'''<article><div><h3>{e(x["titulo"])}</h3><p>{e(x["porque"])}</p><p><a href="{x["slug"]}.html">Leer el protocolo</a></p></div>{ab(x)}</article>''' for x in EXPERIMENTOS)
    claims = "".join(f'''<article data-v="{v}"><div class="v">{v}</div><div><h3>{e(t)}</h3><p>{e(d)}</p><p>Fuentes: {enlaces(f)}{f'. <a href="{s}.html">Ver el experimento</a>' if s else ""}</p></div></article>''' for t, v, d, f, s in PREGUNTAS)
    filtros = "".join(f'<button type="button" id="f{i}" aria-pressed="{"false" if i else "true"}">{v}</button>' for i, v in enumerate(["Todas", "Probado", "En discusión", "Sin evidencia"]))
    proponer = f'<a href="{e(FORM_PREGUNTAS)}">Proponla para que la revisemos</a>.' if FORM_PREGUNTAS else "Pronto podrás proponerla desde aquí."
    pagina("index.html", "Lo probamos", "Web de experimentos ciudadanos sobre hábitos cotidianos. Consulta qué dicen los estudios sobre consejos virales y lee los protocolos de tres experimentos caseros con grupos al azar.", f'''
<section class="band intro"><h1>¿Funciona ese consejo que has visto mil veces?</h1><div><p>Miramos qué dicen los estudios. Si no hay respuesta, preparamos un experimento con voluntarios y publicamos el resultado, salga lo que salga.</p><a class="btn" href="#experimentos">Ver los tres experimentos</a></div></section>
<section class="duo" aria-label="Ejemplo: el experimento del café"><div>{taza("#ffd34d", ("#ffb35c", 160, "#e88a3c"), 7, 10, True)}<p><strong>7:10, grupo A</strong>Café nada más levantarse</p></div><div>{taza("#8cc8f5", ("#c9e8ff", 92, "#5aa66a"), 7, 10, False)}<p><strong>7:10, grupo B</strong>El café espera hasta las 8:30</p></div></section>
<section class="band" id="experimentos"><h2>Tres experimentos en preparación</h2><p>Duran 17 días cada uno. La inscripción se abrirá cuando un médico apruebe el protocolo.</p><div class="tests">{tests}</div></section>
<section class="band blue" id="preguntas"><h2>Lo que ya dicen los estudios</h2><label for="q">Busca un consejo</label><input id="q" type="search" placeholder="Por ejemplo, café" autocomplete="off"><div class="chips" role="group" aria-label="Filtrar por veredicto">{filtros}</div><div class="claims">{claims}</div><p class="none" id="none" role="status" hidden>Todavía no hemos revisado ese consejo. {proponer}</p></section>
<section class="band"><h2>De la duda al resultado</h2><ol class="steps"><li><h3>Buscamos estudios</h3><p>Si ya hay una respuesta sólida, la contamos con sus fuentes.</p></li><li><h3>Descartamos riesgos</h3><p>Solo probamos hábitos cotidianos que puedes dejar cuando quieras.</p></li><li><h3>Repartimos al azar</h3><p>Un sorteo decide el grupo de cada persona. Así los grupos se pueden comparar.</p></li><li><h3>Publicamos todo</h3><p>También los experimentos que no encuentran ninguna diferencia.</p></li></ol></section>
<section class="band yellow"><h2>Qué puede decirte un experimento pequeño</h2><p>Con 50 personas repartidas en dos grupos solo se detectan con fiabilidad diferencias grandes. Si no vemos ninguna, puede que exista una menor. Lo diremos en cada resultado.</p><p><a href="reglas.html">Leer todas las reglas</a></p></section>''',
'''<script>{
const q=document.getElementById('q'),none=document.getElementById('none'),bs=[...document.querySelectorAll('.chips button')],as=[...document.querySelectorAll('.claims article')];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
let v='Todas';
const draw=()=>{const w=norm(q.value).split(/\\s+/).filter(Boolean);let n=0;for(const a of as){const t=norm(a.textContent);a.hidden=!((v==='Todas'||a.dataset.v===v)&&w.every(x=>t.includes(x)));if(!a.hidden)n++}none.hidden=n>0};
q.addEventListener('input',draw);
for(const b of bs)b.addEventListener('click',()=>{v=b.textContent;for(const x of bs)x.setAttribute('aria-pressed',x===b);draw()});
draw();
}</script>''')


def experimento(x):
    if x["inscripcion"]:
        estado = f'<h2>Inscripción abierta</h2><p>Antes de empezar leerás el consentimiento. Puedes retirarte cuando quieras.</p><a class="btn" href="{e(x["inscripcion"])}">Apuntarme</a>'
    else:
        estado = "<h2>Inscripción cerrada por ahora</h2><p>Este protocolo es un borrador. Se abrirá cuando lo apruebe un médico y esté revisado el consentimiento.</p>"
    dias = '<i class="pre"></i>' * 3 + "<i></i>" * 14
    no = "".join(f"<li>{e(t)}</li>" for t in ["Eres menor de edad.", "Estás embarazada o tienes una enfermedad.", *x["no"]])
    pagina(x["slug"] + ".html", {"cafe": "Experimento del café", "movil": "Experimento del móvil", "lista": "Experimento de la lista"}[x["slug"]], f'Protocolo en borrador de un experimento casero de 17 días: {x["titulo"]} Explica los dos grupos, qué se mide y quién no debe participar.', f'''
<section class="band"><h1>{e(x["titulo"])}</h1><div class="state">{estado}</div></section>
<section class="duo"><div><p><strong>Grupo A</strong>{e(x["a"])}</p></div><div><p><strong>Grupo B</strong>{e(x["b"])}</p></div></section>
<section class="band"><h2>17 días, de principio a fin</h2><div class="days" aria-hidden="true">{dias}</div><div class="key"><span>3 días sin cambios</span><span>14 días siguiendo la pauta de tu grupo</span></div><p>Los tres primeros días sirven para saber de dónde parte cada persona. Después, un sorteo decide tu grupo.</p></section>
<section class="band blue"><div class="two"><div><h2>Qué medimos</h2><p><b>Medida principal.</b> {e(x["medida"])}</p><p><b>También anotarás.</b> {e(x["extra"])}</p><p><b>Tiempo que te llevará.</b> {e(x["diario"])}</p></div><div><h2>Qué se sabe ya</h2><p>{e(x["evidencia"])}</p><p>Fuente: {enlaces([x["fuente"]])}</p></div></div></section>
<section class="band"><div class="two"><div><h2>No participes si…</h2><ul>{no}</ul></div><div><h2>Límites del resultado</h2><p>{e(x["limite"])}</p><p>Buscamos 50 personas, 25 por grupo. Con esa cifra solo se detectan con fiabilidad diferencias grandes, de unas 0,8 desviaciones típicas. No equivale a un ensayo clínico.</p></div></div></section>''')


def reglas():
    pagina("reglas.html", "Reglas de Lo probamos", "Reglas científicas y de seguridad de los experimentos ciudadanos de Lo probamos: qué hábitos se prueban, cuáles se rechazan, cómo se publican los resultados y cómo se tratarán los datos.", '''
<section class="band"><h1>Primero, no poner a nadie en riesgo</h1><p>Y después, no presentar como prueba lo que solo es una orientación.</p></section>
<section class="duo"><div><p><strong>Sí lo probamos</strong>Hábitos cotidianos, reversibles y sin coste para la salud: la hora del café, las pantallas antes de dormir o caminar después de comer.</p></div><div><p><strong>No lo probamos</strong>Medicamentos, dosis de suplementos, ayunos prolongados, dejar un tratamiento o ejercicio extremo.</p></div></section>
<section class="band"><div class="two"><div><h2>Cómo hacemos los experimentos</h2><ul><li>Un médico aprueba el protocolo antes de abrirlo.</li><li>El grupo se asigna al azar. Nadie lo elige.</li><li>Las medidas se fijan antes de empezar y no se cambian.</li><li>El número de participantes se calcula antes de abrir. Si no llegamos, publicamos igual y avisamos de que no es concluyente.</li><li>Quien financie un experimento no podrá cambiar el protocolo ni ocultar el resultado.</li></ul></div><div><h2>Qué dirá cada resultado</h2><ul><li>Qué se midió.</li><li>Cuántas personas empezaron y cuántas terminaron.</li><li>La diferencia entre grupos y su margen de incertidumbre.</li><li>Por qué no equivale a un ensayo clínico.</li></ul></div></div></section>
<section class="band yellow"><div class="two"><div><h2>Quién puede participar</h2><p>Solo mayores de edad. No admitimos a embarazadas ni a personas con enfermedades. Si dudamos de la seguridad de una pregunta, no la convertimos en experimento.</p></div><div><h2>Tus datos</h2><p>Hoy esta web no recoge ninguno. Cuando abramos la inscripción, pediremos un consentimiento para cada experimento y solo los datos necesarios. Los guardaremos separados de tu identidad y podrás retirarte en cualquier momento.</p></div></div></section>''')


portada()
for x in EXPERIMENTOS:
    experimento(x)
reglas()
