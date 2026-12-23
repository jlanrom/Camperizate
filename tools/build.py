#!/usr/bin/env python3
"""Génère les sites kitamenagement.fr (public/) et kitcampermodulare.it (public-it/).

Usage :  python3 tools/build.py          les deux sites
         python3 tools/build.py fr       seulement la France
         python3 tools/build.py it       seulement l'Italie

Commun aux deux sites : ce script (gabarits), tools/catalogue.py (modèles, prix des kits, options),
tools/videos.csv, tools/photos.json, le CSS de public/index.html, les images et les polices.
Propre à chaque site : tools/sites/fr.py et tools/sites/it.py (domaine, livraison, liens Stripe, redirections)
et, pour l'Italie, la traduction tools/sites/it_textes.py (texte français -> texte italien).

Écrit pour la France :
- public/boutique/, public/kit-amenagement/<slug>/, public/merci/, pages de contenu, public/sitemap.xml
- public/index.html : seulement la liste des modèles et le sélecteur (le reste est écrit à la main)
Écrit pour l'Italie : public-it/ entier (pages traduites, images copiées, pages légales de tools/sites/it_pages/).
Et : tools/redirections.json, docs/redirection-webnode*.html (anciennes URL /fr/ et /it/ de Webnode).

Ne pas modifier les pages générées à la main : modifier ce script ou les fichiers de tools/ puis le relancer.
"""
import html
import json
import re
import shutil
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
TALLY = "https://tally.so/r/OD6BOp"
# Fiche Google du showroom de Nîmes (avis, horaires, itinéraire)
MAPS_NIMES = "https://maps.app.goo.gl/vaHLqV1v4i8P8g4J7"

# ---------------------------------------------------------------------------
# 1. SITE : par défaut la France ; build_it() bascule ces valeurs pour l'Italie (tools/sites/it.py)
# ---------------------------------------------------------------------------
from sites import fr as FR  # noqa: E402
from sites import it as IT  # noqa: E402
SITE = FR.SITE
STRIPE = FR.STRIPE
CFG = FR

# ---------------------------------------------------------------------------
# 2. CATALOGUE : données dans tools/catalogue.py (prix et véhicules du formulaire Tally)
# ---------------------------------------------------------------------------
from catalogue import (ACCESSOIRES, CATEGORIES, CONTENU, FINITIONS, FIXATION, FIXATION_GRAND, GROUPES,  # noqa: E402
                       IMAGE_HPL_ANTHRACITE, INCLUS, MATELAS, MODELES, OPTIONS, REDIRECTIONS, REDIRECTIONS_PREFIXES)

# Liste des véhicules de la boutique et de la landing : (catégorie de prix, valeur, libellé, fiche)
VEHICULES = [(cat, valeur, libelle, m["slug"]) for m in MODELES for valeur, libelle, cat in m["variantes"]]

# Photos par modèle : générées par tools/photos.py (voir docs/PHOTOS.md)
PHOTOS_JSON = ROOT / "tools" / "photos.json"
PHOTOS = json.loads(PHOTOS_JSON.read_text(encoding="utf-8")) if PHOTOS_JSON.exists() else {}


VIDEOS_CSV = ROOT / "tools" / "videos.csv"
# Date de mise en ligne de chaque vidéo YouTube (id -> "AAAA-MM-JJ"), obligatoire pour le balisage VideoObject.
# Une vidéo sans date n'est pas balisée (elle reste affichée sur la fiche).
VIDEO_DATES_JSON = ROOT / "tools" / "videos_dates.json"
VIDEO_DATES = json.loads(VIDEO_DATES_JSON.read_text(encoding="utf-8")) if VIDEO_DATES_JSON.exists() else {}


def youtube_id(texte):
    """Accepte une URL YouTube (watch?v=, youtu.be/, shorts/, embed/, live/) ou un identifiant seul."""
    texte = texte.strip()
    m = re.search(r"(?:v=|youtu\.be/|shorts/|embed/|live/)([A-Za-z0-9_-]{11})", texte)
    if m:
        return m.group(1)
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", texte):
        return texte
    raise SystemExit(f"tools/videos.csv : URL YouTube non reconnue : {texte!r}")


def lire_videos():
    """tools/videos.csv (modele,url,titre) : si un modèle y figure, ses lignes remplacent les vidéos de catalogue.py."""
    import csv
    if not VIDEOS_CSV.exists():
        return {}
    slugs = {m["slug"] for m in MODELES}
    out = {}
    with VIDEOS_CSV.open(encoding="utf-8-sig", newline="") as f:
        for i, ligne in enumerate(csv.DictReader(f), start=2):
            slug, url = (ligne.get("modele") or "").strip(), (ligne.get("url") or "").strip()
            if not slug or not url:
                continue
            if slug not in slugs:
                raise SystemExit(f"tools/videos.csv ligne {i} : modèle inconnu {slug!r}")
            out.setdefault(slug, []).append((youtube_id(url), (ligne.get("titre") or "").strip() or "Le kit en vidéo"))
    return out


def construire_fiches():
    VIDEOS = lire_videos()
    fiches = []
    for m in MODELES:
        c = CONTENU[m["groupe"]]
        photos = PHOTOS.get(m["slug"], [])
        if photos:
            ph = photos[0]
            image = (f"/img/modeles/{m['slug']}/{ph['fichier']}", ph["alt"], ph["w"], ph["h"])
        else:
            image = c["image"]
        fiches.append({
            "slug": m["slug"], "nom": m["nom"], "court": m["court"], "categorie": m["cat"], "groupe": m["groupe"],
            "anciens": m["anciens"], "titre": m.get("titre") or m["nom"], "image": image, "galerie": photos[1:],
            "intro": m.get("intro") or c["intro"].format(nom=m["nom"]),
            "inclus": m.get("inclus") or c["inclus"],
            "fixation": m.get("fixation") or (FIXATION_GRAND if m["cat"] == "grand" else FIXATION),
            "mesures": m.get("mesures", []), "videos": VIDEOS.get(m["slug"], m.get("videos", [])),
            "faq": m.get("faq") or c["faq"], "versions": m.get("versions", ""), "variantes": m["variantes"],
            "amenager": m.get("amenager"), "faq_extra": m.get("faq_extra", []),
        })
    return fiches


FICHES = construire_fiches()

FAQ_COMMUNE = [
    ("Faut-il une homologation VASP ?",
     "Non. Le kit n'est ni vissé ni percé : c'est un chargement amovible. Pas de VASP, pas de DREAL, carte grise inchangée."),
    ("Quel est le délai ?",
     "Environ 3 semaines de fabrication, plus rapide si votre modèle est en stock."),
]

# ---------------------------------------------------------------------------
# Gabarit commun
# ---------------------------------------------------------------------------
EXTRA_CSS = """
.crumbs{font-size:14px;color:var(--brown-70);padding-top:14px}
.crumbs ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.crumbs li+li::before{content:"›";margin-right:6px}
.crumbs a{text-decoration:none}.crumbs a:hover{color:var(--orange)}
.ctas{display:grid;gap:12px}
.fiche-hero{padding:20px 0 44px}
.fiche-hero .pic{aspect-ratio:4/3;background:var(--sand);border-radius:var(--r);overflow:hidden}
.fiche-hero .pic img{width:100%;height:100%;object-fit:cover}
.fiche-hero .kicker{margin-top:18px}
.fiche-hero h1{margin:0 0 12px}
.fiche-hero .lead{font-size:18px;color:var(--brown-70);margin-bottom:18px}
.specs{width:100%;border-collapse:collapse;background:var(--white);border-radius:var(--r);overflow:hidden}
.specs th,.specs td{text-align:left;padding:12px 16px;border-bottom:1px solid var(--line);font-size:16px;vertical-align:top}
.specs tr:last-child th,.specs tr:last-child td{border-bottom:0}
.specs th{font-weight:600;width:45%}
.price-table{width:100%;border-collapse:collapse;background:var(--white);border-radius:var(--r);overflow:hidden}
.price-table th,.price-table td{padding:12px 14px;border-bottom:1px solid var(--line);text-align:left;font-size:15px}
.price-table thead th{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--brown-70);font-weight:600}
.price-table td b{font:800 20px/1 var(--head);color:var(--orange);white-space:nowrap}
.price-table small{display:block;color:var(--brown-70);font-size:13px}
.price-table td img{float:left;width:44px;height:44px;object-fit:cover;border-radius:var(--r);margin:0 10px 0 0}
.versions{margin-top:24px}
.versions h3{margin-bottom:8px}
.versions p{color:var(--brown-70)}
.versions a{justify-content:space-between;gap:12px}
.versions b{color:var(--orange);white-space:nowrap}
.price-table tr:last-child td{border-bottom:0}
.fix{max-width:720px;margin-top:20px}
.videos{display:grid;gap:12px}
.yt{position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0;border-radius:var(--r);overflow:hidden;background:var(--brown);cursor:pointer}
.yt img{width:100%;height:100%;object-fit:cover;opacity:.85}
.yt span{position:absolute;left:12px;bottom:12px;background:var(--white);color:var(--brown);font:600 14px/1.2 var(--body);padding:8px 10px;border-radius:var(--r)}
.yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.showroom{background:var(--blue)}
.showroom address{font-style:normal;font-size:18px;margin-bottom:18px}
/* Boutique */
.shop-hero{padding:28px 0 8px}
.shop-hero .lead{font-size:18px;color:var(--brown-70);max-width:640px;margin-top:12px}
.order{background:var(--white);border-radius:var(--r);padding:20px;display:grid;gap:24px}
.step h3{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.step h3 i{font-style:normal;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--brown);color:var(--white);font:700 14px/1 var(--body)}
.choices{display:grid;gap:10px}
.choice{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:60px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--r);cursor:pointer}
.choice input{position:absolute;opacity:0;pointer-events:none}
.choice:has(input:checked){border:2px solid var(--brown);padding:11px 15px}
.choice:has(input:focus-visible){outline:2px solid var(--orange);outline-offset:2px}
.choice small{display:block;color:var(--brown-70);font-size:14px;font-weight:400}
.choice span{font-weight:600}
.choice b{font:800 20px/1 var(--head);color:var(--orange);white-space:nowrap}
.total{border-top:1px solid var(--line);padding-top:20px}
.total .r-cat{font:700 13px/1.3 var(--body);letter-spacing:.1em;text-transform:uppercase;color:var(--brown-70);margin-bottom:6px}
.total .sum{font:800 34px/1.1 var(--head);color:var(--orange);margin-bottom:6px}
.total .ship{font-size:15px;color:var(--brown-70);margin-bottom:16px}
.total .btn+.btn{margin-top:12px}
.devis{display:none}
.order.is-devis .step-fin,.order.is-devis .step-mat,.order.is-devis .total{display:none}
.order.is-devis .devis{display:block}
.choice.with-img{justify-content:flex-start}
.choice.with-img img{width:56px;height:56px;object-fit:cover;border-radius:var(--r);flex:none}
.choice.with-img span{flex:1}
.opts ul{list-style:none;padding:0;display:grid;gap:6px}
.opts li{display:flex;align-items:center;gap:10px}
.opts li img{width:40px;height:40px;object-fit:cover;border-radius:var(--r)}
.acc-img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--r);background:var(--sand)}
.opts{margin-top:14px;font-size:15px;color:var(--brown-70)}
.opts ul{margin:6px 0 0;padding-left:1.2em}
.acc{display:grid;gap:10px;list-style:none;margin:0;padding:0}
.acc li{background:var(--white);border:1px solid var(--line);border-radius:var(--r);padding:16px;display:grid;gap:10px}
.acc .row{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.acc h3{font-size:17px}
.acc small{display:block;color:var(--brown-70);font-size:14px;margin-top:4px}
.acc b{font:800 22px/1 var(--head);color:var(--orange);white-space:nowrap}
.acc .btn{min-height:44px;font-size:15px}
.info{display:grid;gap:10px;list-style:none;margin:0;padding:0}
.info li{display:flex;gap:12px;align-items:flex-start}
.info p{margin:0;color:var(--brown-70);font-size:15px}
.info p+p{margin-top:10px}
.info-list{margin:0 0 20px;padding-left:1.2em;display:grid;gap:6px}
.model-links{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr;gap:8px}
.model-links a{display:flex;align-items:center;min-height:48px;padding:10px 14px;background:var(--white);border:1px solid var(--line);border-radius:var(--r);text-decoration:none;font-weight:600}
.model-links a:hover{border-color:var(--brown);color:var(--orange)}
.model-links .v-prix{flex-basis:100%;font-weight:400;font-size:13px;color:var(--brown-70)}
.model-links a:has(.v-prix){flex-wrap:wrap;column-gap:12px}
.cat-block+.cat-block{margin-top:36px}
.steps-merci{margin:20px 0 0;padding-left:1.3em;display:grid;gap:10px;max-width:640px}
.cat-block h2{margin-bottom:4px}
.cat-block .help{margin:0 0 14px}
@media (min-width:640px){.model-links{grid-template-columns:repeat(2,1fr)}}
@media (min-width:960px){.model-links{grid-template-columns:repeat(3,1fr)}}
@media (min-width:640px){.videos{grid-template-columns:1fr 1fr}.acc{grid-template-columns:repeat(2,1fr)}.choices.three{grid-template-columns:repeat(3,1fr)}.choices.three .choice{flex-direction:column;align-items:flex-start}}
@media (min-width:960px){
  .fiche-grid{display:grid;grid-template-columns:1fr 1.15fr;gap:48px;align-items:start}
  .fiche-grid .pic{order:2}
  .fiche-hero .kicker{margin-top:0}
  .ctas{display:flex;flex-wrap:wrap}
  .ctas .btn{width:auto;min-width:220px}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:start}
  .order{padding:32px;grid-template-columns:1fr 1fr;column-gap:48px}
  .order .step-veh{grid-column:1/-1}
  .acc{grid-template-columns:repeat(3,1fr)}
  .info{grid-template-columns:repeat(3,1fr);gap:24px}
}
"""

e = html.escape
INDEX = (PUBLIC / "index.html").read_text(encoding="utf-8")
CSS = re.search(r"<style>(.*?)</style>", INDEX, re.S).group(1)
ICONES = re.search(r'(<svg width="0" height="0".*?</svg>)', INDEX, re.S).group(1)
FAVICON = re.search(r'<link rel="icon"[^>]*>', INDEX).group(0)


def head(titre, desc, url, ld=None, robots=None, og_type="website"):
    ld_html = f'<script type="application/ld+json">\n{json.dumps(ld, ensure_ascii=False, indent=1)}\n</script>\n' if ld else ""
    robots_html = f'<meta name="robots" content="{robots}">\n' if robots else ""
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(titre)}</title>
<meta name="description" content="{e(desc)}">
{robots_html}<link rel="canonical" href="{url}">
<meta name="theme-color" content="#513524">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Camperizate">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(titre)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}/img/og-kitamenagement.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
{FAVICON}
<style>{CSS}{EXTRA_CSS}</style>
{ld_html}</head>
<body>

{ICONES}
"""


def header(lien, texte):
    return f"""
<header class="site-head">
  <div class="wrap">
    <a href="/" class="brand" aria-label="Camperizate, accueil"><img src="/img/camperizate-logo.svg" alt="Camperizate" width="172" height="23"></a>
    <nav class="nav" id="menu" aria-label="Menu principal">
      <a href="/kit-amenagement/">Modèles</a>
      <a href="/accessoires/">Accessoires</a>
      <a href="/guide-kit-meubles-camper/">Guide</a>
      <a href="/contact/">Contact</a>
    </nav>
    <a href="{lien}" class="btn btn-line head-btn">{texte}</a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="menu" aria-label="Menu"><span></span></button>
  </div>
</header>
<script>(function(){{var h=document.querySelector('.site-head'),b=h&&h.querySelector('.nav-toggle');if(!b)return;b.addEventListener('click',function(){{b.setAttribute('aria-expanded',h.classList.toggle('open'))}});h.querySelectorAll('.nav a').forEach(function(a){{a.addEventListener('click',function(){{h.classList.remove('open');b.setAttribute('aria-expanded','false')}})}})}})();</script>
"""


def lien_comparatif(classe="link", texte="Comparatif"):
    """Lien vers le comparatif des kits amovibles (page française uniquement)."""
    return f' · <a class="{classe}" href="{COMPARATIF}">{texte}</a>' if CFG is FR else ""


def footer(script=""):
    return f"""
<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <img src="/img/camperizate-logo-white.svg" alt="Camperizate" width="160" height="21" loading="lazy">
        <p>Kits camper amovibles pour ludospaces, vans et fourgons, fabriqués dans notre atelier.</p>
        <a class="link" href="/kit-amenagement/">Tous les modèles</a> · <a class="link" href="/boutique/">Boutique</a> · <a class="link" href="/accessoires/">Accessoires</a> · <a class="link" href="/guide-kit-meubles-camper/">Guide</a>{lien_comparatif()} · <a class="link" href="/contact/">Contact</a>
      </div>
      <div>
        <h3>Showroom en France</h3>
        <address>Local n° 112<br>866 avenue du Maréchal Juin<br>30900 Nîmes</address>
        <a class="link" href="{MAPS_NIMES}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>Voir sur Google Maps</a>
      </div>
      <div>
        <h3>Contact</h3>
        <ul class="contact-list">
          <li><a href="{TALLY}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-msg"/></svg>Écrivez-nous</a></li>
          <li><a href="tel:+34665319287"><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>+34 665 319 287</a></li>
          <li><a href="mailto:info@camperizatetodoen1.com"><svg class="ico" aria-hidden="true"><use href="#i-mail"/></svg>info@camperizatetodoen1.com</a></li>
        </ul>
      </div>
    </div>
    <div class="legal">
      <p>© 2026 Camperizate Todo en 1, S.L.U. Prix TTC. Les photos peuvent présenter des options.</p>
      <a href="/conditions-generales-de-vente/">CGV</a><a href="/mentions-legales/">Mentions légales</a><a href="/politique-de-confidentialite/">Politique de confidentialité</a>
    </div>
  </div>
</footer>
{script}
</body>
</html>
"""


def prix(cat, fin, avec):
    base = dict((f[0], f[3]) for f in FINITIONS)[fin][cat]
    return base + (MATELAS if avec else 0)


# ---------------------------------------------------------------------------
# Données produits pour Google (Merchant Center, AI Mode, Gemini), Bing/Copilot, Perplexity et ChatGPT :
# une offre par véhicule (variante), finition et matelas. Utilisées par les fiches (JSON-LD) et le flux.
# ---------------------------------------------------------------------------
DELAI_FABRICATION = (5, 15)  # jours ouvrés avant expédition (fabrication ~3 semaines, plus vite si en stock)
DELAI_TRANSPORT = (2, 5)     # jours ouvrés de transport


def tr(texte):
    """Texte dans la langue du site actif (catalogue écrit en français, traduit par tools/sites/<pays>_textes.py)."""
    return getattr(CFG, "TEXTES", {}).get(texte, texte) if CFG is not FR else texte


def offres_modele(m):
    """Toutes les offres d'une fiche : (id, variante, libellé, catégorie, finition, avec matelas, prix, lien)."""
    url = f"{SITE}/kit-amenagement/{m['slug']}/"
    for valeur, lib, vcat in m["variantes"]:
        for cle, *_ in FINITIONS:
            for avec in (False, True):
                mat = "avec" if avec else "sans"
                if vcat == m["categorie"]:  # prix affichés en clair dans le tableau de la fiche
                    lien = f"{url}?finition={cle}&matelas={mat}"
                else:  # autre gabarit (Berlingo XL…) : la boutique calcule le prix de cette version
                    lien = f"{SITE}/boutique/?modele={valeur}&finition={cle}&matelas={mat}#commande"
                yield f"{valeur}-{cle}-{mat}", valeur, lib, vcat, cle, avec, prix(vcat, cle, avec), lien


def livraison_ld(vcat):
    pays = CFG.CODE.upper()
    return {"@type": "OfferShippingDetails",
            "shippingRate": {"@type": "MonetaryAmount", "value": str(CATEGORIES[vcat]["livraison"]), "currency": "EUR"},
            "shippingDestination": {"@type": "DefinedRegion", "addressCountry": pays},
            "deliveryTime": {"@type": "ShippingDeliveryTime",
                             "handlingTime": {"@type": "QuantitativeValue", "minValue": DELAI_FABRICATION[0],
                                              "maxValue": DELAI_FABRICATION[1], "unitCode": "DAY"},
                             "transitTime": {"@type": "QuantitativeValue", "minValue": DELAI_TRANSPORT[0],
                                             "maxValue": DELAI_TRANSPORT[1], "unitCode": "DAY"}}}


def retours_ld():
    """Kits fabriqués sur mesure : pas de rétractation (CGV, art. L221-28 3°)."""
    return {"@type": "MerchantReturnPolicy", "applicableCountry": CFG.CODE.upper(),
            "returnPolicyCategory": "https://schema.org/MerchantReturnNotPermitted"}



# ---------------------------------------------------------------------------
# Avis clients (vrais avis Google, choisis par site dans tools/sites/<pays>.py)
# ---------------------------------------------------------------------------
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]


def note_txt():
    return f"{CFG.AVIS_GOOGLE['note']:.1f}".replace(".", ",")


def donnees_avis():
    """aggregateRating + review pour un Product (si AVIS_DONNEES)."""
    if not getattr(CFG, "AVIS_DONNEES", False):
        return {}
    g = CFG.AVIS_GOOGLE
    revues = []
    for a in CFG.AVIS:
        r = {"@type": "Review", "author": {"@type": "Person", "name": a["nom"]},
             "reviewRating": {"@type": "Rating", "ratingValue": str(a["note"]), "bestRating": "5"}, "reviewBody": a["texte"]}
        if a["date"]:
            r["datePublished"] = a["date"]
        revues.append(r)
    return {"aggregateRating": {"@type": "AggregateRating", "ratingValue": str(g["note"]), "bestRating": "5",
                                "reviewCount": str(g["nombre"])}, "review": revues}


def section_avis(classe=""):
    """Bloc visible : note Google + avis. Les textes des avis ne passent pas par la traduction (déjà dans la langue du site)."""
    g = CFG.AVIS_GOOGLE
    mois = MESI if CFG is IT else MOIS
    cartes = []
    for a in CFG.AVIS:
        date = f"{mois[int(a['date'][5:7]) - 1]} {a['date'][:4]}" if a["date"] else ""
        meta = " · ".join(x for x in (a.get("vehicule", ""), date) if x)
        prefixe = "Tradotto dallo " if CFG is IT else "Traduit de l'"
        trad = f'<small class="avis-trad">{prefixe}{a["traduit"]}</small>' if a.get("traduit") else ""
        cartes.append(
            f'      <li><figure><div class="avis-etoiles" aria-hidden="true">{"★" * a["note"]}</div>'
            f'<!-- i18n:off --><blockquote>{e(a["texte"])}</blockquote>'
            f'<figcaption><b>{e(a["nom"])}</b>{"<span>" + e(meta) + "</span>" if meta else ""}{trad}</figcaption><!-- i18n:on -->'
            f'</figure></li>')
    return f"""
<section class="avis {classe}" aria-labelledby="h-avis">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">Avis clients</span>
      <h2 id="h-avis">Ils voyagent avec nos kits</h2>
      <p><a class="avis-note" href="{g['url']}" target="_blank" rel="noopener"><span aria-hidden="true">★</span> {note_txt()}/5 · {g['nombre']} avis Google</a></p>
    </div>
    <ul class="avis-liste">
{chr(10).join(cartes)}
    </ul>
  </div>
</section>"""

# ---------------------------------------------------------------------------
# Boutique
# ---------------------------------------------------------------------------
def boutique():
    url = f"{SITE}/boutique/"
    titre = "Boutique : kit camper amovible sans VASP | Camperizate"
    desc = ("Commandez votre kit d'aménagement amovible pour ludospace, van ou fourgon : choisissez votre véhicule, "
            "la finition et le matelas, et payez en ligne. Dès 500 € TTC.")
    groupes = []
    for cat in ("mini", "moyen", "grand"):
        opts = "".join(f'<option value="{v}" data-cat="{c}" data-fiche="{f}">{e(n)}</option>'
                       for c, v, n, f in sorted((x for x in VEHICULES if x[0] == cat), key=lambda x: x[2]))
        groupes.append(f'<optgroup label="{e(CATEGORIES[cat]["pluriel"])}">{opts}</optgroup>')
    groupes.append('<optgroup label="Autre"><option value="autre" data-cat="autre">Autre modèle</option></optgroup>')
    finitions = "\n".join(
        f'<label class="choice with-img"><input type="radio" name="fin" value="{k}"{" checked" if k == "carrossier" else ""}>'
        f'<img src="{img}" alt="" width="64" height="64" loading="lazy">'
        f'<span>{e(n)}<small>{e(d)}</small></span><b data-fin="{k}"></b></label>'
        for k, n, d, _, img in FINITIONS)
    options = "".join(f'<li><img src="{img}" alt="" width="40" height="40" loading="lazy">{e(n)} <b>+ {p} €</b></li>'
                      for _, n, _d, p, img in OPTIONS)
    def bouton_acc(k):
        if STRIPE.get(k):
            return f'<a class="btn btn-primary" href="{e(STRIPE[k])}">Acheter</a>'
        return f'<a class="btn btn-line" href="{TALLY}" target="_blank" rel="noopener">Commander par message</a>'

    acc = "\n".join(
        f'<li id="{ancre}"><img class="acc-img" src="{img}" alt="{e(n)}" width="400" height="300" loading="lazy">'
        f'<div class="row"><div><h3>{e(n)}</h3>{"<small>" + e(d) + "</small>" if d else ""}</div><b>{p} €</b></div>'
        f'{bouton_acc(k)}</li>'
        for k, ancre, n, d, p, img in ACCESSOIRES)
    data = {
        "liens": {k: v for k, v in STRIPE.items() if k.startswith("kit-")},
        "prix": {c: {f[0]: f[3][c] for f in FINITIONS} for c in ("mini", "moyen", "grand")},
        "matelas": MATELAS,
        "cat": {k: v["nom"] for k, v in CATEGORIES.items()},
        "livraison": {k: v["livraison"] for k, v in CATEGORIES.items()},
        "tally": TALLY,
    }
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Product", "name": "Kit d'aménagement camper amovible pour ludospace",
         "image": SITE + "/img/kit-carrossier-lit.webp", "brand": {"@type": "Brand", "name": "Camperizate"},
         "offers": {"@type": "AggregateOffer", "priceCurrency": "EUR", "lowPrice": str(prix("mini", "pin", False)),
                    "highPrice": str(prix("mini", "hpl", True)), "offerCount": "6", "availability": "https://schema.org/InStock"}, **donnees_avis()},
        {"@type": "Product", "name": "Kit d'aménagement camper amovible pour van compact",
         "image": SITE + "/img/kit-hpl-anthracite.webp", "brand": {"@type": "Brand", "name": "Camperizate"},
         "offers": {"@type": "AggregateOffer", "priceCurrency": "EUR", "lowPrice": str(prix("moyen", "pin", False)),
                    "highPrice": str(prix("moyen", "hpl", True)), "offerCount": "6", "availability": "https://schema.org/InStock"}, **donnees_avis()},
        {"@type": "Product", "name": "Kit d'aménagement camper amovible pour grand fourgon",
         "image": SITE + "/img/hero-van-amenage-800.webp", "brand": {"@type": "Brand", "name": "Camperizate"},
         "offers": {"@type": "AggregateOffer", "priceCurrency": "EUR", "lowPrice": str(prix("grand", "pin", False)),
                    "highPrice": str(prix("grand", "hpl", True)), "offerCount": "6", "availability": "https://schema.org/InStock"}, **donnees_avis()},
    ]}
    script = """<script>
(function(){
  var D=%s;
  var f=document.getElementById('commande'),sel=document.getElementById('vehicule');
  var pay=document.getElementById('pay'),sum=document.getElementById('sum'),cat=document.getElementById('r-cat'),ship=document.getElementById('ship');
  function val(n){var x=f.querySelector('input[name='+n+']:checked');return x?x.value:null;}
  function fmt(n){return n.toLocaleString('fr-FR')+' €';}
  function render(){
    var o=sel.options[sel.selectedIndex],c=o?o.dataset.cat:null;
    f.classList.toggle('is-devis',c==='autre');
    var k=D.prix[c]?c:'mini';
    document.querySelectorAll('[data-fin]').forEach(function(b){b.textContent='dès '+fmt(D.prix[k][b.dataset.fin]);});
    document.getElementById('mat-prix').textContent='+ '+fmt(D.matelas);
    document.getElementById('liv-prix').textContent='+ '+fmt(D.livraison[k]);
    if(!c||c==='autre'){return;}
    var fin=val('fin'),mat=val('mat'),mode=val('mode');
    var total=D.prix[c][fin]+(mat==='avec'?D.matelas:0)+(mode==='livraison'?D.livraison[c]:0);
    cat.textContent='Kit '+D.cat[c].toLowerCase()+' · '+o.text;
    sum.textContent=fmt(total)+' TTC';
    ship.textContent=mode==='livraison'?'Livraison comprise. Options à ajouter sur la page de paiement.':'Retrait gratuit à Nîmes. Options à ajouter sur la page de paiement.';
    var link=D.liens['kit-'+c+'-'+fin+'-'+mat+'-'+mode];
    if(link){pay.href=link+(link.indexOf('?')<0?'?':'&')+'client_reference_id='+encodeURIComponent(sel.value);pay.textContent='Payer '+fmt(total)+' en ligne';pay.removeAttribute('target');pay.className='btn btn-primary';}
    else{pay.href=D.tally;pay.target='_blank';pay.textContent='Commander par message';pay.className='btn btn-primary';}
  }
  var q=new URLSearchParams(location.search);
  if(q.get('modele')){for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===q.get('modele')){sel.selectedIndex=i;}}}
  else if(q.get('cat')){for(var j=0;j<sel.options.length;j++){if(sel.options[j].dataset.cat===q.get('cat')){sel.selectedIndex=j;break;}}}
  if(q.get('finition')){var r=f.querySelector('input[name=fin][value="'+q.get('finition')+'"]');if(r)r.checked=true;}
  if(q.get('matelas')){var mt=f.querySelector('input[name=mat][value="'+q.get('matelas')+'"]');if(mt)mt.checked=true;}
  f.addEventListener('change',render);render();
})();
</script>""" % json.dumps(data, ensure_ascii=False)

    body = f"""
<main id="top">
<nav class="crumbs wrap" aria-label="Fil d'Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Boutique</li></ol></nav>

<section class="shop-hero" aria-labelledby="h1">
  <div class="wrap">
    <span class="kicker">Boutique</span>
    <h1 id="h1">Commander votre kit camper</h1>
    <p class="lead">Choisissez votre véhicule, la finition, le matelas et la réception. Paiement sécurisé par carte, fabrication en 3 semaines environ.</p>
  </div>
</section>

<section class="kits" aria-label="Configurer votre kit">
  <div class="wrap">
    <form class="order" id="commande" onsubmit="return false">
      <div class="step step-veh">
        <h3><i>1</i><label for="vehicule">Votre véhicule</label></h3>
        <div class="select">
          <select id="vehicule" name="vehicule">{''.join(groupes)}</select>
          <svg class="ico" aria-hidden="true"><use href="#i-down"/></svg>
        </div>
        <p class="help">Modèle absent ? Choisissez « Autre modèle » ou <a href="{TALLY}" target="_blank" rel="noopener">écrivez-nous</a>. <a href="/kit-amenagement/">Voir les fiches des modèles</a>.</p>
      </div>
      <fieldset class="step step-fin" style="border:0;margin:0;padding:0">
        <h3><i>2</i>Finition</h3>
        <div class="choices">
{finitions}
        </div>
      </fieldset>
      <div>
        <fieldset class="step step-mat" style="border:0;margin:0;padding:0">
          <h3><i>3</i>Matelas</h3>
          <div class="choices">
            <label class="choice"><input type="radio" name="mat" value="avec" checked><span>Avec matelas sur mesure<small>Mousse coupée pour votre modèle</small></span><b id="mat-prix"></b></label>
            <label class="choice"><input type="radio" name="mat" value="sans"><span>Sans matelas<small>Vous avez déjà le vôtre</small></span></label>
          </div>
        </fieldset>
        <fieldset class="step step-mat" style="border:0;margin:24px 0 0;padding:0">
          <h3><i>4</i>Réception</h3>
          <div class="choices">
            <label class="choice"><input type="radio" name="mode" value="retrait" checked><span>Retrait au showroom de Nîmes<small>866 avenue du Maréchal Juin, sur rendez-vous</small></span><b>0 €</b></label>
            <label class="choice"><input type="radio" name="mode" value="livraison"><span>Livraison à domicile<small>Kit monté, sur palette, France métropolitaine</small></span><b id="liv-prix"></b></label>
          </div>
        </fieldset>
        <div class="total" aria-live="polite">
          <p class="r-cat" id="r-cat"></p>
          <p class="sum" id="sum"></p>
          <p class="ship" id="ship"></p>
          <a class="btn btn-primary" id="pay" href="{TALLY}">Commander</a>
          <a class="btn btn-line" href="{TALLY}" target="_blank" rel="noopener">Une question avant de commander ?</a>
          <p class="help">Kit fabriqué sur mesure : pas de droit de rétractation. Voir les <a href="/conditions-generales-de-vente/">CGV</a>.</p>
          <div class="opts">Options à ajouter sur la page de paiement (<a href="/accessoires/#options">voir en détail</a>) :<ul>{options}</ul></div>
        </div>
        <div class="devis">
          <h3>Votre véhicule n'est pas dans la liste ?</h3>
          <p>Nous fabriquons des kits pour beaucoup d'autres modèles. Dites-nous la marque, le modèle et l'année : nous vous répondons avec le prix, sans engagement.</p>
          <a class="btn btn-primary" href="{TALLY}" target="_blank" rel="noopener">Demander mon devis</a>
        </div>
      </div>
    </form>
  </div>
</section>

<section id="accessoires" aria-labelledby="h-acc">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">Accessoires</span>
      <h2 id="h-acc">Pour partir équipé</h2>
      <p>Livrés avec votre kit ou à retirer au showroom de Nîmes.</p>
    </div>
    <ul class="acc">
{acc}
    </ul>
  </div>
</section>

{section_avis('kits')}

<section class="showroom" aria-labelledby="h-info">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">Bon à savoir</span>
      <h2 id="h-info">Paiement, fabrication, livraison</h2>
    </div>
    <ul class="info">
      <li><svg class="ico" aria-hidden="true"><use href="#i-shield"/></svg><div><h3>Paiement sécurisé</h3><p>Par carte bancaire via Stripe. Nous ne voyons jamais vos données de carte.</p></div></li>
      <li><svg class="ico" aria-hidden="true"><use href="#i-factory"/></svg><div><h3>3 semaines environ</h3><p>Fabrication dans notre atelier, plus rapide si votre modèle est en stock.</p></div></li>
      <li><svg class="ico" aria-hidden="true"><use href="#i-truck"/></svg><div><h3>Livré monté</h3><p>Sur palette partout en France, ou retrait gratuit à Nîmes, 866 avenue du Maréchal Juin.</p></div></li>
    </ul>
    <p class="note">Les kits, matelas et occultants sont fabriqués sur mesure pour votre véhicule : ils ne peuvent pas faire l'objet d'un droit de rétractation (art. L221-28, 3° du Code de la consommation). En commandant, vous acceptez nos <a href="/conditions-generales-de-vente/">conditions générales de vente</a>.</p>
  </div>
</section>
</main>
"""
    return head(titre, desc, url, ld) + header("#commande", "Commander") + body + footer(script)


# ---------------------------------------------------------------------------
# Fiche modèle
# ---------------------------------------------------------------------------
def titre_fiche(m):
    t = f"Kit aménagement {m['titre']} amovible | Camperizate"
    return t if len(t) <= 62 else f"Kit aménagement {m['titre']} | Camperizate"


def desc_fiche(m):
    bas = prix(m["categorie"], "pin", False)
    return (f"Kit camper amovible pour {m['nom']} : lit, cuisine et rangements posés en quelques minutes, "
            f"sans perçage ni VASP. Dès {bas} € TTC, showroom à Nîmes.")


def nom_groupe(groupe):
    return next(n for g, n, _ in GROUPES if g == groupe)


def section_videos(videos, court):
    if not videos:
        return "", ""
    boutons = "\n".join(
        f'      <button type="button" class="yt" data-id="{v}" aria-label="Lire la vidéo : {e(t)}">'
        f'<img src="https://i.ytimg.com/vi/{v}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy">'
        f'<span>▶ {e(t)}</span></button>' for v, t in videos)
    html_ = f"""
<section aria-labelledby="h-videos">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">En vidéo</span><h2 id="h-videos">{e(court)} en situation</h2></div>
    <div class="videos">
{boutons}
    </div>
  </div>
</section>"""
    script = """<script>
document.querySelectorAll('.yt').forEach(function(b){
  b.addEventListener('click',function(){
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.id+'?autoplay=1&rel=0';
    f.title=b.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;
    var d=document.createElement('div');d.className='yt';d.appendChild(f);b.replaceWith(d);
  });
});
</script>"""
    return html_, script


def faq_html(faq):
    return "\n".join(
        f'      <details><summary>{e(q)}<svg class="ico" aria-hidden="true"><use href="#i-down"/></svg></summary>'
        f'<div class="a"><p>{e(a)}</p></div></details>' for q, a in faq)


def fiche(m):
    url = f"{SITE}/kit-amenagement/{m['slug']}/"
    cat = m["categorie"]
    c = CATEGORIES[cat]
    titre, desc = titre_fiche(m), desc_fiche(m)
    img, alt, w, h = m["image"]
    srcset = (f' srcset="{img[:-5]}-800.webp 800w, {img} 1600w" sizes="(min-width:960px) 50vw, 100vw"'
              if img.startswith("/img/modeles/") else "")
    # Le bloc « Aménager un … » et ses questions n'existent qu'en français (pas encore traduits pour l'Italie)
    francais = CFG is FR
    faq = m["faq"] + FAQ_COMMUNE + (m["faq_extra"] if francais else [])
    commande = f"/boutique/?modele={m['slug']}#commande"
    bas = prix(cat, "pin", False)
    noms_fin = {f[0]: f[1] for f in FINITIONS}
    variantes_ld = [
        {"@type": "Product", "sku": oid, "mpn": oid, "name": f"Kit d'aménagement amovible {lib}, {noms_fin[cle]}",
         "material": tr(noms_fin[cle]), **({"size": lib} if len(m["variantes"]) > 1 else {}), "image": SITE + img,
         "offers": {"@type": "Offer", "url": lien, "price": f"{p}.00", "priceCurrency": "EUR",
                    "availability": "https://schema.org/InStock", "itemCondition": "https://schema.org/NewCondition",
                    "seller": {"@type": "Organization", "name": "Camperizate"},
                    "shippingDetails": livraison_ld(vcat), "hasMerchantReturnPolicy": retours_ld()}}
        for oid, valeur, lib, vcat, cle, avec, p, lien in offres_modele(m) if not avec]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "ProductGroup", "@id": url + "#kit", "name": f"Kit d'aménagement amovible {m['nom']}",
         "description": desc, "image": [SITE + img] + [f"{SITE}/img/modeles/{m['slug']}/{ph['fichier']}" for ph in m["galerie"][:5]],
         "url": url, "brand": {"@type": "Brand", "name": "Camperizate"}, "productGroupID": m["slug"],
         "variesBy": ["https://schema.org/material"] + (["https://schema.org/size"] if len(m["variantes"]) > 1 else []),
         "hasVariant": variantes_ld, **donnees_avis()},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Kits par modèle", "item": SITE + "/kit-amenagement/"},
            {"@type": "ListItem", "position": 3, "name": m["nom"], "item": url}]},
        {"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
    ]}
    if francais:  # balisage vidéo (pas encore traduit pour l'Italie)
        ld["@graph"] += [
            {"@type": "VideoObject", "name": f"{t} : kit d'aménagement amovible {m['nom']}",
             "description": f"Démonstration du kit d'aménagement amovible pour {m['nom']} : lit, cuisine et rangements, sans perçage ni VASP.",
             "thumbnailUrl": f"https://i.ytimg.com/vi/{v}/hqdefault.jpg", "uploadDate": VIDEO_DATES[v],
             "embedUrl": f"https://www.youtube-nocookie.com/embed/{v}", "contentUrl": f"https://www.youtube.com/watch?v={v}"}
            for v, t in m["videos"] if v in VIDEO_DATES]

    inclus = "\n".join(
        f'        <li><svg class="ico" aria-hidden="true"><use href="#{i}"/></svg><span><b>{e(t)}</b>{e(d)}</span></li>'
        for i, t, d in m["inclus"])

    # Versions (Berlingo M / XL…) : une ligne par variante, avec son prix
    versions = ""
    if len(m["variantes"]) > 1 or m["versions"]:
        lignes_v = "".join(
            f'<li><a href="/boutique/?modele={v}#commande"><span>{e(lib)}</span>'
            f'<b>dès {prix(vc, "pin", False)} €</b><small class="v-prix">'
            + " · ".join(f'<span>{e(n)}</span> {prix(vc, k, False)}&nbsp;€' for k, n, *_ in FINITIONS)
            + '</small></a></li>' for v, lib, vc in m["variantes"]) if len(m["variantes"]) > 1 else ""
        versions = f"""
    <div class="versions">
      <h3>Versions</h3>
      {f'<p>{e(m["versions"])}</p>' if m["versions"] else ""}
      {f'<ul class="model-links">{lignes_v}</ul>' if lignes_v else ""}
    </div>"""

    lignes = "\n".join(
        f'          <tr><td><img src="{im}" alt="" width="48" height="48" loading="lazy">{e(n)}<small>{e(d)}</small></td>'
        f'<td><b>{p[cat]} €</b></td><td><b>{p[cat] + MATELAS} €</b></td></tr>'
        for _, n, d, p, im in FINITIONS)

    section_mesures = ""
    # fonds alternés : kit (sable) · vidéos (blanc) · prix (sable si vidéos) · photos (blanc) · mesures
    prix_sable = bool(m["videos"])
    mesures_cls = ' class="kits"' if (m["galerie"] or not prix_sable) else ""
    if m["mesures"]:
        mesures = "\n".join(f'          <tr><th scope="row">{e(k)}</th><td>{e(v)}</td></tr>' for k, v in m["mesures"])
        section_mesures = f"""
<section{mesures_cls} aria-labelledby="h-mesures">
  <div class="wrap two">
    <div class="sec-head">
      <span class="kicker">Mesures</span>
      <h2 id="h-mesures">Dimensions du kit {e(m['court'])}</h2>
      <p>Chaque kit est ajusté à votre véhicule : nous vérifions les mesures avec vous avant la fabrication. Une question ? <a href="{TALLY}" target="_blank" rel="noopener">Écrivez-nous</a>.</p>
    </div>
    <table class="specs"><tbody>
{mesures}
    </tbody></table>
  </div>
</section>"""

    section_galerie = ""
    if m["galerie"]:
        figs = "\n".join(
            f'      <figure><img src="/img/modeles/{m["slug"]}/{ph["fichier"][:-5]}-800.webp" alt="{e(ph["alt"])}" width="{ph["w"]}" height="{ph["h"]}" loading="lazy"></figure>'
            for ph in m["galerie"])
        section_galerie = f"""
<section aria-labelledby="h-photos">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">En images</span><h2 id="h-photos">Le kit {e(m['court'])} en photos</h2></div>
    <div class="gallery">
{figs}
    </div>
  </div>
</section>"""

    videos_html, script = section_videos(m["videos"], f"Le kit {m['court']}")

    section_amenager = ""
    if francais and m["amenager"]:
        h2, intro, parties, liens = m["amenager"]
        blocs = "\n".join(f"      <h3>{e(t)}</h3>\n      <p>{e(p)}</p>" for t, p in parties)
        liens_html = " · ".join(f'<a href="{u}">{e(t)}</a>' for u, t in liens)
        section_amenager = f"""
<section aria-labelledby="h-amenager">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Bon à savoir</span><h2 id="h-amenager">{e(h2)}</h2></div>
    <div>
      <p>{e(intro)}</p>
{blocs}
      <p class="help">{liens_html}</p>
    </div>
  </div>
</section>"""

    autres = [x for x in FICHES if x["groupe"] == m["groupe"] and x["slug"] != m["slug"]]
    liens_autres = "".join(f'<li><a href="/kit-amenagement/{x["slug"]}/">{e(x["nom"])}</a></li>' for x in autres)
    section_autres = f"""
<section aria-labelledby="h-autres">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">{e(nom_groupe(m['groupe']))}</span><h2 id="h-autres">Autres modèles compatibles</h2></div>
    <ul class="model-links">{liens_autres}</ul>
    <p class="help"><a href="/kit-amenagement/">Voir tous les modèles</a> · <a href="/accessoires/">Options et accessoires</a> · <a href="/guide-kit-meubles-camper/">Le guide du kit camper</a></p>
  </div>
</section>""" if autres else ""

    body = f"""
<main id="top">
<nav class="crumbs wrap" aria-label="Fil d'Ariane">
  <ol><li><a href="/">Accueil</a></li><li><a href="/kit-amenagement/">Kits par modèle</a></li><li aria-current="page">{e(m['nom'])}</li></ol>
</nav>

<section class="fiche-hero" aria-labelledby="h1">
  <div class="wrap fiche-grid">
    <div class="pic"><img src="{img}"{srcset} alt="{e(alt)}" width="{w}" height="{h}" fetchpriority="high"></div>
    <div>
      <span class="kicker">Kit camper amovible · sans VASP</span>
      <h1 id="h1">Kit d'aménagement amovible pour {e(m['nom'])}</h1>
      <p class="lead">{e(m['intro'])}</p>
      <p class="price-line"><b>Dès {bas} €</b><span>TTC, direct atelier</span></p>
      <div class="ctas">
        <a href="{commande}" class="btn btn-primary">Commander ce kit <svg class="ico" aria-hidden="true"><use href="#i-right"/></svg></a>
        <a href="{TALLY}" class="btn btn-line" target="_blank" rel="noopener">Poser une question</a>
      </div>
      <ul class="chips">
        <li><svg class="ico" aria-hidden="true"><use href="#i-shield"/></svg>Sans VASP</li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-timer"/></svg>Sans perçage</li>
        <li><svg class="ico" aria-hidden="true"><use href="#i-truck"/></svg>Livré monté en France</li>
      </ul>
    </div>
  </div>
</section>

<section class="kits" aria-labelledby="h-kit">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">Le kit {e(m['court'])}</span><h2 id="h-kit">Ce que comprend le kit</h2></div>
    <ul class="incl">
{inclus}
    </ul>
    <p class="fix">{e(m['fixation'])}</p>
  </div>
</section>
{videos_html}

<section id="prix" class="{'kits' if videos_html else ''}" aria-labelledby="h-prix">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">Prix</span>
      <h2 id="h-prix">Trois finitions, un prix atelier</h2>
      <p>Prix TTC du kit {e(c['nom'].lower())}, hors livraison (dès {c['livraison']} € en France, retrait gratuit à Nîmes).</p>
    </div>
    <table class="price-table">
      <thead><tr><th>Finition</th><th>Sans matelas</th><th>Avec matelas</th></tr></thead>
      <tbody>
{lignes}
      </tbody>
    </table>
    {versions}
    <p class="help">Options (tiroirs, égouttoir, version 2+1…) et accessoires (occultants, frigo, batterie…) : <a href="/accessoires/">voir en détail</a>.</p>
    <a href="{commande}" class="btn btn-primary" style="margin-top:20px;max-width:420px">Commander ce kit <svg class="ico" aria-hidden="true"><use href="#i-right"/></svg></a>
  </div>
</section>
{section_galerie}
{section_mesures}{section_amenager}

<section class="showroom" aria-labelledby="h-showroom">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">Showroom</span><h2 id="h-showroom">Venez voir nos kits à Nîmes</h2></div>
    <address>Local n° 112, 866 avenue du Maréchal Juin<br>30900 Nîmes</address>
    <p><a class="link" href="{MAPS_NIMES}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>Voir sur Google Maps : avis, horaires, itinéraire</a></p>
    <a href="/contact/" class="btn btn-line" style="max-width:420px">Préparer ma visite</a>
  </div>
</section>

{section_avis()}

<section class="faq" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="sec-head"><span class="kicker">Questions fréquentes</span><h2 id="h-faq">Kit {e(m['court'])} : en bref</h2></div>
    <div class="faq-list">
{faq_html(faq)}
    </div>
  </div>
</section>
{section_autres}
</main>
"""
    return head(titre, desc, url, ld, og_type="product") + header("#prix", "Voir les prix") + body + footer(script)


# ---------------------------------------------------------------------------
# Catalogue des modèles
# ---------------------------------------------------------------------------
def liste_modeles(groupe):
    return "".join(f'<li><a href="/kit-amenagement/{m["slug"]}/">{e(m["nom"])}</a></li>'
                   for m in FICHES if m["groupe"] == groupe)


SOUS_TITRES = {
    "ludospace": "dès 500 € TTC · vous gardez vos 5 places",
    "monospace": "dès 500 € TTC · couchage pour 1 ou 2 personnes",
    "van": "dès 700 € TTC · hauteur adaptée à vos sièges · versions XL et Maxi des ludospaces",
    "fourgon": "dès 800 € TTC · lit 180 à 190 cm",
}
ANCRES = {"ludospace": "ludospaces", "monospace": "monospaces", "van": "vans", "fourgon": "fourgons"}


def catalogue():
    url = f"{SITE}/kit-amenagement/"
    titre = "Kit aménagement van amovible par modèle : 40 véhicules"
    desc = ("Trouvez le kit d’aménagement amovible de votre van ou ludospace parmi 40 modèles : Berlingo, Kangoo, Trafic, "
            "Transporter… Sans VASP, dès 500 €.")
    blocs = []
    for groupe, nom, _ in GROUPES:
        blocs.append(f"""
    <div class="cat-block" id="{ANCRES[groupe]}">
      <h2>{e(nom)}</h2>
      <p class="help">{e(SOUS_TITRES[groupe])}</p>
      <ul class="model-links">{liste_modeles(groupe)}</ul>
    </div>""")
    bloc_it = ""
    if CFG.CODE == "it":  # a11 (18/12/2026) : texte écrit directement en italien, absent du site français
        bloc_it = f"""
<!-- i18n:off --><section aria-labelledby="h-senza-omologazione">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Da sapere</span><h2 id="h-senza-omologazione">Camperizzare un furgone senza omologazione</h2></div>
    <div>
      <p>Ogni kit è fatto su misura per un modello preciso: si appoggia nel bagagliaio senza forare la carrozzeria e si toglie quando vuoi. Non modifica il veicolo, quindi non serve omologazione.</p>
      <h3>Cosa comprende</h3>
      <p>Letto da 187 cm (fino a 220 cm sui veicoli lunghi), cassetto cucina estraibile, vani contenitori con spazio per il frigo (15 L sul multispazio, fino a 35 L sul van) e tavolo. Si monta in 5 minuti.</p>
      <h3>Tre finiture</h3>
      <p>Prezzi IVA inclusa del kit per multispazio: fenolico pino da {prix("mini", "pin", False)} € ({prix("mini", "pin", True)} € con materasso), fenolico antiscivolo nero da {prix("mini", "carrossier", False)} € ({prix("mini", "carrossier", True)} € con materasso), il più venduto, e HPL di pioppo bianco o antracite da {prix("mini", "hpl", False)} € ({prix("mini", "hpl", True)} € con materasso).</p>
      <h3>Domande frequenti</h3>
      <p><b>Serve l'omologazione?</b> No: il kit non si fissa alla carrozzeria e non modifica il veicolo.</p>
      <p><b>Si tengono i 5 posti?</b> Sì, sul multispazio: con il kit chiuso nel bagagliaio i 5 posti restano utilizzabili.</p>
      <p><b>Quanto costa la spedizione?</b> Da {CATEGORIES["mini"]["livraison"]} € in Italia, consegnato montato. Il ritiro a La Garriga o Nîmes è gratuito.</p>
      <p class="help"><a href="/boutique/">Configura il tuo kit</a> · <a href="/matelas-camper/">Materasso su misura</a></p>
    </div>
  </div>
</section><!-- i18n:on -->"""
    ld = {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": m["nom"], "url": f"{SITE}/kit-amenagement/{m['slug']}/"}
        for i, m in enumerate(FICHES)]}
    body = f"""
<main id="top">
<nav class="crumbs wrap" aria-label="Fil d'Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Kits par modèle</li></ol></nav>
<section class="shop-hero" aria-labelledby="h1">
  <div class="wrap">
    <span class="kicker">Kits par modèle</span>
    <h1 id="h1">Le kit d'aménagement de votre véhicule</h1>
    <p class="lead">Chaque kit est fabriqué pour un modèle précis. Choisissez le vôtre pour voir le kit, les prix et les mesures.</p>
  </div>
</section>{bloc_it}
<section class="kits" aria-label="Modèles compatibles">
  <div class="wrap">{''.join(blocs)}
    <p class="help" style="margin-top:28px">Modèle absent ? <a href="{TALLY}" target="_blank" rel="noopener">Écrivez-nous</a> : nous avons sûrement déjà un kit pour lui.</p>{f'''
    <p class="help">Kit, malle, pack constructeur ou aménagement fixe ? <a href="{COMPARATIF}">Comparez les 5 solutions</a>.</p>''' if CFG is FR else ""}
  </div>
</section>
</main>
"""
    return head(titre, desc, url, ld) + header("/boutique/", "Boutique") + body + footer()


# ---------------------------------------------------------------------------
# Pages de contenu : accessoires, occultants, matelas, guide, contact
# ---------------------------------------------------------------------------
def page_simple(chemin, titre, desc, kicker, h1, lead, contenu, ld=None, script="", cta=("/boutique/", "Boutique"), crumb=None):
    url = f"{SITE}{chemin}"
    fil = crumb or h1
    body = f"""
<main id="top">
<nav class="crumbs wrap" aria-label="Fil d'Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">{e(fil)}</li></ol></nav>
<section class="shop-hero" aria-labelledby="h1">
  <div class="wrap">
    <span class="kicker">{e(kicker)}</span>
    <h1 id="h1">{e(h1)}</h1>
    <p class="lead">{lead}</p>
  </div>
</section>
{contenu}
</main>
"""
    return head(titre, desc, url, ld) + header(*cta) + body + footer(script)


def bouton_stripe(cle, texte="Acheter"):
    if STRIPE.get(cle):
        return f'<a class="btn btn-primary" href="{e(STRIPE[cle])}">{texte}</a>'
    return f'<a class="btn btn-line" href="{TALLY}" target="_blank" rel="noopener">Commander par message</a>'


def accessoires():
    inclus = "\n".join(
        f'<li><img class="acc-img" src="{img}" alt="{e(n)}" width="400" height="300" loading="lazy">'
        f'<div class="row"><div><h3>{e(n)}</h3><small>{e(d)}</small></div><b>Inclus</b></div></li>'
        for n, d, img in INCLUS)
    options = "\n".join(
        f'<li id="{ancre}"><img class="acc-img" src="{img}" alt="{e(n)}" width="400" height="300" loading="lazy">'
        f'<div class="row"><div><h3>{e(n)}</h3><small>{e(d)}</small></div><b>+ {p} €</b></div></li>'
        for ancre, n, d, p, img in OPTIONS)
    acc = "\n".join(
        f'<li id="{ancre}"><img class="acc-img" src="{img}" alt="{e(n)}" width="400" height="300" loading="lazy">'
        f'<div class="row"><div><h3>{e(n)}</h3><small>{e(d)}</small></div><b>{p} €</b></div>{bouton_stripe(k)}</li>'
        for k, ancre, n, d, p, img in ACCESSOIRES)
    contenu = f"""
<section class="kits" aria-labelledby="h-inclus">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">De série</span><h2 id="h-inclus">Inclus dans chaque kit</h2>
      <p>Lit, table, tiroir cuisine à droite et coffre à gauche. Les options ci-dessous remplacent ou complètent ces éléments.</p></div>
    <ul class="acc">
{inclus}
    </ul>
  </div>
</section>
<section id="options" aria-labelledby="h-options">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">Options du kit</span><h2 id="h-options">Adaptez le kit à votre façon de voyager</h2>
      <p>Toutes les options sont facultatives. Vous les ajoutez sur la page de paiement de votre kit, après l'avoir choisi dans la <a href="/boutique/">boutique</a>.</p></div>
    <ul class="acc">
{options}
    </ul>
    <a class="btn btn-primary" href="/boutique/#commande" style="margin-top:20px;max-width:420px">Configurer mon kit</a>
  </div>
</section>
<section id="accessoires-seuls" class="kits" aria-labelledby="h-acc">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">Accessoires</span><h2 id="h-acc">Pour partir équipé</h2>
      <p>Livrés avec votre kit ou à retirer au showroom de Nîmes. Les occultants sont faits sur mesure : indiquez votre modèle au paiement.</p></div>
    <ul class="acc">
{acc}
    </ul>
  </div>
</section>"""
    return page_simple("/accessoires/", "Options et accessoires pour kit camper amovible | Camperizate",
                       "Options du kit camper (tiroirs, équerre, égouttoir, version 2+1) et accessoires : occultants isolants, "
                       "frigo à compresseur, batterie lithium, réchaud, douche et toilettes portables. Prix TTC.",
                       "Options et accessoires", "Options et accessoires du kit camper",
                       "Tout ce qui complète votre kit : les options à choisir à la commande et les accessoires pour partir équipé.",
                       contenu)


def occultants():
    k = next(a for a in ACCESSOIRES if a[0] == "occultants")
    faq = [("Les occultants vont-ils sur toutes les vitres ?",
            "Oui. Le jeu couvre toutes les vitres de votre véhicule, découpées sur mesure pour votre modèle."),
           ("Comment se fixent-ils ?", "Avec des ventouses intégrées à l'isolant : ils se posent et se retirent en quelques secondes, sans outil."),
           ("Isolent-ils du froid et du chaud ?", "Oui. Les 9 couches limitent les pertes de chaleur la nuit et coupent le soleil le jour. "
            "Ils occultent aussi totalement : personne ne voit l'intérieur.")]
    videos_html, script = section_videos([("wbGcR5GZ1Fg", "Les occultants en vidéo")], "Les occultants")
    contenu = f"""
<section class="kits" aria-labelledby="h-produit">
  <div class="wrap fiche-grid">
    <div class="pic"><img src="{k[5]}" alt="Occultants isolants posés sur les vitres d'un van" width="800" height="600" loading="lazy" style="border-radius:var(--r);width:100%"></div>
    <div>
      <h2 id="h-produit">Occultants isolants 9 couches</h2>
      <p class="price-line"><b>{k[4]} €</b><span>TTC, le jeu complet</span></p>
      <ul class="info-list">
        <li>Toutes les vitres du véhicule, découpées pour votre modèle</li>
        <li>Isolant 9 couches, finition grise</li>
        <li>Fixation par ventouses, sans perçage ni adhésif</li>
        <li>Nuit noire et intimité totale, même en ville</li>
      </ul>
      <div class="ctas">{bouton_stripe("occultants", "Acheter les occultants")}
        <a class="btn btn-line" href="{TALLY}" target="_blank" rel="noopener">Une question ?</a></div>
      <p class="help">Fabriqués sur mesure : pas de droit de rétractation. Indiquez votre modèle et son année au paiement.</p>
    </div>
  </div>
</section>
{videos_html}
<section class="faq" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="sec-head"><span class="kicker">Questions fréquentes</span><h2 id="h-faq">Occultants : en bref</h2></div>
    <div class="faq-list">
{faq_html(faq)}
    </div>
  </div>
</section>"""
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Product", "name": "Occultants isolants 9 couches", "image": k[5], "brand": {"@type": "Brand", "name": "Camperizate"},
         "offers": {"@type": "Offer", "priceCurrency": "EUR", "price": str(k[4]), "availability": "https://schema.org/InStock",
                    "url": f"{SITE}/occultants-isolants/"}},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]}
    return page_simple("/occultants-isolants/", "Occultants isolants pour van sur mesure | Camperizate",
                       f"Occultants isotherme 9 couches pour toutes les vitres de votre van ou ludospace, sur mesure, fixation par ventouses. {k[4]} € TTC.",
                       "Accessoire", "Occultants isolants sur mesure pour van",
                       "Noir complet, intimité et isolation : un jeu d'occultants pour toutes les vitres, découpé pour votre modèle.",
                       contenu, ld, script, crumb="Occultants isolants")


def matelas():
    faq = [("Le matelas est-il vendu seul ?", "Non : il est fabriqué avec votre kit, aux mesures du lit. Vous le choisissez à la commande du kit (+ 150 €)."),
           ("Peut-on le replier dans le coffre ?", "Oui. Il est en plusieurs pièces et se range dans le coffre avec le kit replié."),
           ("Quelle épaisseur ?", "8 cm de mousse haute densité D30 (30 kg/m³), ferme et confortable pour dormir plusieurs nuits.")]
    videos_html, script = section_videos([("fRCdNFoSC8M", "Le matelas en vidéo"), ("kUtbMAAaMW8", "Le lit monté")], "Le matelas")
    contenu = f"""
<section class="kits" aria-labelledby="h-produit">
  <div class="wrap two">
    <div>
      <h2 id="h-produit">Un matelas aux mesures de votre lit</h2>
      <p class="price-line"><b>+ {MATELAS} €</b><span>TTC, avec votre kit</span></p>
      <table class="specs"><tbody>
        <tr><th scope="row">Mousse</th><td>haute densité D30 (30 kg/m³)</td></tr>
        <tr><th scope="row">Épaisseur</th><td>8 cm</td></tr>
        <tr><th scope="row">Pièces</th><td>en plusieurs pièces, 3 pièces pour les monospaces</td></tr>
        <tr><th scope="row">Mesures</th><td>découpé pour le lit de votre kit</td></tr>
      </tbody></table>
    </div>
    <div>
      <p>Chaque kit a ses propres mesures : nous coupons le matelas pour qu'il couvre tout le lit, sans trou ni débord. Il se range en pièces dans le coffre avec le kit.</p>
      <div class="ctas"><a class="btn btn-primary" href="/boutique/#commande">Choisir mon kit avec matelas</a></div>
      <p class="help">Fabriqué sur mesure : pas de droit de rétractation.</p>
    </div>
  </div>
</section>
{videos_html}
<section class="faq" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="sec-head"><span class="kicker">Questions fréquentes</span><h2 id="h-faq">Matelas : en bref</h2></div>
    <div class="faq-list">
{faq_html(faq)}
    </div>
  </div>
</section>"""
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}
    return page_simple("/matelas-camper/", "Matelas camper sur mesure pour van | Camperizate",
                       f"Matelas camper sur mesure en mousse D30 de 8 cm, découpé pour le lit de votre kit amovible. + {MATELAS} € avec le kit.",
                       "Matelas", "Matelas camper sur mesure", "Une mousse ferme de 8 cm, découpée pour le lit de votre kit et rangée en pièces dans le coffre.",
                       contenu, ld, script, crumb="Matelas camper")


def guide():
    lignes_prix = "".join(
        f'<tr><td><a href="/kit-amenagement/#{ANCRES[g]}">{e(n)}</a></td>'
        f'<td><b>dès {prix(cat, "pin", False)} €</b></td><td>dès {CATEGORIES[cat]["livraison"]} €</td></tr>'
        for g, n, cat in GROUPES)
    finitions = "".join(
        f'<li><img class="acc-img" src="{img}" alt="{e(n)}" width="400" height="300" loading="lazy">'
        f'<div class="row"><div><h3>{e(n)}</h3><small>{e(d)}</small></div></div></li>' for _, n, d, _p, img in FINITIONS)
    faq = FAQ_COMMUNE + [
        ("Combien de temps pour monter le kit ?", "Quelques minutes. Le kit se pose dans le coffre et le lit se déplie ; pour rouler, tout se replie."),
        ("Le kit passe-t-il le contrôle technique ?", "Oui : c'est un chargement amovible, le véhicule n'est pas modifié. Vous pouvez aussi le retirer avant le contrôle."),
        ("Puis-je voir un kit avant d'acheter ?", "Oui, au showroom de Nîmes, sur rendez-vous."),
    ]
    contenu = f"""
<section class="kits" aria-labelledby="h-principe">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">1. Le principe</span><h2 id="h-principe">Un kit amovible, pas un aménagement fixe</h2></div>
    <div>
      <p>Le kit réunit le lit, la cuisine et les rangements dans un meuble qui se pose dans le coffre. Il n'est ni vissé ni percé : c'est un chargement, comme une valise.</p>
      <p>Résultat : <b>pas d'homologation VASP</b>, carte grise inchangée, et vous retrouvez votre véhicule normal quand vous retirez le kit. <a href="/#vasp">Pourquoi pas de VASP ?</a></p>
    </div>
  </div>
</section>
<section aria-labelledby="h-vehicule">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">2. Votre véhicule</span><h2 id="h-vehicule">Un kit fabriqué pour votre modèle</h2>
      <p>Le prix dépend de la taille du véhicule. Les versions longues des ludospaces (Berlingo XL, Kangoo Maxi…) prennent le kit van compact.</p></div>
    <table class="price-table">
      <thead><tr><th>Véhicule</th><th>Kit</th><th>Livraison en France</th></tr></thead>
      <tbody>{lignes_prix}</tbody>
    </table>
    <p class="help"><a href="/kit-amenagement/">Trouver la fiche de mon modèle</a></p>
  </div>
</section>
<section class="kits" aria-labelledby="h-finition">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">3. La finition</span><h2 id="h-finition">Pin, carrossier ou HPL</h2>
      <p>Les trois finitions ont la même structure. Elles changent l'aspect, le poids et la résistance aux taches.</p></div>
    <ul class="acc">{finitions}</ul>
  </div>
</section>
<section aria-labelledby="h-confort">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">4. Le confort</span><h2 id="h-confort">Matelas, options et accessoires</h2></div>
    <div>
      <p>Le <a href="/matelas-camper/">matelas sur mesure</a> (mousse D30, 8 cm) s'ajoute pour {MATELAS} €. À la commande, vous pouvez aussi choisir des
      <a href="/accessoires/#options">options</a> : tiroir à gauche, équerre rabattable, égouttoir, version 2+1 pour un vélo.</p>
      <p>Pour partir équipé : <a href="/occultants-isolants/">occultants isolants</a>, frigo à compresseur, batterie lithium, réchaud, douche et toilettes portables. <a href="/accessoires/">Voir les accessoires</a>.</p>
    </div>
  </div>
</section>
<section class="kits" aria-labelledby="h-montage">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">5. Le montage</span><h2 id="h-montage">Quelques minutes, sans outil</h2></div>
    <div>
      <p>{e(FIXATION)}</p>
      <p>Pour rouler, le lit se replie et le kit reste dans le coffre ; sur les ludospaces, les 5 places restent utilisables.</p>
    </div>
  </div>
</section>
<section aria-labelledby="h-commande">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">6. La commande</span><h2 id="h-commande">De la commande à la route</h2></div>
    <ol class="steps-merci">
      <li><b>Vous commandez</b> dans la <a href="/boutique/">boutique</a> : véhicule, finition, matelas, livraison ou retrait. Paiement par carte.</li>
      <li><b>Sous 48 h ouvrées</b>, nous vérifions avec vous les mesures de votre véhicule.</li>
      <li><b>Environ 3 semaines</b> de fabrication dans notre atelier, moins si votre modèle est en stock.</li>
      <li><b>Livraison</b> du kit monté sur palette en France, ou <b>retrait gratuit</b> au showroom de Nîmes.</li>
    </ol>
    <div class="ctas" style="margin-top:24px"><a class="btn btn-primary" href="/boutique/#commande">Configurer mon kit</a>
      <a class="btn btn-line" href="/contact/">Visiter le showroom</a></div>{f'''
    <p class="help" style="margin-top:16px">Vous hésitez entre un kit, une malle, un pack constructeur ou un aménagement fixe ? <a href="{COMPARATIF}">Lire notre comparatif des 5 solutions</a>.</p>''' if CFG is FR else ""}
  </div>
</section>
<section class="faq" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="sec-head"><span class="kicker">Questions fréquentes</span><h2 id="h-faq">Kit meubles camper : en bref</h2></div>
    <div class="faq-list">
{faq_html(faq)}
    </div>
  </div>
</section>"""
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": "Kit meubles camper : le guide pour aménager son van",
         "author": {"@type": "Organization", "name": "Camperizate"}, "publisher": {"@type": "Organization", "name": "Camperizate"},
         "mainEntityOfPage": f"{SITE}/guide-kit-meubles-camper/", "dateModified": date.today().isoformat()},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]}
    return page_simple("/guide-kit-meubles-camper/", "Kit meubles camper : le guide pour aménager son van | Camperizate",
                       "Comment choisir et installer un kit meubles camper amovible : véhicule, finition, matelas, options, montage, "
                       "commande. Sans VASP, dès 500 € TTC.",
                       "Guide", "Kit meubles camper : le guide pour aménager son van",
                       "Six étapes pour comprendre le kit, choisir le bon pour votre véhicule et partir.", contenu, ld, crumb="Guide du kit camper")


COMPARATIF = "/guide/kit-amenagement-van-amovible/"
COMPARATIF_PUBLIE = "2026-11-20"


def comparatif():
    """Page pilier « kit aménagement van amovible » : comparatif des 5 solutions (France uniquement)."""
    bas = {cat: prix(cat, "pin", False) for cat in ("mini", "moyen", "grand")}
    lignes = [
        ("1. Kit amovible sur mesure", f"dès {bas['mini']} € (ludospace)", "quelques minutes, sans outil", "non", "oui",
         "week-ends et vacances, véhicule utilisé au quotidien"),
        ("2. Malle ou caisse universelle", "variable", "quelques minutes", "non", "partiel (souvent cuisine ou couchage)",
         "usage ponctuel, petit budget"),
        ("3. Pack du constructeur", "ex. Dacia Pack Sleep : 1 490 à 1 790 €*", "quelques minutes", "non",
         "lit et rangement, cuisine limitée", "propriétaires d'un modèle précis"),
        ("4. Aménagement fait maison", "matériaux + beaucoup de temps", "plusieurs week-ends", "non si rien n'est fixé",
         "selon vos compétences", "bricoleurs expérimentés"),
        ("5. Aménagement fixe homologué", "plusieurs milliers d'euros", "atelier, plusieurs semaines", "oui", "complet",
         "vie à bord longue durée"),
    ]
    tableau = "".join("<tr>" + "".join(f"<td>{e(c)}</td>" for c in l) + "</tr>" for l in lignes)
    faq = [
        ("Quel est le prix d'un kit d'aménagement van amovible ?",
         f"Chez nous, dès {bas['mini']} € pour un ludospace, dès {bas['moyen']} € pour un van compact et dès {bas['grand']} € "
         f"pour un grand fourgon, hors matelas et livraison. Le Pack Sleep de Dacia coûte entre 1 490 et 1 790 € selon L'argus."),
        ("Faut-il une homologation VASP pour un kit amovible ?",
         "Non, si le meuble n'est ni vissé ni percé dans le véhicule : il est considéré comme un chargement et la carte grise "
         "ne change pas."),
        ("Combien de temps faut-il pour installer un kit amovible ?",
         "Quelques minutes : le kit arrive monté, se pose dans le coffre et se sangle aux anneaux d'arrimage d'origine."),
        ("Peut-on garder les places arrière avec un kit amovible ?",
         "Oui sur les ludospaces : kit replié, les 5 places restent utilisables."),
        ("Un kit amovible convient-il à un fourgon utilitaire ?",
         "Oui, il existe des kits pour vans compacts et grands fourgons (Trafic, Transporter, Jumper, Boxer, Ducato…). "
         "Vérifiez la génération et la longueur de votre véhicule."),
        ("Où voir un kit avant d'acheter ?",
         "Dans notre showroom de Nîmes (Local n° 112, 866 avenue du Maréchal Juin), sur rendez-vous."),
    ]

    def solution(num, titre, texte, forts, faibles, img=None, cls=""):
        figure = (f'<figure style="margin:0 0 16px"><img src="{img[0]}" alt="{e(img[1])}" width="{img[2]}" height="{img[3]}" '
                  f'loading="lazy" style="border-radius:var(--r);width:100%;height:auto"></figure>') if img else ""
        return f"""
<section{cls} aria-labelledby="h-sol{num}">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Solution {num}</span><h2 id="h-sol{num}">{e(titre)}</h2></div>
    <div>
      {figure}<p>{texte}</p>
      <p><b>Points forts :</b> {forts}</p>
      <p><b>Points faibles :</b> {faibles}</p>
    </div>
  </div>
</section>"""

    contenu = f"""
<section class="kits" aria-labelledby="h-tableau">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">En un coup d'œil</span><h2 id="h-tableau">Tableau comparatif des 5 solutions</h2></div>
    <div style="overflow-x:auto">
    <table class="price-table" style="min-width:760px">
      <thead><tr><th>Solution</th><th>Prix indicatif</th><th>Montage</th><th>VASP</th><th>Lit + cuisine + rangements</th><th>Idéal pour</th></tr></thead>
      <tbody>{tableau}</tbody>
    </table>
    </div>
    <p class="help">* Prix publiés par L'argus pour le Pack Sleep du Dacia Jogger.</p>
  </div>
</section>
{solution(1, "Le kit d'aménagement amovible sur mesure",
          "C'est un meuble conçu pour les dimensions exactes de votre véhicule. Il réunit un lit, un tiroir cuisine et des coffres "
          "de rangement, et se pose dans le coffre sans perçage.",
          "le véhicule reste intact et redevient une voiture normale en quelques minutes ; pas de VASP, un meuble non fixé est un "
          "chargement et la carte grise ne change pas ; sur les ludospaces (Berlingo, Kangoo, Partner, Caddy…), les 5 places "
          "restent utilisables kit replié ; tout est déjà pensé : lit de 187 cm (jusqu'à 220 cm en version longue), tiroir pour "
          "le réchaud, table, place pour un frigo de 15 L.",
          "il faut choisir le kit qui correspond exactement à votre modèle et à sa génération ; moins d'équipements qu'un "
          "camping-car (pas de douche ni de toilettes fixes, mais des solutions portables existent).",
          ("/img/kit-carrossier-lit.webp", "Kit d'aménagement amovible en contreplaqué phénolique carrossier, lit déplié", 900, 900))}
{solution(2, "La malle ou caisse universelle",
          "Une caisse en bois qui se glisse dans le coffre et contient souvent une cuisine ou un couchage pliant. Elle convient à "
          "beaucoup de véhicules, mais n'en exploite aucun au centimètre près.",
          "pratique pour un usage occasionnel ; facile à revendre.",
          "le couchage et le rangement sont moins optimisés qu'un kit fait pour votre modèle ; vérifiez la longueur du lit et la "
          "hauteur sous plafond.", cls=' class="kits"')}
{solution(3, "Le pack du constructeur",
          "Certains constructeurs proposent leur propre kit. Le plus connu est le Pack Sleep de Dacia pour le Jogger, vendu entre "
          "1 490 et 1 790 € selon L'argus : un lit deux places, une tablette et un rangement dans une caisse en bois. À titre de "
          f'comparaison, notre kit amovible pour le Dacia Jogger et le Lodgy commence à {bas["mini"]} € et comprend un tiroir cuisine '
          'extractible et un grand coffre : <a href="/kit-amenagement/dacia-jogger-lodgy/">voir le kit Jogger</a>.',
          "pensé pour le véhicule, commandé chez le concessionnaire.",
          "réservé à un seul modèle ; selon les essais publiés, pas de vraie kitchenette ni de réfrigérateur.")}
{solution(4, "L'aménagement fait maison (DIY)",
          "Avec un plan d'aménagement, du contreplaqué et de l'outillage, vous pouvez tout construire vous-même.",
          "sur mesure selon vos envies ; la satisfaction de le faire soi-même.",
          "plusieurs week-ends de travail, des essais et des erreurs, et un résultat souvent plus lourd. Pour rester sans VASP, "
          "rien ne doit être vissé ni percé dans la carrosserie.",
          ("/img/kit-pin-rangement.webp", "Kit d'aménagement en contreplaqué phénolique pin, coffres de rangement", 900, 900),
          cls=' class="kits"')}
{solution(5, "L'aménagement fixe homologué VASP",
          "Un atelier installe des meubles fixés au véhicule, parfois avec électricité, eau et isolation. Le véhicule est ensuite "
          "homologué en VASP (camping-car).",
          "le confort le plus complet pour vivre à bord longtemps.",
          "le prix (plusieurs milliers d'euros), les délais, et le véhicule ne redevient plus une voiture de tous les jours.")}
<section class="kits" aria-labelledby="h-choisir">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Méthode</span><h2 id="h-choisir">Comment choisir votre solution ?</h2></div>
    <ol class="steps-merci">
      <li><b>Votre usage :</b> week-ends et vacances → kit amovible ; vie à bord → aménagement fixe.</li>
      <li><b>Votre véhicule au quotidien :</b> si vous en avez besoin pour travailler ou transporter la famille, choisissez une solution amovible qui garde les places assises.</li>
      <li><b>Votre modèle exact :</b> marque, génération et longueur (L1, L2, Maxi, XL) changent les dimensions du meuble.</li>
      <li><b>Le couchage :</b> vérifiez la longueur réelle du lit (187 cm minimum pour un adulte grand) et la largeur avec le matelas.</li>
      <li><b>Le budget total :</b> kit, matelas, livraison et accessoires (occultants, frigo, batterie).</li>
    </ol>
  </div>
</section>
<section aria-labelledby="h-vasp">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Réglementation</span><h2 id="h-vasp">Faut-il une homologation VASP pour un kit amovible ?</h2></div>
    <div>
      <p>Non, si le meuble n'est ni vissé ni percé dans le véhicule : il est alors considéré comme un chargement, comme une valise, et la carte grise ne change pas. {e(FIXATION)}</p>
      <p>En cas de doute pour votre situation, renseignez-vous auprès de votre assureur.</p>
    </div>
  </div>
</section>
<section class="kits" aria-labelledby="h-notre">
  <div class="wrap two">
    <div class="sec-head"><span class="kicker">Notre solution</span><h2 id="h-notre">Le kit amovible Camperizate</h2></div>
    <div>
      <figure style="margin:0 0 16px"><img src="/img/kit-hpl-blanc-salon.webp" alt="Kit d'aménagement amovible en HPL blanc, position salon avec table" width="900" height="675" loading="lazy" style="border-radius:var(--r);width:100%;height:auto"></figure>
      <ul>
        <li><b>Plus de 40 véhicules :</b> ludospaces (Berlingo, Kangoo, Partner, Caddy, Dokker, Jogger…), vans (Trafic, Transporter, Vito, Transit Custom…) et grands fourgons.</li>
        <li><b>Trois finitions :</b> phénolique pin ({bas['mini']} €), phénolique carrossier noir ({prix("mini", "carrossier", False)} €, la plus vendue) et HPL de peuplier blanc ou anthracite ({prix("mini", "hpl", False)} €) ; matelas sur mesure +{MATELAS} €.</li>
        <li><b>Livré monté</b> partout en France (livraison dès {CATEGORIES["mini"]["livraison"]} €), ou à voir et à retirer gratuitement à notre <a href="/contact/">showroom de Nîmes</a>.</li>
        <li><b>Fabrication en 3 semaines environ</b>, après vérification des mesures de votre véhicule.</li>
      </ul>
      <div class="ctas" style="margin-top:20px"><a class="btn btn-primary" href="/kit-amenagement/">Trouver le kit de mon véhicule</a>
        <a class="btn btn-line" href="/boutique/">Voir la boutique</a></div>
    </div>
  </div>
</section>
<section class="faq" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="sec-head"><span class="kicker">Questions fréquentes</span><h2 id="h-faq">Kit d'aménagement van amovible : en bref</h2></div>
    <div class="faq-list">
{faq_html(faq)}
    </div>
  </div>
</section>"""
    h1 = "Kit aménagement van amovible : les 5 meilleures solutions pour transformer votre fourgon (2026)"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": h1, "inLanguage": "fr-FR",
         "author": {"@type": "Organization", "name": "Camperizate"},
         "publisher": {"@type": "Organization", "name": "Camperizate", "url": SITE + "/"},
         "datePublished": COMPARATIF_PUBLIE, "dateModified": date.today().isoformat(),
         "image": SITE + "/img/kit-carrossier-lit.webp", "mainEntityOfPage": SITE + COMPARATIF},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Comparatif kits amovibles", "item": SITE + COMPARATIF}]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]}
    lead = (f"<b>En bref :</b> pour dormir dans votre van, ludospace ou fourgon sans le modifier, la solution la plus polyvalente est le "
            f"<b>kit d'aménagement amovible fabriqué pour votre modèle</b> : lit, cuisine et rangements dans un meuble posé dans le coffre, "
            f"sans perçage et sans homologation VASP, que vous retirez quand vous le souhaitez. Selon votre budget et votre usage, quatre "
            f"autres solutions existent. Voici comment les comparer. <small>Par l'atelier Camperizate · mis à jour le "
            f"{date.today().strftime('%d/%m/%Y')}</small>")
    return page_simple(COMPARATIF, "Kit aménagement van amovible : 5 solutions comparées (2026)",
                       "Kit, malle, pack constructeur, DIY ou aménagement fixe ? Prix, montage et VASP : comparatif des 5 solutions "
                       "pour transformer votre van ou ludospace.",
                       "Comparatif 2026", h1, lead, contenu, ld, crumb="Comparatif kits amovibles")


def contact():
    contenu = f"""
<section class="kits" aria-labelledby="h-lieux">
  <div class="wrap">
    <div class="sec-head"><span class="kicker">Nous rendre visite</span><h2 id="h-lieux">Showroom en France, atelier en Espagne</h2></div>
    <ul class="info">
      <li><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><div><h3>Showroom de Nîmes</h3>
        <p>Local n° 112, 866 avenue du Maréchal Juin, 30900 Nîmes.<br>Sur rendez-vous : voir les kits, essayer un matelas, retirer votre commande.</p>
        <p><a href="{MAPS_NIMES}" target="_blank" rel="noopener">Voir sur Google Maps : avis, horaires, itinéraire</a></p></div></li>
      <li><svg class="ico" aria-hidden="true"><use href="#i-factory"/></svg><div><h3>Atelier de fabrication</h3>
        <p>Carrer de Vulcà 1B, 08530 La Garriga (Barcelone), Espagne.<br>Sur rendez-vous.</p>
        <p><a href="https://www.google.com/maps/search/?api=1&amp;query=Carrer+de+Vulc%C3%A0+1B+08530+La+Garriga" target="_blank" rel="noopener">Ouvrir dans Google Maps</a></p></div></li>
      <li><svg class="ico" aria-hidden="true"><use href="#i-msg"/></svg><div><h3>Nous écrire</h3>
        <p>Formulaire : réponse rapide par WhatsApp.<br>Téléphone et WhatsApp : <a href="tel:+34665319287">+34 665 319 287</a><br>
        E-mail : <a href="mailto:info@camperizatetodoen1.com">info@camperizatetodoen1.com</a></p>
        <p><a class="btn btn-primary" href="{TALLY}" target="_blank" rel="noopener">Écrivez-nous</a></p></div></li>
    </ul>
  </div>
</section>"""
    ld = {"@context": "https://schema.org", "@type": "LocalBusiness", "@id": f"{SITE}/#atelier", "name": "Camperizate",
          "url": f"{SITE}/contact/", "telephone": "+34665319287", "email": "info@camperizatetodoen1.com",
          "address": {"@type": "PostalAddress", "streetAddress": "866 Avenue du Maréchal Juin, Local n° 112",
                      "postalCode": "30900", "addressLocality": "Nîmes", "addressCountry": "FR"},
          "hasMap": MAPS_NIMES}
    return page_simple("/contact/", "Contact et showroom à Nîmes | Camperizate",
                       "Venez voir nos kits camper au showroom de Nîmes, 866 avenue du Maréchal Juin, sur rendez-vous, "
                       "ou écrivez-nous : réponse rapide par WhatsApp.",
                       "Contact", "Contact et showroom à Nîmes",
                       "Venez voir et essayer nos kits à Nîmes, ou posez-nous vos questions : nous répondons vite, en français.",
                       contenu, ld, crumb="Contact")


# ---------------------------------------------------------------------------
# Merci (retour Stripe)
# ---------------------------------------------------------------------------
def merci():
    body = f"""
<main id="top">
<section class="shop-hero">
  <div class="wrap">
    <span class="kicker">Commande reçue</span>
    <h1>Merci pour votre commande !</h1>
    <p class="lead">Votre paiement est confirmé. Vous allez recevoir par e-mail votre bon de commande avec le récapitulatif.</p>
    <ol class="steps-merci">
      <li><b>Sous 48 h ouvrées</b> : nous vous contactons pour vérifier les mesures de votre véhicule.</li>
      <li><b>Environ 3 semaines</b> : fabrication dans notre atelier (plus rapide si votre modèle est en stock).</li>
      <li><b>Livraison ou retrait</b> : kit livré monté sur palette, ou retrait au showroom de Nîmes à la date convenue.</li>
    </ol>
    <p class="help">Kit fabriqué sur mesure (sans droit de rétractation), garantie légale de 2 ans : voir nos <a href="/conditions-generales-de-vente/">conditions générales de vente</a>.</p>
    <div class="ctas" style="margin-top:20px">
      <a class="btn btn-primary" href="{TALLY}" target="_blank" rel="noopener">Nous écrire</a>
      <a class="btn btn-line" href="/">Retour à l'accueil</a>
    </div>
  </div>
</section>
</main>
"""
    return (head("Merci pour votre commande | Camperizate", "Confirmation de commande.", f"{SITE}/merci/", robots="noindex")
            + header("/", "Accueil") + body + footer())


# ---------------------------------------------------------------------------
# Landing (écrite à la main) : on ne met à jour que la liste des modèles et le sélecteur
# ---------------------------------------------------------------------------
def landing_avis(src):
    """Remplace le bloc d'avis et la note des produits de la landing par ceux du site actif."""
    src = re.sub(r"<!-- AVIS:debut -->.*?<!-- AVIS:fin -->", lambda _: "<!-- AVIS:debut -->" + section_avis() + "\n<!-- AVIS:fin -->",
                 src, flags=re.S)
    def remplace(m):
        d = json.loads(m.group(1))
        d.update(donnees_avis())
        return json.dumps(d, ensure_ascii=False, separators=(",", ":")) + m.group(2)
    return re.sub(r'^\s*(\{"@type":"Product".*\})(,?)$', lambda m: "    " + remplace(m), src, flags=re.M)


def maj_landing():
    chemin = PUBLIC / "index.html"
    src = chemin.read_text(encoding="utf-8")
    cols = "".join(f"""
      <div>
        <h3>{e(nom)}</h3>
        <ul class="all-models">{liste_modeles(groupe)}</ul>
      </div>""" for groupe, nom, _ in GROUPES)
    bloc = f"""<!-- MODELES:debut -->
<section id="modeles" aria-labelledby="h-modeles">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">Modèles compatibles</span>
      <h2 id="h-modeles">Un kit pour chaque véhicule</h2>
    </div>
    <div class="all-models-grid">{cols}
    </div>
    <p class="help"><a href="/kit-amenagement/">Voir tous les kits par modèle</a> · <a href="/guide-kit-meubles-camper/">Le guide du kit camper</a><!-- fr:debut --> · <a href="{COMPARATIF}">Kit, malle ou aménagement fixe : le comparatif</a><!-- fr:fin --></p>
  </div>
</section>
<style>
.all-models-grid{{display:grid;gap:24px}}
.all-models-grid h3{{margin-bottom:8px}}
.all-models{{list-style:none;margin:0;padding:0;columns:2;column-gap:16px}}
.all-models li{{break-inside:avoid}}
.all-models a{{display:inline-flex;align-items:center;min-height:40px;font-size:15px;text-underline-offset:3px}}
.all-models a:hover{{color:var(--orange)}}
@media (min-width:960px){{.all-models-grid{{grid-template-columns:repeat(4,1fr)}}.all-models{{columns:1}}}}
</style>
<!-- MODELES:fin -->"""
    src = re.sub(r"<!-- MODELES:debut -->.*?<!-- MODELES:fin -->", lambda _: bloc, src, flags=re.S)
    # Produits du JSON-LD sur une ligne (une fois), puis avis et note du site actif
    def compacter(m):
        return "    " + json.dumps(json.loads(m.group(1)), ensure_ascii=False, separators=(",", ":")) + m.group(2)
    src = re.sub(r'^    (\{\n\s*"@type":"Product".*?\n    \})(,?)$', compacter, src, flags=re.S | re.M)
    src = landing_avis(src)
    opts = ['            <option value="">Choisir mon modèle</option>']
    for cat in ("mini", "moyen", "grand"):
        opts.append(f'            <optgroup label="{e(CATEGORIES[cat]["pluriel"])}">')
        for c, v, n, f in sorted((x for x in VEHICULES if x[0] == cat), key=lambda x: x[2]):
            opts.append(f'              <option value="{c}" data-slug="{v}" data-fiche="{f}">{e(n)}</option>')
        opts.append('            </optgroup>')
    opts.append('            <option value="autre">Autre modèle</option>')
    vehicules = "<!-- VEHICULES:debut -->\n" + "\n".join(opts) + "\n<!-- VEHICULES:fin -->"
    src = re.sub(r"<!-- VEHICULES:debut -->.*?<!-- VEHICULES:fin -->", lambda _: vehicules, src, flags=re.S)
    slugs = json.dumps([m["slug"] for m in FICHES])
    src = re.sub(r"var FICHES=\[.*?\];", lambda _: f"var FICHES={slugs};", src)
    chemin.write_text(src, encoding="utf-8")
    print("mis à jour public/index.html (modèles, sélecteur, avis)")


# ---------------------------------------------------------------------------
# Redirections : table ancienne URL -> nouvelle, et script à coller dans Webnode
# ---------------------------------------------------------------------------
def table_redirections(cfg=None):
    """Ancienne URL Webnode -> nouvelle URL complète. France : catalogue.py ; Italie : sites/it.py."""
    if cfg is IT:
        return dict(sorted({k: IT.SITE + v for k, v in IT.REDIRECTIONS.items()}.items()))
    table = {k: FR.SITE + v for k, v in REDIRECTIONS.items()}
    for m in FICHES:
        for ancien in m["anciens"]:
            table[ancien] = f"{FR.SITE}/kit-amenagement/{m['slug']}/"
    return dict(sorted(table.items()))


def script_webnode(table, prefixes, prueba=False):
    """Script à coller dans l'en-tête de Webnode : redirige les anciennes pages /fr/ et /it/."""
    exact = json.dumps(table, ensure_ascii=False, separators=(",", ":"))
    pref = json.dumps(prefixes, ensure_ascii=False, separators=(",", ":"))
    garde = "  if(location.search.indexOf('prueba-redireccion')<0)return;\n" if prueba else ""
    version = "VERSION DE PRUEBA : solo redirige con ?prueba-redireccion en la URL" if prueba else "VERSION DEFINITIVA"
    return f"""<!-- Redirection camperizatetodoen1.com/fr/ -> kitamenagement.fr et /it/ -> kitcampermodulare.it ({version}) - généré par tools/build.py -->
<script>
(function(){{
{garde}  var p=location.pathname;
  if(!/^\\/(fr|it)(\\/|$)/.test(p))return;
  if(p.charAt(p.length-1)!=='/')p+='/';
  var M={exact};
  var P={pref};
  var d=M[p];
  if(!d){{for(var i=0;i<P.length;i++){{if(p.indexOf(P[i][0])===0){{d=P[i][1];break;}}}}}}
  if(d)location.replace(d);
}})();
</script>
"""


FLUX_TXT = {
    "fr": dict(
        titre="Kit aménagement camper amovible {lib} – {fin}, {mat}",
        avec="avec matelas", sans="sans matelas",
        desc=("Kit camper amovible sur mesure pour {lib} : lit, tiroir cuisine extractible et rangements, posés dans le coffre "
              "sans perçage et sans homologation VASP (carte grise inchangée). Finition {fin} : {fin_desc} {mat_desc} "
              "Fabriqué dans notre atelier en 3 semaines environ, livré monté sur palette."),
        mat_avec="Livré avec matelas sur mesure de 8 cm, housse lavable.", mat_sans="Livré sans matelas.",
        type="Aménagement camper > Kit amovible > {cat}",
        canal="Kits camper amovibles Camperizate (France)"),
    "it": dict(
        titre="Kit camper rimovibile {lib} – {fin}, {mat}",
        avec="con materasso", sans="senza materasso",
        desc=("Kit camper rimovibile su misura per {lib}: letto, cassetto cucina estraibile e vani contenitori, appoggiati nel "
              "bagagliaio senza forature e senza omologazione (libretto invariato). Finitura {fin}: {fin_desc} {mat_desc} "
              "Prodotto nel nostro laboratorio in circa 3 settimane, consegnato montato su pallet."),
        mat_avec="Con materasso su misura da 8 cm, fodera lavabile.", mat_sans="Senza materasso.",
        type="Camperizzazione > Kit rimovibile > {cat}",
        canal="Kit camper rimovibili Camperizate (Italia)"),
}


def flux_produits():
    """Flux produits au format Google Shopping (RSS 2.0). Accepté par Google Merchant Center (Search, Shopping,
    AI Mode, Gemini), Microsoft Merchant Center (Bing, Copilot) et Perplexity. Une ligne par véhicule, finition et matelas."""
    t = FLUX_TXT[CFG.CODE]
    fins = {f[0]: f for f in FINITIONS}
    x = lambda v: html.escape(str(v), quote=False)  # noqa: E731
    items = []
    for m in FICHES:
        img = SITE + m["image"][0]
        autres = [f"{SITE}/img/modeles/{m['slug']}/{ph['fichier']}" for ph in m["galerie"][:10]]
        for oid, valeur, lib, vcat, cle, avec, p, lien in offres_modele(m):
            _, nom_fin, desc_fin, *_ = fins[cle]
            mat = t["avec"] if avec else t["sans"]
            lib = tr(lib)
            champs = [
                ("g:id", oid), ("g:item_group_id", f"{valeur}-{'avec' if avec else 'sans'}-matelas"),
                ("g:title", t["titre"].format(lib=lib, fin=tr(nom_fin), mat=mat)),
                ("g:description", t["desc"].format(lib=lib, fin=tr(nom_fin), fin_desc=tr(desc_fin),
                                                   mat_desc=t["mat_avec"] if avec else t["mat_sans"])),
                ("g:link", lien), ("g:image_link", img),
                *[("g:additional_image_link", a) for a in autres],
                ("g:availability", "in_stock"), ("g:price", f"{p}.00 EUR"),
                ("g:brand", "Camperizate"), ("g:mpn", oid), ("g:identifier_exists", "no"), ("g:condition", "new"),
                ("g:material", tr(nom_fin)), ("g:product_type", t["type"].format(cat=tr(CATEGORIES[vcat]["nom"]))),
                ("g:custom_label_0", vcat), ("g:custom_label_1", cle),
                ("g:min_handling_time", DELAI_FABRICATION[0]), ("g:max_handling_time", DELAI_FABRICATION[1]),
            ]
            lignes = "".join(f"\n      <{k}>{x(v)}</{k}>" for k, v in champs)
            envoi = (f"\n      <g:shipping><g:country>{CFG.CODE.upper()}</g:country>"
                     f"<g:price>{CATEGORIES[vcat]['livraison']}.00 EUR</g:price>"
                     f"<g:min_transit_time>{DELAI_TRANSPORT[0]}</g:min_transit_time>"
                     f"<g:max_transit_time>{DELAI_TRANSPORT[1]}</g:max_transit_time></g:shipping>")
            items.append(f"    <item>{lignes}{envoi}\n    </item>")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n'
            f"  <channel>\n    <title>{x(t['canal'])}</title>\n    <link>{SITE}/</link>\n"
            f"    <description>{x(t['canal'])}</description>\n" + "\n".join(items) + "\n  </channel>\n</rss>\n")


LLMS_TXT = {
    "fr": """# Camperizate – kits camper amovibles (France)

> Camperizate fabrique des kits d'aménagement camper amovibles pour ludospaces, monospaces, vans et fourgons : lit, tiroir cuisine et rangements posés dans le coffre en quelques minutes, sans perçage et sans homologation VASP (le kit est un chargement amovible, la carte grise ne change pas). Fabrication dans notre atelier en Espagne en 3 semaines environ, livraison du kit monté en France ou retrait au showroom de Nîmes. Paiement en ligne sur {site}/boutique/.

## Prix (TTC, hors livraison)

{prix}
- Matelas sur mesure 8 cm : + {matelas} €
- Livraison en France : {livraison}
- Retrait gratuit au showroom de Nîmes (866 avenue du Maréchal Juin, 30900 Nîmes), sur rendez-vous

## Kits par véhicule

{modeles}

## Pages utiles

- [Boutique : choisir le véhicule, la finition et payer]({site}/boutique/)
- [Tous les modèles]({site}/kit-amenagement/)
- [Options et accessoires]({site}/accessoires/)
- [Guide : choisir et installer un kit camper]({site}/guide-kit-meubles-camper/)
- [Contact et showroom de Nîmes]({site}/contact/)
- [Conditions générales de vente]({site}/conditions-generales-de-vente/)
- [Flux produits (format Google Shopping)]({site}/feeds/produits.xml)

## Contact

Formulaire (réponse par WhatsApp) : https://tally.so/r/OD6BOp · Téléphone et WhatsApp : +34 665 319 287 · E-mail : info@camperizatetodoen1.com
""",
    "it": """# Camperizate – kit camper rimovibili (Italia)

> Camperizate produce kit camper rimovibili per multispazio, monovolume, van e furgoni: letto, cassetto cucina e vani contenitori appoggiati nel bagagliaio in pochi minuti, senza forature e senza omologazione (il kit è un carico rimovibile, il libretto non cambia). Produzione nel nostro laboratorio in Spagna in circa 3 settimane, consegna del kit montato in Italia. Pagamento online su {site}/negozio/.

## Prezzi (IVA inclusa, spedizione esclusa)

{prix}
- Materasso su misura 8 cm: + {matelas} €
- Spedizione in Italia: {livraison}

## Kit per veicolo

{modeles}

## Pagine utili

- [Negozio: scegli veicolo, finitura e paga]({site}/negozio/)
- [Tutti i modelli]({site}/kit-camper/)
- [Opzioni e accessori]({site}/accessori/)
- [Guida: scegliere e montare un kit camper]({site}/guida-kit-mobili-camper/)
- [Contatti]({site}/contatti/)
- [Condizioni generali di vendita]({site}/condizioni-generali-di-vendita/)
- [Feed prodotti (formato Google Shopping)]({site}/feeds/produits.xml)

## Contatti

Modulo (risposta su WhatsApp): https://tally.so/r/OD6BOp · Telefono e WhatsApp: +34 665 319 287 · E-mail: info@camperizatetodoen1.com
""",
}


def llms_txt():
    """Résumé du catalogue pour les assistants IA (https://llmstxt.org/)."""
    dans, sep = ("dès", " : ") if CFG is FR else ("da", ": ")
    prix_l = "\n".join(
        f"- {tr(c['pluriel'])}{sep}" + ", ".join(f"{tr(f[1])} {f[3][cat]} €" for f in FINITIONS)
        for cat, c in CATEGORIES.items())
    liv = ", ".join(f"{tr(c['nom'])} {c['livraison']} €" for c in CATEGORIES.values())
    base = "/kit-amenagement/"
    mods = "\n".join(f"- [{tr(m['nom'])}]({SITE}{base}{m['slug']}/){sep}{tr(CATEGORIES[m['categorie']]['nom'])}, "
                      f"{dans} {prix(m['categorie'], 'pin', False)} €" for m in FICHES)
    return LLMS_TXT[CFG.CODE].format(site=SITE, prix=prix_l, matelas=MATELAS, livraison=liv, modeles=mods)


def sitemap():
    today = date.today().isoformat()
    urls = ["/", "/kit-amenagement/", "/boutique/", "/accessoires/", "/guide-kit-meubles-camper/",
            "/occultants-isolants/", "/matelas-camper/", "/contact/"] + ([COMPARATIF] if CFG is FR else [])
    urls += [f"/kit-amenagement/{m['slug']}/" for m in FICHES]
    urls += ["/conditions-generales-de-vente/", "/mentions-legales/", "/politique-de-confidentialite/"]
    rows = "\n".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{today}</lastmod></url>" for u in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}\n</urlset>\n'


def ecrire(chemin, contenu, racine=None):
    out = (racine or PUBLIC) / chemin
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(contenu, encoding="utf-8")
    print("écrit", out.relative_to(ROOT))


def pages():
    """Toutes les pages générées, chemin -> HTML, avec les réglages du site actif (SITE, STRIPE, livraison)."""
    p = {"boutique/index.html": boutique(), "merci/index.html": merci()}
    for m in FICHES:
        p[f"kit-amenagement/{m['slug']}/index.html"] = fiche(m)
    p.update({
        "kit-amenagement/index.html": catalogue(),
        "accessoires/index.html": accessoires(),
        "occultants-isolants/index.html": occultants(),
        "matelas-camper/index.html": matelas(),
        "guide-kit-meubles-camper/index.html": guide(),
        "contact/index.html": contact(),
        "sitemap.xml": sitemap(),
        "feeds/produits.xml": flux_produits(),
        "llms.txt": llms_txt(),
    })
    if CFG is FR:  # pas encore traduite pour l'Italie
        p[COMPARATIF.strip("/") + "/index.html"] = comparatif()
    return p


def activer(cfg):
    """Bascule les réglages propres au site (domaine, liens Stripe, prix de livraison)."""
    global SITE, STRIPE, CFG
    SITE, STRIPE, CFG = cfg.SITE, cfg.STRIPE, cfg
    for cat, prix_liv in cfg.LIVRAISON.items():
        CATEGORIES[cat]["livraison"] = prix_liv


def robots_txt(site):
    """Tout est ouvert ; les moteurs et assistants IA sont nommés pour qu'aucun réglage ne les bloque par défaut."""
    robots = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "Perplexity-User", "Claude-SearchBot",
              "Claude-User", "ClaudeBot", "Google-Extended", "Applebot-Extended", "Bingbot", "Googlebot"]
    noms = "\n".join(f"User-agent: {r}" for r in robots)
    return (f"User-agent: *\nAllow: /\n\n# Moteurs de recherche et assistants IA\n{noms}\nAllow: /\n\n"
            f"Sitemap: {site}/sitemap.xml\n")


def build_fr():
    activer(FR)
    (PUBLIC / "robots.txt").write_text(robots_txt(FR.SITE), encoding="utf-8")
    for chemin, contenu in pages().items():
        ecrire(chemin, contenu)
    maj_landing()
    vides = [k for k, v in STRIPE.items() if not v]
    print(f"France : liens Stripe manquants {len(vides)}/{len(STRIPE)}")


def build_it():
    """Italie : mêmes gabarits avec les réglages italiens, puis traduction (tools/i18n.py) vers public-it/."""
    from i18n import Localiseur
    activer(IT)
    noms = {m[k] for m in MODELES for k in ("nom", "court") if " et " not in m[k]}
    noms |= {m["titre"] for m in MODELES if m.get("titre") and " et " not in m["titre"]}
    noms |= {lib for m in MODELES for _, lib, _ in m["variantes"]}
    loc = Localiseur(IT, FR.SITE, noms)
    sortie = ROOT / IT.SORTIE
    if sortie.exists():
        shutil.rmtree(sortie)
    contenus = pages()
    accueil = re.sub(r"<!-- fr:debut -->.*?<!-- fr:fin -->", "", (PUBLIC / "index.html").read_text(encoding="utf-8"), flags=re.S)
    contenus["index.html"] = landing_avis(accueil)  # liens propres à la France (comparatif) retirés
    for chemin, contenu in contenus.items():
        ecrire(loc.chemin_fichier(chemin), loc.page(contenu, xml=chemin.endswith((".xml", ".txt"))), sortie)
    # Fichiers communs copiés tels quels
    for dossier in ("img", "fonts"):
        shutil.copytree(PUBLIC / dossier, sortie / dossier)
    shutil.copy(PUBLIC / "_headers", sortie / "_headers")
    (sortie / "robots.txt").write_text(robots_txt(IT.SITE), encoding="utf-8")
    # Pages légales écrites à la main en italien
    for f in (ROOT / "tools" / "sites" / "it_pages").rglob("*.html"):
        rel = f.relative_to(ROOT / "tools" / "sites" / "it_pages")
        ecrire(str(rel), f.read_text(encoding="utf-8"), sortie)
    activer(FR)
    vides = [k for k, v in IT.STRIPE.items() if not v]
    print(f"Italie : liens Stripe manquants {len(vides)}/{len(IT.STRIPE)}")
    return loc.rapport(ROOT / "tools" / "sites" / "it_a_traduire.txt")


def redirections():
    fr = table_redirections(FR)
    it = table_redirections(IT) if IT.REDIRECTION_ACTIVE else {}
    table = dict(sorted({**fr, **it}.items()))
    prefixes = [[k, FR.SITE + v] for k, v in REDIRECTIONS_PREFIXES.items() if k != "/fr/"]
    if IT.REDIRECTION_ACTIVE:
        prefixes += [[k, IT.SITE + v] for k, v in IT.REDIRECTIONS_PREFIXES.items() if k != "/it/"]
    prefixes += [["/fr/", FR.SITE + REDIRECTIONS_PREFIXES["/fr/"]]]
    if IT.REDIRECTION_ACTIVE:
        prefixes += [["/it/", IT.SITE + IT.REDIRECTIONS_PREFIXES["/it/"]]]
    (ROOT / "tools" / "redirections.json").write_text(json.dumps(table, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (ROOT / "docs" / "redirection-webnode.html").write_text(script_webnode(table, prefixes), encoding="utf-8")
    (ROOT / "docs" / "redirection-webnode-prueba.html").write_text(script_webnode(table, prefixes, prueba=True), encoding="utf-8")
    print(f"redirections : {len(fr)} URL /fr/ + {len(it)} URL /it/, {len(prefixes)} préfixes")


def main(cibles):
    cibles = cibles or ["fr", "it"]
    if "fr" in cibles:
        build_fr()
    ok = True
    if "it" in cibles:
        ok = build_it()
    redirections()
    if not ok:
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1:])
