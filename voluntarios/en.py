"""Crea public/app/en/ a partir de app.js y servicio.js con los textos de textos-en.txt. Lo usa build.py."""
import re
from pathlib import Path

RAIZ = Path(__file__).parent
AVISO = "// Generado por build.py con textos-en.txt. No editar.\n"
ESPANOL = re.compile(r"[¿¡«»áéíóúñÁÉÍÓÚÑ]|\b(?:el|la|los|las|un|una|de|del|para|con|sin|que|tu|tus|más)\b", re.I)


def _textos(js):
    """Trozos de código que pueden salir en pantalla: cadenas y plantillas, sin comentarios, expresiones regulares ni etiquetas."""
    js = re.sub(r"/\*.*?\*/", "", js, flags=re.S)
    js = re.sub(r"(?m)(^|\s)//.*$", "", js)
    js = re.sub(r"(?m)^\s*\[/.*?/i, ", "", js)          # señales de riesgo, en los dos idiomas a propósito
    js = re.sub(r"/[^/\n]*(?:embaraz|enfermedad)[^/\n]*/i", "", js)
    for t in re.findall(r'"[^"\n]*"|>[^<>`{}]+<|\'[^\'\n]*\'', js):
        # Los identificadores internos ("fuera-de-plazo") no se ven
        if not re.fullmatch(r'["\'][a-z0-9-]+["\']', t):
            yield t


def genera():
    pares = [l.split(" ⇒ ", 1) for l in (RAIZ / "textos-en.txt").read_text("utf-8").split("\n") if l.strip() and not l.startswith("#")]
    pares.sort(key=lambda p: -len(p[0]))  # primero los largos, para que uno corto no rompa a otro
    usados, malas = set(), []
    (RAIZ / "public/app/en").mkdir(exist_ok=True)
    for nombre in ("servicio.js", "app.js"):
        s = (RAIZ / "public/app" / nombre).read_text("utf-8")
        for es, en in pares:
            if es in s:
                usados.add(es)
                s = s.replace(es, en)
        for a in ("semilla", "almacen", "dibujos", "unidades"):
            s = s.replace(f'from "./{a}.js"', f'from "../{a}.js"')
        malas += [f"{nombre}: {t[:120]}" for t in _textos(s) if ESPANOL.search(t)]
        (RAIZ / "public/app/en" / nombre).write_text(AVISO + s, "utf-8")
    malas += [f"ya no está en el código: {es[:120]}" for es, _ in pares if es not in usados]
    if malas:
        raise SystemExit("Textos en inglés sin resolver:\n" + "\n".join(malas))


if __name__ == "__main__":
    genera()
