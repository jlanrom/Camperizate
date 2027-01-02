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
for (const m of ["0001_plataforma"]) sql.exec(readFileSync(join(raiz, `migrations/${m}.sql`), "utf8"));
const DB = {
  prepare: (q) => { const o = (v) => ({ bind: (...x) => o(x), first: async () => sql.prepare(q).get(...v) ?? null, all: async () => ({ results: sql.prepare(q).all(...v) }), run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...v).changes) } }) }); return o([]); },
  batch: async (l) => { for (const s of l) await s.run(); },
};
const env = { DB, RESEND_API_KEY: "x", REMITENTE: "a@x.test", ADMIN_EMAILS: "equipo@x.test", MEDICO_EMAILS: "medico@x.test", CLAVE_DATOS: Buffer.alloc(32, 7).toString("base64") };
const web = "https://x.test", cerrado = await carga(false), w = await carga(true);
let ultimo;
const enviados = []; globalThis.fetch = async (_, o) => { ultimo = JSON.parse(o.body); enviados.push(ultimo); return new Response("{}"); };
let reloj = Date.UTC(2027, 0, 11, 9); Date.now = () => reloj;
const DIA = 864e5;

const pide = async (ruta, d = {}, cookie = "", { origin = web, worker = w, ip = "1.1.1.1" } = {}) => {
  const r = await worker.fetch(new Request(`${web}/api/${ruta}`, { method: "POST", headers: { origin, cookie, "cf-connecting-ip": ip }, body: JSON.stringify(d) }), env);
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
assert.equal((await pide("lista-espera")).s, 404);

// Semilla: entra en revisión. Hasta que se aprueba no hay nada abierto: solo se ven los que están en preparación y el descartado
let medico = await entra("medico@x.test"); const autora = await entra("autora@x.test"), otro = await entra("otro@x.test");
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
assert.ok(!vista.includes("valores") && vista.includes("P-") && !vista.includes("x.test") && !vista.includes("usuario") && !vista.includes("persona\""));
for (const f of sql.prepare("SELECT usuario, datos FROM docs WHERE tipo = 'registro'").all()) assert.ok(!f.usuario && f.datos.startsWith("c1."));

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
medico = await entra("medico@x.test");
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

// ---------- Protección de datos ----------
{
// En la base no se lee ningún correo ni ningún dato de salud, y un texto cifrado no vale en otra fila
const volcado = () => JSON.stringify(["usuarios", "sesiones", "codigos", "docs", "limites", "bitacora"].map((x) => sql.prepare(`SELECT * FROM ${x}`).all()));
reloj += 2 * DIA;
let equipo = await entra("equipo@x.test"); const doc = await entra("medico@x.test"), ana = await entra("ana@x.test"), crea = await entra("crea@x.test");
assert.ok(!volcado().includes("x.test") && !volcado().includes("1.1.1.1"));
const { almacenD1 } = await import("../src/almacen-d1.js"), { cofre } = await import("../src/cofre.js"), { limpieza, PLAZOS } = await import("../src/limpieza.js");
const caja = await cofre(env.CLAVE_DATOS), base = almacenD1(DB, caja);
assert.equal(await caja.abre(await caja.cierra("ñ€ hola", "a"), "a"), "ñ€ hola");
await assert.rejects(caja.cierra("x", "a").then((x) => caja.abre(x, "b")));
await assert.rejects(cofre("corta")); await assert.rejects(cofre(undefined));
assert.equal((await w.fetch(new Request(web + "/api/estudios", { method: "POST", headers: { origin: web }, body: "{}" }), { ...env, CLAVE_DATOS: "" })).status, 500);

// Sin médico solo se abre lo que no toca la salud
const { necesitaMedico } = await import("../public/app/servicio.js"), base63 = estudiosBase(), listos = base63.filter((e) => !e.estado);
for (const k of ["ducha-fria", "bano-hielo", "ayuno-10-horas", "respirar-tension", "fuerza-mayores", "pausas-espalda", "kiwis", "vinagre", "siesta-con-cafe", "ducha-caliente"]) assert.ok(necesitaMedico(base63.find((e) => e.id === k)), k);
for (const k of ["pomodoro", "pantalla-gris", "sin-notificaciones", "calcetines", "diario-de-gratitud", "papel-o-tableta"]) assert.ok(!necesitaMedico(base63.find((e) => e.id === k)), k);
assert.ok(necesitaMedico(limpiar({ ...base63.find((e) => e.id === "pomodoro"), titulo: "Does a cold plunge help you focus at work?" })));
console.log("sin médico:", listos.filter((e) => !necesitaMedico(e)).length, "de", listos.length);
assert.equal((await pide("revisar", { id: "ducha-fria", aprobar: true }, equipo)).error, "falta-medico");
assert.equal((await pide("revisar", { id: "pomodoro", aprobar: true }, ana)).error, "sin-permiso");
assert.equal((await pide("pedirMedico", { id: "pantalla-gris" }, equipo)).s, 200);
assert.equal((await pide("revisar", { id: "pantalla-gris", aprobar: true }, equipo)).error, "falta-medico");
assert.equal((await pide("revisar", { id: "pantalla-gris", aprobar: true }, doc)).s, 200);
assert.equal((await pide("revisar", { id: "pomodoro", aprobar: true }, equipo)).s, 200);
const ficha = (await pide("estudio", { id: "pomodoro" })).ok;
assert.equal(ficha.aprobado.por, "equipo"); assert.match(ficha.aprobado.huella, /^[0-9a-f]{16}$/);

// Un estudio propio: avisos, pausa, textos libres, descarga y retirada
const eT = { ...base63.find((e) => e.id === "pomodoro"), plazas: 10, medidas: [{ nombre: "Tareas", tipo: "numero", min: 0, max: 100, cuando: "diario", principal: true }, { nombre: "Notas", tipo: "texto", cuando: "diario" }], hipotesis: "", cruzado: false, basal: 0, duracion: 2, desde: 0 };
const { ok: { id: t1 } } = await pide("guardarEstudio", { estudio: eT, enviar: true, declaro: true }, crea);
await pide("revisar", { id: t1, aprobar: true }, doc);
const dt = { id: t1, edad: 30, respuestas: eT.antes.map((r) => r.debe), consiento: true }, diez = [ana];
for (let i = 0; i < 9; i++) diez.push(await entra(`t${i}@x.test`));
for (const c of diez) assert.equal((await pide("apuntarse", dt, c)).s, 200);
const pon = (c, dia, v) => pide("registrar", { id: t1, dia, valores: { m0: v, m1: "Soy Ana García" }, cumple: [true, true, true] }, c);
for (const [i, c] of diez.entries()) assert.equal((await pon(c, 0, i)).s, 200);
await pon(ana, 0, 50); // corrige
reloj += DIA; for (const [i, c] of diez.entries()) if (c !== ana) assert.equal((await pon(c, 1, i)).s, 200);
reloj += DIA; assert.equal((await pon(ana, 1, 7)).s, 200);
assert.equal((await pide("mesa", {}, equipo)).error, "sin-permiso"); // el equipo entra de nuevo cada 12 horas
equipo = await entra("equipo@x.test");
const enPanel = (await pide("panel", {}, ana)).ok[0];
assert.deepEqual(enPanel.registros.map((r) => [r.dia, r.valores.m0, r.tarde, r.cambios]), [[0, 50, false, 1], [1, 7, true, 0]]);
enviados.length = 0;
assert.equal((await pide("incidencia", { id: t1, texto: "Me mareé y fui al médico", grave: true }, ana)).s, 200);
assert.ok(enviados.length === 1 && enviados[0].to.includes("medico@x.test") && !JSON.stringify(enviados).includes("mare") && !JSON.stringify(enviados).includes(t1));
assert.equal((await pide("incidencia", { id: t1, texto: "No participo" }, equipo)).error, "no-existe");
assert.equal((await pide("mesa", {}, crea)).error, "sin-permiso");
const aviso = (await pide("mesa", {}, equipo)).ok.incidencias[0];
assert.ok(aviso.grave && !aviso.atendida && !JSON.stringify(aviso).includes("usuario"));
assert.equal((await pide("pausar", { id: t1 }, equipo)).s, 200);
assert.equal((await pide("apuntarse", dt, await entra("tarde@x.test"))).error, "cerrado");
assert.equal((await pide("pausar", { id: t1 }, equipo)).s, 200);
await pide("atender", { id: aviso.id }, equipo);
const copia = (await pide("misDatos", {}, ana)).ok;
assert.ok(copia.correo === "ana@x.test" && copia.participaciones[0].registros.length === 2 && copia.participaciones[0].consentimiento.version && copia.avisos.length === 1);
assert.ok(!volcado().includes("Ana García") && !volcado().includes("mareé"));
assert.equal((await pide("cerrar", { id: t1 }, crea)).s, 200);
const alCerrar = JSON.stringify((await pide("datosEstudio", { id: t1 }, crea)).ok);
assert.ok(alCerrar.includes('"m0":50') && !alCerrar.includes("García") && !alCerrar.includes("Me mare"));
await pide("salir", { id: t1 }, ana);
const queda = (await pide("mesa", {}, equipo)).ok.incidencias[0];
assert.ok(queda.texto.startsWith("Me mare") && queda.codigo === null && !(await pide("misDatos", {}, ana)).ok.avisos.length);

// Opiniones: sin cuenta, y con tope por conexión
for (let i = 0; i < 5; i++) assert.equal((await pide("opinar", { texto: "No entiendo el sorteo" }, "", { ip: "2.2.2.2" })).s, 200);
assert.equal((await pide("opinar", { texto: "No entiendo el sorteo" }, "", { ip: "2.2.2.2" })).s, 429);
assert.equal((await pide("mesa", {}, equipo)).ok.opiniones.length, 5);
reloj += 2 * 36e5;
for (let i = 0; i < 30; i++) assert.equal((await pide("codigo", { email: `robot${i}@x.test` }, "", { ip: "3.3.3.3" })).s, 200);
assert.equal((await pide("codigo", { email: "robot99@x.test" }, "", { ip: "3.3.3.3" })).error, "muchos");

// Queda escrito quién abrió datos de participantes, sin decir quién participa
const hechos = sql.prepare("SELECT accion, objeto FROM bitacora").all();
for (const a of ["datosEstudio", "mesa", "cerrar", "revisar", "pausar"]) assert.ok(hechos.some((x) => x.accion === a), a);
assert.ok(!hechos.some((x) => ["apuntarse", "salir", "registrar", "incidencia"].includes(x.accion)));

// Borrado automático: al año de cerrar y a los dos años sin entrar
const quedan = (q) => sql.prepare(`SELECT COUNT(*) n FROM ${q}`).get().n, deT1 = `docs WHERE padre = '${t1}' AND tipo IN ('registro', 'participacion', 'incidencia')`;
await limpieza(DB, base, reloj + PLAZOS.datosTrasCerrar - DIA); assert.ok(quedan(deT1) > 0);
await limpieza(DB, base, reloj + PLAZOS.datosTrasCerrar + DIA); assert.equal(quedan(deT1), 0);
assert.ok((await pide("estudio", { id: t1 })).ok.resultado.suficiente);
assert.equal(quedan("docs WHERE tipo = 'opinion'"), 0); assert.equal(quedan("sesiones"), 0);
for (let i = 0; i < 2; i++) await limpieza(DB, base, reloj + PLAZOS.cuentaSinUso + 40 * DIA);
assert.equal(quedan("usuarios"), 0); assert.equal(quedan("docs WHERE tipo IN ('participacion', 'registro', 'voto', 'prediccion')"), 0);
}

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
for (const r of ["inicio", "estudios", "resultados", "crear", "mi-panel", "seguridad", "privacidad", "entrar", "revision", "opina", "ideas", "crear-abc", "gestion-abc"]) { assert.equal(ing.deRuta(ing.aRuta(r)), r); assert.equal(ing.deRuta(r), r); }
assert.ok(servEn.avisos(limpiar({ titulo: "Do sleeping pills and magnesium supplements help?" })).length >= 2);

// Unidades: se anota en °F o mmol/L y se guarda en la del estudio
const uni = await import("../public/app/unidades.js");
assert.equal(uni.aBase(68, "°C", "°F"), 20); assert.equal(uni.aElegida(20, "°C", "°F"), 68);
assert.equal(uni.aBase(2, "mg/dL", "mmol/L"), 36.03); assert.equal(uni.aBase("", "°C", "°F"), ""); assert.equal(uni.aBase(7, "h", undefined), 7);

// La raíz manda a cada uno a su idioma
for (const [l, r] of [["es-MX,es;q=0.9,en;q=0.5", "/es/"], ["en-US,en;q=0.9,es;q=0.5", "/en/"], ["de-DE", "/en/"], [null, "/en/"]])
  assert.equal((await w.fetch(new Request(web + "/", { headers: l ? { "accept-language": l } : {} }), env)).headers.get("location"), r);
console.log("Todo correcto · resultado simulado:", JSON.stringify(docs.estudio["sin-ultraprocesados"].resultado));
