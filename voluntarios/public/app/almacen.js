// Almacén de la demostración: todo queda en este navegador.
const CLAVE = "lp-demo-2";
export function almacenLocal() {
  let t = {};
  try { t = JSON.parse(localStorage.getItem(CLAVE)) ?? {}; } catch { /* sin almacenamiento: vive en memoria */ }
  let espera;
  const guardar = () => { clearTimeout(espera); espera = setTimeout(() => { try { localStorage.setItem(CLAVE, JSON.stringify(t)); } catch { /* idem */ } }, 0); };
  const copia = (x) => (x === undefined ? null : structuredClone(x));
  return {
    reiniciar: () => { t = {}; guardar(); },
    async get(tipo, id) { return copia(t[tipo]?.[id]?.d); },
    async list(tipo, { padre, usuario, prefijo } = {}) { return Object.entries(t[tipo] ?? {}).filter(([k, f]) => (prefijo === undefined || k.startsWith(prefijo)) && (padre === undefined || f.p === padre) && (usuario === undefined || f.u === usuario)).map(([, f]) => copia(f.d)); },
    async contar(tipo) { const n = {}; for (const f of Object.values(t[tipo] ?? {})) n[f.p] = (n[f.p] ?? 0) + 1; return n; },
    async put(tipo, id, d, { padre = null, usuario = null, nuevo = false } = {}) { t[tipo] ??= {}; if (nuevo && t[tipo][id]) return false; t[tipo][id] = { d: copia(d), p: padre, u: usuario }; guardar(); return true; },
    async del(tipo, id) { delete t[tipo]?.[id]; guardar(); },
    async olvidar(usuario) { for (const f of Object.values(t)) for (const k of Object.keys(f)) if (f[k].u === usuario) delete f[k]; guardar(); },
  };
}
