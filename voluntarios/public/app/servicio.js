// Reglas de la plataforma. El mismo código corre en el navegador (demostración) y en el Worker (servicio real).
// Cada acción recibe (ctx, datos); ctx = { db, yo, admin, ahora }.

export const MIN_GRUPO = 5; // Con menos personas por grupo no se publica ninguna media: podría identificar a alguien.
export const VERSION_CONSENTIMIENTO = "2026-12-26";
export const CATEGORIAS = { frio: "Frío", comida: "Comida", sueno: "Sueño", deporte: "Deporte", mente: "Mente", luz: "Luz y sol", corazon: "Corazón y azúcar", dolor: "Dolor", otro: "Otros" };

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
export const totalDias = (e) => e.basal + e.duracion;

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
    const tipo = ["numero", "escala", "sino", "texto", "reaccion"].includes(m.tipo) ? m.tipo : "escala";
    const ayuda = txt(m.ayuda, 240);
    if (tipo === "reaccion") return { id: "m" + i, nombre: txt(m.nombre, 120), ayuda, tipo, min: 100, max: 2000, unidad: "ms", cuando: ["diario", "extremos", "final"].includes(m.cuando) ? m.cuando : "diario", principal: !!m.principal };
    const min = tipo === "sino" ? 0 : num(m.min, -1e5, 1e5, tipo === "escala" ? 1 : 0);
    return { id: "m" + i, nombre: txt(m.nombre, 120), ayuda, tipo, min, max: tipo === "sino" ? 1 : num(m.max, -1e5, 1e5, tipo === "escala" ? 10 : 1000),
      unidad: txt(m.unidad, 20), cuando: ["diario", "extremos", "final"].includes(m.cuando) ? m.cuando : "diario", principal: !!m.principal };
  });
  return {
    titulo: txt(e.titulo, 110), gancho: txt(e.gancho, 260), categoria: CATEGORIAS[e.categoria] ? e.categoria : "otro",
    evidencia: txt(e.evidencia, 600), fuentes: lista(e.fuentes, 4).map((f) => ({ nombre: txt(f.nombre, 80), url: enlace(f.url) })).filter((f) => f.url),
    tipo: azar ? "azar" : "observacional",
    hipotesis: azar ? txt(e.hipotesis, 300) : "", utilidad: txt(e.utilidad, 400),
    minima: num(e.minima, 0, 1e5, 0), desviacion: num(e.desviacion, 0, 1e5, 0), mejor: e.mejor === "menos" ? "menos" : "mas",
    grupos: lista(e.grupos, azar ? 2 : 1).map((g) => ({ nombre: txt(g.nombre, 60), pauta: txt(g.pauta, 300) })),
    basal: ent(e.basal, 0, 7, 3), duracion: ent(e.duracion, 3, 28, 14), plazas: ent(e.plazas, 10, 5000, 60), minutos: ent(e.minutos, 1, 60, 2),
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
  n(e.grupos.length === (e.tipo === "azar" ? 2 : 1) && e.grupos.every((g) => g.nombre && g.pauta), 1, "Di qué hace cada grupo.");
  n(e.medidas.length && e.medidas.every((m) => m.nombre), 2, "Añade al menos una medida y ponles nombre a todas.");
  n(e.medidas.every((m) => m.tipo === "texto" || m.max > m.min), 2, "En cada medida, el máximo tiene que ser mayor que el mínimo.");
  const p = e.medidas.filter((m) => m.principal);
  n(p.length === 1 && p[0].tipo !== "texto", 2, "Marca una sola medida principal. No puede ser un texto libre.");
  n(e.antes.length, 3, "Pon al menos una condición para participar.");
  n(e.parar.length >= 10, 3, "Explica cuándo debe parar una persona.");
  if (e.hipotesis) {
    const ok = e.minima > 0 && e.desviacion > 0;
    n(ok, 1, "Una hipótesis necesita la mejora mínima que importa y cuánto varía la gente.");
    n(!ok || e.plazas >= 2 * muestra(e.minima, e.desviacion), 1, "Con tan poca gente no se puede comprobar la hipótesis. Usa el número calculado.");
  }
  n(e.edadMax >= e.edadMin, 3, "La edad máxima no puede ser menor que la mínima.");
  return f;
}

const SENALES = [
  [/medicament|medicaci|fármaco|farmaco|pastilla|antibi[oó]tic|insulina|ozempic|semaglutid|hormona|testosterona/i, "Menciona medicación. La plataforma no prueba medicamentos ni cambios de tratamiento."],
  [/suplement|creatina|melatonina|vitamina|mg\/|dosis|cbd|cannabis|alcohol|nicotina/i, "Menciona suplementos o sustancias. No se prueban dosis."],
  [/hielo|inmersi[oó]n|bañ\w+ fr|agua helada|apnea|hiperventil/i, "El frío intenso y aguantar la respiración pueden causar desmayos o arritmias. Solo se admite observar a quien ya lo practica."],
  [/ayun|sin comer|detox|calor[ií]as/i, "Los ayunos prolongados no se admiten. Excluye los trastornos de la conducta alimentaria y la diabetes."],
  [/sol\b|solar|broncea|uva\b|sauna/i, "Incluye protección frente a quemaduras y golpes de calor."],
  [/marat|máxim|maxim|extrem|hasta el fallo/i, "El ejercicio extremo no se admite."],
  [/dejar de dormir|privaci[oó]n de sueño|no dormir/i, "No se admite quitar horas de sueño."],
];
/** Avisos de seguridad para quien crea y para quien revisa. No sustituyen la revisión médica. */
export function avisos(e) {
  const t = [e.titulo, ...e.grupos.flatMap((g) => [g.nombre, g.pauta]), ...e.durante].join(" · ");
  const a = SENALES.filter(([r]) => r.test(t)).map(([, m]) => m);
  if (e.edadMin < 55 && !e.antes.some((r) => /embaraz/i.test(r.pregunta))) a.push("No preguntas por el embarazo antes de participar.");
  if (!e.antes.some((r) => /enfermedad|diagn[oó]stic|m[eé]dic/i.test(r.pregunta))) a.push("No preguntas por enfermedades antes de participar.");
  return a;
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
export const plazasPara = (diferencia, desviacion) => Math.ceil((2 * muestra(diferencia, desviacion)) / 0.8);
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
export function valorPersona(e, regs) {
  const p = e.medidas.find((m) => m.principal), v = (r) => r?.valores?.[p.id];
  const ok = (x) => typeof x === "number";
  if (p.cuando !== "diario") {
    const fin = v(regs.find((r) => r.dia === "final")), ini = v(regs.find((r) => r.dia === "inicio"));
    return !ok(fin) ? null : p.cuando === "extremos" ? (ok(ini) ? fin - ini : null) : fin;
  }
  const dias = regs.filter((r) => typeof r.dia === "number" && ok(v(r)));
  const antes = dias.filter((r) => r.dia < e.basal).map(v), pauta = dias.filter((r) => r.dia >= e.basal).map(v);
  if (pauta.length < e.duracion / 2 || (e.basal && !antes.length)) return null;
  return media(pauta) - (e.basal ? media(antes) : 0);
}

/** personas: [{ grupo, regs }]. Compara según el grupo asignado, no según lo que cada uno cumplió. */
export function calcular(e, personas) {
  const g = e.grupos.map((_, i) => personas.filter((p) => p.grupo === i).map((p) => valorPersona(e, p.regs)).filter((x) => x !== null));
  const p = e.medidas.find((m) => m.principal);
  const r = { medida: p.nombre, unidad: p.unidad, empezaron: personas.length, validos: g.map((x) => x.length),
    cambio: p.cuando === "extremos" || (p.cuando === "diario" && e.basal > 0) };
  if (g.some((x) => x.length < MIN_GRUPO)) return { ...r, suficiente: false };
  r.medias = g.map(media);
  let dif, error, gl;
  if (g.length === 2) {
    const [a, b] = g.map((x) => vari(x) / x.length);
    dif = r.medias[0] - r.medias[1]; error = Math.sqrt(a + b);
    gl = error ? (a + b) ** 2 / (a ** 2 / (g[0].length - 1) + b ** 2 / (g[1].length - 1)) : 1;
  } else { dif = r.medias[0]; error = Math.sqrt(vari(g[0]) / g[0].length); gl = g[0].length - 1; }
  const margen = error ? t975(gl) * error : 0;
  return { ...r, suficiente: true, dif, bajo: dif - margen, alto: dif + margen, claro: dif - margen > 0 || dif + margen < 0 };
}

// ---------- Acciones ----------
const PUBLICOS = ["abierto", "cerrado"];
const id = () => crypto.randomUUID();
const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "") || "estudio";

async function traer(ctx, eid, { mio = false } = {}) {
  const e = await ctx.db.get("estudio", String(eid ?? ""));
  const autor = !!ctx.yo && e?.autor === ctx.yo;
  exige(e && (mio ? autor : PUBLICOS.includes(e.estado) || autor || ctx.admin), "no-existe");
  return e;
}
// `ejemplo` solo existe en la demostración: son plazas ocupadas ficticias. En el servicio real cuenta la base de datos.
const publico = (ctx, e, n = 0) => { const { autor, ejemplo = 0, ...r } = e; return { ...r, mio: !!ctx.yo && autor === ctx.yo, inscritos: n + ejemplo }; };
const personasDe = async (ctx, eid) => {
  const [ps, rs] = await Promise.all([ctx.db.list("participacion", { padre: eid }), ctx.db.list("registro", { padre: eid })]);
  const por = {};
  for (const r of rs) (por[r.persona] ??= []).push(r);
  return ps.map((p) => ({ ...p, regs: por[p.persona] ?? [] }));
};
const miParte = (e, p, ahora) => {
  const dia = diaDe(p, ahora), { usuario, persona, ...r } = p;
  // El grupo se revela al acabar los días de partida, para que no cambie lo que se anota en ellos.
  return { ...r, dia, grupo: dia >= e.basal ? p.grupo : null };
};
const yo = (ctx) => exige(ctx.yo, "sin-sesion");
const admin = (ctx) => exige(ctx.admin, "sin-permiso");

export const acciones = {
  async estudios(ctx) {
    const [es, n, mias] = await Promise.all([ctx.db.list("estudio"), ctx.db.contar("participacion"), ctx.yo ? ctx.db.list("participacion", { usuario: ctx.yo }) : []]);
    const en = new Set(mias.map((p) => p.estudio));
    return es.filter((e) => PUBLICOS.includes(e.estado)).map((e) => ({ ...publico(ctx, e, n[e.id]), dentro: en.has(e.id) }));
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
    return { ...r, parte: p ? miParte(e, p, ctx.ahora) : null, voto: voto?.opcion ?? null, votos };
  },

  async predecir(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id);
    exige([0, 1, 2].includes(d.opcion) && e.tipo === "azar" && e.estado === "abierto", "datos");
    await ctx.db.put("prediccion", `${e.id}:${ctx.yo}`, { opcion: d.opcion }, { padre: e.id, usuario: ctx.yo });
  },

  async apuntarse(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "abierto", "cerrado");
    exige(e.autor !== ctx.yo, "es-tuyo");
    // Las respuestas se comprueban y no se guardan: basta con saber que cumple.
    const no = motivos(e, d.edad, lista(d.respuestas, 15));
    exige(!no.length, "no-cumple", no);
    exige(d.consiento === true, "consentimiento");
    const ps = await ctx.db.list("participacion", { padre: e.id });
    exige(ps.length + (e.ejemplo ?? 0) < e.plazas, "completo");
    // Sorteo equilibrado: al azar entre los grupos que van con menos gente.
    const n = e.grupos.map((_, i) => ps.filter((p) => p.grupo === i).length), min = Math.min(...n);
    const libres = n.flatMap((x, i) => (x === min ? [i] : []));
    const p = { estudio: e.id, usuario: ctx.yo, persona: id(), codigo: "P-" + id().slice(0, 6).toUpperCase(), grupo: libres[crypto.getRandomValues(new Uint32Array(1))[0] % libres.length],
      inicio: ctx.ahora, zona: txt(d.zona, 60) || "Europe/Madrid", consentimiento: { version: VERSION_CONSENTIMIENTO, fecha: new Date(ctx.ahora).toISOString() } };
    exige(await ctx.db.put("participacion", `${e.id}:${ctx.yo}`, p, { padre: e.id, usuario: ctx.yo, nuevo: true }), "ya-dentro");
  },

  async panel(ctx) {
    yo(ctx);
    const ps = await ctx.db.list("participacion", { usuario: ctx.yo });
    return Promise.all(ps.map(async (p) => {
      const e = await ctx.db.get("estudio", p.estudio);
      const regs = (await ctx.db.list("registro", { padre: p.estudio })).filter((r) => r.persona === p.persona);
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
    const toca = e.medidas.filter((m) => (ex ? m.cuando === "extremos" || (d.dia === "final" && m.cuando === "final") : m.cuando === "diario"));
    const valores = {};
    for (const m of toca) {
      const v = d.valores?.[m.id];
      if (m.tipo === "texto") { valores[m.id] = txt(v, 300); continue; }
      exige(v !== "" && v != null && Number.isFinite(Number(v)) && Number(v) >= m.min && Number(v) <= m.max, "valor", m.nombre);
      valores[m.id] = Number(v);
    }
    const reglas = d.dia === "final" ? e.alFinal : !ex && d.dia >= e.basal ? e.durante : [];
    const cumple = reglas.map((_, i) => d.cumple?.[i] === true);
    await ctx.db.put("registro", `${p.persona}:${d.dia}`, { persona: p.persona, dia: d.dia, valores, cumple }, { padre: e.id });
  },

  async salir(ctx, d) {
    yo(ctx);
    const clave = `${String(d.id)}:${ctx.yo}`, p = await ctx.db.get("participacion", clave);
    exige(p, "no-existe");
    for (const r of await ctx.db.list("registro", { padre: p.estudio })) if (r.persona === p.persona) await ctx.db.del("registro", `${p.persona}:${r.dia}`);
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

  async datosEstudio(ctx, d) { // Para quien lo creó: datos sin nombre ni correo.
    yo(ctx);
    const e = await traer(ctx, d.id, { mio: true }), ps = await personasDe(ctx, e.id);
    return { estudio: publico(ctx, e, ps.length), personas: ps.map((p) => ({ codigo: p.codigo, grupo: p.grupo, dia: Math.min(diaDe(p, ctx.ahora), totalDias(e)), registros: p.regs.map(({ persona, ...r }) => r) })) };
  },

  async cerrar(ctx, d) {
    yo(ctx);
    const e = await traer(ctx, d.id, { mio: true });
    exige(e.estado === "abierto", "cerrado");
    // Se publica siempre, salga lo que salga.
    await ctx.db.put("estudio", e.id, { ...e, estado: "cerrado", resultado: calcular(e, await personasDe(ctx, e.id)) }, { usuario: e.autor });
  },

  async cola(ctx) { admin(ctx); return (await ctx.db.list("estudio")).filter((e) => e.estado === "revision").map((e) => ({ ...publico(ctx, e), avisos: avisos(e) })); },

  async revisar(ctx, d) {
    admin(ctx);
    const e = await traer(ctx, d.id);
    exige(e.estado === "revision", "no-editable");
    const nota = txt(d.nota, 600);
    exige(d.aprobar === true || nota.length >= 10, "nota");
    await ctx.db.put("estudio", e.id, { ...e, estado: d.aprobar ? "abierto" : "rechazado", nota }, { usuario: e.autor });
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
    await ctx.db.put("idea", i, { id: i, texto }, { usuario: ctx.yo });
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
    for (const e of await ctx.db.list("estudio", { usuario: ctx.yo })) {
      if (PUBLICOS.includes(e.estado)) await ctx.db.put("estudio", e.id, { ...e, autor: null }, {});
      else await ctx.db.del("estudio", e.id);
    }
    await ctx.db.olvidar(ctx.yo);
  },
};
