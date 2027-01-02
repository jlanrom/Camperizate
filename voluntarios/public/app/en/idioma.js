// What changes with the language besides on-screen text. Same exports as ../idioma.js.
import { EN, FUENTES, UNIDADES, IDEAS } from "./estudios.js";
export const IDIOMA = "en", LOCALE = "en-US";
const u = (x) => UNIDADES[x] ?? x, par = (x) => (Array.isArray(x) ? x : [x, ""]);
export function traduce(e) {
  if (e.texto !== undefined) { const i = /^idea-(\d+)$/.exec(e.id)?.[1]; return i ? { ...e, texto: IDEAS[i], idioma: "en" } : e; }
  const t = Object.hasOwn(EN, e.id) ? EN[e.id] : null;
  if (!t) return e;
  const { slug, grupos, medidas, antes, ...textos } = t;
  const ms = e.medidas.map((m, i) => { const [nombre, ayuda] = par(medidas[i]); return { ...m, nombre, ayuda, ...(m.unidad && { unidad: u(m.unidad) }) }; });
  return { ...e, ...textos, idioma: "en", medidas: ms,
    grupos: grupos.map(([nombre, pauta]) => ({ nombre, pauta })), antes: e.antes.map((r, i) => ({ ...r, pregunta: antes[i] })),
    fuentes: e.fuentes.map((f) => ({ ...f, nombre: FUENTES[f.nombre] ?? f.nombre.replace(" y otros", " et al.").replace(" y ", " and ") })),
    ...(e.resultado && { resultado: { ...e.resultado, medida: ms.find((m) => m.principal).nombre, unidad: u(e.resultado.unidad) } }) };
}
export const AYUDA = '<p class="mini"><b>Emergency:</b> 911 in the US and Canada, 999 in the UK, 112 in the EU, 000 in Australia. <b>Crisis line:</b> call or text 988 in the US and Canada, or find yours at <a href="https://findahelpline.com">findahelpline.com</a>.</p>';

// Public addresses in English; inside the app the routes keep their Spanish names. Spanish links also open here.
const RUTAS = { inicio: "home", estudios: "studies", resultados: "results", crear: "create", "mi-panel": "my-studies", seguridad: "safety", privacidad: "privacy", entrar: "sign-in", revision: "review", opina: "feedback" }, TIPOS = { estudio: "study", participar: "join", gestion: "manage", crear: "edit" };
const alReves = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]));
const RUTAS_ES = alReves(RUTAS), TIPOS_ES = alReves(TIPOS), IDS = Object.fromEntries(Object.entries(EN).map(([id, e]) => [e.slug, id]));
const cambia = (r, rutas, tipos, id) => { if (Object.hasOwn(rutas, r)) return rutas[r]; const [, t, x] = /^([a-z]+)-(.+)$/.exec(r) ?? []; return Object.hasOwn(tipos, t ?? "") ? `${tipos[t]}-${id(x)}` : r; };
export const aRuta = (r) => cambia(r, RUTAS, TIPOS, (x) => (Object.hasOwn(EN, x) ? EN[x].slug : x));
export const deRuta = (r) => cambia(r, RUTAS_ES, TIPOS_ES, (x) => (Object.hasOwn(IDS, x) ? IDS[x] : x));
export const COMPARTIR = [["Challenge people on X", "https://x.com/intent/post?text="], ["Challenge a friend on WhatsApp", "https://wa.me/?text="]];
