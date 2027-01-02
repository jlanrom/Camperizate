// Reglas de la plataforma. El mismo código corre en el navegador (demostración) y en el Worker (servicio real).
// Cada acción recibe (ctx, datos); ctx = { db, yo, admin, ahora }.

export const MIN_GRUPO = 5; // Con menos personas por grupo no se publica ninguna media: podría identificar a alguien.
export const VERSION_CONSENTIMIENTO = "2027-01-02"; // Cambiar si cambia la casilla de consentimiento o «Tus datos».
export const CATEGORIAS = { frio: "Frío", comida: "Comida", sueno: "Sueño", deporte: "Deporte", mente: "Mente", luz: "Luz y sol", corazon: "Corazón y azúcar", dolor: "Dolor", resfriado: "Resfriados", boca: "Dientes y boca", habitos: "Hábitos", concentracion: "Concentración", otro: "Otros" };
export const EQUIPOS = { nada: "", reloj: "Necesitas reloj de sueño o actividad", glucosa: "Necesitas sensor de glucosa", otro: "Necesitas un aparato de medida" };

export class Fallo extends Error {
  constructor(codigo, detalle) { super(codigo); this.codigo = codigo; this.detalle = detalle; }
}
const exige = (cond, codigo, detalle) => { if (!cond) throw new Fallo(codigo, detalle); };

// ---------- Fechas ----------
const fecha = (ms, zona) => {
  try { return new Intl.DateTimeFormat("sv-SE", { timeZone: zona }).format(ms); }
  catch { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ms); }
};
export const diaDe = (p, ahora) => Math.round((Date.parse(fecha(ahora, p.zona)) - Date.parse(fecha(p.inicio, p.zona))) / 864e5);

// ---------- Etapas ----------
// En un estudio cruzado cada persona prueba todas las opciones: `duracion` días cada una, `ciclos` vueltas y `descanso` días entre etapas.
const etapas = (e) => (e.cruzado ? e.grupos.length * e.ciclos : 1);
export const totalDias = (e) => e.basal + etapas(e) * e.duracion + (etapas(e) - 1) * (e.cruzado ? e.descanso : 0);
/** Órdenes que se sortean. Con cuatro opciones, cada una pasa por cada puesto y sigue a cada otra una vez. */
export const ordenes = (e) => (!e.cruzado ? e.grupos.map((_, i) => [i]) : { 2: [[0, 1], [1, 0]], 3: [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], 4: [[0, 1, 3, 2], [1, 2, 0, 3], [2, 3, 1, 0], [3, 0, 2, 1]] }[e.grupos.length]);
/** Qué opción toca ese día (null en el punto de partida y en los descansos) y si es el último de la etapa. */
export function etapaDe(e, sorteo, dia) {
  const d = dia - e.basal;
  if (d < 0 || dia >= totalDias(e)) return { opcion: null, ultimo: false };
  if (!e.cruzado) return { opcion: sorteo, ultimo: d === e.duracion - 1 };
  const largo = e.duracion + e.descanso, en = d % largo, orden = ordenes(e)[sorteo];
  return { opcion: en < e.duracion ? orden[Math.floor(d / largo) % orden.length] : null, ultimo: en === e.duracion - 1 };
}
const CUANDO = ["diario", "etapa", "extremos", "final"];
/** Medidas y condiciones que tocan un día o en un momento («inicio», «final»). */
export function tocaEn(e, sorteo, dia) {
  if (dia === "inicio" || dia === "final") return { medidas: e.medidas.filter((m) => m.cuando === "extremos" || (dia === "final" && m.cuando === "final")), reglas: dia === "final" ? e.alFinal : [] };
  const { opcion, ultimo } = etapaDe(e, sorteo, dia), partida = dia < e.basal;
  return { medidas: e.medidas.filter((m) => (m.cuando === "diario" && (partida || opcion !== null)) || (m.cuando === "etapa" && ultimo)), reglas: opcion === null ? [] : e.durante };
}

// ---------- Validación ----------
const txt = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const num = (v, min, max, def) => { const x = Number(v); return v === "" || v == null || !Number.isFinite(x) ? def : Math.min(max, Math.max(min, x)); };
const ent = (...a) => Math.round(num(...a));
const lista = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const enlace = (u) => (/^https:\/\/[^\s"'<>]+$/.test(String(u ?? "").trim()) ? String(u).trim().slice(0, 300) : "");

/** Deja solo los campos conocidos, con límites. Nada que envíe el cliente se guarda sin pasar por aquí. */
export function limpiar(e = {}) {
  const azar = e.tipo !== "observacional";
  const medidas = lista(e.medidas, 8).map((m, i) => {
    const tipo = ["numero", "escala", "sino", "texto", "reaccion", "memoria"].includes(m.tipo) ? m.tipo : "escala";
    const ayuda = txt(m.ayuda, 240);
    const cuando = CUANDO.includes(m.cuando) ? m.cuando : "diario";
    if (tipo === "reaccion" || tipo === "memoria") return { id: "m" + i, nombre: txt(m.nombre, 120), ayuda, tipo, ...(tipo === "memoria" ? { min: 0, max: 9, unidad: "cifras" } : { min: 100, max: 2000, unidad: "ms" }), cuando, principal: !!m.principal };
    const min = tipo === "sino" ? 0 : num(m.min, -1e5, 1e5, tipo === "escala" ? 1 : 0);
    return { id: "m" + i, nombre: txt(m.nombre, 120), ayuda, tipo, min, max: tipo === "sino" ? 1 : num(m.max, -1e5, 1e5, tipo === "escala" ? 10 : 1000),
      unidad: txt(m.unidad, 20), cuando, principal: !!m.principal };
  });
  const cruzado = azar && e.cruzado === true, grupos = lista(e.grupos, azar ? 4 : 1).map((g) => ({ nombre: txt(g.nombre, 60), pauta: txt(g.pauta, 300) }));
  return {
    idioma: e.idioma === "en" ? "en" : "es", titulo: txt(e.titulo, 110), gancho: txt(e.gancho, 260), categoria: CATEGORIAS[e.categoria] ? e.categoria : "otro",
    evidencia: txt(e.evidencia, 600), fuentes: lista(e.fuentes, 4).map((f) => ({ nombre: txt(f.nombre, 80), url: enlace(f.url) })).filter((f) => f.url),
    tipo: azar ? "azar" : "observacional",
    hipotesis: azar ? txt(e.hipotesis, 300) : "", utilidad: txt(e.utilidad, 400),
    minima: num(e.minima, 0, 1e5, 0), desviacion: num(e.desviacion, 0, 1e5, 0), mejor: e.mejor === "menos" ? "menos" : "mas",
    grupos, cruzado, ciclos: cruzado ? ent(e.ciclos, 1, 10, 1) : 1, descanso: cruzado ? ent(e.descanso, 0, 14, 0) : 0,
    desde: ent(e.desde, 0, 90, 0), equipo: Object.hasOwn(EQUIPOS, e.equipo) ? e.equipo : "nada", necesita: txt(e.necesita, 300),
    basal: ent(e.basal, 0, 7, 3), duracion: ent(e.duracion, 1, 180, 14), plazas: ent(e.plazas, 10, 5000, 60), minutos: ent(e.minutos, 1, 120, 2),
    edadMin: ent(e.edadMin, 18, 99, 18), edadMax: ent(e.edadMax, 18, 99, 75),
    medidas,
    antes: lista(e.antes, 15).map((r) => ({ pregunta: txt(r.pregunta, 200), debe: r.debe === true || r.debe === "si" })).filter((r) => r.pregunta),
    durante: lista(e.durante, 10).map((t) => txt(t, 200)).filter(Boolean),
    alFinal: lista(e.alFinal, 10).map((t) => txt(t, 200)).filter(Boolean),
    parar: txt(e.parar, 400), limites: txt(e.limites, 400),
  };
}

/** Lo que falta para poder enviar a revisión: [paso, mensaje]. */
export function faltas(e) {
  const f = [], n = (c, paso, m) => c || f.push([paso, m]);
  n(e.titulo.length >= 12, 0, "Escribe la pregunta con al menos 12 letras.");
  n(e.gancho.length >= 20, 0, "Explica en una o dos frases por qué interesa.");
  n((e.tipo === "azar" ? e.grupos.length >= 2 : e.grupos.length === 1) && e.grupos.every((g) => g.nombre && g.pauta), 1, "Di qué hace cada grupo.");
  n(e.desde < e.duracion, 1, "Los días que no cuentan tienen que ser menos que los de la pauta.");
  n(e.medidas.length && e.medidas.every((m) => m.nombre), 2, "Añade al menos una medida y ponles nombre a todas.");
  n(e.medidas.every((m) => m.tipo === "texto" || m.max > m.min), 2, "En cada medida, el máximo tiene que ser mayor que el mínimo.");
  const p = e.medidas.filter((m) => m.principal);
  n(p.length === 1 && p[0].tipo !== "texto", 2, "Marca una sola medida principal. No puede ser un texto libre.");
  n(!e.cruzado || !p.length || ["diario", "etapa"].includes(p[0].cuando), 2, "Si cada persona prueba todas las opciones, la medida principal se anota cada día o al acabar cada etapa.");
  n(e.antes.length, 3, "Pon al menos una condición para participar.");
  n(e.parar.length >= 10, 3, "Explica cuándo debe parar una persona.");
  if (e.hipotesis) {
    const ok = e.minima > 0 && e.desviacion > 0;
    n(ok, 1, "Una hipótesis necesita la mejora mínima que importa y cuánto varía la gente.");
    n(!ok || e.plazas >= terminan(e), 1, "Con tan poca gente no se puede comprobar la hipótesis. Usa el número calculado.");
  }
  n(e.edadMax >= e.edadMin, 3, "La edad máxima no puede ser menor que la mínima.");
  return f;
}

const SENALES = [
  [/medicament|medicaci|fármaco|farmaco|pastilla|antibi[oó]tic|insulina|ozempic|semaglutid|hormon|testosteron|medication|medicine|\bdrugs?\b|\bpills?\b|insulin|\bssri|statin/i, "Menciona medicación. La plataforma no prueba medicamentos ni cambios de tratamiento."],
  [/suplement|creatina|melatonina|vitamina|mg\/|dosis|cbd|cannabis|alcohol|nicotin|supplement|creatine|melatonin|vitamin|\bdos(e|age)|psilocybin|microdos|kratom/i, "Menciona suplementos o sustancias. No se prueban dosis."],
  [/hielo|inmersi[oó]n|bañ\w+ fr|agua helada|apnea|hiperventil|\bice\b|cold plunge|cold water immersion|breath.?hold|hyperventilat/i, "El frío intenso y aguantar la respiración pueden causar desmayos o arritmias. Solo se admite observar a quien ya lo practica."],
  [/ayun|sin comer|detox|calor[ií]as|\bfast(ing|s)?\b|calorie|skip\w* meal/i, "Los ayunos prolongados no se admiten. Excluye los trastornos de la conducta alimentaria y la diabetes."],
  [/sol\b|solar|broncea|uva\b|sauna|\bsun\b|sunlight|sunbath|tanning/i, "Incluye protección frente a quemaduras y golpes de calor."],
  [/marat|máxim|maxim|extrem|hasta el fallo|max(imal)? effort|to failure|ultramarathon/i, "El ejercicio extremo no se admite."],
  [/dejar de dormir|privaci[oó]n de sueño|no dormir|sleep depriv|all.?nighter|stay\w* awake all/i, "No se admite quitar horas de sueño."],
];
/** Avisos de seguridad para quien crea y para quien revisa. No sustituyen la revisión médica. */
export function avisos(e) {
  const t = [e.titulo, ...e.grupos.flatMap((g) => [g.nombre, g.pauta]), ...e.durante].join(" · ");
  const a = SENALES.filter(([r]) => r.test(t)).map(([, m]) => m);
  if (e.edadMin < 55 && !e.antes.some((r) => /embaraz|pregnan/i.test(r.pregunta))) a.push("No preguntas por el embarazo antes de participar.");
  if (!e.antes.some((r) => /enfermedad|diagn[oó]s|m[eé]dic|disease|illness|condition/i.test(r.pregunta))) a.push("No preguntas por enfermedades antes de participar.");
  return a;
}

// Temas que tocan el cuerpo o una enfermedad. Lo demás son rutinas: lo puede abrir el equipo.
const CON_MEDICO = new Set(["frio", "comida", "deporte", "luz", "corazon", "dolor", "resfriado", "boca"]);
const DELICADO = /presi[oó]n arterial|tensi[oó]n arterial|glucosa|az[uú]car en sangre|dolor|depresi|ansiedad|trauma|preocupaci|suicid|conducta alimentaria|embaraz|diabet|insomni|apnea|lesi[oó]n|operaci|blood pressure|glucose|blood sugar|\bpain|depress|anxi|eating disorder|pregnan|insomnia|injur|surgery/i;
const RIESGO = /coraz|card[ií]ac|arritm|epilep|tensi[oó]n baja|heart|arrhythm|low blood pressure/i; // Si hay que dejar fuera a estas personas, hay un riesgo que valorar.
/** Un médico tiene que aprobarlo si toca la salud. Ante la duda sale que sí, y el equipo puede pedirlo siempre; quitarlo, no. */
export function necesitaMedico(e) {
  const t = [e.titulo, e.hipotesis, ...e.grupos.flatMap((g) => [g.nombre, g.pauta]), ...e.medidas.map((m) => m.nombre)].join(" · ");
  return e.pideMedico === true || CON_MEDICO.has(e.categoria) || ["glucosa", "otro"].includes(e.equipo) || DELICADO.test(t) || e.antes.some((r) => !r.debe && RIESGO.test(r.pregunta)) || SENALES.some(([r]) => r.test(t));
}
/** Huella de las reglas: si alguien las cambiara después de abrir, no coincidiría. */
async function huella(e) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(limpiar(e))));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** Motivos por los que una persona no puede participar. Vacío si cumple todo. */
export function motivos(e, edad, respuestas = []) {
  const m = [], a = Number(edad);
  if (!(a >= e.edadMin && a <= e.edadMax)) m.push(`Este estudio es para personas de ${e.edadMin} a ${e.edadMax} años.`);
  e.antes.forEach((r, i) => { if (respuestas[i] !== r.debe) m.push(r.pregunta); });
  return m;
}

/** Personas por grupo para detectar una diferencia (80 % de potencia, 5 % de error). */
export const muestra = (diferencia, desviacion) => Math.ceil(15.7 * (desviacion / diferencia) ** 2 + 1);

/** Plazas para que terminen suficientes, contando con que un 20 % lo deja. */
export const plazasPara = (e) => Math.ceil(terminan(e) / 0.8);
/** Personas que tienen que terminar. En un cruzado bastan menos: cada una se compara consigo misma. */
export function terminan(e) { return e.cruzado ? Math.ceil(7.85 * (e.desviacion / e.minima) ** 2 + 2) : Math.max(2, e.grupos.length) * muestra(e.minima, e.desviacion); }
export const riguroso = (e) => e.tipo === "azar" && !!e.hipotesis && e.minima > 0;

/** Veredicto de un estudio con hipótesis, según la regla fijada antes de empezar. Grupo A frente a grupo B. */
export function conclusion(e, r) {
  if (!riguroso(e) || !r.suficiente) return null;
  const s = e.mejor === "menos" ? -1 : 1, mejora = s * r.dif, [bajo, alto] = [s * r.bajo, s * r.alto].sort((a, b) => a - b);
  return alto < 0 ? "peor" : bajo > 0 && mejora >= e.minima ? "ayuda" : alto < e.minima ? "poco" : bajo > 0 ? "ayuda-poco" : "duda";
}

// ---------- Resultados ----------
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const vari = (v) => { const m = media(v); return v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1); };
const t975 = (gl) => { const z = 1.959964, z3 = z ** 3, z5 = z ** 5; return z + (z3 + z) / (4 * gl) + (5 * z5 + 16 * z3 + 3 * z) / (96 * gl * gl); };

/** Valor de una persona en la medida principal: el cambio respecto a su punto de partida, si lo hay. */
export function valorPersona(e, regs, sorteo = 0) {
  const p = e.medidas.find((m) => m.principal), v = (r) => r?.valores?.[p.id];
  const ok = (x) => typeof x === "number";
  if (p.cuando !== "diario") {
    const fin = v(regs.find((r) => r.dia === "final")), ini = v(regs.find((r) => r.dia === "inicio"));
    return !ok(fin) ? null : p.cuando === "extremos" ? (ok(ini) ? fin - ini : null) : fin;
  }
  const dias = regs.filter((r) => typeof r.dia === "number" && ok(v(r)));
  if (p.cuando === "etapa" || e.cruzado) {
    // Media de cada opción. Hace falta haber anotado al menos la mitad de lo que tocaba en cada una de las dos que se comparan.
    const hay = e.grupos.map(() => 0), suyos = e.grupos.map(() => []), anotado = new Map(dias.map((r) => [r.dia, v(r)]));
    for (let d = e.basal; d < totalDias(e); d++) {
      const { opcion, ultimo } = etapaDe(e, sorteo, d);
      if (opcion === null || (p.cuando === "etapa" && !ultimo)) continue;
      hay[opcion]++; if (anotado.has(d)) suyos[opcion].push(anotado.get(d));
    }
    const m = suyos.map((x, i) => (hay[i] && x.length >= hay[i] / 2 ? media(x) : null));
    return !e.cruzado ? m[sorteo] : m[0] === null || m[1] === null ? null : m;
  }
  const antes = dias.filter((r) => r.dia < e.basal).map(v), desde = e.desde ?? 0, pauta = dias.filter((r) => r.dia >= e.basal + desde).map(v);
  if (pauta.length < (e.duracion - desde) / 2 || (e.basal && !antes.length)) return null;
  return media(pauta) - (e.basal ? media(antes) : 0);
}

/** personas: [{ grupo, regs }]. Compara según el grupo asignado, no según lo que cada uno cumplió. */
export function calcular(e, personas) {
  if (e.cruzado) return calcularCruzado(e, personas);
  const g = e.grupos.map((_, i) => personas.filter((p) => p.grupo === i).map((p) => valorPersona(e, p.regs, p.grupo)).filter((x) => x !== null));
  const p = e.medidas.find((m) => m.principal);
  const r = { medida: p.nombre, unidad: p.unidad, empezaron: personas.length, validos: g.map((x) => x.length),
    cambio: p.cuando === "extremos" || (p.cuando === "diario" && e.basal > 0) };
  if (g.some((x) => x.length < MIN_GRUPO)) return { ...r, suficiente: false };
  r.medias = g.map(media);
  let dif, error, gl;
  if (g.length > 1) { // Con más de dos grupos, la comparación principal es siempre A frente a B.
    const [a, b] = g.slice(0, 2).map((x) => vari(x) / x.length);
    dif = r.medias[0] - r.medias[1]; error = Math.sqrt(a + b);
    gl = error ? (a + b) ** 2 / (a ** 2 / (g[0].length - 1) + b ** 2 / (g[1].length - 1)) : 1;
  } else { dif = r.medias[0]; error = Math.sqrt(vari(g[0]) / g[0].length); gl = g[0].length - 1; }
  return { ...r, suficiente: true, ...intervalo(dif, error, gl) };
}
const intervalo = (dif, error, gl) => { const m = error ? t975(gl) * error : 0; return { dif, bajo: dif - m, alto: dif + m, claro: dif - m > 0 || dif + m < 0 }; };

/** Cada persona se compara consigo misma: opción A menos opción B. */
function calcularCruzado(e, personas) {
  const v = personas.map((p) => valorPersona(e, p.regs, p.grupo)).filter(Boolean), p = e.medidas.find((m) => m.principal);
  const r = { medida: p.nombre, unidad: p.unidad, empezaron: personas.length, validos: [v.length], cruzado: true, cambio: false };
  if (v.length < MIN_GRUPO) return { ...r, suficiente: false };
  const difs = v.map((m) => m[0] - m[1]);
  const medias = e.grupos.map((_, i) => { const x = v.map((m) => m[i]).filter((y) => y !== null); return x.length >= MIN_GRUPO ? media(x) : null; });
  return { ...r, medias, suficiente: true, ...intervalo(media(difs), Math.sqrt(vari(difs) / v.length), v.length - 1) };
}

// ---------- Acciones ----------
const PUBLICOS = ["abierto", "cerrado", "preparacion", "descartado"];
const id = () => crypto.randomUUID();
const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "") || "estudio";

async function traer(ctx, eid, { mio = false } = {}) {
  const e = await ctx.db.get("estudio", String(eid ?? ""));
  const autor = !!ctx.yo && e?.autor === ctx.yo;
  exige(e && (mio ? autor || (mio === "equipo" && ctx.admin) : PUBLICOS.includes(e.estado) || autor || ctx.admin), "no-existe");
  return e;
}
// `ejemplo` solo existe en la demostración: son plazas ocupadas ficticias. En el servicio real cuenta la base de datos.
const publico = (ctx, e, n = 0) => { const { autor, ejemplo = 0, pideMedico, depurado, ...r } = e; return { ...r, mio: !!ctx.yo && autor === ctx.yo, inscritos: n + ejemplo }; };
const personasDe = async (ctx, eid) => {
  const [ps, rs] = await Promise.all([ctx.db.list("participacion", { padre: eid }), ctx.db.list("registro", { padre: eid })]);
  const por = {};
  for (const r of rs) (por[r.persona] ??= []).push(r);
  return ps.map((p) => ({ ...p, regs: por[p.persona] ?? [] }));
};
const miParte = (e, p, ahora) => {
  const dia = diaDe(p, ahora), { usuario, persona, ...r } = p;
  if (e.cruzado) { // Solo se enseña lo de hoy y lo de mañana, no el orden entero.
    const ve = (d) => (dia >= e.basal ? etapaDe(e, p.grupo, d).opcion : null);
    return { ...r, dia, grupo: ve(dia), manana: ve(dia + 1) };
  }
  // El grupo se revela al acabar los días de partida, para que no cambie lo que se anota en ellos.
  return { ...r, dia, grupo: dia >= e.basal ? p.grupo : null };
};
const yo = (ctx) => exige(ctx.yo, "sin-sesion");
const admin = (ctx) => exige(ctx.admin, "sin-permiso");
const suyos = (ctx, p) => ctx.db.list("registro", { prefijo: p.persona + ":" });

export const acciones = {
  async estudios(ctx) {
    const [es, n, mias, apoyos, mios] = await Promise.all([ctx.db.list("estudio"), ctx.db.contar("participacion"), ctx.yo ? ctx.db.list("participacion", { usuario: ctx.yo }) : [], ctx.db.contar("interes"), ctx.yo ? ctx.db.list("interes", { usuario: ctx.yo }) : []]);
    const en = new Set(mias.map((p) => p.estudio)), apoyo = new Set(mios.map((p) => p.estudio));
    return es.filter((e) => PUBLICOS.includes(e.estado)).map((e) => ({ ...publico(ctx, e, n[e.id]), dentro: en.has(e.id), ...(e.estado === "preparacion" && { interesados: (apoyos[e.id] ?? 0) + (e.ejemplo ?? 0), apoyo: apoyo.has(e.id) }) }));
  },

  async estudio(ctx, d) {
    const e = await traer(ctx, d.id), n = await ctx.db.contar("participacion", e.id);
    const p = ctx.yo && (await ctx.db.get("participacion", `${e.id}:${ctx.yo}`));
    const voto = ctx.yo && (await ctx.db.get("prediccion", `${e.id}:${ctx.yo}`));
    let votos = null;
    if (voto) { // Se enseña solo después de votar, para no influir.
      votos = [...(e.votosEjemplo ?? [0, 0, 0])];
      for (const v of await ctx.db.list("prediccion", { padre: e.id })) votos[v.opcion]++;
    }
    const { votosEjemplo, ...r } = publico(ctx, e, n[e.id]);
    if (e.estado === "preparacion") Object.assign(r, { interesados: ((await ctx.db.contar("interes", e.id))[e.id] ?? 0) + (e.ejemplo ?? 0), apoyo: !!(ctx.yo && (await ctx.db.get("interes", `${e.id}:${ctx.yo}`))) });
    return { ...r, parte: p ? miParte(e, p, ctx.ahora) : null, voto: voto?.opcion ?? null, votos };
  },

  async predecir(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id);
    exige([0, 1, 2].includes(d.opcion) && e.tipo === "azar" && ["abierto", "preparacion"].includes(e.estado), "datos");
    await ctx.db.put("prediccion", `${e.id}:${ctx.yo}`, { opcion: d.opcion }, { padre: e.id, usuario: ctx.yo });
  },

  async apuntarse(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "abierto" && !e.pausado, "cerrado");
    exige(e.autor !== ctx.yo, "es-tuyo");
    // Las respuestas se comprueban y no se guardan: basta con saber que cumple.
    const no = motivos(e, d.edad, lista(d.respuestas, 15));
    exige(!no.length, "no-cumple", no);
    exige(d.consiento === true, "consentimiento");
    const ps = await ctx.db.list("participacion", { padre: e.id });
    exige(ps.length + (e.ejemplo ?? 0) < e.plazas, "completo");
    // Sorteo equilibrado: al azar entre los grupos que van con menos gente.
    const n = ordenes(e).map((_, i) => ps.filter((p) => p.grupo === i).length), min = Math.min(...n);
    const libres = n.flatMap((x, i) => (x === min ? [i] : []));
    const p = { estudio: e.id, usuario: ctx.yo, persona: id(), codigo: "P-" + id().slice(0, 6).toUpperCase(), grupo: libres[crypto.getRandomValues(new Uint32Array(1))[0] % libres.length],
      inicio: ctx.ahora, zona: txt(d.zona, 60) || "Europe/Madrid", consentimiento: { version: VERSION_CONSENTIMIENTO, fecha: new Date(ctx.ahora).toISOString(), idioma: d.idioma === "en" ? "en" : "es" } };
    exige(await ctx.db.put("participacion", `${e.id}:${ctx.yo}`, p, { padre: e.id, usuario: ctx.yo, nuevo: true }), "ya-dentro");
  },

  async panel(ctx) {
    yo(ctx);
    const ps = await ctx.db.list("participacion", { usuario: ctx.yo });
    return Promise.all(ps.map(async (p) => {
      const e = await ctx.db.get("estudio", p.estudio);
      const regs = await suyos(ctx, p);
      return { estudio: publico(ctx, e), parte: miParte(e, p, ctx.ahora), registros: regs.map(({ persona, ...r }) => r) };
    }));
  },

  async registrar(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id), p = await ctx.db.get("participacion", `${e.id}:${ctx.yo}`);
    exige(p && e.estado === "abierto", "cerrado");
    const hoy = diaDe(p, ctx.ahora), fin = totalDias(e), ex = d.dia === "inicio" || d.dia === "final";
    if (d.dia === "inicio") exige(hoy <= Math.max(e.basal, 1), "fuera-de-plazo");
    else if (d.dia === "final") exige(hoy >= fin && hoy <= fin + 7, "fuera-de-plazo");
    else exige(Number.isInteger(d.dia) && d.dia >= 0 && d.dia < fin && d.dia <= hoy && d.dia >= hoy - 1, "fuera-de-plazo");
    const { medidas: toca, reglas } = tocaEn(e, p.grupo, d.dia);
    exige(ex || toca.length || reglas.length, "descanso");
    const valores = {};
    for (const m of toca) {
      const v = d.valores?.[m.id];
      if (m.tipo === "texto") { valores[m.id] = txt(v, 300); continue; }
      exige(v !== "" && v != null && Number.isFinite(Number(v)) && Number(v) >= m.min && Number(v) <= m.max, "valor", m.id);
      valores[m.id] = Number(v);
    }
    const cumple = reglas.map((_, i) => d.cumple?.[i] === true);
    // La hora la pone el servidor. `tarde`: se anotó de memoria, al día siguiente. `cambios`: veces que se corrigió.
    const k = `${p.persona}:${d.dia}`, viejo = await ctx.db.get("registro", k);
    await ctx.db.put("registro", k, { persona: p.persona, dia: d.dia, valores, cumple, hora: viejo?.hora ?? ctx.ahora, tarde: viejo?.tarde ?? (typeof d.dia === "number" && d.dia < hoy), cambios: viejo ? (viejo.cambios ?? 0) + 1 : 0 }, { padre: e.id });
  },

  async salir(ctx, d) {
    yo(ctx);
    const clave = `${String(d.id)}:${ctx.yo}`, p = await ctx.db.get("participacion", clave);
    exige(p, "no-existe");
    for (const r of await suyos(ctx, p)) await ctx.db.del("registro", `${p.persona}:${r.dia}`);
    // El aviso de un problema se queda, sin nada que lleve a la persona: puede proteger a las demás.
    for (const i of await ctx.db.list("incidencia", { usuario: ctx.yo })) if (i.estudio === p.estudio) await ctx.db.put("incidencia", i.id, { ...i, codigo: null }, { padre: i.estudio });
    await ctx.db.del("participacion", clave);
  },

  async guardarEstudio(ctx, d) {
    yo(ctx);
    const e = limpiar(d.estudio);
    let viejo = null;
    if (d.id) { viejo = await traer(ctx, d.id, { mio: true }); exige(["borrador", "rechazado"].includes(viejo.estado), "no-editable"); }
    if (d.enviar) { const f = faltas(e); exige(!f.length, "incompleto", f); exige(d.declaro === true, "declaracion"); }
    const eid = viejo?.id ?? `${slug(e.titulo)}-${id().slice(0, 5)}`;
    await ctx.db.put("estudio", eid, { ...e, id: eid, autor: ctx.yo, estado: d.enviar ? "revision" : "borrador", creado: viejo?.creado ?? ctx.ahora }, { usuario: ctx.yo });
    return { id: eid };
  },

  async misEstudios(ctx) {
    yo(ctx);
    const [es, n] = await Promise.all([ctx.db.list("estudio", { usuario: ctx.yo }), ctx.db.contar("participacion")]);
    return es.map((e) => publico(ctx, e, n[e.id]));
  },

  async borrarEstudio(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id, { mio: true });
    exige(["borrador", "rechazado", "revision"].includes(e.estado), "no-editable");
    await ctx.db.del("estudio", e.id);
  },

  /** Para quien lo creó y el equipo. Con el estudio abierto solo se ve quién va al día; los valores, al cerrarlo y con gente suficiente. Nunca los textos libres, que pueden identificar. */
  async datosEstudio(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id, { mio: "equipo" }), ps = await personasDe(ctx, e.id);
    const fin = e.estado === "cerrado" && ps.length >= MIN_GRUPO * ordenes(e).length, ve = e.medidas.filter((m) => m.tipo !== "texto").map((m) => m.id);
    const limpio = ({ dia, cumple, tarde = false, cambios = 0, valores }) => ({ dia, cumple, tarde, cambios, ...(fin && { valores: Object.fromEntries(ve.filter((k) => k in valores).map((k) => [k, valores[k]])) }) });
    return { estudio: publico(ctx, e, ps.length), conValores: fin, personas: ps.map((p) => ({ codigo: p.codigo, grupo: p.grupo, dia: Math.min(diaDe(p, ctx.ahora), totalDias(e)),
      registros: p.regs.map((r) => ({ ...limpio(r), opcion: e.cruzado ? (typeof r.dia === "number" ? etapaDe(e, p.grupo, r.dia).opcion : null) : p.grupo })) })) };
  },

  async cerrar(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id, { mio: "equipo" });
    exige(e.estado === "abierto", "cerrado");
    // Se publica siempre, salga lo que salga.
    await ctx.db.put("estudio", e.id, { ...e, estado: "cerrado", fin: ctx.ahora, resultado: calcular(e, await personasDe(ctx, e.id)) }, { usuario: e.autor });
  },

  async cola(ctx) { admin(ctx); return (await ctx.db.list("estudio")).filter((e) => e.estado === "revision").map((e) => ({ ...publico(ctx, e), avisos: avisos(e), medico: necesitaMedico(e) })); },

  async revisar(ctx, d) {
    admin(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "revision", "no-editable");
    const nota = txt(d.nota, 600), medico = necesitaMedico(e);
    exige(d.aprobar === true || nota.length >= 10, "nota");
    exige(d.aprobar !== true || !medico || ctx.medico, "falta-medico");
    const abre = d.aprobar === true && { aprobado: { por: ctx.medico ? "medico" : "equipo", fecha: ctx.ahora, huella: await huella(e) } };
    await ctx.db.put("estudio", e.id, { ...e, estado: abre ? "abierto" : "rechazado", nota, ...abre }, { usuario: e.autor });
  },

  /** El equipo duda: a partir de aquí solo lo puede abrir un médico. */
  async pedirMedico(ctx, d) {
    admin(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "revision", "no-editable");
    await ctx.db.put("estudio", e.id, { ...e, pideMedico: true }, { usuario: e.autor });
  },

  /** Parar un estudio abierto: no entra nadie más y a quien está dentro se le pide que lo deje. */
  async pausar(ctx, d) {
    admin(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "abierto", "cerrado");
    exige(!e.pausado || !necesitaMedico(e) || ctx.medico, "falta-medico"); // Parar puede cualquiera del equipo; reanudar, quien podría abrirlo.
    await ctx.db.put("estudio", e.id, { ...e, pausado: !e.pausado }, { usuario: e.autor });
  },

  async incidencia(ctx, d) {
    yo(ctx);
    const p = await ctx.db.get("participacion", `${String(d.id)}:${ctx.yo}`), texto = txt(d.texto, 600);
    exige(p, "no-existe"); exige(texto.length >= 5, "corto");
    exige((await ctx.db.list("incidencia", { usuario: ctx.yo })).length < 30, "muchos");
    const i = id();
    await ctx.db.put("incidencia", i, { id: i, estudio: p.estudio, codigo: p.codigo, grave: d.grave === true, texto, fecha: ctx.ahora, atendida: false }, { padre: p.estudio, usuario: ctx.yo });
  },

  async opinar(ctx, d) { // Sin cuenta y sin guardar quién es.
    const texto = txt(d.texto, 1000), i = id();
    exige(texto.length >= 5, "corto");
    await ctx.db.put("opinion", i, { id: i, texto, idioma: d.idioma === "en" ? "en" : "es", fecha: ctx.ahora });
  },

  /** Lo que el equipo mira cada día. */
  async mesa(ctx) {
    admin(ctx);
    const [is, os, es, n] = await Promise.all([ctx.db.list("incidencia"), ctx.db.list("opinion"), ctx.db.list("estudio"), ctx.db.contar("participacion")]);
    return { incidencias: is.sort((a, b) => a.atendida - b.atendida || b.grave - a.grave || b.fecha - a.fecha), opiniones: os.sort((a, b) => b.fecha - a.fecha).slice(0, 100), abiertos: es.filter((e) => e.estado === "abierto").map((e) => publico(ctx, e, n[e.id])) };
  },
  async atender(ctx, d) {
    admin(ctx);
    const i = await ctx.db.get("incidencia", String(d.id)); exige(i, "no-existe");
    // Conserva el dueño, para que salga en la descarga de sus datos.
    const duena = i.codigo && (await ctx.db.list("participacion", { padre: i.estudio })).find((p) => p.codigo === i.codigo);
    await ctx.db.put("incidencia", i.id, { ...i, atendida: true }, { padre: i.estudio, usuario: duena ? duena.usuario : null });
  },

  /** Copia de todo lo que hay de una persona (derechos de acceso y portabilidad). */
  async misDatos(ctx, d) {
    yo(ctx);
    const de = (t) => ctx.db.list(t, { usuario: ctx.yo }), [ps, es, is, vs, ap, pr, av] = await Promise.all(["participacion", "estudio", "idea", "voto", "interes", "prediccion", "incidencia"].map(de));
    return { correo: d.email ?? "", fecha: new Date(ctx.ahora).toISOString(),
      participaciones: await Promise.all(ps.map(async (p) => ({ ...miParte(await ctx.db.get("estudio", p.estudio), p, ctx.ahora), registros: (await suyos(ctx, p)).map(({ persona, ...r }) => r) }))),
      avisos: av, estudiosCreados: es.map((e) => publico(ctx, e)), ideas: is, votos: vs, apoyos: ap, pronosticos: pr };
  },

  /** Un estudio en preparación pasa a revisión cuando ya tiene lo que le faltaba. */
  async preparado(ctx, d) {
    admin(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "preparacion", "no-editable");
    await ctx.db.put("estudio", e.id, { ...e, estado: "revision" }, { usuario: e.autor });
  },

  async interesa(ctx, d) { // Apoyo a un estudio en preparación: sirve para enseñar a un socio cuánta gente lo espera.
    yo(ctx);
    const e = await traer(ctx, d.id), k = `${e.id}:${ctx.yo}`;
    exige(e.estado === "preparacion", "cerrado");
    if (await ctx.db.get("interes", k)) await ctx.db.del("interes", k);
    else await ctx.db.put("interes", k, { estudio: e.id }, { padre: e.id, usuario: ctx.yo });
  },

  async ideas(ctx) {
    const [is, n, mios] = await Promise.all([ctx.db.list("idea"), ctx.db.contar("voto"), ctx.yo ? ctx.db.list("voto", { usuario: ctx.yo }) : []]);
    const v = new Set(mios.map((x) => x.idea));
    return is.map(({ ejemplo = 0, usuario, ...i }) => ({ ...i, votos: (n[i.id] ?? 0) + ejemplo, votada: v.has(i.id) })).sort((a, b) => b.votos - a.votos);
  },

  async proponer(ctx, d) {
    yo(ctx);
    const texto = txt(d.texto, 140);
    exige(texto.length >= 10, "corta");
    exige((await ctx.db.list("idea", { usuario: ctx.yo })).length < 20, "demasiadas");
    const i = id();
    await ctx.db.put("idea", i, { id: i, texto, idioma: d.idioma === "en" ? "en" : "es" }, { usuario: ctx.yo });
    await acciones.votar(ctx, { id: i });
  },

  async votar(ctx, d) {
    yo(ctx);
    const i = await ctx.db.get("idea", String(d.id)); exige(i, "no-existe");
    const k = `${i.id}:${ctx.yo}`;
    if (await ctx.db.get("voto", k)) await ctx.db.del("voto", k);
    else await ctx.db.put("voto", k, { idea: i.id }, { padre: i.id, usuario: ctx.yo });
  },

  async borrarCuenta(ctx) {
    yo(ctx);
    for (const p of await ctx.db.list("participacion", { usuario: ctx.yo })) await acciones.salir(ctx, { id: p.estudio });
    for (const v of await ctx.db.list("voto", { usuario: ctx.yo })) await ctx.db.del("voto", `${v.idea}:${ctx.yo}`);
    for (const v of await ctx.db.list("interes", { usuario: ctx.yo })) await ctx.db.del("interes", `${v.estudio}:${ctx.yo}`);
    for (const e of await ctx.db.list("estudio", { usuario: ctx.yo })) {
      if (PUBLICOS.includes(e.estado)) await ctx.db.put("estudio", e.id, { ...e, autor: null }, {});
      else await ctx.db.del("estudio", e.id);
    }
    await ctx.db.olvidar(ctx.yo);
  },
};
