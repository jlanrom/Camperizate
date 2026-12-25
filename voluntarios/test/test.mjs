// node test/test.mjs · prueba el registro con una base SQLite en memoria
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const raiz = new URL("..", import.meta.url);
const lee = (f) => readFileSync(new URL(f, raiz), "utf8");
async function carga(abierto) {
  const dir = mkdtempSync(join(tmpdir(), "vol-"));
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  writeFileSync(join(dir, "index.js"), lee("src/index.js"));
  writeFileSync(join(dir, "config.js"), lee("src/config.js").replace(/ABIERTO = \w+/, `ABIERTO = ${abierto}`));
  return (await import(pathToFileURL(join(dir, "index.js")))).default;
}
const db = new DatabaseSync(":memory:");
db.exec(lee("migrations/0001_lista_espera.sql"));
const env = { DB: { prepare: (q) => ({ bind: (...v) => ({ run: async () => db.prepare(q).run(...v) }) }) } };
const web = "https://x.test";
const bien = { email: " Ana@Correo.es ", pais: "ES", idioma: "es", mayor: true, consiente: true, web: "" };
const envia = (w, d, origin = web) => w.fetch(new Request(web + "/api/apuntarse", { method: "POST", headers: { origin }, body: typeof d === "string" ? d : JSON.stringify(d) }), env).then((r) => r.status);
const filas = () => db.prepare("SELECT * FROM lista_espera").all();

const cerrado = await carga(false), w = await carga(true);
assert.equal(await envia(cerrado, bien), 503);
for (const mal of ["no json", "null", { ...bien, email: "ana" }, { ...bien, pais: "XX" }, { ...bien, idioma: "fr" }, { ...bien, mayor: false }, { ...bien, consiente: "true" }]) assert.equal(await envia(w, mal), 400);
assert.equal(await envia(w, bien, "https://otra.test"), 403);
assert.equal(await envia(w, { ...bien, web: "spam" }), 200);
assert.equal(filas().length, 0);
assert.equal(await envia(w, bien), 200);
assert.equal(await envia(w, bien), 200);
assert.equal(filas().length, 1);
assert.equal(filas()[0].email, "ana@correo.es");
for (const [l, d] of [["es-ES,es;q=0.9", "/es/"], ["de-DE,es;q=0.5", "/en/"], ["en-GB", "/en/"]]) {
  const r = await w.fetch(new Request(web + "/", { headers: { "accept-language": l } }), env);
  assert.equal(r.headers.get("location"), d);
}
console.log("Todo correcto");
