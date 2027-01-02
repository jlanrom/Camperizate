import { ABIERTO } from "./config.js";
import { acciones, Fallo } from "../public/app/servicio.js";
import { estudiosBase } from "../public/app/semilla.js";
import { almacenD1 } from "./almacen-d1.js";
import { cofre } from "./cofre.js";
import { limpieza } from "./limpieza.js";

const json = (estado, cuerpo, cabeceras = {}) => Response.json(cuerpo, { status: estado, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff", ...cabeceras } });
const correo = (v) => { const e = String(v ?? "").trim().toLowerCase(); return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null; };
const hash = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const HORA = 36e5, MES = 30 * 24 * HORA;
const galleta = (v, s) => ({ "set-cookie": `sesion=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${s}` });
const lista = (v) => String(v ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);
// Estas acciones abren datos de participantes o cambian lo que otros ven: queda escrito quién las hizo.
const ANOTADAS = new Set(["datosEstudio", "cerrar", "revisar", "pedirMedico", "preparado", "pausar", "mesa", "atender", "semilla"]);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/") {
      // Español para quien lo tiene como primer idioma; inglés para el resto del mundo.
      const es = /^\s*(es|ca|gl|eu)\b/i.test(req.headers.get("accept-language") ?? "");
      return new Response(null, { status: 302, headers: { location: es ? "/es/" : "/en/", vary: "accept-language" } });
    }
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (req.method !== "POST") return json(405, { error: "metodo" });
    if (req.headers.get("origin") !== url.origin) return json(403, { error: "origen" });
    if (!ABIERTO) return json(503, { error: "demostracion" });
    let d;
    try {
      const t = await req.text();
      if (t.length > 40000) return json(413, { error: "datos" });
      d = JSON.parse(t);
    } catch { /* se rechaza abajo */ }
    if (!d || typeof d !== "object") return json(400, { error: "datos" });
    try {
      return await api(url.pathname.slice(5), d, req, env, await cofre(env.CLAVE_DATOS));
    } catch (e) {
      if (e instanceof Fallo) return json(e.codigo === "sin-sesion" ? 401 : e.codigo === "muchos" ? 429 : 400, { error: e.codigo, detalle: e.detalle });
      console.error(url.pathname, e.message); // Nunca el contenido de la petición.
      return json(500, { error: "servidor" });
    }
  },
  async scheduled(_, env) {
    if (ABIERTO) await limpieza(env.DB, almacenD1(env.DB, await cofre(env.CLAVE_DATOS)), Date.now());
  },
};

async function api(ruta, d, req, env, caja) {
  const ip = req.headers.get("cf-connecting-ip") ?? "";
  if (ruta === "codigo") return pedirCodigo(d, env, caja, ip);
  if (ruta === "entrar") return entrar(d, env, caja, ip);

  const ahora = Date.now(), ficha = /(?:^|;\s*)sesion=([\w-]+)/.exec(req.headers.get("cookie") ?? "")?.[1];
  const s = ficha && (await env.DB.prepare("SELECT u.id, u.correo FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.hash = ? AND s.caduca > ?").bind(await hash(ficha), ahora).first());
  const email = s ? await caja.abre(s.correo, `usuario/${s.id}`) : null;
  const medico = lista(env.MEDICO_EMAILS).includes(email), admin = medico || lista(env.ADMIN_EMAILS).includes(email);
  if (ruta === "yo") return json(200, { ok: s ? { email, admin, medico } : null });
  if (ruta === "fuera") {
    if (ficha) await env.DB.prepare("DELETE FROM sesiones WHERE hash = ?").bind(await hash(ficha)).run();
    return json(200, { ok: true }, galleta("", 0));
  }
  const ctx = { db: almacenD1(env.DB, caja), yo: s?.id ?? null, admin, medico, ahora };
  const anota = () => ANOTADAS.has(ruta) && env.DB.prepare("INSERT INTO bitacora VALUES (?, ?, ?, ?)").bind(ahora, ctx.yo, ruta, String(d.id ?? "").slice(0, 120) || null).run();
  if (ruta === "semilla") { // Carga los estudios de partida: los listos entran en revisión; los que están en preparación se ven, pero no admiten gente.
    if (!admin) throw new Fallo("sin-permiso");
    let n = 0;
    for (const e of estudiosBase()) if (await ctx.db.put("estudio", e.id, { ...e, estado: e.estado ?? "revision", autor: s.id, creado: ahora }, { usuario: s.id, nuevo: true })) n++;
    await anota();
    return json(200, { ok: n });
  }
  if (!Object.hasOwn(acciones, ruta)) return json(404, { error: "no-existe" });
  if (ruta === "opinar") await limite(env, caja, `opinar ${ip}`, 5);
  if (ruta === "misDatos") d = { ...d, email };
  const ok = (await acciones[ruta](ctx, d)) ?? true;
  await anota();
  if (ruta === "incidencia") await avisaEquipo(env, d.grave === true);
  return json(200, { ok });
}

/** Como mucho `max` veces por hora. Guarda una huella, no la dirección IP ni el correo. */
async function limite(env, caja, quien, max) {
  const ahora = Date.now(), tramo = Math.floor(ahora / HORA);
  const f = await env.DB.prepare("INSERT INTO limites VALUES (?, 1, ?) ON CONFLICT (clave) DO UPDATE SET n = n + 1 RETURNING n").bind(await caja.huella(`limite ${tramo} ${quien}`), (tramo + 1) * HORA).first();
  if (f.n > max) throw new Fallo("muchos");
}

const manda = (env, to, subject, text) => fetch("https://api.resend.com/emails", {
  method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ from: env.REMITENTE, to, subject, text }),
});

/** El correo no cuenta nada de la persona ni del estudio: para leerlo hay que entrar. Si falla el envío, el aviso ya está guardado. */
async function avisaEquipo(env, grave) {
  const a = [...new Set([...lista(env.MEDICO_EMAILS), ...lista(env.ADMIN_EMAILS)])];
  if (!a.length || !env.RESEND_API_KEY || !env.REMITENTE) return;
  try {
    const r = await manda(env, a, grave ? "URGENTE: un participante avisa de un problema" : "Un participante avisa de un problema", "Entra en la web, abre Revisión y léelo.\n");
    if (!r.ok) console.error("aviso al equipo", r.status);
  } catch (e) { console.error("aviso al equipo", e.message); }
}

async function pedirCodigo(d, env, caja, ip) {
  const email = correo(d.email), ahora = Date.now();
  if (!email) throw new Fallo("email");
  if (!env.RESEND_API_KEY || !env.REMITENTE) return json(503, { error: "correo" });
  const clave = await caja.huella(`correo ${email}`);
  const previo = await env.DB.prepare("SELECT enviado FROM codigos WHERE email = ?").bind(clave).first();
  if (previo && ahora - previo.enviado < 60000) throw new Fallo("espera");
  await limite(env, caja, `codigo ${ip}`, 30);
  await limite(env, caja, `codigo ${email}`, 6);
  const en = d.idioma === "en";
  const codigo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  await env.DB.prepare("INSERT OR REPLACE INTO codigos (email, hash, caduca, enviado, intentos) VALUES (?, ?, ?, ?, 0)").bind(clave, await caja.huella(`codigo ${email} ${codigo}`), ahora + 6e5, ahora).run();
  const r = await manda(env, [email], en ? `Your code: ${codigo}` : `Tu código: ${codigo}`, en ? `Your sign-in code is ${codigo}. It expires in 10 minutes.\n\nIf you did not ask for it, ignore this email.` : `Tu código para entrar es ${codigo}. Caduca en 10 minutos.\n\nSi no lo has pedido tú, ignora este correo.`);
  return r.ok ? json(200, { ok: true }) : json(502, { error: "correo" });
}

async function entrar(d, env, caja, ip) {
  const email = correo(d.email), ahora = Date.now();
  if (!email || d.mayor !== true) throw new Fallo("datos");
  await limite(env, caja, `entrar ${ip}`, 60);
  const clave = await caja.huella(`correo ${email}`);
  // Suma el intento antes de comparar, para que no se puedan probar códigos en paralelo.
  const c = await env.DB.prepare("UPDATE codigos SET intentos = intentos + 1 WHERE email = ? AND caduca > ? AND intentos < 5 RETURNING hash").bind(clave, ahora).first();
  if (!c || c.hash !== (await caja.huella(`codigo ${email} ${String(d.codigo ?? "").trim()}`))) throw new Fallo("codigo");
  await env.DB.prepare("DELETE FROM codigos WHERE email = ?").bind(clave).run();
  const nuevo = crypto.randomUUID();
  await env.DB.prepare("INSERT OR IGNORE INTO usuarios VALUES (?, ?, ?, ?, ?)").bind(nuevo, clave, await caja.cierra(email, `usuario/${nuevo}`), new Date(ahora).toISOString(), ahora).run();
  const u = await env.DB.prepare("UPDATE usuarios SET visto = ? WHERE email = ? RETURNING id").bind(ahora, clave).first();
  // Quien puede ver datos de otros entra de nuevo cada 12 horas.
  const ficha = crypto.randomUUID() + crypto.randomUUID(), dura = [...lista(env.ADMIN_EMAILS), ...lista(env.MEDICO_EMAILS)].includes(email) ? 12 * HORA : MES;
  await env.DB.prepare("INSERT INTO sesiones VALUES (?, ?, ?)").bind(await hash(ficha), u.id, ahora + dura).run();
  return json(200, { ok: true }, galleta(ficha, dura / 1000));
}
