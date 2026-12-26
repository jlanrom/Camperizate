export function almacenD1(DB) {
  const lee = (r) => r.results.map((f) => JSON.parse(f.datos));
  return {
    async get(tipo, id) { const f = await DB.prepare("SELECT datos FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id).first(); return f ? JSON.parse(f.datos) : null; },
    async list(tipo, { padre, usuario } = {}) {
      if (padre !== undefined) return lee(await DB.prepare("SELECT datos FROM docs WHERE tipo = ? AND padre = ?").bind(tipo, padre).all());
      if (usuario !== undefined) return lee(await DB.prepare("SELECT datos FROM docs WHERE tipo = ? AND usuario = ?").bind(tipo, usuario).all());
      return lee(await DB.prepare("SELECT datos FROM docs WHERE tipo = ?").bind(tipo).all());
    },
    async contar(tipo) { const r = await DB.prepare("SELECT padre, COUNT(*) AS n FROM docs WHERE tipo = ? GROUP BY padre").bind(tipo).all(); return Object.fromEntries(r.results.map((f) => [f.padre, f.n])); },
    async put(tipo, id, d, { padre = null, usuario = null, nuevo = false } = {}) {
      const r = await DB.prepare(`INSERT INTO docs (tipo, id, padre, usuario, datos) VALUES (?, ?, ?, ?, ?) ON CONFLICT (tipo, id) DO ${nuevo ? "NOTHING" : "UPDATE SET padre = excluded.padre, usuario = excluded.usuario, datos = excluded.datos"}`)
        .bind(tipo, id, padre, usuario, JSON.stringify(d)).run();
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
