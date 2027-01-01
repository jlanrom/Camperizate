// Cada persona anota en su unidad; se guarda siempre en la del estudio, para poder juntar los datos.
import { LOCALE } from "./idioma.js";
const igual = (x) => x;
const OTRAS = {
  "°C": ["°F", (c) => c * 1.8 + 32, (f) => (f - 32) / 1.8, /-(US|BS|BZ|KY|LR|PW|PR)$/],
  "mg/dL": ["mmol/L", (x) => x / 18.016, (x) => x * 18.016, /-(GB|IE|CA|AU|NZ|ZA|SE|NO|DK|FI|NL|CH|CN|SG|MY)$/],
  kg: ["lb", (x) => x * 2.20462, (x) => x / 2.20462, /-(US|LR|PR)$/],
};
const region = () => globalThis.navigator?.language || LOCALE;
/** Unidades en que se puede anotar; la primera es la habitual en la región del navegador. */
export const opciones = (u) => { const o = OTRAS[u]; return !o ? [u] : o[3].test(region()) ? [o[0], u] : [u, o[0]]; };
const pasa = (base, elegida, k) => (elegida && elegida !== base && OTRAS[base]?.[0] === elegida ? OTRAS[base][k] : igual);
const redondea = (x) => Math.round(x * 100) / 100;
export const aElegida = (v, base, elegida) => (v === undefined || v === "" ? v : redondea(pasa(base, elegida, 1)(Number(v))));
export const aBase = (v, base, elegida) => (v === undefined || v === "" ? v : redondea(pasa(base, elegida, 2)(Number(v))));
