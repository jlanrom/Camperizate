// Generado por build.py con textos-en.txt. No editar.
import { acciones, necesitaMedico, limpiar, faltas, avisos, motivos, terminan, plazasPara, riguroso, conclusion, totalDias, tocaEn, etapaDe, ordenes, CATEGORIAS, EQUIPOS, MIN_GRUPO, Fallo } from "./servicio.js";
import { sembrarDemo, estudiosBase } from "../semilla.js";
import { almacenLocal } from "../almacen.js";
import { dibujo } from "../dibujos.js";
import { IDIOMA, LOCALE, AYUDA, COMPARTIR, traduce, aRuta, deRuta } from "./idioma.js";
import { opciones, aElegida, aBase } from "../unidades.js";

const DEMO = document.documentElement.dataset.modo === "demo";
const RESPONSABLE = JSON.parse(document.getElementById("responsable").textContent);
const main = document.querySelector("main"), aviso = document.getElementById("aviso");
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = (x, d = 1) => Number(x).toLocaleString(LOCALE, { maximumFractionDigits: d });
const recuerda = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };

// ---------- Acceso a los datos ----------
let quien = null, db, adelanto = 0;
if (DEMO) {
  db = almacenLocal(); quien = { email: "", admin: true, medico: true };
  adelanto = recuerda.get("lp-adelanto") ?? 0;
}
const LOCALIZA = { estudios: (es) => es.map(traduce), misEstudios: (es) => es.map(traduce), cola: (es) => es.map(traduce), ideas: (is) => is.map(traduce).filter((i) => (i.idioma ?? "es") === IDIOMA),
  estudio: traduce, panel: (ps) => ps.map((p) => ({ ...p, estudio: traduce(p.estudio) })), mesa: (d) => ({ ...d, abiertos: d.abiertos.map(traduce) }), datosEstudio: (d) => ({ ...d, estudio: traduce(d.estudio) }) };
const llamar = async (accion, datos) => { const r = await pedir(accion, datos); return LOCALIZA[accion] ? LOCALIZA[accion](r) : r; };
async function pedir(accion, datos = {}) {
  if (DEMO) return acciones[accion]({ db, yo: "tu", admin: true, medico: true, ahora: Date.now() + adelanto * 864e5 }, structuredClone(datos));
  let r, c;
  try { r = await fetch("/api/" + accion, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) }); c = await r.json(); }
  catch { throw new Fallo("conexion"); }
  if (!r.ok) throw new Fallo(c.error, c.detalle);
  return c.ok;
}
const FALLOS = {
  corto: "Write a little more.", "falta-medico": "This study involves health: a doctor has to approve it.",
  conexion: "We cannot reach the server. Check your connection and try again.", servidor: "Something went wrong on our side. Try again in a few minutes.",
  completo: "This study just filled up. Others still need people.", "ya-dentro": "You are already in this study. Find it under My studies.", cerrado: "This study can no longer be changed.",
  "es-tuyo": "You cannot join a study you created.", "fuera-de-plazo": "You can no longer log that day. Only today and yesterday count.", consentimiento: "Tick the consent box to continue.", descanso: "That is a rest day: there is nothing to log.",
  corta: "Write your question with at least 10 characters.", demasiadas: "You have already suggested 20 questions. Thank you, that will keep us busy for a while.", codigo: "That code is wrong or has expired. Ask for another one if you need it.", espera: "We just sent you a code. Wait a minute before asking for another.",
  muchos: "Too many tries in a row. Try again in an hour.", email: "Check your email address: something seems to be missing.", correo: "We could not send the email. Try again later.", nota: "Explain why in at least 10 characters.", declaracion: "Tick both boxes to submit it.",
  "no-existe": "We cannot find what you are looking for. It may have been removed.", "no-editable": "This study can no longer be edited.",
};
const mensaje = (e) => (e instanceof Fallo ? (e.codigo === "valor" ? `Check this value: ${e.detalle}.` : FALLOS[e.codigo]) : null) ?? (console.error(e), FALLOS.servidor);
let reloj;
const decir = (t) => { aviso.textContent = t; aviso.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => (aviso.hidden = true), 6000); };

// ---------- Piezas ----------
const falta = (e) => Math.max(0, e.plazas - e.inscritos);
const plazas = (e) => e.pausado ? '<p class="plazas">Paused while we review it</p>' : `<div class="plazas"><div class="barra"><i style="width:${Math.min(100, (100 * e.inscritos) / e.plazas)}%"></i></div><p><b>${falta(e) ? `${nf(falta(e))} ${falta(e) === 1 ? "spot" : "spots"} left` : "Full"}</b> · ${nf(e.inscritos)} of ${nf(e.plazas)} people${DEMO && e.inscritos ? " (example)" : ""}</p></div>`;
const espera = (e) => `<b>${nf(e.interesados)}</b> ${e.interesados === 1 ? "person is waiting for it" : "people are waiting for it"}${DEMO && e.interesados ? " (example)" : ""}`;
const tarjeta = (e) => `<article class="est"><a href="#estudio-${h(e.id)}" tabindex="-1" aria-hidden="true">${dibujo(e)}</a><div><p class="dato">${CATEGORIAS[e.categoria]} · ${dias(totalDias(e))} · ${e.minutos} min a day${riguroso(e) ? "<br><b>Testing a hypothesis</b>" : ""}${EQUIPOS[e.equipo] ? `<br>${EQUIPOS[e.equipo]}` : ""}${(e.idioma ?? "es") !== IDIOMA ? "<br>In Spanish" : ""}</p><h3><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></h3>${e.estado === "preparacion" ? `<p class="plazas">${e.interesados ? espera(e) : "Vote on what will happen"}</p>` : plazas(e)}${e.dentro ? '<p class="dentro">You are in</p>' : ""}</div></article>`;
const grupos = (e) => `<div class="ab n${e.grupos.length}">${e.grupos.map((g, i) => `<div><b>${e.grupos.length > 1 ? `${e.cruzado ? "Option" : "Group"} ${"ABCD"[i]}: ` : ""}${h(g.nombre)}</b><p>${h(g.pauta)}</p></div>`).join("")}</div>`;
const fuentes = (e) => (e.fuentes.length ? `<p>Sources: ${e.fuentes.map((f) => `<a href="${h(f.url)}">${h(f.nombre || f.url)}</a>`).join(", ")}</p>` : "");
const ESTADOS = { borrador: "Draft", revision: "In review", abierto: "Open, looking for people", cerrado: "Finished", rechazado: "Sent back with changes", preparacion: "Coming soon", descartado: "We will not test this" };
const dias = (k) => `${k} ${k === 1 ? "day" : "days"}`;
const banda = (c, x, id = "") => `<section class="band ${c}"${id && ` id="${id}"`}>${x}</section>`;
const enlaza = (x) => x.replace(/href="#([^"]+)"/g, (_, r) => `href="#${aRuta(r)}"`);
const li = (l) => `<ul>${l.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`;
const cuando = (m) => ({ diario: "every day", etapa: "at the end of each stage", extremos: "at the start and at the end", final: "at the end" })[m.cuando];
const medidas = (e) => `<ul>${e.medidas.map((m) => `<li>${h(m.nombre)}, ${cuando(m)}${m.principal ? " <b>(main measure)</b>" : ""}${m.ayuda ? `<br><small>${h(m.ayuda)}</small>` : ""}</li>`).join("")}</ul>`;

/** Barra de días. El color de cada etapa es solo un ejemplo de orden: el real sale del sorteo. */
function calendario(e) {
  const t = totalDias(e);
  if (t < 2) return "";
  return `<div class="days${t > 45 ? " muy" : ""}" aria-hidden="true">${Array.from({ length: t }, (_, d) => { const { opcion } = etapaDe(e, 0, d); return `<i class="${d < e.basal ? "pre" : opcion === null ? "libre" : e.cruzado ? "o" + opcion : ""}"></i>`; }).join("")}</div>${e.cruzado ? `<p class="mini">One possible order. Yours is assigned at random.</p>` : ""}`;
}

function hipotesis(e) {
  const p = e.medidas.find((m) => m.principal); let min = `${nf(e.minima, 2)}${p.unidad ? (p.unidad === "%" ? "%" : " " + p.unidad) : p.tipo === "escala" ? (e.minima === 1 ? " point" : " points") : ""}`, n = terminan(e);
  if (p.tipo === "sino") min = `${nf(e.minima * 100, 0)} percentage points`;
  return `<h2>The hypothesis</h2><p class="lema">${h(e.hipotesis)}</p><div class="two"><div><h3>Why it matters</h3><p>${h(e.utilidad)}</p><h3>How many people we need</h3><p>About ${nf(n)} people have to finish. We are looking for ${nf(e.plazas)} because some always drop out. ${e.cruzado ? "Fewer people are enough because each one is compared with themselves. " : ""}${p.tipo === "sino" ? "" : `The calculation assumes that ${e.cruzado ? "the difference between options" : "the result"} varies by ${nf(e.desviacion, 2)} from person to person (standard deviation).`}</p>${e.grupos.length > 2 ? `<h3>What we compare</h3><p>The conclusion comes from “${h(e.grupos[0].nombre)}” versus “${h(e.grupos[1].nombre)}”. We publish the rest as extra information.</p>` : ""}</div><div><h3>What we will conclude</h3><dl class="regla"><div><dt>It works</dt><dd>If the average improvement is ${h(min)} or more and the margin of error rules out zero.</dd></div><div><dt>Not worth it</dt><dd>If the margin of error rules out an improvement of ${h(min)}.</dd></div><div><dt>Not clear</dt><dd>In all other cases: it may help too little to be useful, or we may need more people.</dd></div></dl></div></div>`;
}

function resultado(e) {
  const r = e.resultado, sim = DEMO || r.simulado ? '<p class="sim">Simulated data: this result is made up to show what the page will look like.</p>' : "";
  if (!r.suficiente) return `<div class="res">${sim}<h3>${h(e.titulo)}</h3><p class="grande">Not enough data</p><p>${r.empezaron} people started and we could analyze ${r.validos.join(", ")}. We need at least ${MIN_GRUPO}${r.cruzado ? "" : " per group"} to publish an average.</p></div>`;
  const dos = r.medias.length > 1, u = r.unidad ? (r.unidad === "%" ? "%" : " " + r.unidad) : "", lim = Math.max(Math.abs(r.bajo), Math.abs(r.alto), 0.1) * 1.25, x = (v) => 50 + (50 * v) / lim;
  const [a, b] = e.grupos.map((g) => g.nombre), med = r.medida.toLowerCase();
  const v = conclusion(e, r), minimo = `${nf(e.minima, 2)}${u}`;
  const titular = v ? { ayuda: `It works: “${a}” does better`, "ayuda-poco": "It helps, but maybe too little to matter", poco: "Not worth it", peor: `“${b}” does better`, duda: "Still not clear" }[v] : !r.claro ? (dos ? "We see no clear difference" : "We see no clear change") : dos ? `${r.dif > 0 ? "Higher" : "Lower"} ${med} in “${a}”` : r.cambio ? `${r.dif > 0 ? "Goes up" : "Goes down"}: ${med}` : `Average: ${nf(r.dif)}${u}`;
  const eje = dos || r.cambio ? `<div class="eje" role="img" aria-label="Difference of ${nf(r.dif)}${u}, with a margin from ${nf(r.bajo)} to ${nf(r.alto)}"><i class="cero"></i><i class="margen" style="left:${x(r.bajo)}%;width:${x(r.alto) - x(r.bajo)}%"></i><i class="punto" style="left:${x(r.dif)}%"></i></div><div class="lados"><span>${dos ? `Higher in “${h(b)}”` : "Goes down"}</span><span>No difference</span><span>${dos ? `Higher in “${h(a)}”` : "Goes up"}</span></div>` : "";
  return `<div class="res">${sim}<h3>${h(e.titulo)}</h3><p class="grande">${h(titular)}</p>${v ? `<p>${h({ ayuda: `The average improvement reaches ${minimo}, the smallest useful effect we set before starting.`, "ayuda-poco": `There is an improvement, but the average does not reach ${minimo}, the smallest effect we set as useful.`, poco: `If there is any improvement, it is smaller than ${minimo}, the smallest effect we set as useful.`, peor: "The hypothesis does not hold: the result goes the other way.", duda: `There may be a useful improvement, of ${minimo} or more, or none at all. We need more people.` }[v])}</p>` : ""}${eje}<p>${dos ? (r.cruzado ? "Average difference within each person" : "Difference between groups") : r.cambio ? "Average change" : "Average"} in “${h(r.medida)}”: <b>${nf(r.dif, 2)}${h(u)}</b>. The true value would be, with 95% confidence, between ${nf(r.bajo, 2)} and ${nf(r.alto, 2)}.</p><p>${r.empezaron} people started. We analyzed ${r.validos.join(r.validos.length > 2 ? ", " : " and ")}: those who logged at least half of the days.</p>${r.medias.length > 2 ? `<p>Averages: ${e.grupos.map((x, i) => (r.medias[i] === null ? "" : `“${h(x.nombre)}”, ${nf(r.medias[i], 2)}${h(u)}`)).filter(Boolean).join("; ")}.</p>` : ""}${e.limites ? `<p><b>What it does not say:</b> ${h(e.limites)}</p>` : ""}${v && e.utilidad ? `<p><b>Why it matters:</b> ${h(e.utilidad)}</p>` : ""}<p>This is not equivalent to a clinical trial.</p></div>`;
}

// ---------- Pantallas ----------
let filtro = { cat: "", nivel: "", equipo: "", n: 12, orden: "faltan", q: "" };
const MANOS = document.getElementById("manos").innerHTML;
const vistas = {
  async inicio() {
    const [es, ideas] = await Promise.all([llamar("estudios"), llamar("ideas")]);
    const ab = es.filter((e) => e.estado === "abierto" && !e.pausado), ce = es.filter((e) => e.estado === "cerrado" && e.resultado?.suficiente), libres = ab.filter(falta), n = libres.reduce((s, e) => s + falta(e), 0);
    const orden = ["ducha-fria", "ayuno-10-horas", "bano-hielo", "pesas-o-cardio", "sin-redes", "pantalla-gris"], DESTACA = ["cafe-90-minutos", "paseo-tras-comer", "redes-30-minutos", "calcetines", "movil-otra-habitacion", "ducha-fria-bajas", "respirar-tension", "ventana-abierta"], rig = libres.filter(riguroso), serios = [...DESTACA.map((i) => rig.find((e) => e.id === i)), ...rig.filter((e) => !DESTACA.includes(e.id))].filter(Boolean).slice(0, 8), prep = es.filter((e) => e.estado === "preparacion").sort((a, b) => b.interesados - a.interesados), pos = (e) => (orden.indexOf(e.id) + 1 || 99);
    const top = libres.filter((e) => !riguroso(e)).sort((a, b) => pos(a) - pos(b)).slice(0, 6);
    return `<div class="hero"><div class="band portada"><div><h1>Do cold showers work, or is it just hype? Let’s test it together</h1><p>Pick a question, try it at home and log a couple of numbers a day. When it ends, you will see everyone’s result.</p><p class="botones"><a class="btn" href="#estudios">Find a study</a><a class="btn hueco" href="#crear">Create my own</a></p></div>${n ? `<p class="cifra"><b>${nf(n)}</b> open spots in ${libres.length} studies${DEMO ? " <small>Example figure</small>" : ""}</p>` : ""}</div>${MANOS}</div>
${banda("", `<h2>${top.length ? "Looking for people now" : "The first studies are in review"}</h2>${top.length ? `<div class="ests">${top.map(tarjeta).join("")}</div><p><a class="btn hueco" href="#estudios">See all ${ab.length} studies</a></p>` : "<p>They will open as soon as we approve them. In the meantime, vote for what you want us to test.</p>"}`)}
${serios.length ? banda("noche", `<h2>Answers science still needs</h2><p>Scientific reviews leave these questions open. Before we start, we set what we measure, how many people we need and what we will conclude.</p><ul class="serios">${serios.map((e) => `<li><a href="#estudio-${h(e.id)}">${dibujo(e)}<span><b>${h(e.titulo)}</b>${nf(falta(e))} of ${nf(e.plazas)} spots left${DEMO ? " (example)" : ""}</span></a></li>`).join("")}</ul>${rig.length > serios.length ? `<p><button class="btn hueco" data-h="verNivel" data-nivel="serio">See all ${rig.length} hypothesis studies</button></p>` : ""}`) : ""}
${banda("blue", `<h2>Taking part is this simple</h2><ol class="steps"><li><h3>Check if you fit</h3><p>A few quick questions. If a study is not safe for you, we tell you.</p></li><li><h3>Get a random group</h3><p>First you log a few normal days. Then you find out what to do.</p></li><li><h3>Log a couple of numbers a day</h3><p>On your phone, in a minute or two. You can stop whenever you like.</p></li><li><h3>See what came out</h3><p>We publish every result, even when there is no difference.</p></li></ol>`)}
${prep.length ? banda("", `<h2>${ab.length ? "Coming next" : "What do you think will happen?"}</h2><p>${ab.length ? "These still need a partner, materials or ethics board approval. Tell us which ones you want and we will push those first." : "Open one, vote and see what everyone else thinks."}</p><div class="ests">${prep.slice(0, ab.length ? 3 : 9).map(tarjeta).join("")}</div><p><button class="btn hueco" data-h="verNivel" data-nivel="prep">See all ${prep.length} coming soon</button></p>`) : ""}
${ce.length ? banda("", `<h2>How we report a result</h2>${resultado(ce[0])}<p><a href="#resultados">See all results</a></p>`) : ""}
${banda("yellow", `<div class="two"><div><h2>What should we test next?</h2><p>Vote for the question that keeps you up at night, or suggest another. The most voted become studies.${DEMO ? " The starting votes are examples." : ""}</p><form data-f="proponer" class="linea"><label for="idea">Your question</label><input id="idea" name="texto" maxlength="140" required minlength="10" placeholder="Does napping…?"><button class="btn">Suggest</button></form></div><ul class="ideas">${ideas.slice(0, 7).map((i) => `<li><button data-h="votar" data-id="${h(i.id)}" aria-pressed="${i.votada}" aria-label="Vote: ${h(i.texto)}"><b>${nf(i.votos)}</b>${i.votada ? "voted" : "vote"}</button><span>${h(i.texto)}</span></li>`).join("")}</ul></div>`, "ideas")}
${banda("", `<div class="two"><div><h2>Got a question nobody has answered?</h2><p>Create your own study. You decide what to compare, what to log and who can join. We help with the size, the randomization and the analysis.</p><p><a class="btn" href="#crear">Create a study</a></p></div><div><h2>You always know what you are joining</h2><p>We review every study before it opens and, if it involves health, a doctor approves it. Its creator never sees your name or email. If you leave, we delete what you logged.</p><p><a href="#seguridad">How we protect you</a></p></div></div>`)}`;
  },

  async estudios() {
    const todos = await llamar("estudios"), es = todos.filter((e) => ["abierto", "preparacion"].includes(e.estado)), no = todos.filter((e) => e.estado === "descartado"), cats = Object.keys(CATEGORIAS).filter((c) => es.some((e) => e.categoria === c));
    return banda("", `<h1>Studies</h1><p>Pick one, check if you fit and start today.</p><div class="filtros"><div><label for="q">Search</label><input id="q" type="search" value="${h(filtro.q)}" placeholder="Fasting, sleep, coffee…" data-i="buscar"></div><div><label for="orden">Sort by</label><select id="orden" data-c="ordenar">${[["faltan", "Almost full"], ["corto", "Shortest first"], ["facil", "Least time per day"]].map(([v, t]) => `<option value="${v}"${filtro.orden === v ? " selected" : ""}>${t}</option>`).join("")}</select></div><div><label for="nivel">Type of study</label><select id="nivel" data-c="nivel">${[["", "All"], ["serio", "Testing a hypothesis"], ["curioso", "Out of curiosity"], ["prep", "Coming soon"]].map(([v, t]) => `<option value="${v}"${filtro.nivel === v ? " selected" : ""}>${t}</option>`).join("")}</select></div><div><label for="equipo">Devices you have</label><select id="equipo" data-c="equipo">${[["", "Any"], ["nada", "Just a phone"], ["reloj", "Sleep-tracking watch"], ["glucosa", "Glucose sensor"]].map(([v, t]) => `<option value="${v}"${filtro.equipo === v ? " selected" : ""}>${t}</option>`).join("")}</select></div></div><div class="chips" role="group" aria-label="Topic">${["", ...cats].map((c) => `<button data-h="categoria" data-cat="${c}" aria-pressed="${filtro.cat === c}">${CATEGORIAS[c] ?? "All"}</button>`).join("")}</div><div id="lista">${listado(es)}</div>`) + (no.length ? banda("yellow", `<h2>What we will not test</h2>${no.map((e) => `<p class="lema"><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></p><p>${h(e.evidencia)}</p>`).join("")}`) : "");
  },

  async estudio(id) {
    const e = await llamar("estudio", { id }), p = e.parte;
    if (e.estado === "descartado") return `<div class="ficha"><div class="band"><p class="dato"><a href="#estudios">Studies</a> · ${ESTADOS.descartado}</p><h1>${h(e.titulo)}</h1><p class="lema">${h(e.gancho)}</p></div>${dibujo(e)}</div>${banda("", `<div class="two"><div><h2>What we know</h2><p>${h(e.evidencia)}</p>${fuentes(e)}</div><div><h2>Why we are not testing it</h2><p>${h(e.utilidad)}</p><p><b>${h(e.parar)}</b></p></div></div>`)}`;
    const prep = e.estado === "preparacion";
    const cta = prep ? `<button class="btn" data-h="interesa" data-id="${h(e.id)}" aria-pressed="${e.apoyo}">${e.apoyo ? "I am no longer interested" : "I want this to happen"}</button>` : e.estado === "cerrado" ? "" : p ? `<a class="btn" href="#mi-panel">Go to My studies</a>` : e.mio ? `<a class="btn" href="#gestion-${h(e.id)}">Manage my study</a>` : e.estado !== "abierto" ? `<p class="dentro">${ESTADOS[e.estado]}</p>` : e.pausado ? '<p class="dentro">Paused while we review it</p>' : falta(e) ? `<a class="btn" href="#participar-${h(e.id)}">Join this study</a>` : `<p class="dentro">It is full. <a href="#estudios">See other studies</a></p>`;
    const total = e.votos?.reduce((a, b) => a + b, 0), op = pronosticos(e);
    return `<div class="ficha"><div class="band"><p class="dato"><a href="#estudios">Studies</a> · ${CATEGORIAS[e.categoria]}</p><h1>${h(e.titulo)}</h1><p class="lema">${h(e.gancho)}</p>${prep ? (e.interesados ? `<p>${espera(e)}</p>` : "") : e.estado === "cerrado" ? "" : plazas(e)}<p class="botones">${cta}<button class="btn hueco" data-h="compartir" data-id="${h(e.id)}">Copy link</button></p></div>${dibujo(e)}</div>
${e.resultado ? banda("", `<h2>Result</h2>${resultado(e)}`) : ""}
${prep ? banda("yellow", `<h2>You cannot sign up yet</h2><p><b>What we still need:</b> ${h(e.necesita)}</p><p>Can you help us get it? Share this page with someone who can.</p>`) : ""}
${riguroso(e) ? banda("noche", hipotesis(e)) : ""}
${banda("", `<h2>${e.cruzado ? `You try ${e.grupos.length === 2 ? "both options" : `all ${["three", "four"][e.grupos.length - 3]} options`}, in random order` : e.grupos.length > 1 ? "Chance decides what you do" : "What you will do"}</h2>${grupos(e)}${calendario(e)}<p><b>${totalDias(e) === 1 ? "Just one day." : `${totalDias(e)} days in total.`}</b> ${e.basal ? `${dias(e.basal)} as a starting point, changing nothing. ` : ""}${e.cruzado ? `${dias(e.duracion)} on each option${e.ciclos > 1 ? `, repeated ${e.ciclos} times` : ""}${e.descanso ? `. In between, ${dias(e.descanso)} of rest` : ""}.` : totalDias(e) > 1 ? `${dias(e.duracion)} following the instructions.` : ""}${e.desde ? ` For the result, days count from day ${e.basal + e.desde + 1}.` : ""} About ${e.minutos} min ${totalDias(e) === 1 ? "in total" : "a day"}.</p>`)}
${e.tipo === "azar" && ["abierto", "preparacion"].includes(e.estado) ? banda("yellow", `<h2>What do you think will happen?</h2><p>To “${h(e.medidas.find((m) => m.principal)?.nombre)}”. ${e.votos ? `This is what people say${DEMO ? ", with example votes" : ""}.` : "You will see what others think after you vote."}</p><div class="apuesta">${op.map((t, i) => `<button data-h="predecir" data-id="${h(e.id)}" data-op="${i}" aria-pressed="${e.voto === i}">${e.votos ? `<i style="width:${(100 * e.votos[i]) / total}%"></i>` : ""}<span>${h(t)}</span>${e.votos ? `<b>${Math.round((100 * e.votos[i]) / total)}%</b>` : ""}</button>`).join("")}</div>${e.votos ? `<p class="botones">${COMPARTIR.map(([n, u], i) => `<a class="btn${i ? " hueco" : ""}" target="_blank" rel="noopener" href="${h(u + encodeURIComponent(`${reto(e)} ${enlace(e)}`))}">${n}</a>`).join("")}<button class="btn hueco" data-h="imagen" data-id="${h(e.id)}">Share my vote as an image</button></p>` : ""}`) : ""}
${banda("", `<div class="two cuatro"><div><h2>Who can take part</h2><p>People aged ${e.edadMin} to ${e.edadMax}.</p><ul class="req">${e.antes.map((r) => `<li>${h(r.pregunta)} <b>${r.debe ? "Yes" : "No"}</b></li>`).join("")}</ul></div><div><h2>What you will log</h2>${medidas(e)}</div><div><h2>During the study</h2>${e.durante.length ? li(e.durante) : "<p>There are no special conditions.</p>"}</div><div><h2>At the end</h2>${e.alFinal.length ? li(e.alFinal) : "<p>Nothing else. You are done with your last entry.</p>"}</div></div>`)}
${banda("blue", `<div class="two"><div><h2>What we already know</h2><p>${h(e.evidencia) || "The creator of this study has not added earlier studies."}</p>${fuentes(e)}</div><div><h2>When to stop</h2><p>${h(e.parar)}</p>${AYUDA}${e.limites ? `<h3>Limits of the result</h3><p>${h(e.limites)}</p>` : ""}${e.aprobado ? `<p class="mini">${e.aprobado.por === "medico" ? "Approved by a doctor" : "Approved by our team"} on ${new Date(e.aprobado.fecha).toLocaleDateString(LOCALE, { dateStyle: "long" })}. The rules have not changed since then (fingerprint ${h(e.aprobado.huella)}).</p>` : ""}</div></div>`)}`;
  },

  async participar(id) {
    const e = await llamar("estudio", { id });
    if (e.parte) { ir("mi-panel"); return ""; }
    if (!quien) return entrada();
    return banda("estrecha", `<p class="dato"><a href="#estudio-${h(e.id)}">Back to the study</a></p><h1>Are you a good fit for this study?</h1><p>${h(e.titulo)}</p><p>We only use your answers to check. We do not store them.</p>
<form data-f="apuntarse" data-id="${h(e.id)}"><label for="edad">Your age</label><input id="edad" name="edad" type="number" inputmode="numeric" min="1" max="120" required class="corto">
${e.antes.map((r, i) => `<fieldset><legend>${h(r.pregunta)}</legend><div class="sino">${[["si", "Yes"], ["no", "No"]].map(([v, t]) => `<label><input type="radio" id="r${i}${v}" name="r${i}" value="${v}" required><span>${t}</span></label>`).join("")}</div></fieldset>`).join("")}
<div class="caja"><h2>Before you agree</h2>${li([`It lasts ${dias(totalDias(e))}, about ${e.minutos} min a day. ${e.cruzado ? "You will try every option in a random order." : e.grupos.length > 1 ? "Your group is assigned at random and you cannot change it." : "You will keep your usual habit."}`, "The study’s creator will know if you are keeping up. Once it closes, they will see your numbers under a code, without your name, email or written answers.", "You can leave whenever you like. We will delete your entries.", "One year after the study closes, we delete what you logged. Only the group result stays.", "You will not receive money or medical advice."])}<p><b>Stop if this happens:</b> ${h(e.parar)}</p>${AYUDA}
<label class="si"><input type="checkbox" id="consiento" name="consiento" required><span>I understand. I want to take part, and I agree to the use of the health data I log for this study.</span></label><p class="mini"><a href="#privacidad">What we do with your data</a></p></div>
<div class="error" role="alert"></div><button class="btn">Start the study</button></form>`);
  },

  async "mi-panel"() {
    if (!quien) return entrada();
    const [ps, mios] = await Promise.all([llamar("panel"), llamar("misEstudios")]);
    ps.sort((a, b) => b.parte.inicio - a.parte.inicio);
    return banda("", `<h1>My studies</h1>${DEMO ? `<div class="caja demo"><p><b>Demo only:</b> skip ahead to see a full study. ${adelanto ? `You have skipped ${adelanto} ${adelanto === 1 ? "day" : "days"}.` : ""}</p><p class="botones"><button class="btn hueco" data-h="avanzar" data-n="1">Skip a day</button><button class="btn hueco" data-h="avanzar" data-n="7">Skip a week</button><button class="btn hueco" data-h="reiniciar">Start over</button></p></div>` : ""}
<h2>Studies I am in</h2>${ps.length ? ps.map(parte).join("") : '<div class="caja"><p>You are not in any study yet. Several are looking for people like you.</p><p><a class="btn" href="#estudios">Find a study</a></p></div>'}
<h2 class="aire">Studies I created</h2>${mios.length ? `<ul class="filas">${mios.map((e) => `<li><div><b>${h(e.titulo || "Untitled")}</b><p>${ESTADOS[e.estado]}${PUB(e) ? ` · ${nf(e.inscritos)} of ${nf(e.plazas)} people` : ""}</p>${e.estado === "rechazado" && e.nota ? `<p>What to change: ${h(e.nota)}</p>` : ""}</div><div class="botones">${PUB(e) ? `<a class="btn hueco" href="#gestion-${h(e.id)}">View data</a>` : e.estado === "revision" ? `<a class="btn hueco" href="#estudio-${h(e.id)}">View page</a>` : `<a class="btn hueco" href="#crear-${h(e.id)}">Edit</a>`}${PUB(e) ? "" : `<button class="btn hueco" data-h="borrarEstudio" data-id="${h(e.id)}" data-seguro="Press again to delete it">Delete</button>`}</div></li>`).join("")}</ul>` : "<p>You have not created any studies yet.</p>"}<p><a class="btn hueco" href="#crear">Create a study</a></p>
${quien.admin ? `<h2 class="aire">Review</h2><p>${DEMO ? "In the demo you can also review and approve submitted studies." : quien.medico ? "You can approve all studies." : "You can approve studies that do not need a doctor."}</p><p><a class="btn hueco" href="#revision">Review studies</a></p>` : ""}
${DEMO ? "" : `<h2 class="aire">My account</h2><p>Signed in as ${h(quien.email)}.</p><p class="botones"><button class="btn hueco" data-h="fuera">Sign out</button><button class="btn hueco" data-h="misDatos">Download my data</button><button class="btn hueco" data-h="borrarCuenta" data-seguro="Press again: this deletes everything">Delete my account and my data</button></p>`}`);
  },

  async crear(id) {
    if (!quien) return entrada();
    if (id && ed.id !== id) { const e = (await llamar("misEstudios")).find((x) => x.id === id); if (!e) throw new Fallo("no-existe"); ed = { id, paso: 0, e: { ...vacio(), ...e }, nota: e.nota }; }
    else if (!id && ed.id) ed = nuevo();
    return editor();
  },

  async gestion(id) {
    if (!quien) return entrada();
    const { estudio: e, personas: ps, conValores } = await llamar("datosEstudio", { id }), regla = (p) => { const c = p.registros.flatMap((r) => (typeof r.dia === "number" && r.cumple.length ? r.cumple : [])); return c.length ? Math.round((100 * c.filter(Boolean).length) / c.length) : null; };
    const pasados = (p) => Math.max(1, Math.min(p.dia + 1, totalDias(e))), diarios = (p) => p.registros.filter((r) => typeof r.dia === "number").length;
    const alDia = ps.filter((p) => diarios(p) >= pasados(p) * 0.7).length, listos = ps.filter((p) => p.dia >= totalDias(e)).length;
    const n = ordenes(e).map((_, i) => ps.filter((p) => p.grupo === i).length), medidasTxt = e.medidas.find((m) => m.principal).nombre;
    return banda("", `<p class="dato"><a href="#mi-panel">My studies</a> · ${ESTADOS[e.estado]}</p><h1>${h(e.titulo)}</h1>${DEMO && e.id === "sin-redes" ? '<p class="sim">Example participants and data.</p>' : ""}
<dl class="cifras"><div><dt>Taking part</dt><dd>${ps.length}<small> of ${e.plazas}</small></dd></div>${e.grupos.length > 1 && !e.cruzado ? e.grupos.map((g, i) => `<div><dt>${h(g.nombre)}</dt><dd>${n[i]}</dd></div>`).join("") : ""}<div><dt>Log almost every day</dt><dd>${ps.length ? Math.round((100 * alDia) / ps.length) + "%" : "–"}</dd></div><div><dt>Finished</dt><dd>${listos}</dd></div></dl>
<p class="botones"><button class="btn" data-h="compartir" data-id="${h(e.id)}">Copy invite link</button>${conValores ? `<button class="btn hueco" data-h="csv" data-id="${h(e.id)}">Copy the data (CSV)</button>` : ""}<a class="btn hueco" href="#estudio-${h(e.id)}">View page</a></p>
${e.estado === "abierto" ? `<div class="caja"><h2>Close and publish</h2><p>We will calculate the result for “${h(medidasTxt)}” and publish it, whatever it says. You cannot undo this.${listos < ps.length ? ` ${ps.length - listos} people have not finished yet.` : ""}</p><p><button class="btn" data-h="cerrar" data-id="${h(e.id)}" data-seguro="Press again to close it">Close the study</button></p><p class="mini">We do not show what people log before closing. Peeking halfway tempts people to stop just when they like the result.</p></div>` : `<h2 class="aire">Result</h2>${resultado(e)}`}
<h2 class="aire">People</h2>${ps.length ? `<div class="scroll"><table><thead><tr><th>Code</th><th>${e.cruzado ? "Order" : "Group"}</th><th>Day</th><th>Entries</th><th>Follows instructions</th></tr></thead><tbody>${ps.map((p) => `<tr><td>${h(p.codigo)}</td><td>${e.cruzado ? ordenes(e)[p.grupo].map((i) => "ABCD"[i]).join(" ") : h(e.grupos[p.grupo].nombre)}</td><td>${Math.min(p.dia + 1, totalDias(e))} of ${totalDias(e)}</td><td>${diarios(p)} of ${pasados(p)}</td><td>${regla(p) === null ? "–" : regla(p) + "%"}</td></tr>`).join("")}</tbody></table></div>` : "<p>Nobody has joined yet. Copy the link and share it.</p>"}`);
  },

  async resultados() {
    const es = (await llamar("estudios")).filter((e) => e.estado === "cerrado");
    return banda("", `<h1>Results</h1><p>Everything we have finished is here, including studies that found no difference.</p>${es.map(resultado).join("") || '<div class="caja"><p>No study has finished yet. You can help the first one get there sooner.</p><p><a class="btn" href="#estudios">Find a study</a></p></div>'}`) + banda("yellow", `<h2>The next result could include your data</h2><p><a class="btn" href="#estudios">Find a study</a></p>`);
  },

  async revision() {
    if (!quien) return entrada();
    const es = await llamar("cola"), { incidencias, opiniones, abiertos } = await llamar("mesa"), prep = (await llamar("estudios")).filter((e) => e.estado === "preparacion");
    const fecha = (t) => new Date(t).toLocaleString(LOCALE, { dateStyle: "medium", timeStyle: "short" }), de = (id) => abiertos.find((e) => e.id === id)?.titulo ?? id;
    return banda("", `<h1>Review</h1>${incidencias.length ? `<h2>Reports from participants</h2><ul class="filas">${incidencias.map((i) => `<li><div><b>${i.grave ? "Needed medical care · " : ""}${h(de(i.estudio))}</b><p>${h(i.texto)}</p><p class="mini">${fecha(i.fecha)}${i.codigo ? ` · ${h(i.codigo)}` : ""}</p></div>${i.atendida ? "<span>Handled</span>" : `<button class="btn hueco" data-h="atender" data-id="${h(i.id)}">Mark as handled</button>`}</li>`).join("")}</ul>` : ""}${abiertos.length ? `<h2>Open</h2><ul class="filas">${abiertos.map((e) => `<li><div><b><a href="#gestion-${h(e.id)}">${h(e.titulo)}</a></b><p>${e.pausado ? "Paused" : `${nf(e.inscritos)} of ${nf(e.plazas)} people`}</p></div><button class="btn hueco" data-h="pausar" data-id="${h(e.id)}" data-seguro="Press again to confirm">${e.pausado ? "Resume" : "Pause"}</button></li>`).join("")}</ul>` : ""}<h2 class="aire">To approve</h2><p>Approve a study only if the risk is low, the exclusions are sufficient and it is clear when to stop.</p>${DEMO ? "" : '<p><button class="btn hueco" data-h="semilla">Load the starter studies</button></p>'}${es.map((e) => `<article class="caja rev"><p class="dato">${e.medico ? "Needs a doctor" : "The team can approve it"}</p><h2>${h(e.titulo)}</h2><p>${h(e.gancho)}</p>${e.necesita ? `<div class="ojo"><b>Before opening it</b><p>${h(e.necesita)}</p></div>` : ""}${avisos(e).length ? `<div class="ojo"><b>Check carefully</b>${li(avisos(e))}</div>` : ""}${grupos(e)}<div class="two"><div><h3>To take part</h3><p>Aged ${e.edadMin} to ${e.edadMax}.</p><ul class="req">${e.antes.map((r) => `<li>${h(r.pregunta)} <b>${r.debe ? "Yes" : "No"}</b></li>`).join("")}</ul></div><div><h3>What is measured</h3>${medidas(e)}<h3>Length and size</h3><p>${totalDias(e)} days, ${nf(e.plazas)} people.</p></div><div><h3>During</h3>${li(e.durante)}<h3>At the end</h3>${li(e.alFinal)}</div><div><h3>When to stop</h3><p>${h(e.parar)}</p><h3>Earlier evidence</h3><p>${h(e.evidencia) || "None given."}</p>${fuentes(e)}</div></div>${riguroso(e) ? `<div class="sub">${hipotesis(e)}</div>` : ""}<form data-f="revisar" data-id="${h(e.id)}"><label for="n-${h(e.id)}">Note for the creator (required if you send it back)</label><textarea id="n-${h(e.id)}" name="nota" maxlength="600"></textarea><div class="error" role="alert"></div><p class="botones">${e.medico && !quien.medico ? "" : '<button class="btn" value="si">Approve and open</button>'}<button class="btn hueco" value="no">Send back with changes</button>${e.medico ? "" : `<button type="button" class="btn hueco" data-h="pedirMedico" data-id="${h(e.id)}">Ask a doctor to review it</button>`}</p></form></article>`).join("") || '<div class="caja"><p>There are no studies waiting.</p></div>'}${prep.length ? `<h2 class="aire">Coming soon</h2><p>Move them to review once they have what they need.</p><ul class="filas">${prep.map((e) => `<li><div><b><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></b><p>${h(e.necesita)}</p></div><button class="btn hueco" data-h="preparado" data-id="${h(e.id)}" data-seguro="Press again to confirm">Move to review</button></li>`).join("")}</ul>` : ""}${opiniones.length ? `<h2 class="aire">Feedback</h2><ul class="filas">${opiniones.map((o) => `<li><div><p>${h(o.texto)}</p><p class="mini">${fecha(o.fecha)}</p></div></li>`).join("")}</ul>` : ""}`);
  },

  seguridad: () => banda("", `<h1>Your safety comes before any result</h1><div class="two"><div><h2>What we test</h2><p>Everyday habits you can stop at any time. For riskier topics, such as cold plunges, we only observe people who already do them.</p></div><div><h2>What we do not test</h2>${li(["Mouth taping during sleep", "Medicines, hormones or supplement doses", "Long fasts or cutting back on sleep", "Stopping a treatment", "Extreme exercise or breath-holding"])}</div></div>`)
    + banda("blue", `<div class="two"><div><h2>Before opening</h2><p>Our team reads every study. If it involves the body, food, pain or an illness, a doctor has to approve it. Each study page says who approved it.</p></div><div><h2>When you sign up</h2><p>We check the requirements. If you are not a fit, we tell you and do not store your answers.</p></div><div><h2>While you take part</h2><p>My studies shows when to stop, and you can report a problem there. If needed, we pause the study. You can leave with one button, no explanation needed.</p></div><div><h2>When we publish</h2><p>We only show averages for groups of ${MIN_GRUPO} or more people, with their margin of error.</p></div></div>`)
    + banda("", `<h2>What a study like this cannot tell you</h2><p>You will almost always know which group you are in, and that influences how you say you feel. We also do not check in person what you log. The results are a guide, but they do not replace a clinical trial or your doctor.</p><p><a href="#privacidad">What we do with your data</a></p>`),

  privacidad: () => banda("", `<h1>Your data</h1>${DEMO ? '<p class="sim">This is a demo. What you type stays in this browser and reaches nobody. This is how the real service will work:</p>' : ""}<dl class="datos">${[
    ["Who is responsible", RESPONSABLE.nombre ? `${h(RESPONSABLE.nombre)}, tax ID ${h(RESPONSABLE.nif)}. ${h(RESPONSABLE.direccion)}. <a href="mailto:${h(RESPONSABLE.email)}">${h(RESPONSABLE.email)}</a>` : "We will state it here before we open."],
    ["What we store", "Your email, the studies you join, when you agreed and what you log. Also your votes, your suggestions and the reports you send us. We do not store the answers used to check if you fit."],
    ["What for", "To run each study and publish its group result. We only do it with your permission, which we ask for in each one. We do not use your data for advertising or to make decisions about you."],
    ["Who sees it", "Once a study closes, its creator sees your numbers under a code, without your name, email or written answers. Our team can see them to look into a problem, and every access is recorded. We do not sell data."],
    ["Where", "In a Cloudflare database in the European Union, wherever you live. Resend sends your sign-in code from the United States, so it receives your email but not your health data. It keeps it for 30 days, under the safeguards European law requires."],
    ["How we protect it", "We encrypt your email and what you log before storing them. We never ask for your name. Your email and your entries are kept apart, linked only by an internal code."],
    ["How long", "What you log, until one year after the study closes or until you leave. Your account, until you delete it or go two years without signing in. Backups take up to 30 more days to be erased. Published results stay, because they are group averages."],
    ["Your rights", "Wherever you live, you can download your data, delete it and withdraw your permission from My studies. To correct something more than a day old, or if you cannot sign in, write to us. You can also complain to the Spanish Data Protection Agency or to the authority where you live."],
    ["Cookies", "Just one, to keep you signed in."]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`),

  opina: () => banda("estrecha", `<h1>Give feedback</h1><p>What is not clear? What would make you take part? We read everything.</p>${DEMO ? '<p class="sim">In the demo it does not reach us: it stays in your browser.</p>' : ""}<form data-f="opinar"><label for="opinion">Your feedback</label><textarea id="opinion" name="texto" maxlength="1000" required></textarea><p class="mini">We do not store who sends it. Do not include your name or health data. We delete it after a year.</p><div class="error" role="alert"></div><button class="btn">Send</button></form>`),
};
const PUB = (e) => ["abierto", "cerrado"].includes(e.estado);

function listado(es) {
  const n = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), q = n(filtro.q).split(/\s+/).filter(Boolean);
  const v = es.filter((e) => (e.estado === "preparacion") === (filtro.nivel === "prep") && (!filtro.cat || e.categoria === filtro.cat) && (!filtro.nivel || filtro.nivel === "prep" || riguroso(e) === (filtro.nivel === "serio")) && (!filtro.equipo || e.equipo === filtro.equipo || (e.equipo === "nada" && filtro.equipo !== "nada")) && q.every((w) => n(e.titulo + e.gancho + CATEGORIAS[e.categoria]).includes(w)));
  const orden = { faltan: (e) => (e.estado === "preparacion" ? -e.interesados : falta(e) ? falta(e) / e.plazas : 9), corto: totalDias, facil: (e) => e.minutos }[filtro.orden];
  return v.length ? `<div class="ests">${v.sort((a, b) => orden(a) - orden(b)).slice(0, filtro.n).map(tarjeta).join("")}</div>${v.length > filtro.n ? `<p><button class="btn hueco" data-h="mas">Show ${Math.min(12, v.length - filtro.n)} more of ${v.length}</button></p>` : ""}` : '<div class="caja"><p>No studies on that. Yet.</p><p><a class="btn" href="#crear">Create the first one</a></p></div>';
}

function campo(m, i, v) {
  const us = opciones(m.unidad), varias = us.length > 1, id = `${i}-${m.id}`, et = `${h(m.nombre)}${m.unidad && !varias ? ` (${h(m.unidad)})` : ""}${m.ayuda ? `<small class="ayuda">${h(m.ayuda)}</small>` : ""}`;
  if (m.tipo === "reaccion") return `<fieldset><legend>${et}</legend><input type="hidden" name="${m.id}" value="${h(v)}"><button type="button" class="reflejos" data-h="reflejos">${v ? `${nf(v, 0)} ms. Tap to repeat` : "Tap to start the test"}</button></fieldset>`;
  if (m.tipo === "memoria") return `<fieldset><legend>${et}</legend><input type="hidden" name="${m.id}" value="${h(v)}"><div class="memoria"><p aria-live="polite">${v === undefined ? "You will see some digits, one at a time. Type them backward." : `${v} digits backward`}</p><button type="button" class="btn hueco" data-h="memoria">${v === undefined ? "Start the test" : "Repeat"}</button></div></fieldset>`;
  if (m.tipo === "sino") return `<fieldset><legend>${et}</legend><div class="sino">${[[1, "Yes"], [0, "No"]].map(([x, t]) => `<label><input type="radio" id="${id}-${x}" name="${m.id}" value="${x}" required${v === x ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>`;
  if (m.tipo === "escala" && m.max - m.min <= 10) return `<fieldset><legend>${et}</legend><div class="escala">${Array.from({ length: m.max - m.min + 1 }, (_, k) => m.min + k).map((x) => `<label><input type="radio" id="${id}-${x}" name="${m.id}" value="${x}" required${v === x ? " checked" : ""}><span>${x}</span></label>`).join("")}</div>${m.ayuda ? "" : '<div class="lados"><span>Not at all</span><span>Extremely</span></div>'}</fieldset>`;
  if (m.tipo === "texto") return `<label for="${id}">${et}<small class="ayuda">Do not include names or anything that identifies you.</small></label><input id="${id}" name="${m.id}" maxlength="300" value="${h(v)}">`;
  if (varias) { const u = recuerda.get("lp-u-" + m.unidad) ?? us[0]; return `<label for="${id}">${et}</label><div class="medido"><input id="${id}" name="${m.id}" data-base="${h(m.unidad)}" class="corto" type="number" inputmode="decimal" step="any" required value="${h(aElegida(v, m.unidad, u))}"><select name="u-${m.id}" aria-label="Unit" data-c="unidad" data-antes="${h(u)}" data-base="${h(m.unidad)}">${us.map((x) => `<option${x === u ? " selected" : ""}>${h(x)}</option>`).join("")}</select></div>`; }
  return `<label for="${id}">${et}</label><input id="${id}" name="${m.id}" class="corto" type="number" inputmode="decimal" step="any" min="${m.min}" max="${m.max}" required value="${h(v)}">`;
}

function parte({ estudio: e, parte: p, registros: rs }, k) {
  // Lo que toca hoy depende de la opción de hoy, que es la única que conoce esta pantalla. En los demás días se deduce de la etapa.
  const toca = (d) => tocaEn(e, e.cruzado ? 0 : (p.grupo ?? 0), d);
  const total = totalDias(e), hoy = p.dia, hecho = new Map(rs.map((r) => [r.dia, r])), n = rs.filter((r) => typeof r.dia === "number").length;
  const extremos = e.medidas.some((m) => m.cuando === "extremos"), cierre = extremos || e.medidas.some((m) => m.cuando === "final") || e.alFinal.length;
  const libre = (d) => typeof d === "number" && d >= e.basal && e.cruzado && !toca(d).reglas.length && !toca(d).medidas.length;
  const form = (dia, titulo) => {
    const r = hecho.get(dia), { medidas: ms, reglas } = toca(dia), i = `p${k}-${dia}`;
    if (!ms.length && !reglas.length) return "";
    return `<details class="reg"${r ? "" : " open"}><summary>${titulo}${r ? ": logged. Change" : ""}</summary><form data-f="registrar" data-id="${h(e.id)}" data-dia="${dia}">${ms.map((m) => campo(m, i, r?.valores[m.id])).join("")}${reglas.map((t, j) => `<label class="si"><input type="checkbox" id="${i}-c${j}" name="c${j}"${r?.cumple[j] ? " checked" : ""}><span>${h(t)}</span></label>`).join("")}<div class="error" role="alert"></div><button class="btn">Save</button></form></details>`;
  };
  const diario = form, fin = hoy >= total;
  let hacer = e.pausado ? '<div class="ojo"><b>We have paused this study to review it.</b><p>Go back to your usual routine until you see an update here.</p></div>' : "";
  if (e.estado === "abierto" && !e.pausado) {
    if (extremos && hoy <= Math.max(e.basal, 1)) hacer += form("inicio", "Before you start");
    if (hoy < total) hacer += diario(hoy, "Today");
    if (hoy > 0 && hoy - 1 < total && !hecho.has(hoy - 1)) hacer += diario(hoy - 1, "Yesterday, which you missed");
    if (fin && cierre && hoy <= total + 7) hacer += form("final", "To finish");
  }
  if (hoy < total && libre(hoy)) hacer = `<p><b>Today is a rest day.</b> There is nothing to log.</p>` + hacer;
  const estado = e.estado === "cerrado" ? "The study has ended" : fin ? "You have completed your days. Thank you" : `Day ${hoy + 1} of ${total}`;
  return `<article class="caja mia"><div class="mia-a"><a href="#estudio-${h(e.id)}" tabindex="-1" aria-hidden="true">${dibujo(e)}</a><div><p class="dato">${estado}</p><h3><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></h3><p>${fin && e.cruzado ? "You have tried every option." : hoy < e.basal ? `For now, carry on as usual. You will find out ${e.cruzado ? "what comes first" : "your group"} in ${dias(e.basal - hoy)}.` : p.grupo === null ? "Rest day. Live your normal life." : `<b>${h(e.grupos[p.grupo].nombre)}.</b> ${h(e.grupos[p.grupo].pauta)}`}</p>${p.manana != null && p.manana !== p.grupo ? `<p><b>Tomorrow you switch to “${h(e.grupos[p.manana].nombre)}”:</b> ${h(e.grupos[p.manana].pauta)}</p>` : ""}</div></div>
<div class="days peq${total > 45 ? " muy" : ""}" role="img" aria-label="${n} days logged out of ${total}">${Array.from({ length: total }, (_, d) => `<i class="${hecho.has(d) ? "ok" : libre(d) ? "libre" : d === hoy ? "hoy" : d < hoy ? "no" : ""}"></i>`).join("")}</div><p class="mini">${n} of ${Array.from({ length: total }, (_, d) => d).filter((d) => !libre(d)).length} days logged. Your data counts if you log at least half.</p>${hacer}
${e.estado === "cerrado" ? `<p><a class="btn" href="#estudio-${h(e.id)}">See the result</a></p>` : `<details class="reg"><summary>When to stop and how to leave</summary><p>${h(e.parar)}</p>${AYUDA}<form data-f="incidencia" data-id="${h(e.id)}"><label for="inc-${k}">Did something go wrong? Tell us</label><textarea id="inc-${k}" name="texto" maxlength="600" required></textarea><label class="si"><input type="checkbox" id="gra-${k}" name="grave"><span>I needed medical care.</span></label><p class="mini">Our team will read it, not the study’s creator. This is not for emergencies: if it is serious, call emergency services.</p><div class="error" role="alert"></div><button class="btn hueco">Report it</button></form><p>If you leave, we delete everything you logged in this study. Your problem reports stay, with nothing that leads to you.</p><p><button class="btn hueco" data-h="salir" data-id="${h(e.id)}" data-seguro="Press again to leave">Leave the study</button></p></details>`}</article>`;
}

let correoPedido = "", pendiente = null; // Voto pulsado antes de entrar: se guarda solo al terminar.
const entrada = () => banda("estrecha", `<h1>${pendiente ? "Add your email and we will count your vote" : "Sign in with your email"}</h1><p>No password. We send you a code and, if it is your first time, we create your account.</p>${correoPedido ? `<form data-f="entrar"><p>We sent a code to <b>${h(correoPedido)}</b>.</p><label for="codigo">6-digit code</label><input id="codigo" name="codigo" class="corto" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><label class="si"><input type="checkbox" id="mayor" name="mayor" required><span>I am 18 or older.</span></label><div class="error" role="alert"></div><p class="botones"><button class="btn">Sign in</button><button type="button" class="btn hueco" data-h="otroCorreo">Use another email</button></p></form>` : `<form data-f="codigo"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" required><p class="mini"><a href="#privacidad">What we do with your data</a></p><div class="error" role="alert"></div><button class="btn">Send me the code</button></form>`}`);

// ---------- Creador de estudios ----------
const PASOS = ["The question", "The groups", "What is measured", "The conditions", "Review and submit"];
const vacio = () => ({ idioma: IDIOMA, titulo: "", gancho: "", cruzado: false, ciclos: 1, descanso: 0, desde: 0, equipo: "nada", hipotesis: "", utilidad: "", minima: 1, desviacion: 2, mejor: "mas", categoria: "otro", evidencia: "", fuentes: [{ nombre: "", url: "" }], tipo: "azar", grupos: [{ nombre: "", pauta: "" }, { nombre: "As usual", pauta: "Keep your usual routine." }], basal: 3, duracion: 14, plazas: 60, minutos: 2, edadMin: 18, edadMax: 75, medidas: [{ nombre: "Mid-afternoon energy", tipo: "escala", min: 1, max: 10, unidad: "", cuando: "diario", principal: true }], antes: [{ pregunta: "Are you pregnant or breastfeeding?", debe: false }, { pregunta: "Do you have a diagnosed condition or take daily medication?", debe: false }], durante: ["I followed my group's instructions"], alFinal: [], parar: "", limites: "" });
const nuevo = () => { const b = recuerda.get("lp-borrador"); return b ? { ...b, e: { ...vacio(), ...b.e } } : { id: null, paso: 0, e: vacio() }; };
let ed = nuevo();
const guardaBorrador = () => { if (!ed.id) recuerda.set("lp-borrador", ed); };
const pon = (ruta, v) => { const k = ruta.split("."), u = k.pop(); k.reduce((o, x) => o[x], ed.e)[u] = v; };
const inp = (k, et, x = {}) => { const v = k.split(".").reduce((o, y) => o?.[y], ed.e), id = "e-" + k.replaceAll(".", "-"), ay = x.ayuda ? `<small id="${id}-a">${x.ayuda}</small>` : "", at = `id="${id}" data-k="${k}"${x.ayuda ? ` aria-describedby="${id}-a"` : ""}`;
  return `<div class="campo ${x.c ?? ""}"><label for="${id}">${et}</label>${ay}${x.op ? `<select ${at}>${x.op.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? " selected" : ""}>${b}</option>`).join("")}</select>` : x.largo ? `<textarea ${at} maxlength="${x.max}" placeholder="${h(x.ej)}">${h(v)}</textarea>` : `<input ${at} ${x.num ? `type="number" min="${x.num[0]}" max="${x.num[1]}"${x.libre ? ' step="any"' : ""}` : `maxlength="${x.max ?? 120}"`} value="${h(v)}" placeholder="${h(x.ej)}">`}</div>`; };
const quitar = (l, i, t) => `<button type="button" class="quitar" data-h="quitar" data-l="${l}" data-n="${i}" aria-label="Remove ${h(t)}">Remove</button>`;
const SUGERIDAS = [["Mood at bedtime", "escala", 1, 10, ""], ["Last night's sleep quality", "escala", 1, 10, ""], ["Today's stress", "escala", 1, 10, ""], ["Hunger at bedtime", "escala", 1, 10, ""], ["Steps today", "numero", 0, 60000, "steps"], ["Resting pulse", "numero", 30, 200, "bpm"], ["Weight", "numero", 30, 300, "kg"], ["Did you have any unusual symptoms?", "texto", 0, 0, ""]];

function pasoHtml() {
  const e = ed.e;
  return [
    () => `${ed.id ? "" : `<div class="campo"><label for="plantilla">Start from an example</label><small>It fills in everything and you can change it. It replaces what you have written.</small><select id="plantilla" data-c="plantilla"><option value="">Start from scratch</option>${estudiosBase().map(traduce).filter((x) => x.estado !== "descartado").map((x) => `<option value="${x.id}">${h(x.titulo)}</option>`).join("")}</select></div>`}${inp("titulo", "What do you want to find out?", { max: 110, ej: "Does eating dinner before 7 pm help you sleep better?" })}${inp("gancho", "Why will people care?", { largo: 1, max: 260, ayuda: "One or two sentences. It is the first thing people read." })}${inp("categoria", "Topic", { op: Object.entries(CATEGORIAS) })}${inp("evidencia", "What do we already know? (optional)", { largo: 1, max: 600, ayuda: "If there are studies, say what they found and with how many people." })}<div class="fila">${inp("fuentes.0.nombre", "Source", { max: 80, ej: "Smith et al., 2023" })}${inp("fuentes.0.url", "Link", { max: 300, ej: "https://doi.org/…" })}</div>${e.tipo === "azar" ? `<div class="sub"><h3>If you want it to be useful to science</h3><p>Write a hypothesis and your study will have a conclusion rule set from the start.</p>${inp("hipotesis", "Hypothesis (optional)", { largo: 1, max: 300, ayuda: "Who, what they do, compared with what, and what changes.", ej: "In adults who eat dinner late, eating before 7 pm shortens the time they take to fall asleep." })}${inp("utilidad", "What would the result change? (optional)", { largo: 1, max: 400, ayuda: "Who would use it, and to decide what." })}</div>` : ""}`,
    () => `<fieldset><legend>What type of study is it?</legend><div class="tipos">${[["azar", "Compare groups", "People are assigned at random and each one does a single thing."], ["cruzado", "Everyone tries everything", "Each person is compared with themselves, in random order. It takes fewer people."], ["observacional", "Observe people who already do it", "Nobody changes their habits. Good for riskier topics."]].map(([v, t, d]) => `<label><input type="radio" name="tipo" id="tipo-${v}" value="${v}" data-c="tipo"${(e.cruzado ? "cruzado" : e.tipo) === v ? " checked" : ""}><span><b>${t}</b>${d}</span></label>`).join("")}</div></fieldset>${e.grupos.map((g, i) => `<div class="sub g${i}"><div class="cab"><h3>${e.tipo === "azar" ? `${e.cruzado ? "Option" : "Group"} ${"ABCD"[i]}` : "Participants"}</h3>${i > 1 ? quitar("grupos", i, g.nombre) : ""}</div>${inp(`grupos.${i}.nombre`, "Short name", { max: 60, ej: i ? "As usual" : "Early dinner" })}${inp(`grupos.${i}.pauta`, "What they have to do", { largo: 1, max: 300, ej: "Eat dinner before 7 pm every day." })}</div>`).join("")}${e.tipo === "azar" && e.grupos.length < 4 ? `<p><button type="button" class="btn hueco" data-h="otroGrupo">Add ${e.cruzado ? "another option" : "another group"}</button></p>` : ""}${e.grupos.length > 2 ? "<p>The main result compares A and B.</p>" : ""}<div class="fila">${inp("basal", "Starting-point days", { num: [0, 7], ayuda: "Changing nothing." })}${inp("duracion", e.cruzado ? "Days on each option" : "Days following the instructions", { num: [1, 90], ayuda: "Ideally 4 weeks or less in total." })}${inp("minutos", "Minutes a day", { num: [1, 120], ayuda: "Including logging." })}</div>${e.cruzado ? `<div class="fila">${inp("ciclos", "Number of repeats", { num: [1, 10], ayuda: "With 2, each option is tried twice." })}${inp("descanso", "Rest days between options", { num: [0, 14], ayuda: "So the previous one wears off." })}</div>` : ""}${inp("equipo", "Is any device needed?", { op: [["nada", "No, just a phone"], ["reloj", "Sleep or activity tracker"], ["glucosa", "Glucose sensor"], ["otro", "Another measuring device"]] })}
<div class="sub"><h3>How many people do you need?</h3>${inp("plazas", "People in total", { num: [10, 5000] })}<p>To work it out, think about the main measure.</p><div class="fila">${inp("minima", "Smallest improvement that matters", { num: [0, 1e5], libre: 1, ayuda: "Anything less would change nothing." })}${inp("desviacion", "How much people vary", { num: [0, 1e5], libre: 1, ayuda: "On 1 to 10 scales it is usually around 2." })}</div><p id="tam"></p><button type="button" class="btn hueco" data-h="usarTam">Use that number</button></div>`,
    () => `<p>Choose just a few. The easier it is to log, the more people finish.</p>${e.medidas.map((m, i) => `<div class="sub"><div class="cab"><h3>${h(m.nombre || "New measure")}</h3>${e.medidas.length > 1 ? quitar("medidas", i, m.nombre) : ""}</div>${inp(`medidas.${i}.nombre`, "What people log", { max: 120, ej: "Minutes you took to fall asleep" })}<div class="fila">${inp(`medidas.${i}.tipo`, "Type of answer", { op: [["escala", "Scale"], ["numero", "Number"], ["sino", "Yes or no"], ["reaccion", "Reaction test"], ["memoria", "Memory test"], ["texto", "Free text"]] })}${inp(`medidas.${i}.cuando`, "When", { op: [["diario", "Every day"], ...(e.cruzado ? [["etapa", "At the end of each stage"]] : []), ["extremos", "At the start and at the end"], ["final", "Only at the end"]] })}</div>${["escala", "numero"].includes(m.tipo) ? `<div class="fila">${inp(`medidas.${i}.min`, "Minimum", { num: [-1e5, 1e5], libre: 1 })}${inp(`medidas.${i}.max`, "Maximum", { num: [-1e5, 1e5], libre: 1 })}${inp(`medidas.${i}.unidad`, "Unit", { max: 20, ej: "min" })}</div>` : ""}${inp(`medidas.${i}.ayuda`, "How to measure it (optional)", { max: 240, ej: "Sitting down, at the same time and with the same device" })}${m.tipo === "texto" ? "" : `<label class="si"><input type="radio" name="principal" id="pr-${i}" data-c="principal" data-n="${i}"${m.principal ? " checked" : ""}><span>This is the main measure: the one that decides the result</span></label>${m.principal && e.tipo === "azar" ? inp("mejor", `What is better for ${e.cruzado ? "option" : "group"} A?`, { op: [["mas", "Going up"], ["menos", "Going down"]] }) : ""}`}</div>`).join("")}${e.medidas.length < 8 ? `<p><b>Add another measure</b></p><div class="chips">${SUGERIDAS.map((s, i) => (e.medidas.some((m) => m.nombre === s[0]) ? "" : `<button type="button" data-h="medida" data-n="${i}">${s[0]}</button>`)).join("")}<button type="button" data-h="medida" data-n="-1">Something else</button></div>` : ""}`,
    () => `<div class="sub"><h3>To be able to take part</h3><p>Yes or no questions. Anyone who does not give the answer you mark will not get in.</p><div class="fila">${inp("edadMin", "Minimum age", { num: [18, 99] })}${inp("edadMax", "Maximum age", { num: [18, 99] })}</div>${e.antes.map((r, i) => `<div class="cond">${inp(`antes.${i}.pregunta`, "Question", { max: 200, ej: "Do you usually eat dinner after 8 pm?" })}${inp(`antes.${i}.debe`, "Must answer", { op: [[true, "Yes"], [false, "No"]] })}${quitar("antes", i, r.pregunta)}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="antes">Add question</button></div>
<div class="sub"><h3>While they take part</h3><p>Each day they will tick whether they did it. Write it in the first person.</p>${e.durante.map((_, i) => `<div class="cond">${inp(`durante.${i}`, "Condition", { max: 200, ej: "I ate nothing after dinner" })}${quitar("durante", i, "condition")}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="durante">Add condition</button></div>
<div class="sub"><h3>At the end</h3><p>What you ask for on the last day, besides the final measures.</p>${e.alFinal.map((_, i) => `<div class="cond">${inp(`alFinal.${i}`, "Task", { max: 200, ej: "Tell us if you will keep doing it" })}${quitar("alFinal", i, "task")}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="alFinal">Add task</button></div>
${inp("parar", "When should they stop?", { largo: 1, max: 400, ayuda: "Symptoms or situations in which they must quit.", ej: "Leave the study if you feel dizzy or sleep worse several nights in a row." })}${inp("limites", "What will the result not be able to say? (optional)", { largo: 1, max: 400 })}`,
    () => { const l = limpiar(e), f = faltas(l), a = avisos(l); return `${ed.nota ? `<div class="ojo"><b>What the reviewer asked you to change</b><p>${h(ed.nota)}</p></div>` : ""}${f.length ? `<div class="ojo"><b>Still needed before you submit</b><ul>${f.map(([p, m]) => `<li><button type="button" class="enlace" data-h="paso" data-n="${p}">${m}</button></li>`).join("")}</ul></div>` : "<p>It is complete. Check the preview before you submit it.</p>"}${a.length ? `<div class="ojo"><b>We will look closely at this</b>${li(a)}</div>` : ""}${f.length ? "" : `<label class="si"><input type="checkbox" id="d1" required><span>I am not asking anyone to take, stop or change medication, or to do anything dangerous.</span></label><label class="si"><input type="checkbox" id="d2" required><span>I will publish the result whatever it says. I will not try to find out who takes part or share anyone’s individual data.</span></label>`}<p class="mini">${necesitaMedico(l) ? "Because it involves health, a doctor will have to approve it." : "Our team will review it before it opens."} Once open, it cannot be changed, so nobody can adjust the rules halfway.</p>`; },
  ][ed.paso]();
}
const previa = () => { const e = limpiar(ed.e); return `${dibujo(e)}<div><p class="dato">${CATEGORIAS[e.categoria]} · ${dias(totalDias(e))} · ${e.minutos} min a day</p><h3>${h(e.titulo) || "Your question will appear here"}</h3><p>${h(e.gancho)}</p>${e.grupos.some((g) => g.nombre) ? grupos(e) : ""}<p><b>Measures:</b> ${e.medidas.map((m) => h(m.nombre)).filter(Boolean).join(", ") || "nothing yet"}</p><p><b>Looking for:</b> ${nf(e.plazas)} people aged ${e.edadMin} to ${e.edadMax}</p></div>`; };
const editor = () => banda("", `<h1>${ed.id ? "Edit study" : "Create your study"}</h1><nav class="pasos" aria-label="Steps">${PASOS.map((p, i) => `<button data-h="paso" data-n="${i}"${i === ed.paso ? ' aria-current="step"' : ""}>${p}</button>`).join("")}</nav><div class="taller"><form data-f="crear"><h2>${PASOS[ed.paso]}</h2>${pasoHtml()}<div class="error" role="alert"></div><p class="botones">${ed.paso ? '<button type="button" class="btn hueco" data-h="paso" data-n="' + (ed.paso - 1) + '">Back</button>' : ""}${ed.paso < 4 ? '<button class="btn">Next</button>' : `<button class="btn"${faltas(limpiar(ed.e)).length ? " disabled" : ""}>Submit for review</button>`}<button type="button" class="btn hueco" data-h="borrador">Save draft</button></p></form><aside aria-label="Preview"><p class="dato">How it will look</p><div class="est previa">${previa()}</div></aside></div>`);
const pintaEditor = (sube) => { guardaBorrador(); main.innerHTML = enlaza(editor()); calculaTam(); if (sube) { scrollTo(0, 0); main.querySelector("h2")?.focus?.(); } };
const calculaTam = () => { const t = document.getElementById("tam"); if (!t) return; const d = +ed.e.minima, s = +ed.e.desviacion, ok = d > 0 && s > 0, x = { minima: d, desviacion: s, cruzado: ed.e.cruzado, grupos: ed.e.grupos }, n = ok ? Math.min(5000, Math.max(10, plazasPara(x))) : 0; t.dataset.n = n; t.innerHTML = n ? `About ${nf(terminan(x))} people have to finish. Allowing for dropouts, look for <b>${nf(n)}</b>.` : "Enter two numbers greater than zero."; };

// ---------- Botones y formularios ----------
/** Una ronda de la prueba de reflejos: milisegundos, o null si se adelanta. */
const ronda = (b, pon) => new Promise((ok) => {
  let desde = 0, corte;
  const fin = (v) => { clearTimeout(luz); clearTimeout(corte); b.removeEventListener("pointerdown", toca); b.removeEventListener("keydown", tecla); ok(v); };
  const toca = (ev) => { const ms = desde ? ev.timeStamp - desde : 0; fin(ms < 100 ? null : ms); }, tecla = (ev) => { if (!ev.repeat && (ev.key === " " || ev.key === "Enter")) toca(ev); };
  pon("espera", "Wait…");
  const luz = setTimeout(() => { pon("ya", "Tap!"); requestAnimationFrame((x) => (desde = x)); corte = setTimeout(() => fin(9999), 2500); }, 1500 + Math.random() * 2500);
  b.addEventListener("pointerdown", toca); b.addEventListener("keydown", tecla);
});
const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); decir(ok); } catch { decir("Your browser blocked copying. Try from another window."); } };
// Con hipótesis se vota quién gana: «más» sería lo peor cuando la medida es dolor o tiempo de reacción.
const pronosticos = (e) => [...e.grupos.slice(0, 2).map((g) => (riguroso(e) ? `“${g.nombre}” wins` : `Higher with “${g.nombre}”`)), "There will be no difference"];
const enlace = (e) => location.href.split("#")[0] + "#" + aRuta("estudio-" + e.id);
const reto = (e) => `${e.titulo} I say: ${pronosticos(e)[e.voto].toLowerCase()}. What about you?`;
/** Imagen vertical con el voto, para historias y grupos. */
async function imagenVoto(e) {
  await document.fonts.ready;
  const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1350 }), g = c.getContext("2d"), fam = getComputedStyle(document.querySelector("h1")).fontFamily;
  const parrafo = (t, y, px, ancho) => { g.font = `800 ${px}px ${fam}`; let l = ""; for (const w of t.split(" ")) { if (l && g.measureText(l + " " + w).width > ancho) { g.fillText(l, 90, y); y += px * 1.12; l = w; } else l = l ? l + " " + w : w; } g.fillText(l, 90, y); return y + px * 1.12; };
  g.fillStyle = "#ffd24d"; g.fillRect(0, 0, 1080, 1350); g.fillStyle = "#191b22"; g.textBaseline = "top";
  let y = parrafo(e.titulo, 110, 84, 900) + 50;
  g.font = `600 44px ${fam}`; g.fillText("I say:", 90, y);
  g.fillStyle = "#2f7fc1"; const alto = 330, y2 = y + 80; g.beginPath(); g.roundRect(60, y2, 960, alto, 36); g.fill();
  g.fillStyle = "#fff"; parrafo(pronosticos(e)[e.voto], y2 + 50, 72, 860);
  g.fillStyle = "#191b22"; g.font = `800 60px ${fam}`; g.fillText("What about you?", 90, y2 + alto + 50);
  g.font = `600 38px ${fam}`; g.textAlign = "right"; g.fillText(NOMBRE, 990, y2 + alto + 66);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
const botones = {
  categoria: async (b) => { filtro.cat = b.dataset.cat; for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b); repinta(); },
  votar: async (b) => { if (!quien) return ir("entrar"); await llamar("votar", { id: b.dataset.id }); await pintar(true); },
  predecir: async (b) => { if (!quien) { pendiente = { id: b.dataset.id, opcion: +b.dataset.op }; return ir("entrar"); } await llamar("predecir", { id: b.dataset.id, opcion: +b.dataset.op }); await pintar(true); },
  imagen: async (b) => {
    const e = await llamar("estudio", { id: b.dataset.id }), f = new File([await imagenVoto(e)], "my-vote.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${reto(e)} ${enlace(e)}` }); } catch (x) { if (x.name !== "AbortError") throw x; } return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); decir("Image downloaded.");
  },
  compartir: (b) => copiar(enlace(b.dataset), "Link copied. Send it to anyone you like."),
  reflejos: async (b) => {
    if (b.dataset.on) return;
    b.dataset.on = 1;
    const t = [], pausa = (ms) => new Promise((r) => setTimeout(r, ms)), pon = (c, x) => { b.dataset.luz = c; b.textContent = x; };
    pon("", "Tap as soon as it turns red. Six times in all"); await pausa(1800);
    while (t.length < 6 && b.isConnected) {
      const ms = await ronda(b, pon);
      if (ms === null) pon("", "Too soon. That one does not count"); else if (ms > 2000) pon("", "You did not tap. Try again"); else { t.push(ms); pon("", `${Math.round(ms)} ms · ${t.length} of 6`); }
      await pausa(900);
    }
    t.sort((x, y) => x - y);
    const media = Math.round((t[2] + t[3]) / 2); // mediana: un despiste suelto no la cambia
    b.previousElementSibling.value = media; pon("", `${media} ms. Tap to repeat`); delete b.dataset.on;
  },
  memoria: async (b) => {
    const caja = b.parentElement, t = caja.querySelector("p"), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
    let largo = 3, fallos = 0, mejor = 0;
    b.hidden = true;
    while (fallos < 2 && largo <= 9 && caja.isConnected) { // Sube una cifra con cada acierto y acaba al segundo fallo del mismo largo.
      const c = []; while (c.length < largo) { const x = Math.floor(Math.random() * 10); if (x !== c.at(-1)) c.push(x); }
      t.textContent = `${largo} digits. Get ready…`; await pausa(1200);
      for (const x of c) { t.innerHTML = `<b>${x}</b>`; await pausa(800); t.textContent = " "; await pausa(200); }
      t.innerHTML = `<label>Type them backward<input class="corto" inputmode="numeric" autocomplete="off" maxlength="9"></label><button type="button" class="btn">Done</button>`;
      const i = t.querySelector("input"); i.focus();
      const dicho = await new Promise((r) => { t.querySelector("button").onclick = () => r(i.value); i.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); r(i.value); } }; });
      const bien = dicho.replace(/\D/g, "") === c.reverse().join("");
      t.textContent = bien ? "Correct" : "Not quite"; await pausa(700);
      if (bien) { mejor = largo++; fallos = 0; } else fallos++;
    }
    caja.previousElementSibling.value = mejor; t.textContent = `Result: ${mejor} digits backward`; b.textContent = "Repeat"; b.hidden = false;
  },
  mas: async () => { filtro.n += 12; await repinta(); },
  verNivel: (b) => { filtro = { cat: "", nivel: b.dataset.nivel, equipo: "", n: 12, orden: "faltan", q: "" }; ir("estudios"); },
  interesa: async (b) => { if (!quien) return ir("entrar"); await llamar("interesa", { id: b.dataset.id }); await pintar(true); },
  preparado: async (b) => { await llamar("preparado", { id: b.dataset.id }); decir("It is now in the review queue."); await pintar(true); },
  otroGrupo: () => { ed.e.grupos.push({ nombre: "", pauta: "" }); pintaEditor(); document.getElementById(`e-grupos-${ed.e.grupos.length - 1}-nombre`)?.focus(); },
  salir: async (b) => { await llamar("salir", { id: b.dataset.id }); decir("You have left the study and we have deleted your entries."); await pintar(true); },
  cerrar: async (b) => { await llamar("cerrar", { id: b.dataset.id }); decir("Study closed. The result is now public."); await pintar(); },
  borrarEstudio: async (b) => { await llamar("borrarEstudio", { id: b.dataset.id }); await pintar(true); },
  borrarCuenta: async () => { await llamar("borrarCuenta"); quien = null; decir("We have deleted your account and your data."); ir("inicio"); },
  misDatos: async () => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify(await llamar("misDatos"), null, 2)], { type: "application/json" })), download: "my-data.json" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); decir("Downloaded.");
  },
  pedirMedico: async (b) => { await llamar("pedirMedico", { id: b.dataset.id }); decir("Now only a doctor can open it."); await pintar(true); },
  pausar: async (b) => { await llamar("pausar", { id: b.dataset.id }); await pintar(true); },
  atender: async (b) => { await llamar("atender", { id: b.dataset.id }); await pintar(true); },
  fuera: async () => { await llamar("fuera"); quien = null; ir("inicio"); },
  semilla: async () => { decir(`Studies loaded: ${await llamar("semilla")}.`); await pintar(true); },
  avanzar: async (b) => { adelanto += +b.dataset.n; recuerda.set("lp-adelanto", adelanto); await pintar(true); },
  reiniciar: async () => { db.reiniciar(); adelanto = 0; recuerda.set("lp-adelanto", null); recuerda.set("lp-borrador", null); ed = nuevo(); await sembrarDemo(db, "tu", Date.now()); decir("Demo restarted."); await pintar(); },
  otroCorreo: async () => { correoPedido = ""; await pintar(); },
  csv: async (b) => {
    const { estudio: e, personas: ps } = await llamar("datosEstudio", { id: b.dataset.id });
    // Un texto que empieza por = + - @ se ejecutaría como fórmula en una hoja de cálculo.
    const c = (v) => { const s = typeof v === "string" && /^[=+\-@\t]/.test(v) ? "'" + v : String(v ?? ""); return `"${s.replaceAll('"', '""')}"`; };
    const ms = e.medidas.filter((m) => m.tipo !== "texto"), filas = [["person", e.cruzado ? "option" : "group", "moment", ...ms.map((m) => m.nombre), ...e.durante, "logged the next day", "times corrected"], ...ps.flatMap((p) => p.registros.map((r) => [p.codigo, e.grupos[r.opcion]?.nombre ?? "", typeof r.dia === "number" ? r.dia + 1 : { inicio: "start", final: "end" }[r.dia], ...ms.map((m) => r.valores[m.id]), ...e.durante.map((_, i) => (r.dia === "final" || r.cumple[i] === undefined ? "" : r.cumple[i] ? 1 : 0)), r.tarde ? 1 : 0, r.cambios]))];
    await copiar(filas.map((f) => f.map(c).join(",")).join("\n"), `Copied ${filas.length - 1} rows. Paste them into a spreadsheet.`);
  },
  paso: (b) => { ed.paso = +b.dataset.n; pintaEditor(true); },
  anadir: (b) => { const l = b.dataset.l; if (ed.e[l].length < (l === "antes" ? 15 : 10)) ed.e[l].push(l === "antes" ? { pregunta: "", debe: true } : ""); pintaEditor(); document.getElementById(`e-${l}-${ed.e[l].length - 1}${l === "antes" ? "-pregunta" : ""}`)?.focus(); },
  quitar: (b) => { const l = ed.e[b.dataset.l], [x] = l.splice(+b.dataset.n, 1); if (x.principal) (l.find((m) => m.tipo !== "texto") ?? {}).principal = true; pintaEditor(); },
  medida: (b) => { const [nombre, tipo, min, max, unidad] = SUGERIDAS[+b.dataset.n] ?? ["", "escala", 1, 10, ""]; ed.e.medidas.push({ nombre, tipo, min, max, unidad, cuando: "diario", principal: false }); pintaEditor(); document.getElementById(`e-medidas-${ed.e.medidas.length - 1}-nombre`)?.focus(); },
  usarTam: () => { const n = +document.getElementById("tam").dataset.n; if (n) { ed.e.plazas = Math.max(10, n); pintaEditor(); } },
  borrador: async () => { await llamar("guardarEstudio", { id: ed.id, estudio: ed.e }); recuerda.set("lp-borrador", null); ed = nuevo(); decir("Draft saved under My studies."); ir("mi-panel"); },
};
const cambios = {
  unidad: (x) => { const i = x.previousElementSibling, b = x.dataset.base; i.value = aElegida(aBase(i.value, b, x.dataset.antes), b, x.value) ?? ""; x.dataset.antes = x.value; recuerda.set("lp-u-" + b, x.value); },
  nivel: (x) => { filtro.nivel = x.value; filtro.n = 12; repinta(); },
  equipo: (x) => { filtro.equipo = x.value; filtro.n = 12; repinta(); },
  ordenar: (x) => { filtro.orden = x.value; repinta(); },
  plantilla: (x) => { const p = estudiosBase().map(traduce).find((e) => e.id === x.value); ed.e = p ? { ...vacio(), ...p, fuentes: p.fuentes.length ? p.fuentes : vacio().fuentes } : vacio(); for (const k of ["id", "dibujo", "estado", "necesita"]) delete ed.e[k]; pintaEditor(); },
  tipo: (x) => { const c = x.value === "cruzado"; ed.e.cruzado = c; ed.e.tipo = c ? "azar" : x.value; if (!c) for (const m of ed.e.medidas) if (m.cuando === "etapa") m.cuando = "diario"; if (ed.e.tipo === "azar" && ed.e.grupos.length < 2) ed.e.grupos.push(vacio().grupos[1]); if (ed.e.tipo !== "azar") ed.e.grupos.length = 1; pintaEditor(); },
  principal: (x) => { ed.e.medidas.forEach((m, i) => (m.principal = i === +x.dataset.n)); pintaEditor(); document.getElementById(x.id)?.focus(); },
};
const envios = {
  incidencia: async (f, d) => { await llamar("incidencia", { id: f.dataset.id, texto: d.get("texto"), grave: d.get("grave") === "on" }); decir("Thank you. We will read it as soon as we can."); await pintar(true); },
  opinar: async (f, d) => { await llamar("opinar", { texto: d.get("texto"), idioma: IDIOMA }); f.reset(); decir("Thank you for your feedback."); },
  proponer: async (f, d) => { if (!quien) return ir("entrar"); await llamar("proponer", { texto: d.get("texto"), idioma: IDIOMA }); decir("Suggestion added, with your vote."); await pintar(true); },
  apuntarse: async (f, d) => {
    const e = await llamar("estudio", { id: f.dataset.id }), respuestas = e.antes.map((_, i) => d.get("r" + i) === "si"), no = motivos(e, d.get("edad"), respuestas);
    if (no.length) { f.querySelector(".error").innerHTML = `<p><b>This study is not right for you at the moment.</b> You do not meet this:</p>${li(no)}<p>It is for your safety, or so the data can be compared. <a href="#estudios">See other studies</a>.</p>`; return; }
    await llamar("apuntarse", { id: e.id, edad: +d.get("edad"), respuestas, consiento: d.get("consiento") === "on", idioma: IDIOMA, zona: Intl.DateTimeFormat().resolvedOptions().timeZone });
    decir("You are in. Log your first day."); ir("mi-panel");
  },
  registrar: async (f, d) => {
    const dia = isNaN(f.dataset.dia) ? f.dataset.dia : +f.dataset.dia, valores = {}, cumple = [...f.querySelectorAll("input[type=checkbox]")].map((c) => c.checked);
    for (const [k, v] of d) if (/^m\d+$/.test(k)) { const b = f.querySelector(`[name="${k}"]`).dataset.base; valores[k] = b ? aBase(v, b, d.get("u-" + k)) : v; }
    try { await llamar("registrar", { id: f.dataset.id, dia, valores, cumple }); }
    catch (e) { if (e.codigo === "valor") e.detalle = (await llamar("estudio", { id: f.dataset.id })).medidas.find((m) => m.id === e.detalle)?.nombre; throw e; }
    decir("Saved. Thank you."); await pintar(true);
  },
  codigo: async (f, d) => { await llamar("codigo", { email: d.get("email"), idioma: IDIOMA }); correoPedido = d.get("email"); await pintar(); document.getElementById("codigo")?.focus(); },
  entrar: async (f, d) => { await llamar("entrar", { email: correoPedido, codigo: d.get("codigo"), mayor: d.get("mayor") === "on" }); correoPedido = ""; quien = await llamar("yo"); if (pendiente) { const v = pendiente; pendiente = null; await llamar("predecir", v); decir("Vote saved."); return ir("estudio-" + v.id); } deRuta(location.hash.slice(1)) === "entrar" ? ir("mi-panel") : await pintar(); },
  revisar: async (f, d, b) => { await llamar("revisar", { id: f.dataset.id, aprobar: b.value === "si", nota: d.get("nota") }); decir(b.value === "si" ? "Approved. It is now looking for participants." : "Sent back with your note."); await pintar(true); },
  crear: async () => {
    if (ed.paso < 4) { ed.paso++; return pintaEditor(true); }
    await llamar("guardarEstudio", { id: ed.id, estudio: ed.e, enviar: true, declaro: true });
    recuerda.set("lp-borrador", null); ed = nuevo(); decir("Submitted. We will review it before it opens."); ir("mi-panel");
  },
};
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-h]");
  if (!b) return;
  if (b.dataset.seguro && !b.dataset.listo) { b.dataset.listo = 1; const t = b.textContent; b.textContent = b.dataset.seguro; setTimeout(() => { delete b.dataset.listo; b.textContent = t; }, 4000); return; }
  try { await botones[b.dataset.h](b); } catch (e) { decir(mensaje(e)); }
});
document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("[data-f]");
  if (!f) return;
  ev.preventDefault();
  const b = ev.submitter ?? f.querySelector(".btn"), er = f.querySelector(".error"), bs = [...f.querySelectorAll("button")].filter((x) => !x.disabled), d = new FormData(f);
  if (er) er.textContent = "";
  for (const x of bs) x.disabled = true;
  try { await envios[f.dataset.f](f, d, b); } catch (e) { er ? (er.textContent = mensaje(e)) : decir(mensaje(e)); }
  for (const x of bs) x.disabled = false;
});
document.addEventListener("input", (ev) => {
  const x = ev.target;
  if (x.dataset.i === "buscar") { filtro.q = x.value; repinta(); }
  if (!x.dataset.k) return;
  pon(x.dataset.k, x.dataset.k.endsWith(".debe") ? x.value === "true" : x.value);
  guardaBorrador();
  calculaTam();
  const p = main.querySelector(".previa"); if (p) p.innerHTML = previa();
});
document.addEventListener("change", (ev) => {
  const x = ev.target;
  if (x.dataset.c) cambios[x.dataset.c](x);
  if (/^medidas\.\d+\.tipo$/.test(x.dataset.k ?? "")) { const m = ed.e.medidas[+x.dataset.k.split(".")[1]]; if (m.tipo === "escala") Object.assign(m, { min: 1, max: 10 }); if (m.tipo === "numero") Object.assign(m, { min: 0, max: 1000 }); pintaEditor(); }
});
async function repinta() { const es = (await llamar("estudios")).filter((e) => ["abierto", "preparacion"].includes(e.estado)), l = document.getElementById("lista"); if (l) l.innerHTML = enlaza(listado(es)); }

// ---------- Rutas ----------
const TITULOS = { inicio: "", estudios: "Studies", resultados: "Results", crear: "Create a study", "mi-panel": "My studies", seguridad: "Safety", privacidad: "Your data", entrar: "Sign in", revision: "Review", opina: "Give feedback" };
const NOMBRE = document.querySelector(".top b").textContent;
const ir = (r) => { if (location.hash === "#" + aRuta(r)) return pintar(); location.hash = aRuta(r); };
let turno = 0;
async function pintar(quieto) {
  const mio = ++turno, r = deRuta(decodeURIComponent(location.hash.slice(1))) || "inicio";
  const [, base, id] = /^(estudio|participar|gestion|crear)-(.+)$/.exec(r) ?? [, r === "ideas" ? "inicio" : r];
  let x;
  try { x = base === "entrar" ? (quien ? (ir("mi-panel"), "") : entrada()) : Object.hasOwn(vistas, base) ? await vistas[base](id) : null; if (x === null) throw new Fallo("no-existe"); }
  catch (e) { x = banda("", `<h1>We cannot show this</h1><p>${h(mensaje(e))}</p><p><a class="btn" href="#estudios">See the studies</a></p>`); }
  if (mio !== turno) return;
  main.innerHTML = enlaza(x);
  if (location.hash && location.hash !== "#" + aRuta(r)) history.replaceState(null, "", "#" + aRuta(r)); // Un enlace del otro idioma se queda con la dirección de este.
  if (base === "crear") calculaTam();
  document.title = TITULOS[base] ? `${TITULOS[base]} · ${NOMBRE}` : NOMBRE;
  for (const a of document.querySelectorAll(".top nav a")) a.toggleAttribute("aria-current", deRuta(a.hash.slice(1)) === r);
  for (const a of document.querySelectorAll("a[data-otro]")) a.href = a.dataset.otro + (location.hash && "#" + r); // El otro idioma se abre en la misma pantalla.
  if (!quieto) { r === "ideas" ? document.getElementById("ideas")?.scrollIntoView() : scrollTo(0, 0); }
}
addEventListener("hashchange", () => pintar());
(async () => {
  if (DEMO) await sembrarDemo(db, "tu", Date.now());
  else quien = await llamar("yo").catch(() => null);
  await pintar();
})();
