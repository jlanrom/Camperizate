import { acciones, necesitaMedico, limpiar, faltas, avisos, motivos, terminan, plazasPara, riguroso, conclusion, totalDias, tocaEn, etapaDe, ordenes, CATEGORIAS, EQUIPOS, MIN_GRUPO, Fallo } from "./servicio.js";
import { sembrarDemo, estudiosBase } from "./semilla.js";
import { almacenLocal } from "./almacen.js";
import { dibujo } from "./dibujos.js";
import { IDIOMA, LOCALE, AYUDA, COMPARTIR, traduce, aRuta, deRuta } from "./idioma.js";
import { opciones, aElegida, aBase } from "./unidades.js";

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
  corto: "Escribe un poco más.", "falta-medico": "Este estudio toca la salud: lo tiene que aprobar un médico.",
  conexion: "No hay conexión con el servidor. Revisa tu internet y vuelve a intentarlo.", servidor: "Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos minutos.",
  completo: "Este estudio acaba de llenarse. Hay otros que buscan gente.", "ya-dentro": "Ya participas en este estudio. Lo tienes en tu panel.", cerrado: "Este estudio ya no admite cambios.",
  "es-tuyo": "No puedes participar en un estudio que has creado tú.", "fuera-de-plazo": "Ese día ya no se puede anotar. Solo valen hoy y ayer.", consentimiento: "Marca la casilla de consentimiento para seguir.", descanso: "Ese día es de descanso: no hay nada que anotar.",
  corta: "Escribe la pregunta con al menos 10 letras.", demasiadas: "Ya has propuesto 20 preguntas. Gracias, con esas tenemos para un rato.", codigo: "El código no es correcto o ha caducado. Pide otro si hace falta.", espera: "Acabamos de enviarte un código. Espera un minuto para pedir otro.",
  muchos: "Demasiados intentos seguidos. Prueba dentro de una hora.", email: "Revisa el correo: parece que falta algo.", correo: "No hemos podido enviar el correo. Inténtalo más tarde.", nota: "Explica el motivo en al menos 10 letras.", declaracion: "Marca las dos casillas para enviarlo.",
  "no-existe": "No encontramos lo que buscas. Puede que se haya retirado.", "no-editable": "Este estudio ya no se puede cambiar.",
};
const mensaje = (e) => (e instanceof Fallo ? (e.codigo === "valor" ? `Revisa este dato: ${e.detalle}.` : FALLOS[e.codigo]) : null) ?? (console.error(e), FALLOS.servidor);
let reloj;
const decir = (t) => { aviso.textContent = t; aviso.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => (aviso.hidden = true), 6000); };

// ---------- Piezas ----------
const falta = (e) => Math.max(0, e.plazas - e.inscritos);
const plazas = (e) => e.pausado ? '<p class="plazas">En pausa mientras lo revisamos</p>' : `<div class="plazas"><div class="barra"><i style="width:${Math.min(100, (100 * e.inscritos) / e.plazas)}%"></i></div><p><b>${falta(e) ? `Faltan ${nf(falta(e))}` : "Completo"}</b> · ${nf(e.inscritos)} de ${nf(e.plazas)} personas${DEMO && e.inscritos ? " (ejemplo)" : ""}</p></div>`;
const espera = (e) => `<b>${nf(e.interesados)}</b> ${e.interesados === 1 ? "persona lo espera" : "personas lo esperan"}${DEMO && e.interesados ? " (ejemplo)" : ""}`;
const tarjeta = (e) => `<article class="est"><a href="#estudio-${h(e.id)}" tabindex="-1" aria-hidden="true">${dibujo(e)}</a><div><p class="dato">${CATEGORIAS[e.categoria]} · ${dias(totalDias(e))} · ${e.minutos} min al día${riguroso(e) ? "<br><b>Con hipótesis científica</b>" : ""}${EQUIPOS[e.equipo] ? `<br>${EQUIPOS[e.equipo]}` : ""}${(e.idioma ?? "es") !== IDIOMA ? "<br>En inglés" : ""}</p><h3><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></h3>${e.estado === "preparacion" ? `<p class="plazas">${e.interesados ? espera(e) : "Vota qué crees que saldrá"}</p>` : plazas(e)}${e.dentro ? '<p class="dentro">Ya participas</p>' : ""}</div></article>`;
const grupos = (e) => `<div class="ab n${e.grupos.length}">${e.grupos.map((g, i) => `<div><b>${e.grupos.length > 1 ? `${e.cruzado ? "Opción" : "Grupo"} ${"ABCD"[i]}: ` : ""}${h(g.nombre)}</b><p>${h(g.pauta)}</p></div>`).join("")}</div>`;
const fuentes = (e) => (e.fuentes.length ? `<p>Fuentes: ${e.fuentes.map((f) => `<a href="${h(f.url)}">${h(f.nombre || f.url)}</a>`).join(", ")}</p>` : "");
const ESTADOS = { borrador: "Borrador", revision: "En revisión", abierto: "Abierto, busca gente", cerrado: "Terminado", rechazado: "Devuelto con cambios", preparacion: "En preparación", descartado: "No lo vamos a probar" };
const dias = (k) => `${k} ${k === 1 ? "día" : "días"}`;
const banda = (c, x, id = "") => `<section class="band ${c}"${id && ` id="${id}"`}>${x}</section>`;
const enlaza = (x) => x.replace(/href="#([^"]+)"/g, (_, r) => `href="#${aRuta(r)}"`);
const li = (l) => `<ul>${l.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`;
const cuando = (m) => ({ diario: "cada día", etapa: "al acabar cada etapa", extremos: "al empezar y al terminar", final: "al terminar" })[m.cuando];
const medidas = (e) => `<ul>${e.medidas.map((m) => `<li>${h(m.nombre)}, ${cuando(m)}${m.principal ? " <b>(medida principal)</b>" : ""}${m.ayuda ? `<br><small>${h(m.ayuda)}</small>` : ""}</li>`).join("")}</ul>`;

/** Barra de días. El color de cada etapa es solo un ejemplo de orden: el real sale del sorteo. */
function calendario(e) {
  const t = totalDias(e);
  if (t < 2) return "";
  return `<div class="days${t > 45 ? " muy" : ""}" aria-hidden="true">${Array.from({ length: t }, (_, d) => { const { opcion } = etapaDe(e, 0, d); return `<i class="${d < e.basal ? "pre" : opcion === null ? "libre" : e.cruzado ? "o" + opcion : ""}"></i>`; }).join("")}</div>${e.cruzado ? `<p class="mini">Un orden de ejemplo. El tuyo sale del sorteo.</p>` : ""}`;
}

function hipotesis(e) {
  const p = e.medidas.find((m) => m.principal); let min = `${nf(e.minima, 2)}${p.unidad ? " " + p.unidad : p.tipo === "escala" ? (e.minima === 1 ? " punto" : " puntos") : ""}`, n = terminan(e);
  if (p.tipo === "sino") min = `${nf(e.minima * 100, 0)} puntos porcentuales`;
  return `<h2>La hipótesis</h2><p class="lema">${h(e.hipotesis)}</p><div class="two"><div><h3>Para qué servirá</h3><p>${h(e.utilidad)}</p><h3>Cuánta gente hace falta</h3><p>Tienen que terminar unas ${nf(n)} personas. Buscamos ${nf(e.plazas)} porque siempre hay quien lo deja. ${e.cruzado ? "Bastan menos personas porque cada una se compara consigo misma. " : ""}${p.tipo === "sino" ? "" : `El cálculo supone que ${e.cruzado ? "la diferencia entre opciones" : "el resultado"} varía ${nf(e.desviacion, 2)} de una persona a otra (desviación típica).`}</p>${e.grupos.length > 2 ? `<h3>Qué se compara</h3><p>La conclusión sale de «${h(e.grupos[0].nombre)}» frente a «${h(e.grupos[1].nombre)}». Lo demás se publica como información añadida.</p>` : ""}</div><div><h3>Qué concluiremos</h3><dl class="regla"><div><dt>Funciona</dt><dd>Si la mejora media es de ${h(min)} o más y el margen de error descarta que sea cero.</dd></div><div><dt>No merece la pena</dt><dd>Si el margen de error descarta una mejora de ${h(min)}.</dd></div><div><dt>No está claro</dt><dd>En los demás casos: puede ayudar menos de lo útil o hacer falta más gente.</dd></div></dl></div></div>`;
}

function resultado(e) {
  const r = e.resultado, sim = DEMO || r.simulado ? '<p class="sim">Datos simulados: este resultado es inventado para enseñar cómo será la ficha.</p>' : "";
  if (!r.suficiente) return `<div class="res">${sim}<h3>${h(e.titulo)}</h3><p class="grande">No hay datos suficientes</p><p>Empezaron ${r.empezaron} personas y pudimos analizar ${r.validos.join(", ")}. Hacen falta al menos ${MIN_GRUPO}${r.cruzado ? "" : " por grupo"} para publicar una media.</p></div>`;
  const dos = r.medias.length > 1, u = r.unidad ? " " + r.unidad : "", lim = Math.max(Math.abs(r.bajo), Math.abs(r.alto), 0.1) * 1.25, x = (v) => 50 + (50 * v) / lim;
  const [a, b] = e.grupos.map((g) => g.nombre), med = r.medida.toLowerCase();
  const v = conclusion(e, r), minimo = `${nf(e.minima, 2)}${u}`;
  const titular = v ? { ayuda: `Funciona: «${a}» va mejor`, "ayuda-poco": "Ayuda, pero quizá menos de lo útil", poco: "No merece la pena", peor: `«${b}» va mejor`, duda: "Todavía no está claro" }[v] : !r.claro ? (dos ? "No vemos una diferencia clara" : "No vemos un cambio claro") : dos ? `${r.dif > 0 ? "Más" : "Menos"} ${med} en «${a}»` : r.cambio ? `${r.dif > 0 ? "Sube" : "Baja"}: ${med}` : `Media: ${nf(r.dif)}${u}`;
  const eje = dos || r.cambio ? `<div class="eje" role="img" aria-label="Diferencia de ${nf(r.dif)}${u}, con un margen de ${nf(r.bajo)} a ${nf(r.alto)}"><i class="cero"></i><i class="margen" style="left:${x(r.bajo)}%;width:${x(r.alto) - x(r.bajo)}%"></i><i class="punto" style="left:${x(r.dif)}%"></i></div><div class="lados"><span>${dos ? `Más en «${h(b)}»` : "Baja"}</span><span>Sin diferencia</span><span>${dos ? `Más en «${h(a)}»` : "Sube"}</span></div>` : "";
  return `<div class="res">${sim}<h3>${h(e.titulo)}</h3><p class="grande">${h(titular)}</p>${v ? `<p>${h({ ayuda: `La mejora media llega a ${minimo}, lo mínimo que fijamos como útil antes de empezar.`, "ayuda-poco": `Hay mejora, pero la media no llega a ${minimo}, lo mínimo que fijamos como útil.`, poco: `Si hay alguna mejora, es menor de ${minimo}, lo mínimo que fijamos como útil.`, peor: "La hipótesis no se cumple: el resultado va en sentido contrario.", duda: `Puede que haya una mejora útil, de ${minimo} o más, o que no haya ninguna. Hace falta más gente.` }[v])}</p>` : ""}${eje}<p>${dos ? (r.cruzado ? "Diferencia media en cada persona" : "Diferencia entre grupos") : r.cambio ? "Cambio medio" : "Media"} en «${h(r.medida)}»: <b>${nf(r.dif, 2)}${h(u)}</b>. El valor real estaría, con un 95 % de confianza, entre ${nf(r.bajo, 2)} y ${nf(r.alto, 2)}.</p><p>Empezaron ${r.empezaron} personas. Analizamos ${r.validos.join(r.validos.length > 2 ? ", " : " y ")}, las que anotaron al menos la mitad de los días.</p>${r.medias.length > 2 ? `<p>Medias: ${e.grupos.map((x, i) => (r.medias[i] === null ? "" : `«${h(x.nombre)}», ${nf(r.medias[i], 2)}${h(u)}`)).filter(Boolean).join("; ")}.</p>` : ""}${e.limites ? `<p><b>Qué no dice:</b> ${h(e.limites)}</p>` : ""}${v && e.utilidad ? `<p><b>Para qué sirve:</b> ${h(e.utilidad)}</p>` : ""}<p>No equivale a un ensayo clínico.</p></div>`;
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
    return `<div class="hero"><div class="band portada"><div><h1>¿La ducha fría funciona o es puro cuento? Lo probamos juntos</h1><p>Elige una duda, pruébala en casa y anota un par de datos al día. Al terminar, verás el resultado de todos.</p><p class="botones"><a class="btn" href="#estudios">Elegir un estudio</a><a class="btn hueco" href="#crear">Crear el mío</a></p></div>${n ? `<p class="cifra"><b>${nf(n)}</b> plazas libres en ${libres.length} estudios${DEMO ? " <small>Cifra de ejemplo</small>" : ""}</p>` : ""}</div>${MANOS}</div>
${banda("", `<h2>${top.length ? "Buscan gente ahora" : "Los primeros estudios están en revisión"}</h2>${top.length ? `<div class="ests">${top.map(tarjeta).join("")}</div><p><a class="btn hueco" href="#estudios">Ver los ${ab.length} estudios</a></p>` : "<p>Se abrirán en cuanto los aprobemos. Mientras tanto, vota qué quieres que probemos.</p>"}`)}
${serios.length ? banda("noche", `<h2>Respuestas que la ciencia necesita</h2><p>Estas preguntas siguen abiertas en las revisiones científicas. Antes de empezar fijamos qué se mide, cuánta gente hace falta y qué concluiremos.</p><ul class="serios">${serios.map((e) => `<li><a href="#estudio-${h(e.id)}">${dibujo(e)}<span><b>${h(e.titulo)}</b>Faltan ${nf(falta(e))} de ${nf(e.plazas)} personas${DEMO ? " (ejemplo)" : ""}</span></a></li>`).join("")}</ul>${rig.length > serios.length ? `<p><button class="btn hueco" data-h="verNivel" data-nivel="serio">Ver los ${rig.length} estudios con hipótesis</button></p>` : ""}`) : ""}
${banda("blue", `<h2>Participar es así de sencillo</h2><ol class="steps"><li><h3>Comprueba si encajas</h3><p>Unas preguntas rápidas. Si un estudio no es seguro para ti, te lo decimos.</p></li><li><h3>Un sorteo te da grupo</h3><p>Primero anotas unos días normales. Después sabes qué te toca hacer.</p></li><li><h3>Anota un par de datos al día</h3><p>Desde el móvil, en uno o dos minutos. Puedes dejarlo cuando quieras.</p></li><li><h3>Mira qué ha salido</h3><p>Publicamos todos los resultados, también cuando no hay diferencia.</p></li></ol>`)}
${prep.length ? banda("", `<h2>${ab.length ? "Vienen después" : "¿Qué crees que saldrá?"}</h2><p>${ab.length ? "A estos les falta un socio, un material o el visto bueno de un comité. Di cuáles te interesan y los moveremos antes." : "Entra en uno, vota y mira qué opina el resto."}</p><div class="ests">${prep.slice(0, ab.length ? 3 : 9).map(tarjeta).join("")}</div><p><button class="btn hueco" data-h="verNivel" data-nivel="prep">Ver los ${prep.length} en preparación</button></p>`) : ""}
${ce.length ? banda("", `<h2>Así contamos un resultado</h2>${resultado(ce[0])}<p><a href="#resultados">Ver todos los resultados</a></p>`) : ""}
${banda("yellow", `<div class="two"><div><h2>¿Qué probamos ahora?</h2><p>Vota la pregunta que te quite el sueño o propón otra. Las más votadas se convierten en estudio.${DEMO ? " Los votos iniciales son de ejemplo." : ""}</p><form data-f="proponer" class="linea"><label for="idea">Tu pregunta</label><input id="idea" name="texto" maxlength="140" required minlength="10" placeholder="¿Dormir la siesta…?"><button class="btn">Proponer</button></form></div><ul class="ideas">${ideas.slice(0, 7).map((i) => `<li><button data-h="votar" data-id="${h(i.id)}" aria-pressed="${i.votada}" aria-label="Votar: ${h(i.texto)}"><b>${nf(i.votos)}</b>${i.votada ? "votada" : "votar"}</button><span>${h(i.texto)}</span></li>`).join("")}</ul></div>`, "ideas")}
${banda("", `<div class="two"><div><h2>¿Tienes una duda que nadie ha resuelto?</h2><p>Crea tu propio estudio. Tú decides qué se compara, qué datos se recogen y quién puede participar. Nosotros te ayudamos con el tamaño, el sorteo y el análisis.</p><p><a class="btn" href="#crear">Crear un estudio</a></p></div><div><h2>Nadie participa a ciegas</h2><p>Revisamos cada estudio antes de abrirlo y, si toca la salud, lo aprueba un médico. Quien lo crea nunca ve tu nombre ni tu correo. Si te retiras, borramos lo que anotaste.</p><p><a href="#seguridad">Cómo te protegemos</a></p></div></div>`)}`;
  },

  async estudios() {
    const todos = await llamar("estudios"), es = todos.filter((e) => ["abierto", "preparacion"].includes(e.estado)), no = todos.filter((e) => e.estado === "descartado"), cats = Object.keys(CATEGORIAS).filter((c) => es.some((e) => e.categoria === c));
    return banda("", `<h1>Estudios</h1><p>Elige uno, mira si encajas y empieza hoy mismo.</p><div class="filtros"><div><label for="q">Buscar</label><input id="q" type="search" value="${h(filtro.q)}" placeholder="Ayuno, sueño, frío…" data-i="buscar"></div><div><label for="orden">Ordenar por</label><select id="orden" data-c="ordenar">${[["faltan", "A punto de completarse"], ["corto", "Más cortos primero"], ["facil", "Menos tiempo al día"]].map(([v, t]) => `<option value="${v}"${filtro.orden === v ? " selected" : ""}>${t}</option>`).join("")}</select></div><div><label for="nivel">Tipo de estudio</label><select id="nivel" data-c="nivel">${[["", "Todos"], ["serio", "Con hipótesis científica"], ["curioso", "Por curiosidad"], ["prep", "En preparación"]].map(([v, t]) => `<option value="${v}"${filtro.nivel === v ? " selected" : ""}>${t}</option>`).join("")}</select></div><div><label for="equipo">Qué aparatos tienes</label><select id="equipo" data-c="equipo">${[["", "Da igual"], ["nada", "Solo el móvil"], ["reloj", "Reloj que mide el sueño"], ["glucosa", "Sensor de glucosa"]].map(([v, t]) => `<option value="${v}"${filtro.equipo === v ? " selected" : ""}>${t}</option>`).join("")}</select></div></div><div class="chips" role="group" aria-label="Tema">${["", ...cats].map((c) => `<button data-h="categoria" data-cat="${c}" aria-pressed="${filtro.cat === c}">${CATEGORIAS[c] ?? "Todos"}</button>`).join("")}</div><div id="lista">${listado(es)}</div>`) + (no.length ? banda("yellow", `<h2>Esto no lo vamos a probar</h2>${no.map((e) => `<p class="lema"><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></p><p>${h(e.evidencia)}</p>`).join("")}`) : "");
  },

  async estudio(id) {
    const e = await llamar("estudio", { id }), p = e.parte;
    if (e.estado === "descartado") return `<div class="ficha"><div class="band"><p class="dato"><a href="#estudios">Estudios</a> · ${ESTADOS.descartado}</p><h1>${h(e.titulo)}</h1><p class="lema">${h(e.gancho)}</p></div>${dibujo(e)}</div>${banda("", `<div class="two"><div><h2>Qué se sabe</h2><p>${h(e.evidencia)}</p>${fuentes(e)}</div><div><h2>Por qué no lo probamos</h2><p>${h(e.utilidad)}</p><p><b>${h(e.parar)}</b></p></div></div>`)}`;
    const prep = e.estado === "preparacion";
    const cta = prep ? `<button class="btn" data-h="interesa" data-id="${h(e.id)}" aria-pressed="${e.apoyo}">${e.apoyo ? "Ya no me interesa" : "Quiero que se haga"}</button>` : e.estado === "cerrado" ? "" : p ? `<a class="btn" href="#mi-panel">Ir a mi panel</a>` : e.mio ? `<a class="btn" href="#gestion-${h(e.id)}">Gestionar mi estudio</a>` : e.estado !== "abierto" ? `<p class="dentro">${ESTADOS[e.estado]}</p>` : e.pausado ? '<p class="dentro">En pausa mientras lo revisamos</p>' : falta(e) ? `<a class="btn" href="#participar-${h(e.id)}">Quiero participar</a>` : `<p class="dentro">Está completo. <a href="#estudios">Mira otros estudios</a></p>`;
    const total = e.votos?.reduce((a, b) => a + b, 0), op = pronosticos(e);
    return `<div class="ficha"><div class="band"><p class="dato"><a href="#estudios">Estudios</a> · ${CATEGORIAS[e.categoria]}</p><h1>${h(e.titulo)}</h1><p class="lema">${h(e.gancho)}</p>${prep ? (e.interesados ? `<p>${espera(e)}</p>` : "") : e.estado === "cerrado" ? "" : plazas(e)}<p class="botones">${cta}<button class="btn hueco" data-h="compartir" data-id="${h(e.id)}">Copiar enlace</button></p></div>${dibujo(e)}</div>
${e.resultado ? banda("", `<h2>Resultado</h2>${resultado(e)}`) : ""}
${prep ? banda("yellow", `<h2>Todavía no puedes apuntarte</h2><p><b>Falta:</b> ${h(e.necesita)}</p><p>¿Puedes ayudar a conseguirlo? Comparte esta ficha con quien pueda hacerlo.</p>`) : ""}
${riguroso(e) ? banda("noche", hipotesis(e)) : ""}
${banda("", `<h2>${e.cruzado ? `Pruebas ${e.grupos.length === 2 ? "las dos opciones" : `las ${["tres", "cuatro"][e.grupos.length - 3]} opciones`}, en orden sorteado` : e.grupos.length > 1 ? "Un sorteo decide qué te toca" : "Qué harás"}</h2>${grupos(e)}${calendario(e)}<p><b>${totalDias(e) === 1 ? "Un solo día." : `${totalDias(e)} días en total.`}</b> ${e.basal ? `${dias(e.basal)} de punto de partida, sin cambiar nada. ` : ""}${e.cruzado ? `${dias(e.duracion)} con cada opción${e.ciclos > 1 ? `, y se repite ${e.ciclos} veces` : ""}${e.descanso ? `. Entre una y otra, ${dias(e.descanso)} de descanso` : ""}.` : totalDias(e) > 1 ? `${dias(e.duracion)} siguiendo la pauta.` : ""}${e.desde ? ` Para el resultado cuentan los días a partir del ${e.basal + e.desde + 1}.` : ""} Unos ${e.minutos} min ${totalDias(e) === 1 ? "en total" : "al día"}.</p>`)}
${e.tipo === "azar" && ["abierto", "preparacion"].includes(e.estado) ? banda("yellow", `<h2>¿Qué crees que saldrá?</h2><p>Sobre «${h(e.medidas.find((m) => m.principal)?.nombre)}». ${e.votos ? `Esto dice la gente${DEMO ? ", con votos de ejemplo" : ""}.` : "Verás lo que dicen los demás después de votar."}</p><div class="apuesta">${op.map((t, i) => `<button data-h="predecir" data-id="${h(e.id)}" data-op="${i}" aria-pressed="${e.voto === i}">${e.votos ? `<i style="width:${(100 * e.votos[i]) / total}%"></i>` : ""}<span>${h(t)}</span>${e.votos ? `<b>${Math.round((100 * e.votos[i]) / total)} %</b>` : ""}</button>`).join("")}</div>${e.votos ? `<p class="botones">${COMPARTIR.map(([n, u], i) => `<a class="btn${i ? " hueco" : ""}" target="_blank" rel="noopener" href="${h(u + encodeURIComponent(`${reto(e)} ${enlace(e)}`))}">${n}</a>`).join("")}<button class="btn hueco" data-h="imagen" data-id="${h(e.id)}">Compartir mi voto en imagen</button></p>` : ""}`) : ""}
${banda("", `<div class="two cuatro"><div><h2>Quién puede participar</h2><p>Personas de ${e.edadMin} a ${e.edadMax} años.</p><ul class="req">${e.antes.map((r) => `<li>${h(r.pregunta)} <b>${r.debe ? "Sí" : "No"}</b></li>`).join("")}</ul></div><div><h2>Qué anotarás</h2>${medidas(e)}</div><div><h2>Durante el estudio</h2>${e.durante.length ? li(e.durante) : "<p>No hay condiciones especiales.</p>"}</div><div><h2>Al terminar</h2>${e.alFinal.length ? li(e.alFinal) : "<p>Nada más. Con tu último registro has acabado.</p>"}</div></div>`)}
${banda("blue", `<div class="two"><div><h2>Qué se sabe ya</h2><p>${h(e.evidencia) || "Quien creó el estudio no ha añadido estudios previos."}</p>${fuentes(e)}</div><div><h2>Cuándo parar</h2><p>${h(e.parar)}</p>${AYUDA}${e.limites ? `<h3>Límites del resultado</h3><p>${h(e.limites)}</p>` : ""}${e.aprobado ? `<p class="mini">${e.aprobado.por === "medico" ? "Aprobado por un médico" : "Aprobado por nuestro equipo"} el ${new Date(e.aprobado.fecha).toLocaleDateString(LOCALE, { dateStyle: "long" })}. Las reglas no han cambiado desde entonces (huella ${h(e.aprobado.huella)}).</p>` : ""}</div></div>`)}`;
  },

  async participar(id) {
    const e = await llamar("estudio", { id });
    if (e.parte) { ir("mi-panel"); return ""; }
    if (!quien) return entrada();
    return banda("estrecha", `<p class="dato"><a href="#estudio-${h(e.id)}">Volver al estudio</a></p><h1>¿Encajas en este estudio?</h1><p>${h(e.titulo)}</p><p>Usamos las respuestas solo para comprobarlo. No las guardamos.</p>
<form data-f="apuntarse" data-id="${h(e.id)}"><label for="edad">Tu edad</label><input id="edad" name="edad" type="number" inputmode="numeric" min="1" max="120" required class="corto">
${e.antes.map((r, i) => `<fieldset><legend>${h(r.pregunta)}</legend><div class="sino">${[["si", "Sí"], ["no", "No"]].map(([v, t]) => `<label><input type="radio" id="r${i}${v}" name="r${i}" value="${v}" required><span>${t}</span></label>`).join("")}</div></fieldset>`).join("")}
<div class="caja"><h2>Antes de aceptar</h2>${li([`Dura ${dias(totalDias(e))}, unos ${e.minutos} min al día. ${e.cruzado ? "Probarás todas las opciones en el orden que salga del sorteo." : e.grupos.length > 1 ? "Un sorteo decidirá tu grupo y no podrás cambiarlo." : "Seguirás con tu costumbre."}`, "Quien creó el estudio sabrá si vas al día. Al cerrarlo verá tus números con un código, sin tu nombre, tu correo ni tus textos.", "Puedes retirarte cuando quieras. Borraremos tus registros.", "Un año después de cerrar el estudio borramos lo que anotaste. Queda solo el resultado del grupo.", "No recibirás dinero ni consejo médico."])}<p><b>Para si pasa esto:</b> ${h(e.parar)}</p>${AYUDA}
<label class="si"><input type="checkbox" id="consiento" name="consiento" required><span>Lo he entendido. Quiero participar y acepto que se traten los datos de salud que anote para este estudio.</span></label><p class="mini"><a href="#privacidad">Qué hacemos con tus datos</a></p></div>
<div class="error" role="alert"></div><button class="btn">Empezar el estudio</button></form>`);
  },

  async "mi-panel"() {
    if (!quien) return entrada();
    const [ps, mios] = await Promise.all([llamar("panel"), llamar("misEstudios")]);
    ps.sort((a, b) => b.parte.inicio - a.parte.inicio);
    return banda("", `<h1>Mi panel</h1>${DEMO ? `<div class="caja demo"><p><b>Solo en la demostración:</b> pasa los días para ver un estudio completo. ${adelanto ? `Has avanzado ${adelanto} ${adelanto === 1 ? "día" : "días"}.` : ""}</p><p class="botones"><button class="btn hueco" data-h="avanzar" data-n="1">Avanzar un día</button><button class="btn hueco" data-h="avanzar" data-n="7">Avanzar una semana</button><button class="btn hueco" data-h="reiniciar">Empezar de cero</button></p></div>` : ""}
<h2>Participo en</h2>${ps.length ? ps.map(parte).join("") : '<div class="caja"><p>Todavía no estás en ningún estudio. Hay varios que buscan gente como tú.</p><p><a class="btn" href="#estudios">Elegir un estudio</a></p></div>'}
<h2 class="aire">He creado</h2>${mios.length ? `<ul class="filas">${mios.map((e) => `<li><div><b>${h(e.titulo || "Sin título")}</b><p>${ESTADOS[e.estado]}${PUB(e) ? ` · ${nf(e.inscritos)} de ${nf(e.plazas)} personas` : ""}</p>${e.estado === "rechazado" && e.nota ? `<p>Qué cambiar: ${h(e.nota)}</p>` : ""}</div><div class="botones">${PUB(e) ? `<a class="btn hueco" href="#gestion-${h(e.id)}">Ver datos</a>` : e.estado === "revision" ? `<a class="btn hueco" href="#estudio-${h(e.id)}">Ver ficha</a>` : `<a class="btn hueco" href="#crear-${h(e.id)}">Editar</a>`}${PUB(e) ? "" : `<button class="btn hueco" data-h="borrarEstudio" data-id="${h(e.id)}" data-seguro="Pulsa otra vez para borrarlo">Borrar</button>`}</div></li>`).join("")}</ul>` : "<p>Aún no has creado ningún estudio.</p>"}<p><a class="btn hueco" href="#crear">Crear un estudio</a></p>
${quien.admin ? `<h2 class="aire">Revisión</h2><p>${DEMO ? "En la demostración también puedes revisar y aprobar los estudios enviados." : quien.medico ? "Puedes aprobar todos los estudios." : "Puedes aprobar los estudios que no necesitan médico."}</p><p><a class="btn hueco" href="#revision">Revisar estudios</a></p>` : ""}
${DEMO ? "" : `<h2 class="aire">Mi cuenta</h2><p>Has entrado como ${h(quien.email)}.</p><p class="botones"><button class="btn hueco" data-h="fuera">Salir</button><button class="btn hueco" data-h="misDatos">Descargar mis datos</button><button class="btn hueco" data-h="borrarCuenta" data-seguro="Pulsa otra vez: se borra todo">Borrar mi cuenta y mis datos</button></p>`}`);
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
    return banda("", `<p class="dato"><a href="#mi-panel">Mi panel</a> · ${ESTADOS[e.estado]}</p><h1>${h(e.titulo)}</h1>${DEMO && e.id === "sin-redes" ? '<p class="sim">Participantes y datos de ejemplo.</p>' : ""}
<dl class="cifras"><div><dt>Participan</dt><dd>${ps.length}<small> de ${e.plazas}</small></dd></div>${e.grupos.length > 1 && !e.cruzado ? e.grupos.map((g, i) => `<div><dt>${h(g.nombre)}</dt><dd>${n[i]}</dd></div>`).join("") : ""}<div><dt>Anotan casi todos los días</dt><dd>${ps.length ? Math.round((100 * alDia) / ps.length) + " %" : "–"}</dd></div><div><dt>Han terminado</dt><dd>${listos}</dd></div></dl>
<p class="botones"><button class="btn" data-h="compartir" data-id="${h(e.id)}">Copiar enlace para invitar</button>${conValores ? `<button class="btn hueco" data-h="csv" data-id="${h(e.id)}">Copiar los datos (CSV)</button>` : ""}<a class="btn hueco" href="#estudio-${h(e.id)}">Ver ficha</a></p>
${e.estado === "abierto" ? `<div class="caja"><h2>Cerrar y publicar</h2><p>Calcularemos el resultado de «${h(medidasTxt)}» y lo publicaremos, salga lo que salga. No se puede deshacer.${listos < ps.length ? ` Aún hay ${ps.length - listos} personas a medias.` : ""}</p><p><button class="btn" data-h="cerrar" data-id="${h(e.id)}" data-seguro="Pulsa otra vez para cerrarlo">Cerrar el estudio</button></p><p class="mini">No enseñamos lo que anota la gente antes de cerrar. Mirarlo a medias invita a parar justo cuando el resultado gusta.</p></div>` : `<h2 class="aire">Resultado</h2>${resultado(e)}`}
<h2 class="aire">Personas</h2>${ps.length ? `<div class="scroll"><table><thead><tr><th>Código</th><th>${e.cruzado ? "Orden" : "Grupo"}</th><th>Día</th><th>Registros</th><th>Cumple la pauta</th></tr></thead><tbody>${ps.map((p) => `<tr><td>${h(p.codigo)}</td><td>${e.cruzado ? ordenes(e)[p.grupo].map((i) => "ABCD"[i]).join(" ") : h(e.grupos[p.grupo].nombre)}</td><td>${Math.min(p.dia + 1, totalDias(e))} de ${totalDias(e)}</td><td>${diarios(p)} de ${pasados(p)}</td><td>${regla(p) === null ? "–" : regla(p) + " %"}</td></tr>`).join("")}</tbody></table></div>` : "<p>Todavía no se ha apuntado nadie. Copia el enlace y compártelo.</p>"}`);
  },

  async resultados() {
    const es = (await llamar("estudios")).filter((e) => e.estado === "cerrado");
    return banda("", `<h1>Resultados</h1><p>Aquí está todo lo que hemos terminado, también lo que no ha dado ninguna diferencia.</p>${es.map(resultado).join("") || '<div class="caja"><p>Todavía no ha terminado ningún estudio. Puedes ayudar a que el primero llegue antes.</p><p><a class="btn" href="#estudios">Elegir un estudio</a></p></div>'}`) + banda("yellow", `<h2>El próximo resultado puede llevar tus datos</h2><p><a class="btn" href="#estudios">Buscar un estudio</a></p>`);
  },

  async revision() {
    if (!quien) return entrada();
    const es = await llamar("cola"), { incidencias, opiniones, abiertos } = await llamar("mesa"), prep = (await llamar("estudios")).filter((e) => e.estado === "preparacion");
    const fecha = (t) => new Date(t).toLocaleString(LOCALE, { dateStyle: "medium", timeStyle: "short" }), de = (id) => abiertos.find((e) => e.id === id)?.titulo ?? id;
    return banda("", `<h1>Revisión</h1>${incidencias.length ? `<h2>Avisos de participantes</h2><ul class="filas">${incidencias.map((i) => `<li><div><b>${i.grave ? "Necesitó atención médica · " : ""}${h(de(i.estudio))}</b><p>${h(i.texto)}</p><p class="mini">${fecha(i.fecha)}${i.codigo ? ` · ${h(i.codigo)}` : ""}</p></div>${i.atendida ? "<span>Atendido</span>" : `<button class="btn hueco" data-h="atender" data-id="${h(i.id)}">Marcar como atendido</button>`}</li>`).join("")}</ul>` : ""}${abiertos.length ? `<h2>Abiertos</h2><ul class="filas">${abiertos.map((e) => `<li><div><b><a href="#gestion-${h(e.id)}">${h(e.titulo)}</a></b><p>${e.pausado ? "En pausa" : `${nf(e.inscritos)} de ${nf(e.plazas)} personas`}</p></div><button class="btn hueco" data-h="pausar" data-id="${h(e.id)}" data-seguro="Pulsa otra vez para confirmarlo">${e.pausado ? "Reanudar" : "Parar"}</button></li>`).join("")}</ul>` : ""}<h2 class="aire">Por aprobar</h2><p>Aprueba un estudio solo si el riesgo es bajo, las exclusiones son suficientes y se entiende cuándo parar.</p>${DEMO ? "" : '<p><button class="btn hueco" data-h="semilla">Cargar los estudios de partida</button></p>'}${es.map((e) => `<article class="caja rev"><p class="dato">${e.medico ? "Necesita un médico" : "Lo puede aprobar el equipo"}</p><h2>${h(e.titulo)}</h2><p>${h(e.gancho)}</p>${e.necesita ? `<div class="ojo"><b>Antes de abrirlo</b><p>${h(e.necesita)}</p></div>` : ""}${avisos(e).length ? `<div class="ojo"><b>Revisa con cuidado</b>${li(avisos(e))}</div>` : ""}${grupos(e)}<div class="two"><div><h3>Para participar</h3><p>De ${e.edadMin} a ${e.edadMax} años.</p><ul class="req">${e.antes.map((r) => `<li>${h(r.pregunta)} <b>${r.debe ? "Sí" : "No"}</b></li>`).join("")}</ul></div><div><h3>Qué se mide</h3>${medidas(e)}<h3>Duración y tamaño</h3><p>${totalDias(e)} días, ${nf(e.plazas)} personas.</p></div><div><h3>Durante</h3>${li(e.durante)}<h3>Al final</h3>${li(e.alFinal)}</div><div><h3>Cuándo parar</h3><p>${h(e.parar)}</p><h3>Evidencia previa</h3><p>${h(e.evidencia) || "No la indica."}</p>${fuentes(e)}</div></div>${riguroso(e) ? `<div class="sub">${hipotesis(e)}</div>` : ""}<form data-f="revisar" data-id="${h(e.id)}"><label for="n-${h(e.id)}">Nota para quien lo creó (obligatoria si lo devuelves)</label><textarea id="n-${h(e.id)}" name="nota" maxlength="600"></textarea><div class="error" role="alert"></div><p class="botones">${e.medico && !quien.medico ? "" : '<button class="btn" value="si">Aprobar y abrir</button>'}<button class="btn hueco" value="no">Devolver con cambios</button>${e.medico ? "" : `<button type="button" class="btn hueco" data-h="pedirMedico" data-id="${h(e.id)}">Que lo mire un médico</button>`}</p></form></article>`).join("") || '<div class="caja"><p>No hay estudios pendientes.</p></div>'}${prep.length ? `<h2 class="aire">En preparación</h2><p>Pásalos a revisión cuando tengan lo que les falta.</p><ul class="filas">${prep.map((e) => `<li><div><b><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></b><p>${h(e.necesita)}</p></div><button class="btn hueco" data-h="preparado" data-id="${h(e.id)}" data-seguro="Pulsa otra vez para confirmarlo">Pasar a revisión</button></li>`).join("")}</ul>` : ""}${opiniones.length ? `<h2 class="aire">Opiniones</h2><ul class="filas">${opiniones.map((o) => `<li><div><p>${h(o.texto)}</p><p class="mini">${fecha(o.fecha)}</p></div></li>`).join("")}</ul>` : ""}`);
  },

  seguridad: () => banda("", `<h1>Tu seguridad va antes que cualquier resultado</h1><div class="two"><div><h2>Qué sí probamos</h2><p>Hábitos cotidianos que puedes dejar cuando quieras. En temas con más riesgo, como los baños de hielo, solo observamos a quien ya los practica.</p></div><div><h2>Qué no probamos</h2>${li(["Taparse la boca para dormir", "Medicamentos, hormonas o dosis de suplementos", "Ayunos prolongados o quitar horas de sueño", "Dejar un tratamiento", "Ejercicio extremo o aguantar la respiración"])}</div></div>`)
    + banda("blue", `<div class="two"><div><h2>Antes de abrir</h2><p>Nuestro equipo lee cada estudio. Si toca el cuerpo, la comida, el dolor o una enfermedad, lo tiene que aprobar un médico. En cada ficha pone quién lo aprobó.</p></div><div><h2>Al apuntarte</h2><p>Comprobamos los requisitos. Si no encajas, te lo decimos y no guardamos tus respuestas.</p></div><div><h2>Mientras participas</h2><p>Ves en tu panel cuándo parar y puedes avisarnos de un problema. Si hace falta, paramos el estudio. Te retiras con un botón, sin dar explicaciones.</p></div><div><h2>Al publicar</h2><p>Solo mostramos medias de grupos de ${MIN_GRUPO} personas o más, con su margen de error.</p></div></div>`)
    + banda("", `<h2>Lo que un estudio así no puede decir</h2><p>Casi siempre sabrás qué te ha tocado, y eso influye en cómo dices sentirte. Tampoco comprobamos en persona lo que anotas. Los resultados orientan, pero no sustituyen a un ensayo clínico ni a tu médico.</p><p><a href="#privacidad">Qué hacemos con tus datos</a></p>`),

  privacidad: () => banda("", `<h1>Tus datos</h1>${DEMO ? '<p class="sim">Esto es una demostración. Lo que escribes se queda en este navegador y no llega a nadie. Así funcionará el servicio real:</p>' : ""}<dl class="datos">${[
    ["Quién responde", RESPONSABLE.nombre ? `${h(RESPONSABLE.nombre)}, NIF ${h(RESPONSABLE.nif)}. ${h(RESPONSABLE.direccion)}. <a href="mailto:${h(RESPONSABLE.email)}">${h(RESPONSABLE.email)}</a>` : "Lo indicaremos aquí antes de abrir."],
    ["Qué guardamos", "Tu correo, los estudios en los que participas, cuándo aceptaste y lo que anotas. También tus votos, tus propuestas y los avisos que nos envías. Las respuestas para saber si encajas no se guardan."],
    ["Para qué", "Para hacer cada estudio y publicar su resultado en grupo. Solo lo hacemos con tu permiso, que te pedimos en cada uno. No usamos tus datos para publicidad ni para decidir nada sobre ti."],
    ["Quién lo ve", "Quien creó el estudio ve tus números con un código cuando se cierra, sin nombre, correo ni textos. Nuestro equipo puede verlos para revisar un problema, y cada acceso queda anotado. No vendemos datos."],
    ["Dónde", "En una base de datos de Cloudflare en la Unión Europea. Resend envía el código de acceso desde Estados Unidos, así que recibe tu correo, pero no tus datos de salud. Lo guarda 30 días, con las garantías que exige la ley europea."],
    ["Cómo los protegemos", "Ciframos tu correo y lo que anotas antes de guardarlos. Tu nombre no lo pedimos nunca. Tu correo y tus registros están separados y los une solo un código interno."],
    ["Cuánto tiempo", "Lo que anotas, hasta un año después de cerrar el estudio o hasta que te retires. Tu cuenta, hasta que la borres o pases dos años sin entrar. Las copias de seguridad tardan hasta 30 días más en borrarse. Los resultados publicados se quedan, porque son medias de grupo."],
    ["Tus derechos", "Desde tu panel puedes descargar tus datos, borrarlos y retirar tu permiso. Para corregir algo de hace más de un día, o si no puedes entrar, escríbenos. También puedes reclamar ante la Agencia Española de Protección de Datos."],
    ["Cookies", "Solo una, para mantener tu sesión abierta."]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`),

  opina: () => banda("estrecha", `<h1>Danos tu opinión</h1><p>¿Qué no se entiende? ¿Qué te haría participar? Lo leemos todo.</p>${DEMO ? '<p class="sim">En la demostración no nos llega: se queda en tu navegador.</p>' : ""}<form data-f="opinar"><label for="opinion">Tu opinión</label><textarea id="opinion" name="texto" maxlength="1000" required></textarea><p class="mini">No guardamos quién la envía. No pongas tu nombre ni datos de salud. La borramos al año.</p><div class="error" role="alert"></div><button class="btn">Enviar</button></form>`),
};
const PUB = (e) => ["abierto", "cerrado"].includes(e.estado);

function listado(es) {
  const n = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), q = n(filtro.q).split(/\s+/).filter(Boolean);
  const v = es.filter((e) => (e.estado === "preparacion") === (filtro.nivel === "prep") && (!filtro.cat || e.categoria === filtro.cat) && (!filtro.nivel || filtro.nivel === "prep" || riguroso(e) === (filtro.nivel === "serio")) && (!filtro.equipo || e.equipo === filtro.equipo || (e.equipo === "nada" && filtro.equipo !== "nada")) && q.every((w) => n(e.titulo + e.gancho + CATEGORIAS[e.categoria]).includes(w)));
  const orden = { faltan: (e) => (e.estado === "preparacion" ? -e.interesados : falta(e) ? falta(e) / e.plazas : 9), corto: totalDias, facil: (e) => e.minutos }[filtro.orden];
  return v.length ? `<div class="ests">${v.sort((a, b) => orden(a) - orden(b)).slice(0, filtro.n).map(tarjeta).join("")}</div>${v.length > filtro.n ? `<p><button class="btn hueco" data-h="mas">Ver ${Math.min(12, v.length - filtro.n)} más de ${v.length}</button></p>` : ""}` : '<div class="caja"><p>No hay estudios sobre eso. Todavía.</p><p><a class="btn" href="#crear">Crear el primero</a></p></div>';
}

function campo(m, i, v) {
  const us = opciones(m.unidad), varias = us.length > 1, id = `${i}-${m.id}`, et = `${h(m.nombre)}${m.unidad && !varias ? ` (${h(m.unidad)})` : ""}${m.ayuda ? `<small class="ayuda">${h(m.ayuda)}</small>` : ""}`;
  if (m.tipo === "reaccion") return `<fieldset><legend>${et}</legend><input type="hidden" name="${m.id}" value="${h(v)}"><button type="button" class="reflejos" data-h="reflejos">${v ? `${nf(v, 0)} ms. Toca para repetir` : "Toca para empezar la prueba"}</button></fieldset>`;
  if (m.tipo === "memoria") return `<fieldset><legend>${et}</legend><input type="hidden" name="${m.id}" value="${h(v)}"><div class="memoria"><p aria-live="polite">${v === undefined ? "Verás unas cifras, una a una. Escríbelas al revés." : `${v} cifras al revés`}</p><button type="button" class="btn hueco" data-h="memoria">${v === undefined ? "Empezar la prueba" : "Repetir"}</button></div></fieldset>`;
  if (m.tipo === "sino") return `<fieldset><legend>${et}</legend><div class="sino">${[[1, "Sí"], [0, "No"]].map(([x, t]) => `<label><input type="radio" id="${id}-${x}" name="${m.id}" value="${x}" required${v === x ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>`;
  if (m.tipo === "escala" && m.max - m.min <= 10) return `<fieldset><legend>${et}</legend><div class="escala">${Array.from({ length: m.max - m.min + 1 }, (_, k) => m.min + k).map((x) => `<label><input type="radio" id="${id}-${x}" name="${m.id}" value="${x}" required${v === x ? " checked" : ""}><span>${x}</span></label>`).join("")}</div>${m.ayuda ? "" : '<div class="lados"><span>Nada</span><span>Muchísimo</span></div>'}</fieldset>`;
  if (m.tipo === "texto") return `<label for="${id}">${et}<small class="ayuda">No pongas nombres ni nada que te identifique.</small></label><input id="${id}" name="${m.id}" maxlength="300" value="${h(v)}">`;
  if (varias) { const u = recuerda.get("lp-u-" + m.unidad) ?? us[0]; return `<label for="${id}">${et}</label><div class="medido"><input id="${id}" name="${m.id}" data-base="${h(m.unidad)}" class="corto" type="number" inputmode="decimal" step="any" required value="${h(aElegida(v, m.unidad, u))}"><select name="u-${m.id}" aria-label="Unidad" data-c="unidad" data-antes="${h(u)}" data-base="${h(m.unidad)}">${us.map((x) => `<option${x === u ? " selected" : ""}>${h(x)}</option>`).join("")}</select></div>`; }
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
    return `<details class="reg"${r ? "" : " open"}><summary>${titulo}${r ? ": anotado. Cambiar" : ""}</summary><form data-f="registrar" data-id="${h(e.id)}" data-dia="${dia}">${ms.map((m) => campo(m, i, r?.valores[m.id])).join("")}${reglas.map((t, j) => `<label class="si"><input type="checkbox" id="${i}-c${j}" name="c${j}"${r?.cumple[j] ? " checked" : ""}><span>${h(t)}</span></label>`).join("")}<div class="error" role="alert"></div><button class="btn">Guardar</button></form></details>`;
  };
  const diario = form, fin = hoy >= total;
  let hacer = e.pausado ? '<div class="ojo"><b>Hemos parado este estudio para revisarlo.</b><p>Vuelve a tu rutina de siempre hasta que te avisemos aquí.</p></div>' : "";
  if (e.estado === "abierto" && !e.pausado) {
    if (extremos && hoy <= Math.max(e.basal, 1)) hacer += form("inicio", "Antes de empezar");
    if (hoy < total) hacer += diario(hoy, "Hoy");
    if (hoy > 0 && hoy - 1 < total && !hecho.has(hoy - 1)) hacer += diario(hoy - 1, "Ayer, que se te pasó");
    if (fin && cierre && hoy <= total + 7) hacer += form("final", "Para terminar");
  }
  if (hoy < total && libre(hoy)) hacer = `<p><b>Hoy descansas.</b> No hay nada que anotar.</p>` + hacer;
  const estado = e.estado === "cerrado" ? "El estudio ha terminado" : fin ? "Has completado tus días. Gracias" : `Día ${hoy + 1} de ${total}`;
  return `<article class="caja mia"><div class="mia-a"><a href="#estudio-${h(e.id)}" tabindex="-1" aria-hidden="true">${dibujo(e)}</a><div><p class="dato">${estado}</p><h3><a href="#estudio-${h(e.id)}">${h(e.titulo)}</a></h3><p>${fin && e.cruzado ? "Has probado todas las opciones." : hoy < e.basal ? `De momento, sigue como siempre. Sabrás ${e.cruzado ? "qué te toca primero" : "tu grupo"} en ${dias(e.basal - hoy)}.` : p.grupo === null ? "Día de descanso. Haz tu vida normal." : `<b>${h(e.grupos[p.grupo].nombre)}.</b> ${h(e.grupos[p.grupo].pauta)}`}</p>${p.manana != null && p.manana !== p.grupo ? `<p><b>Mañana cambias a «${h(e.grupos[p.manana].nombre)}»:</b> ${h(e.grupos[p.manana].pauta)}</p>` : ""}</div></div>
<div class="days peq${total > 45 ? " muy" : ""}" role="img" aria-label="${n} días anotados de ${total}">${Array.from({ length: total }, (_, d) => `<i class="${hecho.has(d) ? "ok" : libre(d) ? "libre" : d === hoy ? "hoy" : d < hoy ? "no" : ""}"></i>`).join("")}</div><p class="mini">${n} de ${Array.from({ length: total }, (_, d) => d).filter((d) => !libre(d)).length} días anotados. Cuentan los datos de quien anota al menos la mitad.</p>${hacer}
${e.estado === "cerrado" ? `<p><a class="btn" href="#estudio-${h(e.id)}">Ver el resultado</a></p>` : `<details class="reg"><summary>Cuándo parar y cómo retirarme</summary><p>${h(e.parar)}</p>${AYUDA}<form data-f="incidencia" data-id="${h(e.id)}"><label for="inc-${k}">¿Algo ha ido mal? Cuéntanoslo</label><textarea id="inc-${k}" name="texto" maxlength="600" required></textarea><label class="si"><input type="checkbox" id="gra-${k}" name="grave"><span>He necesitado atención médica.</span></label><p class="mini">Lo leerá nuestro equipo, no quien creó el estudio. No sirve para urgencias: si es grave, llama a emergencias.</p><div class="error" role="alert"></div><button class="btn hueco">Avisar</button></form><p>Si te retiras, borramos todo lo que has anotado en este estudio. Tus avisos se quedan, sin nada que lleve a ti.</p><p><button class="btn hueco" data-h="salir" data-id="${h(e.id)}" data-seguro="Pulsa otra vez para retirarte">Retirarme del estudio</button></p></details>`}</article>`;
}

let correoPedido = "", pendiente = null; // Voto pulsado antes de entrar: se guarda solo al terminar.
const entrada = () => banda("estrecha", `<h1>${pendiente ? "Tu correo y contamos tu voto" : "Entra con tu correo"}</h1><p>Sin contraseña. Te enviamos un código y, si es tu primera vez, creamos tu cuenta.</p>${correoPedido ? `<form data-f="entrar"><p>Hemos enviado un código a <b>${h(correoPedido)}</b>.</p><label for="codigo">Código de 6 cifras</label><input id="codigo" name="codigo" class="corto" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><label class="si"><input type="checkbox" id="mayor" name="mayor" required><span>Tengo 18 años o más.</span></label><div class="error" role="alert"></div><p class="botones"><button class="btn">Entrar</button><button type="button" class="btn hueco" data-h="otroCorreo">Usar otro correo</button></p></form>` : `<form data-f="codigo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="email" required><p class="mini"><a href="#privacidad">Qué hacemos con tus datos</a></p><div class="error" role="alert"></div><button class="btn">Enviarme el código</button></form>`}`);

// ---------- Creador de estudios ----------
const PASOS = ["La pregunta", "Los grupos", "Qué se mide", "Las condiciones", "Revisar y enviar"];
const vacio = () => ({ idioma: IDIOMA, titulo: "", gancho: "", cruzado: false, ciclos: 1, descanso: 0, desde: 0, equipo: "nada", hipotesis: "", utilidad: "", minima: 1, desviacion: 2, mejor: "mas", categoria: "otro", evidencia: "", fuentes: [{ nombre: "", url: "" }], tipo: "azar", grupos: [{ nombre: "", pauta: "" }, { nombre: "Como siempre", pauta: "Sigue con tu rutina habitual." }], basal: 3, duracion: 14, plazas: 60, minutos: 2, edadMin: 18, edadMax: 75, medidas: [{ nombre: "Energía a media tarde", tipo: "escala", min: 1, max: 10, unidad: "", cuando: "diario", principal: true }], antes: [{ pregunta: "¿Estás embarazada o dando el pecho?", debe: false }, { pregunta: "¿Tienes alguna enfermedad diagnosticada o tomas medicación a diario?", debe: false }], durante: ["He seguido la pauta de mi grupo"], alFinal: [], parar: "", limites: "" });
const nuevo = () => { const b = recuerda.get("lp-borrador"); return b ? { ...b, e: { ...vacio(), ...b.e } } : { id: null, paso: 0, e: vacio() }; };
let ed = nuevo();
const guardaBorrador = () => { if (!ed.id) recuerda.set("lp-borrador", ed); };
const pon = (ruta, v) => { const k = ruta.split("."), u = k.pop(); k.reduce((o, x) => o[x], ed.e)[u] = v; };
const inp = (k, et, x = {}) => { const v = k.split(".").reduce((o, y) => o?.[y], ed.e), id = "e-" + k.replaceAll(".", "-"), ay = x.ayuda ? `<small id="${id}-a">${x.ayuda}</small>` : "", at = `id="${id}" data-k="${k}"${x.ayuda ? ` aria-describedby="${id}-a"` : ""}`;
  return `<div class="campo ${x.c ?? ""}"><label for="${id}">${et}</label>${ay}${x.op ? `<select ${at}>${x.op.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? " selected" : ""}>${b}</option>`).join("")}</select>` : x.largo ? `<textarea ${at} maxlength="${x.max}" placeholder="${h(x.ej)}">${h(v)}</textarea>` : `<input ${at} ${x.num ? `type="number" min="${x.num[0]}" max="${x.num[1]}"${x.libre ? ' step="any"' : ""}` : `maxlength="${x.max ?? 120}"`} value="${h(v)}" placeholder="${h(x.ej)}">`}</div>`; };
const quitar = (l, i, t) => `<button type="button" class="quitar" data-h="quitar" data-l="${l}" data-n="${i}" aria-label="Quitar ${h(t)}">Quitar</button>`;
const SUGERIDAS = [["Ánimo al acostarte", "escala", 1, 10, ""], ["Calidad del sueño de anoche", "escala", 1, 10, ""], ["Estrés del día", "escala", 1, 10, ""], ["Hambre antes de acostarte", "escala", 1, 10, ""], ["Pasos de hoy", "numero", 0, 60000, "pasos"], ["Pulso en reposo", "numero", 30, 200, "lpm"], ["Peso", "numero", 30, 300, "kg"], ["¿Has tenido algún síntoma raro?", "texto", 0, 0, ""]];

function pasoHtml() {
  const e = ed.e;
  return [
    () => `${ed.id ? "" : `<div class="campo"><label for="plantilla">Empezar desde un ejemplo</label><small>Se rellenará todo y podrás cambiarlo. Sustituye lo que hayas escrito.</small><select id="plantilla" data-c="plantilla"><option value="">Empezar en blanco</option>${estudiosBase().map(traduce).filter((x) => x.estado !== "descartado").map((x) => `<option value="${x.id}">${h(x.titulo)}</option>`).join("")}</select></div>`}${inp("titulo", "¿Qué quieres averiguar?", { max: 110, ej: "¿Cenar antes de las 20:00 ayuda a dormir mejor?" })}${inp("gancho", "¿Por qué le interesará a la gente?", { largo: 1, max: 260, ayuda: "Una o dos frases. Es lo primero que se lee." })}${inp("categoria", "Tema", { op: Object.entries(CATEGORIAS) })}${inp("evidencia", "¿Qué se sabe ya? (opcional)", { largo: 1, max: 600, ayuda: "Si hay estudios, cuenta qué encontraron y con cuánta gente." })}<div class="fila">${inp("fuentes.0.nombre", "Fuente", { max: 80, ej: "García y otros, 2023" })}${inp("fuentes.0.url", "Enlace", { max: 300, ej: "https://doi.org/…" })}</div>${e.tipo === "azar" ? `<div class="sub"><h3>Si quieres que sirva a la ciencia</h3><p>Escribe una hipótesis y tu estudio tendrá una regla de conclusión fijada desde el principio.</p>${inp("hipotesis", "Hipótesis (opcional)", { largo: 1, max: 300, ayuda: "Quién, qué hace, comparado con qué y qué cambia.", ej: "En adultos que cenan tarde, cenar antes de las 20:00 reduce el tiempo que tardan en dormirse." })}${inp("utilidad", "¿Qué cambiaría con el resultado? (opcional)", { largo: 1, max: 400, ayuda: "Quién lo usaría y para decidir qué." })}</div>` : ""}`,
    () => `<fieldset><legend>¿Qué tipo de estudio es?</legend><div class="tipos">${[["azar", "Comparar grupos", "Un sorteo reparte a la gente y cada persona hace una sola cosa."], ["cruzado", "Cada persona prueba todo", "Cada una se compara consigo misma, en orden sorteado. Hace falta menos gente."], ["observacional", "Observar a quien ya lo hace", "Nadie cambia de costumbre. Sirve para temas con más riesgo."]].map(([v, t, d]) => `<label><input type="radio" name="tipo" id="tipo-${v}" value="${v}" data-c="tipo"${(e.cruzado ? "cruzado" : e.tipo) === v ? " checked" : ""}><span><b>${t}</b>${d}</span></label>`).join("")}</div></fieldset>${e.grupos.map((g, i) => `<div class="sub g${i}"><div class="cab"><h3>${e.tipo === "azar" ? `${e.cruzado ? "Opción" : "Grupo"} ${"ABCD"[i]}` : "Participantes"}</h3>${i > 1 ? quitar("grupos", i, g.nombre) : ""}</div>${inp(`grupos.${i}.nombre`, "Nombre corto", { max: 60, ej: i ? "Como siempre" : "Cena temprana" })}${inp(`grupos.${i}.pauta`, "Qué tiene que hacer", { largo: 1, max: 300, ej: "Cena antes de las 20:00 todos los días." })}</div>`).join("")}${e.tipo === "azar" && e.grupos.length < 4 ? `<p><button type="button" class="btn hueco" data-h="otroGrupo">Añadir ${e.cruzado ? "otra opción" : "otro grupo"}</button></p>` : ""}${e.grupos.length > 2 ? "<p>El resultado principal compara A y B.</p>" : ""}<div class="fila">${inp("basal", "Días de punto de partida", { num: [0, 7], ayuda: "Sin cambiar nada." })}${inp("duracion", e.cruzado ? "Días con cada opción" : "Días siguiendo la pauta", { num: [1, 90], ayuda: "Mejor 4 semanas o menos en total." })}${inp("minutos", "Minutos al día", { num: [1, 120], ayuda: "Contando el registro." })}</div>${e.cruzado ? `<div class="fila">${inp("ciclos", "Veces que se repite", { num: [1, 10], ayuda: "Con 2, cada opción se prueba dos veces." })}${inp("descanso", "Días de descanso entre opciones", { num: [0, 14], ayuda: "Para que no se note la anterior." })}</div>` : ""}${inp("equipo", "¿Hace falta algún aparato?", { op: [["nada", "No, solo el móvil"], ["reloj", "Reloj de sueño o actividad"], ["glucosa", "Sensor de glucosa"], ["otro", "Otro aparato de medida"]] })}
<div class="sub"><h3>¿Cuánta gente necesitas?</h3>${inp("plazas", "Personas en total", { num: [10, 5000] })}<p>Para calcularlo, piensa en la medida principal.</p><div class="fila">${inp("minima", "Mejora mínima que importa", { num: [0, 1e5], libre: 1, ayuda: "Menos que eso no cambiaría nada." })}${inp("desviacion", "Cuánto varía la gente", { num: [0, 1e5], libre: 1, ayuda: "En escalas de 1 a 10 suele rondar 2." })}</div><p id="tam"></p><button type="button" class="btn hueco" data-h="usarTam">Usar ese número</button></div>`,
    () => `<p>Elige pocos datos. Cuanto menos cueste anotar, más gente termina.</p>${e.medidas.map((m, i) => `<div class="sub"><div class="cab"><h3>${h(m.nombre || "Nueva medida")}</h3>${e.medidas.length > 1 ? quitar("medidas", i, m.nombre) : ""}</div>${inp(`medidas.${i}.nombre`, "Qué se anota", { max: 120, ej: "Minutos que tardaste en dormirte" })}<div class="fila">${inp(`medidas.${i}.tipo`, "Tipo de respuesta", { op: [["escala", "Escala"], ["numero", "Número"], ["sino", "Sí o no"], ["reaccion", "Prueba de reflejos"], ["memoria", "Prueba de memoria"], ["texto", "Texto libre"]] })}${inp(`medidas.${i}.cuando`, "Cuándo", { op: [["diario", "Cada día"], ...(e.cruzado ? [["etapa", "Al acabar cada etapa"]] : []), ["extremos", "Al empezar y al terminar"], ["final", "Solo al terminar"]] })}</div>${["escala", "numero"].includes(m.tipo) ? `<div class="fila">${inp(`medidas.${i}.min`, "Mínimo", { num: [-1e5, 1e5], libre: 1 })}${inp(`medidas.${i}.max`, "Máximo", { num: [-1e5, 1e5], libre: 1 })}${inp(`medidas.${i}.unidad`, "Unidad", { max: 20, ej: "min" })}</div>` : ""}${inp(`medidas.${i}.ayuda`, "Cómo medirlo (opcional)", { max: 240, ej: "Sentado, a la misma hora y con el mismo aparato" })}${m.tipo === "texto" ? "" : `<label class="si"><input type="radio" name="principal" id="pr-${i}" data-c="principal" data-n="${i}"${m.principal ? " checked" : ""}><span>Es la medida principal: la que decide el resultado</span></label>${m.principal && e.tipo === "azar" ? inp("mejor", `¿Qué es mejor para ${e.cruzado ? "la opción" : "el grupo"} A?`, { op: [["mas", "Que suba"], ["menos", "Que baje"]] }) : ""}`}</div>`).join("")}${e.medidas.length < 8 ? `<p><b>Añadir otra medida</b></p><div class="chips">${SUGERIDAS.map((s, i) => (e.medidas.some((m) => m.nombre === s[0]) ? "" : `<button type="button" data-h="medida" data-n="${i}">${s[0]}</button>`)).join("")}<button type="button" data-h="medida" data-n="-1">Otra distinta</button></div>` : ""}`,
    () => `<div class="sub"><h3>Para poder participar</h3><p>Preguntas de sí o no. Quien no dé la respuesta que marques no podrá entrar.</p><div class="fila">${inp("edadMin", "Edad mínima", { num: [18, 99] })}${inp("edadMax", "Edad máxima", { num: [18, 99] })}</div>${e.antes.map((r, i) => `<div class="cond">${inp(`antes.${i}.pregunta`, "Pregunta", { max: 200, ej: "¿Cenas casi siempre después de las 21:00?" })}${inp(`antes.${i}.debe`, "Debe responder", { op: [[true, "Sí"], [false, "No"]] })}${quitar("antes", i, r.pregunta)}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="antes">Añadir pregunta</button></div>
<div class="sub"><h3>Mientras participa</h3><p>Cada día marcará si lo ha cumplido. Escríbelo en primera persona.</p>${e.durante.map((_, i) => `<div class="cond">${inp(`durante.${i}`, "Condición", { max: 200, ej: "No he comido nada después de cenar" })}${quitar("durante", i, "condición")}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="durante">Añadir condición</button></div>
<div class="sub"><h3>Al terminar</h3><p>Lo que le pides el último día, además de las medidas finales.</p>${e.alFinal.map((_, i) => `<div class="cond">${inp(`alFinal.${i}`, "Tarea", { max: 200, ej: "Decir si vas a seguir haciéndolo" })}${quitar("alFinal", i, "tarea")}</div>`).join("")}<button type="button" class="btn hueco" data-h="anadir" data-l="alFinal">Añadir tarea</button></div>
${inp("parar", "¿Cuándo debe parar?", { largo: 1, max: 400, ayuda: "Síntomas o situaciones en las que tiene que dejarlo.", ej: "Deja el estudio si te mareas o duermes peor varias noches seguidas." })}${inp("limites", "¿Qué no podrá decir el resultado? (opcional)", { largo: 1, max: 400 })}`,
    () => { const l = limpiar(e), f = faltas(l), a = avisos(l); return `${ed.nota ? `<div class="ojo"><b>Lo que pidió cambiar la revisión</b><p>${h(ed.nota)}</p></div>` : ""}${f.length ? `<div class="ojo"><b>Falta esto para enviarlo</b><ul>${f.map(([p, m]) => `<li><button type="button" class="enlace" data-h="paso" data-n="${p}">${m}</button></li>`).join("")}</ul></div>` : "<p>Está completo. Repasa la vista previa antes de enviarlo.</p>"}${a.length ? `<div class="ojo"><b>Miraremos esto con cuidado</b>${li(a)}</div>` : ""}${f.length ? "" : `<label class="si"><input type="checkbox" id="d1" required><span>No pido a nadie que tome, deje o cambie una medicación ni que haga algo peligroso.</span></label><label class="si"><input type="checkbox" id="d2" required><span>Publicaré el resultado salga lo que salga. No intentaré averiguar quién participa ni compartiré los datos de cada persona.</span></label>`}<p class="mini">${necesitaMedico(l) ? "Como toca la salud, tendrá que aprobarlo un médico." : "Lo revisará nuestro equipo antes de abrirlo."} Una vez abierto, no se puede cambiar: así nadie ajusta las reglas a mitad.</p>`; },
  ][ed.paso]();
}
const previa = () => { const e = limpiar(ed.e); return `${dibujo(e)}<div><p class="dato">${CATEGORIAS[e.categoria]} · ${dias(totalDias(e))} · ${e.minutos} min al día</p><h3>${h(e.titulo) || "Tu pregunta aparecerá aquí"}</h3><p>${h(e.gancho)}</p>${e.grupos.some((g) => g.nombre) ? grupos(e) : ""}<p><b>Se mide:</b> ${e.medidas.map((m) => h(m.nombre)).filter(Boolean).join(", ") || "nada todavía"}</p><p><b>Busca:</b> ${nf(e.plazas)} personas de ${e.edadMin} a ${e.edadMax} años</p></div>`; };
const editor = () => banda("", `<h1>${ed.id ? "Editar estudio" : "Crea tu estudio"}</h1><nav class="pasos" aria-label="Pasos">${PASOS.map((p, i) => `<button data-h="paso" data-n="${i}"${i === ed.paso ? ' aria-current="step"' : ""}>${p}</button>`).join("")}</nav><div class="taller"><form data-f="crear"><h2>${PASOS[ed.paso]}</h2>${pasoHtml()}<div class="error" role="alert"></div><p class="botones">${ed.paso ? '<button type="button" class="btn hueco" data-h="paso" data-n="' + (ed.paso - 1) + '">Atrás</button>' : ""}${ed.paso < 4 ? '<button class="btn">Seguir</button>' : `<button class="btn"${faltas(limpiar(ed.e)).length ? " disabled" : ""}>Enviar a revisión</button>`}<button type="button" class="btn hueco" data-h="borrador">Guardar borrador</button></p></form><aside aria-label="Vista previa"><p class="dato">Así se verá</p><div class="est previa">${previa()}</div></aside></div>`);
const pintaEditor = (sube) => { guardaBorrador(); main.innerHTML = enlaza(editor()); calculaTam(); if (sube) { scrollTo(0, 0); main.querySelector("h2")?.focus?.(); } };
const calculaTam = () => { const t = document.getElementById("tam"); if (!t) return; const d = +ed.e.minima, s = +ed.e.desviacion, ok = d > 0 && s > 0, x = { minima: d, desviacion: s, cruzado: ed.e.cruzado, grupos: ed.e.grupos }, n = ok ? Math.min(5000, Math.max(10, plazasPara(x))) : 0; t.dataset.n = n; t.innerHTML = n ? `Tienen que terminar unas ${nf(terminan(x))} personas. Contando con quien lo deje, busca <b>${nf(n)}</b>.` : "Escribe dos números mayores que cero."; };

// ---------- Botones y formularios ----------
/** Una ronda de la prueba de reflejos: milisegundos, o null si se adelanta. */
const ronda = (b, pon) => new Promise((ok) => {
  let desde = 0, corte;
  const fin = (v) => { clearTimeout(luz); clearTimeout(corte); b.removeEventListener("pointerdown", toca); b.removeEventListener("keydown", tecla); ok(v); };
  const toca = (ev) => { const ms = desde ? ev.timeStamp - desde : 0; fin(ms < 100 ? null : ms); }, tecla = (ev) => { if (!ev.repeat && (ev.key === " " || ev.key === "Enter")) toca(ev); };
  pon("espera", "Espera…");
  const luz = setTimeout(() => { pon("ya", "¡Toca!"); requestAnimationFrame((x) => (desde = x)); corte = setTimeout(() => fin(9999), 2500); }, 1500 + Math.random() * 2500);
  b.addEventListener("pointerdown", toca); b.addEventListener("keydown", tecla);
});
const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); decir(ok); } catch { decir("Tu navegador no ha dejado copiar. Prueba desde otra ventana."); } };
// Con hipótesis se vota quién gana: «más» sería lo peor cuando la medida es dolor o tiempo de reacción.
const pronosticos = (e) => [...e.grupos.slice(0, 2).map((g) => `${riguroso(e) ? "Gana" : "Más con"} «${g.nombre}»`), "No habrá diferencia"];
const enlace = (e) => location.href.split("#")[0] + "#" + aRuta("estudio-" + e.id);
const reto = (e) => `${e.titulo} Yo digo: ${pronosticos(e)[e.voto].toLowerCase()}. ¿Y tú?`;
/** Imagen vertical con el voto, para historias y grupos. */
async function imagenVoto(e) {
  await document.fonts.ready;
  const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1350 }), g = c.getContext("2d"), fam = getComputedStyle(document.querySelector("h1")).fontFamily;
  const parrafo = (t, y, px, ancho) => { g.font = `800 ${px}px ${fam}`; let l = ""; for (const w of t.split(" ")) { if (l && g.measureText(l + " " + w).width > ancho) { g.fillText(l, 90, y); y += px * 1.12; l = w; } else l = l ? l + " " + w : w; } g.fillText(l, 90, y); return y + px * 1.12; };
  g.fillStyle = "#ffd24d"; g.fillRect(0, 0, 1080, 1350); g.fillStyle = "#191b22"; g.textBaseline = "top";
  let y = parrafo(e.titulo, 110, 84, 900) + 50;
  g.font = `600 44px ${fam}`; g.fillText("Yo digo:", 90, y);
  g.fillStyle = "#2f7fc1"; const alto = 330, y2 = y + 80; g.beginPath(); g.roundRect(60, y2, 960, alto, 36); g.fill();
  g.fillStyle = "#fff"; parrafo(pronosticos(e)[e.voto], y2 + 50, 72, 860);
  g.fillStyle = "#191b22"; g.font = `800 60px ${fam}`; g.fillText("¿Y tú?", 90, y2 + alto + 50);
  g.font = `600 38px ${fam}`; g.textAlign = "right"; g.fillText(NOMBRE, 990, y2 + alto + 66);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
const botones = {
  categoria: async (b) => { filtro.cat = b.dataset.cat; for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b); repinta(); },
  votar: async (b) => { if (!quien) return ir("entrar"); await llamar("votar", { id: b.dataset.id }); await pintar(true); },
  predecir: async (b) => { if (!quien) { pendiente = { id: b.dataset.id, opcion: +b.dataset.op }; return ir("entrar"); } await llamar("predecir", { id: b.dataset.id, opcion: +b.dataset.op }); await pintar(true); },
  imagen: async (b) => {
    const e = await llamar("estudio", { id: b.dataset.id }), f = new File([await imagenVoto(e)], "mi-voto.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${reto(e)} ${enlace(e)}` }); } catch (x) { if (x.name !== "AbortError") throw x; } return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); decir("Imagen descargada.");
  },
  compartir: (b) => copiar(enlace(b.dataset), "Enlace copiado. Pásaselo a quien quieras."),
  reflejos: async (b) => {
    if (b.dataset.on) return;
    b.dataset.on = 1;
    const t = [], pausa = (ms) => new Promise((r) => setTimeout(r, ms)), pon = (c, x) => { b.dataset.luz = c; b.textContent = x; };
    pon("", "Toca en cuanto se ponga rojo. Son 6 veces"); await pausa(1800);
    while (t.length < 6 && b.isConnected) {
      const ms = await ronda(b, pon);
      if (ms === null) pon("", "Demasiado pronto. Esa no cuenta"); else if (ms > 2000) pon("", "No has tocado. Otra vez"); else { t.push(ms); pon("", `${Math.round(ms)} ms · ${t.length} de 6`); }
      await pausa(900);
    }
    t.sort((x, y) => x - y);
    const media = Math.round((t[2] + t[3]) / 2); // mediana: un despiste suelto no la cambia
    b.previousElementSibling.value = media; pon("", `${media} ms. Toca para repetir`); delete b.dataset.on;
  },
  memoria: async (b) => {
    const caja = b.parentElement, t = caja.querySelector("p"), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
    let largo = 3, fallos = 0, mejor = 0;
    b.hidden = true;
    while (fallos < 2 && largo <= 9 && caja.isConnected) { // Sube una cifra con cada acierto y acaba al segundo fallo del mismo largo.
      const c = []; while (c.length < largo) { const x = Math.floor(Math.random() * 10); if (x !== c.at(-1)) c.push(x); }
      t.textContent = `${largo} cifras. Atención…`; await pausa(1200);
      for (const x of c) { t.innerHTML = `<b>${x}</b>`; await pausa(800); t.textContent = " "; await pausa(200); }
      t.innerHTML = `<label>Escríbelas al revés<input class="corto" inputmode="numeric" autocomplete="off" maxlength="9"></label><button type="button" class="btn">Listo</button>`;
      const i = t.querySelector("input"); i.focus();
      const dicho = await new Promise((r) => { t.querySelector("button").onclick = () => r(i.value); i.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); r(i.value); } }; });
      const bien = dicho.replace(/\D/g, "") === c.reverse().join("");
      t.textContent = bien ? "Bien" : "No era esa"; await pausa(700);
      if (bien) { mejor = largo++; fallos = 0; } else fallos++;
    }
    caja.previousElementSibling.value = mejor; t.textContent = `Resultado: ${mejor} cifras al revés`; b.textContent = "Repetir"; b.hidden = false;
  },
  mas: async () => { filtro.n += 12; await repinta(); },
  verNivel: (b) => { filtro = { cat: "", nivel: b.dataset.nivel, equipo: "", n: 12, orden: "faltan", q: "" }; ir("estudios"); },
  interesa: async (b) => { if (!quien) return ir("entrar"); await llamar("interesa", { id: b.dataset.id }); await pintar(true); },
  preparado: async (b) => { await llamar("preparado", { id: b.dataset.id }); decir("Ya está en la cola de revisión."); await pintar(true); },
  otroGrupo: () => { ed.e.grupos.push({ nombre: "", pauta: "" }); pintaEditor(); document.getElementById(`e-grupos-${ed.e.grupos.length - 1}-nombre`)?.focus(); },
  salir: async (b) => { await llamar("salir", { id: b.dataset.id }); decir("Te has retirado y hemos borrado tus registros."); await pintar(true); },
  cerrar: async (b) => { await llamar("cerrar", { id: b.dataset.id }); decir("Estudio cerrado. El resultado ya es público."); await pintar(); },
  borrarEstudio: async (b) => { await llamar("borrarEstudio", { id: b.dataset.id }); await pintar(true); },
  borrarCuenta: async () => { await llamar("borrarCuenta"); quien = null; decir("Hemos borrado tu cuenta y tus datos."); ir("inicio"); },
  misDatos: async () => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify(await llamar("misDatos"), null, 2)], { type: "application/json" })), download: "mis-datos.json" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); decir("Descargado.");
  },
  pedirMedico: async (b) => { await llamar("pedirMedico", { id: b.dataset.id }); decir("Ahora solo puede abrirlo un médico."); await pintar(true); },
  pausar: async (b) => { await llamar("pausar", { id: b.dataset.id }); await pintar(true); },
  atender: async (b) => { await llamar("atender", { id: b.dataset.id }); await pintar(true); },
  fuera: async () => { await llamar("fuera"); quien = null; ir("inicio"); },
  semilla: async () => { decir(`Estudios cargados: ${await llamar("semilla")}.`); await pintar(true); },
  avanzar: async (b) => { adelanto += +b.dataset.n; recuerda.set("lp-adelanto", adelanto); await pintar(true); },
  reiniciar: async () => { db.reiniciar(); adelanto = 0; recuerda.set("lp-adelanto", null); recuerda.set("lp-borrador", null); ed = nuevo(); await sembrarDemo(db, "tu", Date.now()); decir("Demostración reiniciada."); await pintar(); },
  otroCorreo: async () => { correoPedido = ""; await pintar(); },
  csv: async (b) => {
    const { estudio: e, personas: ps } = await llamar("datosEstudio", { id: b.dataset.id });
    // Un texto que empieza por = + - @ se ejecutaría como fórmula en una hoja de cálculo.
    const c = (v) => { const s = typeof v === "string" && /^[=+\-@\t]/.test(v) ? "'" + v : String(v ?? ""); return `"${s.replaceAll('"', '""')}"`; };
    const ms = e.medidas.filter((m) => m.tipo !== "texto"), filas = [["persona", e.cruzado ? "opción" : "grupo", "momento", ...ms.map((m) => m.nombre), ...e.durante, "anotado al día siguiente", "veces corregido"], ...ps.flatMap((p) => p.registros.map((r) => [p.codigo, e.grupos[r.opcion]?.nombre ?? "", typeof r.dia === "number" ? r.dia + 1 : r.dia, ...ms.map((m) => r.valores[m.id]), ...e.durante.map((_, i) => (r.dia === "final" || r.cumple[i] === undefined ? "" : r.cumple[i] ? 1 : 0)), r.tarde ? 1 : 0, r.cambios]))];
    await copiar(filas.map((f) => f.map(c).join(",")).join("\n"), `Copiadas ${filas.length - 1} filas. Pégalas en una hoja de cálculo.`);
  },
  paso: (b) => { ed.paso = +b.dataset.n; pintaEditor(true); },
  anadir: (b) => { const l = b.dataset.l; if (ed.e[l].length < (l === "antes" ? 15 : 10)) ed.e[l].push(l === "antes" ? { pregunta: "", debe: true } : ""); pintaEditor(); document.getElementById(`e-${l}-${ed.e[l].length - 1}${l === "antes" ? "-pregunta" : ""}`)?.focus(); },
  quitar: (b) => { const l = ed.e[b.dataset.l], [x] = l.splice(+b.dataset.n, 1); if (x.principal) (l.find((m) => m.tipo !== "texto") ?? {}).principal = true; pintaEditor(); },
  medida: (b) => { const [nombre, tipo, min, max, unidad] = SUGERIDAS[+b.dataset.n] ?? ["", "escala", 1, 10, ""]; ed.e.medidas.push({ nombre, tipo, min, max, unidad, cuando: "diario", principal: false }); pintaEditor(); document.getElementById(`e-medidas-${ed.e.medidas.length - 1}-nombre`)?.focus(); },
  usarTam: () => { const n = +document.getElementById("tam").dataset.n; if (n) { ed.e.plazas = Math.max(10, n); pintaEditor(); } },
  borrador: async () => { await llamar("guardarEstudio", { id: ed.id, estudio: ed.e }); recuerda.set("lp-borrador", null); ed = nuevo(); decir("Borrador guardado en tu panel."); ir("mi-panel"); },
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
  incidencia: async (f, d) => { await llamar("incidencia", { id: f.dataset.id, texto: d.get("texto"), grave: d.get("grave") === "on" }); decir("Gracias. Lo leeremos cuanto antes."); await pintar(true); },
  opinar: async (f, d) => { await llamar("opinar", { texto: d.get("texto"), idioma: IDIOMA }); f.reset(); decir("Gracias por tu opinión."); },
  proponer: async (f, d) => { if (!quien) return ir("entrar"); await llamar("proponer", { texto: d.get("texto"), idioma: IDIOMA }); decir("Propuesta añadida, con tu voto."); await pintar(true); },
  apuntarse: async (f, d) => {
    const e = await llamar("estudio", { id: f.dataset.id }), respuestas = e.antes.map((_, i) => d.get("r" + i) === "si"), no = motivos(e, d.get("edad"), respuestas);
    if (no.length) { f.querySelector(".error").innerHTML = `<p><b>Este estudio no es para ti ahora mismo.</b> No cumples esto:</p>${li(no)}<p>Es por tu seguridad o para que los datos se puedan comparar. <a href="#estudios">Mira otros estudios</a>.</p>`; return; }
    await llamar("apuntarse", { id: e.id, edad: +d.get("edad"), respuestas, consiento: d.get("consiento") === "on", idioma: IDIOMA, zona: Intl.DateTimeFormat().resolvedOptions().timeZone });
    decir("Ya estás dentro. Anota tu primer día."); ir("mi-panel");
  },
  registrar: async (f, d) => {
    const dia = isNaN(f.dataset.dia) ? f.dataset.dia : +f.dataset.dia, valores = {}, cumple = [...f.querySelectorAll("input[type=checkbox]")].map((c) => c.checked);
    for (const [k, v] of d) if (/^m\d+$/.test(k)) { const b = f.querySelector(`[name="${k}"]`).dataset.base; valores[k] = b ? aBase(v, b, d.get("u-" + k)) : v; }
    try { await llamar("registrar", { id: f.dataset.id, dia, valores, cumple }); }
    catch (e) { if (e.codigo === "valor") e.detalle = (await llamar("estudio", { id: f.dataset.id })).medidas.find((m) => m.id === e.detalle)?.nombre; throw e; }
    decir("Guardado. Gracias."); await pintar(true);
  },
  codigo: async (f, d) => { await llamar("codigo", { email: d.get("email"), idioma: IDIOMA }); correoPedido = d.get("email"); await pintar(); document.getElementById("codigo")?.focus(); },
  entrar: async (f, d) => { await llamar("entrar", { email: correoPedido, codigo: d.get("codigo"), mayor: d.get("mayor") === "on" }); correoPedido = ""; quien = await llamar("yo"); if (pendiente) { const v = pendiente; pendiente = null; await llamar("predecir", v); decir("Voto guardado."); return ir("estudio-" + v.id); } deRuta(location.hash.slice(1)) === "entrar" ? ir("mi-panel") : await pintar(); },
  revisar: async (f, d, b) => { await llamar("revisar", { id: f.dataset.id, aprobar: b.value === "si", nota: d.get("nota") }); decir(b.value === "si" ? "Aprobado. Ya busca participantes." : "Devuelto con tu nota."); await pintar(true); },
  crear: async () => {
    if (ed.paso < 4) { ed.paso++; return pintaEditor(true); }
    await llamar("guardarEstudio", { id: ed.id, estudio: ed.e, enviar: true, declaro: true });
    recuerda.set("lp-borrador", null); ed = nuevo(); decir("Enviado. Lo revisaremos antes de abrirlo."); ir("mi-panel");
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
const TITULOS = { inicio: "", estudios: "Estudios", resultados: "Resultados", crear: "Crear estudio", "mi-panel": "Mi panel", seguridad: "Seguridad", privacidad: "Tus datos", entrar: "Entrar", revision: "Revisión", opina: "Danos tu opinión" };
const NOMBRE = document.querySelector(".top b").textContent;
const ir = (r) => { if (location.hash === "#" + aRuta(r)) return pintar(); location.hash = aRuta(r); };
let turno = 0;
async function pintar(quieto) {
  const mio = ++turno, r = deRuta(decodeURIComponent(location.hash.slice(1))) || "inicio";
  const [, base, id] = /^(estudio|participar|gestion|crear)-(.+)$/.exec(r) ?? [, r === "ideas" ? "inicio" : r];
  let x;
  try { x = base === "entrar" ? (quien ? (ir("mi-panel"), "") : entrada()) : Object.hasOwn(vistas, base) ? await vistas[base](id) : null; if (x === null) throw new Fallo("no-existe"); }
  catch (e) { x = banda("", `<h1>No se puede mostrar</h1><p>${h(mensaje(e))}</p><p><a class="btn" href="#estudios">Ver los estudios</a></p>`); }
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
