import { ABIERTO, VERSION, PAISES } from "./config.js";

const json = (estado, cuerpo) => Response.json(cuerpo, { status: estado, headers: { "cache-control": "no-store" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/") {
      // Primer idioma preferido del navegador: español o, para el resto, inglés.
      const es = /^\s*(es|ca|gl|eu)\b/i.test(req.headers.get("accept-language") || "es");
      return new Response(null, { status: 302, headers: { location: es ? "/es/" : "/en/", vary: "accept-language" } });
    }
    if (url.pathname === "/api/apuntarse") return apuntarse(req, env, url);
    return env.ASSETS.fetch(req);
  },
};

async function apuntarse(req, env, url) {
  if (req.method !== "POST") return json(405, { error: "metodo" });
  if (req.headers.get("origin") !== url.origin) return json(403, { error: "origen" });
  if (!ABIERTO) return json(503, { error: "cerrado" });
  let d;
  try {
    d = JSON.parse((await req.text()).slice(0, 2000));
  } catch {
    return json(400, { error: "datos" });
  }
  if (!d || typeof d !== "object") return json(400, { error: "datos" });
  if (d.web) return json(200, { ok: true }); // campo trampa: solo lo rellenan los robots
  const email = String(d.email || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "email" });
  if (!PAISES.includes(d.pais) || !["es", "en"].includes(d.idioma)) return json(400, { error: "datos" });
  if (d.mayor !== true || d.consiente !== true) return json(400, { error: "consentimiento" });
  try {
    // Si ya estaba, la respuesta es la misma: no revelamos quién está en la lista.
    await env.DB.prepare("INSERT OR IGNORE INTO lista_espera VALUES (?, ?, ?, ?, ?)")
      .bind(email, d.pais, d.idioma, VERSION, new Date().toISOString()).run();
  } catch (error) {
    console.error("lista_espera", error.message);
    return json(500, { error: "servidor" });
  }
  return json(200, { ok: true });
}
