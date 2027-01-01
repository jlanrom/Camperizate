import { ABIERTO, VERSION, PAISES } from "./config.js";
import { acciones, Fallo } from "../public/app/servicio.js";
import { estudiosBase } from "../public/app/semilla.js";
import { almacenD1 } from "./almacen-d1.js";

const json = (estado, cuerpo, cabeceras = {}) => Response.json(cuerpo, { status: estado, headers: { "cache-control": "no-store", ...cabeceras } });
const correo = (v) => { const e = String(v ?? "").trim().toLowerCase(); return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null; };
const hash = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const MES = 30 * 864e5;
const galleta = (v, s) => ({ "set-cookie": `sesion=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${s}` });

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
      return await api(url.pathname.slice(5), d, req, env);
    } catch (e) {
      if (e instanceof Fallo) return json(e.codigo === "sin-sesion" ? 401 : 400, { error: e.codigo, detalle: e.detalle });
      console.error(url.pathname, e.message);
      return json(500, { error: "servidor" });
    }
  },
};

async function api(ruta, d, req, env) {
  if (ruta === "lista-espera") return listaEspera(d, env);
  if (ruta === "codigo") return pedirCodigo(d, env);
  if (ruta === "entrar") return entrar(d, env);

  const ahora = Date.now(), ficha = /(?:^|;\s*)sesion=([\w-]+)/.exec(req.headers.get("cookie") ?? "")?.[1];
  const s = ficha && (await env.DB.prepare("SELECT u.id, u.email FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.hash = ? AND s.caduca > ?").bind(await hash(ficha), ahora).first());
  const admin = !!s && String(env.ADMIN_EMAILS ?? "").toLowerCase().split(/[\s,]+/).includes(s.email);
  if (ruta === "yo") return json(200, { ok: s ? { email: s.email, admin } : null });
  if (ruta === "fuera") {
    if (ficha) await env.DB.prepare("DELETE FROM sesiones WHERE hash = ?").bind(await hash(ficha)).run();
    return json(200, { ok: true }, galleta("", 0));
  }
  const ctx = { db: almacenD1(env.DB), yo: s?.id ?? null, admin, ahora };
  if (ruta === "semilla") { // Carga los estudios de partida: los listos entran en revisión médica; los que están en preparación se ven, pero no admiten gente.
    if (!admin) throw new Fallo("sin-permiso");
    let n = 0;
    for (const e of estudiosBase()) if (await ctx.db.put("estudio", e.id, { ...e, estado: e.estado ?? "revision", autor: s.id, creado: ahora }, { usuario: s.id, nuevo: true })) n++;
    return json(200, { ok: n });
  }
  if (!Object.hasOwn(acciones, ruta)) return json(404, { error: "no-existe" });
  return json(200, { ok: (await acciones[ruta](ctx, d)) ?? true });
}

async function pedirCodigo(d, env) {
  const email = correo(d.email), ahora = Date.now();
  if (!email) throw new Fallo("email");
  if (!env.RESEND_API_KEY || !env.REMITENTE) return json(503, { error: "correo" });
  const previo = await env.DB.prepare("SELECT enviado FROM codigos WHERE email = ?").bind(email).first();
  if (previo && ahora - previo.enviado < 60000) throw new Fallo("espera");
  const en = d.idioma === "en";
  const codigo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  await env.DB.prepare("INSERT OR REPLACE INTO codigos (email, hash, caduca, enviado, intentos) VALUES (?, ?, ?, ?, 0)").bind(email, await hash(email + codigo), ahora + 6e5, ahora).run();
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.REMITENTE, to: [email], subject: en ? `Your code: ${codigo}` : `Tu código: ${codigo}`, text: en ? `Your sign-in code is ${codigo}. It expires in 10 minutes.\n\nIf you did not ask for it, ignore this email.` : `Tu código para entrar es ${codigo}. Caduca en 10 minutos.\n\nSi no lo has pedido tú, ignora este correo.` }),
  });
  return r.ok ? json(200, { ok: true }) : json(502, { error: "correo" });
}

async function entrar(d, env) {
  const email = correo(d.email), ahora = Date.now();
  if (!email || d.mayor !== true) throw new Fallo("datos");
  // Suma el intento antes de comparar, para que no se puedan probar códigos en paralelo.
  const c = await env.DB.prepare("UPDATE codigos SET intentos = intentos + 1 WHERE email = ? AND caduca > ? AND intentos < 5 RETURNING hash").bind(email, ahora).first();
  if (!c || c.hash !== (await hash(email + String(d.codigo ?? "").trim()))) throw new Fallo("codigo");
  await env.DB.prepare("DELETE FROM codigos WHERE email = ?").bind(email).run();
  await env.DB.prepare("INSERT OR IGNORE INTO usuarios VALUES (?, ?, ?)").bind(crypto.randomUUID(), email, new Date(ahora).toISOString()).run();
  const u = await env.DB.prepare("SELECT id FROM usuarios WHERE email = ?").bind(email).first();
  const ficha = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sesiones WHERE caduca < ?").bind(ahora),
    env.DB.prepare("INSERT INTO sesiones VALUES (?, ?, ?)").bind(await hash(ficha), u.id, ahora + MES),
  ]);
  return json(200, { ok: true }, galleta(ficha, MES / 1000));
}

async function listaEspera(d, env) {
  if (d.web) return json(200, { ok: true }); // campo trampa: solo lo rellenan los robots
  const email = correo(d.email);
  if (!email) throw new Fallo("email");
  if (!PAISES.includes(d.pais) || !["es", "en"].includes(d.idioma)) throw new Fallo("datos");
  if (d.mayor !== true || d.consiente !== true) throw new Fallo("consentimiento");
  // Si ya estaba, la respuesta es la misma: no revelamos quién está en la lista.
  await env.DB.prepare("INSERT OR IGNORE INTO lista_espera VALUES (?, ?, ?, ?, ?)").bind(email, d.pais, d.idioma, VERSION, new Date().toISOString()).run();
  return json(200, { ok: true });
}
