// Borrado automático, una vez al día. Los plazos son los que promete «Tus datos»: si cambian aquí, hay que cambiarlos allí.
import { acciones } from "../public/app/servicio.js";
const MES = 30.5 * 864e5;
export const PLAZOS = { datosTrasCerrar: 12 * MES, cuentaSinUso: 24 * MES, opiniones: 12 * MES, bitacora: 24 * MES };

export async function limpieza(DB, db, ahora) {
  await DB.batch([
    DB.prepare("DELETE FROM codigos WHERE caduca < ?").bind(ahora),
    DB.prepare("DELETE FROM sesiones WHERE caduca < ?").bind(ahora),
    DB.prepare("DELETE FROM limites WHERE caduca < ?").bind(ahora),
    DB.prepare("DELETE FROM bitacora WHERE fecha < ?").bind(ahora - PLAZOS.bitacora),
    DB.prepare("DELETE FROM docs WHERE tipo = 'opinion' AND creado < ?").bind(ahora - PLAZOS.opiniones),
  ]);
  // Estudio cerrado hace un año: queda el resultado de grupo y se borra lo que anotó cada persona.
  for (const e of await db.list("estudio")) if (e.estado === "cerrado" && e.fin && e.fin < ahora - PLAZOS.datosTrasCerrar && !e.depurado) {
    await DB.prepare("DELETE FROM docs WHERE padre = ? AND tipo IN ('participacion', 'registro', 'incidencia')").bind(e.id).run();
    await db.put("estudio", e.id, { ...e, depurado: true }, { usuario: e.autor });
  }
  const { results } = await DB.prepare("SELECT id FROM usuarios WHERE visto < ? LIMIT 50").bind(ahora - PLAZOS.cuentaSinUso).all();
  for (const u of results) await acciones.borrarCuenta({ db, yo: u.id, ahora });
}
