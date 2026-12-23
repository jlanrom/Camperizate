"""Página de servicio «Instalación eléctrica para campers» (/instalacion-electrica-camper/).

Para quien ya tiene camper (nuestra o de otro taller) y quiere cambiar baterías a litio,
ganar potencia, cambiar el booster o las placas solares en Málaga y Andalucía.
Solo en español: los clientes de reparaciones son de aquí.
"""
from html import escape as esc

PATH = "/instalacion-electrica-camper/"

SERVICIOS = [
    ("Cambio de baterías AGM o gel a litio",
     "Las baterías de litio (LiFePO4) pesan menos, aguantan muchos más ciclos y se pueden descargar a fondo sin estropearse. "
     "Pero no basta con cambiar la batería: el litio pide otro perfil de carga, así que revisamos y adaptamos el booster, "
     "el regulador solar, el cargador y los cables para que la batería nueva cargue bien y dure.",
     "/cambiar-bateria-camper-litio/"),
    ("Más potencia: inversor y cargador",
     "Si quieres usar secador, cafetera, placa de inducción o herramientas, hace falta un inversor más potente, más batería "
     "y cables con la sección adecuada para esa corriente. Calculamos lo que necesitas según lo que vas a enchufar.",
     "/aumentar-potencia-camper/"),
    ("Cambio de booster (cargador batería-batería)",
     "Muchas furgonetas modernas tienen alternador «inteligente» y un separador simple deja la batería auxiliar a medio cargar. "
     "Un booster o cargador DC-DC carga la batería auxiliar mientras conduces con la tensión que necesita, sea cual sea la del alternador.",
     "/booster-camper/"),
    ("Placas solares y regulador",
     "Cambiamos placas viejas, añadimos potencia solar o sustituimos un regulador PWM por uno MPPT, que aprovecha mejor el sol. "
     "Revisamos también el cableado y la fijación al techo para que no entre agua.",
     "/placas-solares-camper/"),
]

FAQS = [
    ("¿Trabajáis en campers que no habéis hecho vosotros?",
     "Sí. Reparamos y mejoramos la instalación eléctrica de campers de toda Andalucía, también las de otros talleres o las que hicieron sus dueños. "
     "Eso sí, necesitamos ver la camper antes de presupuestar, porque cada instalación es distinta."),
    ("Si cambio a batería de litio, ¿tengo que cambiar algo más?",
     "Normalmente sí. El litio necesita un perfil de carga distinto y puede pedir mucha corriente al alternador, así que lo habitual es "
     "instalar un cargador DC-DC (booster) y revisar el regulador solar, el cargador y la sección de los cables."),
    ("¿Qué montáis en vuestras campers?",
     "En nuestras camperizaciones integrales montamos de serie 200 Ah de litio, placa solar de 400 W con regulador MPPT, "
     "inversor-cargador de 1.000 W de onda pura y centralita de control. Es una buena referencia de lo que necesita una camper para viajar con autonomía."),
    ("¿Cuánto cuesta?",
     "Depende de lo que haya montado y de lo que quieras conseguir, por eso primero revisamos la instalación. "
     "Como orientación, rehacer un tramo de cable mal dimensionado suele rondar entre 100 y 300 euros."),
    ("¿Venís a domicilio?",
     "No, el trabajo se hace en nuestro taller de San Julián, en Málaga, donde tenemos todo el material y las herramientas."),
]


def page(b, published=()):
    """published: rutas de artículos ya publicados; solo se enlazan esos."""
    cr, cr_sc = b.crumbs([("Instalación eléctrica camper", PATH)])
    cards = "".join(
        f'<div class="spec"><div><span class="n">{i + 1:02d}</span><h3>{esc(t)}</h3></div>'
        f'<div><p>{esc(d)}</p>'
        + (f'<p><a href="{link}">Más información →</a></p>' if link in published else "")
        + "</div></div>"
        for i, (t, d, link) in enumerate(SERVICIOS))
    faq_h, faq_sc = b.faq_block(FAQS)
    service = {"@type": "Service", "name": "Instalación eléctrica y baterías de litio para campers",
               "serviceType": "Reparación e instalación eléctrica de campers y autocaravanas",
               "provider": {"@id": b.SITE + "/#negocio"},
               "areaServed": [{"@type": "City", "name": "Málaga"}, {"@type": "State", "name": "Andalucía"}],
               "description": "Cambio de baterías AGM o gel a litio, aumento de potencia con inversor y cargador, cambio de booster "
                              "(cargador batería-batería) y placas solares para campers y autocaravanas en Málaga y Andalucía."}
    msg = "Hola, quiero mejorar la instalación eléctrica de mi camper (baterías, booster, inversor o placas)."
    body = f"""
<section class="hero"><div class="wrap">
  <div>
    {cr}
    <p class="kicker">Málaga y toda Andalucía</p>
    <h1>Instalación eléctrica para campers: litio, potencia, booster y placas solares</h1>
    <p class="lead">Cambiamos baterías de AGM o gel a litio, ponemos más potencia, cambiamos el booster y las placas solares de tu camper. También en campers que no hemos hecho nosotros.</p>
    <div class="actions"><a class="btn btn-wa" href="{b.wa(msg, b.WA_ELEC)}" target="_blank" rel="noopener">{b.WA_SVG}WhatsApp {b.TEL_ELEC}</a>
    <a class="btn btn-line" href="tel:{b.TEL_ELEC_HREF}">Llamar al {b.TEL_ELEC}</a></div>
  </div>
  <div class="hero-img">{b.pic("panel-control-tactil-camper", eager=True)}</div>
</div></section>

<section class="section alt"><div class="wrap">
  <div class="section-head"><p class="label">Qué hacemos</p><h2>Mejoras eléctricas para tu camper</h2></div>
  <div class="specs">{cards}</div>
</div></section>

<section class="section"><div class="wrap">
  <div class="split">
    <div>{b.pic("taller-lifes-campers-malaga")}</div>
    <div><p class="label">Cómo trabajamos</p><h2>Primero vemos tu instalación</h2>
    <p>Cada camper es distinta, y más si la hizo otro taller o su dueño. Por eso empezamos revisando lo que tienes montado: baterías, carga desde el alternador, regulador solar, inversor, cables y fusibles.</p>
    <p>Con eso te proponemos el cambio que tiene sentido para cómo viajas, sin cambiar lo que funciona bien. Hacemos el trabajo en nuestro taller de San Julián, en Málaga, y al recogerla te explicamos cómo funciona.</p>
    <p>Si tu batería no carga o algo falla, mira antes nuestra guía de <a href="/bateria-camper-no-carga/">averías eléctricas más comunes</a>.</p></div>
  </div>
</div></section>

<section class="section alt"><div class="wrap narrow">
  <p class="label">Preguntas frecuentes</p><h2>Lo que más nos preguntan</h2>
  {faq_h}
</div></section>
{b.cta("¿Quieres más autonomía en tu camper?", f"Cuéntanos qué furgoneta tienes, qué lleva montado y cómo viajas. Escríbenos por WhatsApp o llámanos al {b.TEL_ELEC}.", b.WA_ELEC)}
"""
    return b.layout(PATH, "Instalación eléctrica camper en Málaga: litio, booster, inversor y placas | Lifes Campers",
                    "Cambio de baterías AGM o gel a litio, más potencia, cambio de booster y placas solares para campers en Málaga y Andalucía. También campers de otros talleres.",
                    body, [cr_sc, faq_sc, service], active=None)
