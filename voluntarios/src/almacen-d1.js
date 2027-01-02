const CIFRADOS = new Set(["participacion", "registro", "incidencia", "opinion"]);
export function almacenD1(DB, cofre) {
  const abre = async (tipo, f) => JSON.parse(CIFRADOS.has(tipo) ? await cofre.abre(f.datos, `${tipo}/${f.id}`) : f.datos);
  return {
    async get(tipo, id) { const f = await DB.prepare("SELECT id, datos FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id).first(); return f ? abre(tipo, f) : null; },
    /** `prefijo`: los registros de una sola persona, sin leer los de las demás. */
    async list(tipo, { padre, usuario, prefijo } = {}) {
      const [donde, ...v] = padre !== undefined ? [" AND padre = ?", padre] : usuario !== undefined ? [" AND usuario = ?", usuario] : prefijo !== undefined ? [" AND id >= ? AND id < ?", prefijo, prefijo + "\uffff"] : [""];
      const r = await DB.prepare(`SELECT id, datos FROM docs WHERE tipo = ?${donde}`).bind(tipo, ...v).all();
      return Promise.all(r.results.map((f) => abre(tipo, f)));
    },
    async contar(tipo) { const r = await DB.prepare("SELECT padre, COUNT(*) AS n FROM docs WHERE tipo = ? GROUP BY padre").bind(tipo).all(); return Object.fromEntries(r.results.map((f) => [f.padre, f.n])); },
    async put(tipo, id, d, { padre = null, usuario = null, nuevo = false } = {}) {
      const t = JSON.stringify(d), datos = CIFRADOS.has(tipo) ? await cofre.cierra(t, `${tipo}/${id}`) : t;
      const r = await DB.prepare(`INSERT INTO docs (tipo, id, padre, usuario, datos, creado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (tipo, id) DO ${nuevo ? "NOTHING" : "UPDATE SET padre = excluded.padre, usuario = excluded.usuario, datos = excluded.datos"}`)
        .bind(tipo, id, padre, usuario, datos, Date.now()).run();
      return r.meta.changes > 0;
    },
    async del(tipo, id) { await DB.prepare("DELETE FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id).run(); },
    async olvidar(usuario) {
      await DB.batch([
        DB.prepare("DELETE FROM docs WHERE usuario = ?").bind(usuario),
        DB.prepare("DELETE FROM sesiones WHERE usuario = ?").bind(usuario),
        DB.prepare("DELETE FROM usuarios WHERE id = ?").bind(usuario),
      ]);
    },
  };
}
