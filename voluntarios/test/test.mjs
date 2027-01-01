// node test/test.mjs · recorre la plataforma entera contra el Worker, con SQLite en memoria
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdtempSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { calcular, conclusion, limpiar, muestra, riguroso, faltas, avisos, terminan, totalDias, etapaDe, ordenes, tocaEn } from "../public/app/servicio.js";
import { estudiosBase, sembrarDemo } from "../public/app/semilla.js";
import { BANCO } from "../public/app/banco.js";

const raiz = fileURLToPath(new URL("..", import.meta.url));
async function carga(abierto) {
  const dir = mkdtempSync(join(tmpdir(), "vol-"));
  for (const c of ["src", "public/app"]) cpSync(join(raiz, c), join(dir, c), { recursive: true });
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  const c = join(dir, "src/config.js");
  writeFileSync(c, readFileSync(c, "utf8").replace(/ABIERTO = \w+/, `ABIERTO = ${abierto}`));
  return (await import(pathToFileURL(join(dir, "src/index.js")))).default;
}
const sql = new DatabaseSync(":memory:");
for (const m of ["0001_lista_espera", "0002_plataforma"]) sql.exec(readFileSync(join(raiz, `migrations/${m}.sql`), "utf8"));
const DB = {
  prepare: (q) => { const o = (v) => ({ bind: (...x) => o(x), first: async () => sql.prepare(q).get(...v) ?? null, all: async () => ({ results: sql.prepare(q).all(...v) }), run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...v).changes) } }) }); return o([]); },
  batch: async (l) => { for (const s of l) await s.run(); },
};
const env = { DB, RESEND_API_KEY: "x", REMITENTE: "a@x.test", ADMIN_EMAILS: "medico@x.test" };
const web = "https://x.test", cerrado = await carga(false), w = await carga(true);
let ultimo;
globalThis.fetch = async (_, o) => { ultimo = JSON.parse(o.body); return new Response("{}"); };
let reloj = Date.UTC(2027, 0, 11, 9); Date.now = () => reloj;
const DIA = 864e5;

const pide = async (ruta, d = {}, cookie = "", { origin = web, worker = w } = {}) => {
  const r = await worker.fetch(new Request(`${web}/api/${ruta}`, { method: "POST", headers: { origin, cookie }, body: JSON.stringify(d) }), env);
  return { s: r.status, c: r.headers.get("set-cookie")?.split(";")[0], ...(await r.json()) };
};
const entra = async (email) => {
  assert.equal((await pide("codigo", { email })).s, 200);
  const codigo = /\d{6}/.exec(ultimo.subject)[0];
  assert.equal((await pide("entrar", { email, codigo: codigo === "000000" ? "111111" : "000000", mayor: true })).error, "codigo");
  const r = await pide("entrar", { email, codigo, mayor: true });
  assert.equal(r.s, 200);
  assert.equal((await pide("entrar", { email, codigo, mayor: true })).error, "codigo"); // de un solo uso
  return r.c;
};

// Puertas
assert.equal((await pide("estudios", {}, "", { worker: cerrado })).s, 503);
assert.equal((await pide("estudios", {}, "", { origin: "https://otra.test" })).s, 403);
assert.equal((await pide("constructor")).s, 404);
assert.equal((await pide("panel")).s, 401);
assert.equal((await pide("lista-espera", { email: "a@b.es", pais: "ES", idioma: "en", mayor: true, consiente: true })).s, 200);

// Semilla: entra en revisión. Hasta que se aprueba no hay nada abierto: solo se ven los que están en preparación y el descartado
const medico = await entra("medico@x.test"), autora = await entra("autora@x.test"), otro = await entra("otro@x.test");
assert.equal((await pide("semilla", {}, autora)).error, "sin-permiso");
assert.equal((await pide("semilla", {}, medico)).ok, 63);
assert.equal((await pide("cola", {}, medico)).ok.length, 39);
assert.equal((await pide("semilla", {}, medico)).ok, 0);
assert.deepEqual([...new Set((await pide("estudios")).ok.map((e) => e.estado))].sort(), ["descartado", "preparacion"]);
assert.ok(!JSON.stringify((await pide("cola", {}, medico)).ok).includes('"ejemplo"'));
for (const e of estudiosBase()) if (e.estado !== "descartado") assert.deepEqual(faltas(e), [], e.id);

// Crear, enviar, rechazar, corregir y aprobar
const e0 = { ...estudiosBase().find((e) => e.id === "sin-redes"), plazas: 14, alFinal: ["Cuestionario"], medidas: [{ nombre: "Ánimo", tipo: "escala", min: 1, max: 10, cuando: "diario", principal: true }, { nombre: "Peso", tipo: "numero", min: 30, max: 200, cuando: "extremos" }], ejemplo: 999, estado: "abierto", autor: "x" };
assert.equal((await pide("guardarEstudio", { estudio: { ...e0, titulo: "" }, enviar: true, declaro: true }, autora)).error, "incompleto");
const { ok: { id } } = await pide("guardarEstudio", { estudio: e0, enviar: true, declaro: true }, autora);
assert.equal((await pide("estudio", { id }, otro)).error, "no-existe");
assert.equal((await pide("revisar", { id, aprobar: true }, autora)).error, "sin-permiso");
assert.equal((await pide("revisar", { id, aprobar: false }, medico)).error, "nota");
assert.equal((await pide("revisar", { id, aprobar: false, nota: "Falta concretar la pauta" }, medico)).s, 200);
assert.equal((await pide("guardarEstudio", { id, estudio: e0, enviar: true, declaro: true }, otro)).error, "no-existe");
assert.equal((await pide("guardarEstudio", { id, estudio: e0, enviar: true, declaro: true }, autora)).s, 200);
assert.equal((await pide("revisar", { id, aprobar: true }, medico)).s, 200);
const lista = (await pide("estudios")).ok.filter((e) => e.estado === "abierto");
assert.deepEqual([lista.length, lista[0].inscritos, "autor" in lista[0]], [1, 0, false]); // sin participantes inventados
assert.equal((await pide("guardarEstudio", { id, estudio: e0 }, autora)).error, "no-editable");

// Participar
const si = e0.antes.map((r) => r.debe), datos = { id, edad: 30, respuestas: si, consiento: true, zona: "Europe/Madrid" };
assert.deepEqual((await pide("apuntarse", { ...datos, edad: 17 }, otro)).error, "no-cumple");
assert.equal((await pide("apuntarse", { ...datos, respuestas: si.map((x) => !x) }, otro)).detalle.length, si.length);
assert.equal((await pide("apuntarse", { ...datos, consiento: "true" }, otro)).error, "consentimiento");
assert.equal((await pide("apuntarse", datos, autora)).error, "es-tuyo");
const gente = [];
for (let i = 0; i < 14; i++) { const c = await entra(`p${i}@x.test`); assert.equal((await pide("apuntarse", datos, c)).s, 200); gente.push(c); }
assert.equal((await pide("apuntarse", datos, gente[0])).error, "completo");
assert.equal((await pide("apuntarse", datos, otro)).error, "completo");
assert.equal((await pide("panel", {}, gente[0])).ok[0].parte.grupo, null); // oculto en los días de partida

const manda = (c, dia, animo, extra = {}) => pide("registrar", { id, dia, valores: { m0: animo, m1: 70 }, cumple: [true], ...extra }, c);
assert.equal((await manda(gente[0], 1, 5)).error, "fuera-de-plazo");
assert.equal((await manda(gente[0], 0, 11)).error, "valor");
assert.equal((await manda(gente[0], 0, "")).error, "valor");
assert.equal((await manda(otro, 0, 5)).error, "cerrado");
const inicio = reloj, grupos = [];
for (let dia = 0; dia < 9; dia++) {
  reloj = inicio + dia * DIA;
  for (const [i, c] of gente.entries()) {
    if (dia === 2) grupos[i] = (await pide("panel", {}, c)).ok[0].parte.grupo;
    if (dia === 0) assert.equal((await manda(c, "inicio")).s, 200);
    const r = await manda(c, dia, dia < 2 ? 5 : grupos[i] === 0 ? 7 + (i % 3) : 5 + (i % 2));
    assert.equal(r.s, 200, JSON.stringify(r));
  }
}
assert.equal(grupos.filter((g) => g === 0).length, 7);
assert.equal((await manda(gente[0], "final")).error, "fuera-de-plazo");
reloj = inicio + 9 * DIA;
assert.equal((await manda(gente[0], "final")).s, 200);

// Privacidad: la autora ve códigos, nunca correos ni identificadores
assert.equal((await pide("datosEstudio", { id }, otro)).error, "no-existe");
const vista = JSON.stringify((await pide("datosEstudio", { id }, autora)).ok);
assert.ok(vista.includes("P-") && !vista.includes("x.test") && !vista.includes("usuario") && !vista.includes("persona\""));
for (const f of sql.prepare("SELECT usuario, datos FROM docs WHERE tipo = 'registro'").all()) assert.ok(!f.usuario && !f.datos.includes("usuario"));

// Retirarse borra los registros; borrar la cuenta, todo
const cuantos = (t) => sql.prepare("SELECT COUNT(*) n FROM docs WHERE tipo = ?").get(t).n, antes = cuantos("registro");
await pide("salir", { id }, gente[13]);
assert.equal(cuantos("registro"), antes - 10);
await pide("borrarCuenta", {}, gente[12]);
assert.equal(cuantos("participacion"), 12);
assert.equal((await pide("yo", {}, gente[12])).ok, null);

// Predicciones e ideas
assert.equal((await pide("estudio", { id }, otro)).ok.votos, null);
await pide("predecir", { id, opcion: 0 }, otro); await pide("predecir", { id, opcion: 2 }, otro);
assert.deepEqual((await pide("estudio", { id }, otro)).ok.votos, [0, 0, 1]);
await pide("proponer", { texto: "¿Cenar pronto ayuda a dormir?" }, otro);
const [idea] = (await pide("ideas", {}, otro)).ok;
assert.deepEqual([idea.votos, idea.votada, "usuario" in idea], [1, true, false]);

// Cierre y resultado
assert.equal((await pide("cerrar", { id }, otro)).error, "no-existe");
assert.equal((await pide("cerrar", { id }, autora)).s, 200);
const { resultado: r } = (await pide("estudio", { id })).ok;
assert.ok(r.suficiente && r.claro && r.dif > 1.5 && r.bajo < r.dif && r.dif < r.alto && r.empezaron === 12);

// Estadística contra valores conocidos: Welch con A = 1..6 y B = 3..8 → dif -2, error 1,0801, t(10) 2,2281
const eT = { grupos: [{}, {}], basal: 0, duracion: 1, medidas: [{ id: "m0", principal: true, cuando: "diario", nombre: "x" }] };
const pers = [1, 2, 3, 4, 5, 6].flatMap((x) => [[0, x], [1, x + 2]]).map(([grupo, x]) => ({ grupo, regs: [{ dia: 0, valores: { m0: x } }] }));
const k = calcular(eT, pers);
assert.ok(Math.abs(k.dif + 2) < 1e-9 && Math.abs(k.alto - k.dif - 2.2281 * 1.0801) < 0.003 && !k.claro);
assert.equal(calcular(eT, pers.slice(0, 8)).suficiente, false);
assert.equal(muestra(1, 2), 64);
assert.ok(avisos({ ...e0, titulo: "Tomar melatonina" }).some((a) => a.includes("suplementos")));

// En preparación: se apoya, no admite gente, y solo el equipo médico lo pasa a revisión
const gaf = (await pide("estudios")).ok.find((x) => x.titulo.startsWith("¿Las gafas")).id;
await pide("interesa", { id: gaf }, otro);
assert.equal((await pide("estudio", { id: gaf }, otro)).ok.interesados, 1);
assert.ok((await pide("participar", { id: gaf, edad: 30, respuestas: [], consiento: true }, otro)).error);
assert.ok((await pide("preparado", { id: gaf }, otro)).error);
assert.ok(!(await pide("preparado", { id: gaf }, medico)).error);
assert.ok((await pide("cola", {}, medico)).ok.some((x) => x.id === gaf));

// Conclusiones: la regla se aplica igual si lo bueno es subir o bajar
const eH = { tipo: "azar", hipotesis: "x", minima: 4, mejor: "menos" }, ver = (dif, m, e = eH) => conclusion(e, { suficiente: true, dif, bajo: dif - m, alto: dif + m });
assert.deepEqual([ver(-6, 3), ver(-4, 5), ver(-1, 2), ver(-3, 2), ver(5, 3), ver(-9, 8)], ["ayuda", "duda", "poco", "ayuda-poco", "peor", "ayuda"]);
assert.equal(ver(6, 3, { ...eH, mejor: "mas" }), "ayuda");
assert.equal(ver(6, 3, { ...eH, hipotesis: "" }), null);
const serios = estudiosBase().filter(riguroso);
assert.equal(serios.length, 56);
for (const e of serios) assert.ok(e.utilidad && e.fuentes.length && e.plazas >= terminan(e) && !faltas(e).length, e.id);

// El banco: sus 50 códigos, sin repetir, y quien no está listo dice qué le falta
assert.deepEqual(BANCO.map((e) => e.ref).sort((a, b) => a - b), Array.from({ length: 50 }, (_, i) => i + 1));
assert.equal(new Set(estudiosBase().map((e) => e.id)).size, 63);
assert.equal(BANCO.filter((e) => e.estado === "preparacion" && e.necesita).length, 23);

// Estudios cruzados: cada persona pasa por todas las opciones, los órdenes están equilibrados y en los descansos no se anota
for (const e of estudiosBase().filter((x) => x.cruzado)) for (const [s] of ordenes(e).entries()) {
  const dias = Array.from({ length: totalDias(e) }, (_, d) => etapaDe(e, s, d));
  e.grupos.forEach((_, i) => assert.equal(dias.filter((d) => d.opcion === i).length, e.duracion * e.ciclos, e.id));
}
for (const n of [2, 3, 4]) { const o = ordenes({ cruzado: true, grupos: Array(n) }); for (let c = 0; c < n; c++) for (let i = 0; i < n; i++) assert.equal(o.filter((x) => x[c] === i).length, o.length / n); }
const eC = limpiar({ ...estudiosBase().find((e) => e.id === "diario-de-gratitud") });
assert.equal(tocaEn(eC, 0, 22).medidas.length + tocaEn(eC, 0, 22).reglas.length, 0);
// Diferencias emparejadas calculadas a mano: -2, -1, -3, -2, -2 → media -2
const eP = { cruzado: true, ciclos: 1, descanso: 0, basal: 0, duracion: 1, grupos: [{}, {}], medidas: [{ id: "m0", principal: true, cuando: "diario", nombre: "x" }] };
const kP = calcular(eP, [[1, 3], [2, 3], [1, 4], [5, 7], [3, 5]].map((v) => ({ grupo: 0, regs: v.map((x, dia) => ({ dia, valores: { m0: x } })) })));
assert.ok(kP.suficiente && Math.abs(kP.dif + 2) < 1e-9 && kP.bajo > -3 && kP.alto < -1, JSON.stringify(kP));
assert.ok(faltas(limpiar({ ...serios[0], plazas: 20 })).some(([p]) => p === 1));

// Los estudios de la demostración declaran su resultado como simulado
const docs = {}; await sembrarDemo({ get: async () => null, put: async (t, i, d) => { (docs[t] ??= {})[i] = d; } }, "yo", reloj);
assert.ok(docs.estudio["sin-ultraprocesados"].resultado.simulado && docs.estudio["sin-ultraprocesados"].resultado.suficiente);

// Versión inglesa: mismos estudios, con todos sus textos
const { EN } = await import("../public/app/en/estudios.js"), ing = await import("../public/app/en/idioma.js"), servEn = await import("../public/app/en/servicio.js"), todosEs = estudiosBase();
assert.deepEqual(Object.keys(EN).sort(), todosEs.map((e) => e.id).sort());
assert.equal(new Set(Object.values(EN).map((e) => e.slug)).size, todosEs.length);
for (const e of todosEs) {
  const t = EN[e.id], x = ing.traduce(e), c = limpiar(x);
  for (const k of ["grupos", "medidas", "antes", "durante", "alFinal"]) assert.equal(t[k].length, e[k].length, `${e.id} ${k}`);
  for (const k of ["titulo", "gancho", "evidencia", "hipotesis", "utilidad", "parar", "limites", "necesita"]) { assert.equal(!!x[k], !!e[k], `${e.id} ${k}`); assert.equal((x[k] ?? "").length, c[k].length, `${e.id} ${k} se corta`); }
  assert.doesNotMatch(JSON.stringify({ ...x, id: "", fuentes: x.fuentes.map((f) => f.nombre.replace(/Gonçalves/, "")) }), /[áéíóúñ¿¡«»]/, e.id);
  // Lo que decide el estudio no cambia con el idioma
  const nucleo = (y) => [y.cruzado, y.duracion, y.minima, y.plazas, y.antes.map((r) => r.debe), y.medidas.map((m) => [m.id, m.tipo, m.min, m.max, m.cuando, m.principal])];
  assert.deepEqual(nucleo(x), nucleo(e), e.id);
  for (const r of ["estudio", "participar"]) assert.equal(ing.deRuta(ing.aRuta(`${r}-${e.id}`)), `${r}-${e.id}`);
}
for (const r of ["inicio", "estudios", "resultados", "crear", "mi-panel", "seguridad", "privacidad", "entrar", "revision", "ideas", "crear-abc", "gestion-abc"]) { assert.equal(ing.deRuta(ing.aRuta(r)), r); assert.equal(ing.deRuta(r), r); }
assert.ok(servEn.avisos(limpiar({ titulo: "Do sleeping pills and magnesium supplements help?" })).length >= 2);

// Unidades: se anota en °F o mmol/L y se guarda en la del estudio
const uni = await import("../public/app/unidades.js");
assert.equal(uni.aBase(68, "°C", "°F"), 20); assert.equal(uni.aElegida(20, "°C", "°F"), 68);
assert.equal(uni.aBase(2, "mg/dL", "mmol/L"), 36.03); assert.equal(uni.aBase("", "°C", "°F"), ""); assert.equal(uni.aBase(7, "h", undefined), 7);

// La raíz manda a cada uno a su idioma
for (const [l, r] of [["es-MX,es;q=0.9,en;q=0.5", "/es/"], ["en-US,en;q=0.9,es;q=0.5", "/en/"], ["de-DE", "/en/"], [null, "/en/"]])
  assert.equal((await w.fetch(new Request(web + "/", { headers: l ? { "accept-language": l } : {} }), env)).headers.get("location"), r);
console.log("Todo correcto · resultado simulado:", JSON.stringify(docs.estudio["sin-ultraprocesados"].resultado));
