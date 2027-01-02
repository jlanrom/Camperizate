// Cifrado propio, además del que aplica Cloudflare al disco. Sin el secreto CLAVE_DATOS no se lee ningún correo ni ningún dato de salud.
const te = new TextEncoder(), td = new TextDecoder();
const a64 = (b) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const de64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
let guardado = {};

export async function cofre(secreto) {
  if (guardado.secreto === secreto && guardado.c) return guardado.c;
  let bruto;
  try { bruto = de64(String(secreto ?? "").trim()); } catch { bruto = []; }
  if (bruto.length !== 32) throw new Error("CLAVE_DATOS tiene que ser una clave de 32 bytes en base64");
  const madre = await crypto.subtle.importKey("raw", bruto, "HKDF", false, ["deriveKey"]);
  const deriva = (info, alg, usos) => crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: te.encode(info) }, madre, alg, false, usos);
  const [cifra, firma] = await Promise.all([deriva("cifrado", { name: "AES-GCM", length: 256 }, ["encrypt", "decrypt"]), deriva("huella", { name: "HMAC", hash: "SHA-256", length: 256 }, ["sign"])]);
  const c = {
    /** `sitio` ata el texto a su fila: copiado en otra, no se abre. */
    async cierra(texto, sitio) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const x = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(sitio) }, cifra, te.encode(texto)));
      return `c1.${a64(iv)}.${a64(x)}`;
    },
    async abre(t, sitio) {
      const [, iv, x] = t.split(".");
      return td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(iv), additionalData: te.encode(sitio) }, cifra, de64(x)));
    },
    huella: async (t) => a64(new Uint8Array(await crypto.subtle.sign("HMAC", firma, te.encode(t)))),
  };
  guardado = { secreto, c };
  return c;
}
