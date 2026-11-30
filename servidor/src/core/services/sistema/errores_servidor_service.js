import { createHash } from "node:crypto";
import { QueryTypes } from "sequelize";
import { sequelize, DB_SCHEMA } from "../../database/sequelize.js";
import { ErrorServidor } from "../../models/index.js";
import { obtenerOFallar } from "../common/consultas.js";

// Registro de errores inesperados (ERR, docs/specs/core/errores.md). Solo escribe cuando hay un error y solo lee
// cuando alguien abre la pantalla: nada periódico (Neon cobra mientras la base está despierta).

/** Cuántos errores distintos se guardan como máximo; al pasarse se van los resueltos y los más viejos. */
export const MAXIMO_ERRORES = 200;
const TABLA = `"${DB_SCHEMA}"."error_servidor"`;
const recortar = (texto, largo) => String(texto ?? "").slice(0, largo);

/** La ruta sin datos de nadie: sin la consulta (?…) y con los números como :id (así /pedidos/7 y /pedidos/8 son uno). */
export const rutaSinDatos = (url) => String(url ?? "").split("?")[0].replace(/\/\d+(?=\/|$)/g, "/:id") || "/";

/** Lo que se guarda de un error: nunca el body ni la consulta, que pueden traer claves o datos personales. */
export function datosDelError(error, req = {}) {
  const metodo = recortar(req.method || "-", 10);
  const ruta = recortar(rutaSinDatos(req.originalUrl), 300);
  const mensaje = recortar(error?.message || String(error), 500);
  return {
    huella: createHash("sha1").update(`${metodo} ${ruta} ${mensaje}`).digest("hex"),
    metodo, ruta, mensaje, pila: recortar(error?.stack, 4000) || null, usuario_id: req.user?.usuario_id ?? null,
  };
}

/** Anota el error; si ya estaba, suma una vez y lo vuelve a marcar pendiente. */
export async function registrarError(error, req) {
  const [fila] = await sequelize.query(`
    INSERT INTO ${TABLA} (huella, metodo, ruta, mensaje, pila, usuario_id, veces, primera_vez, ultima_vez, resuelto)
    VALUES (:huella, :metodo, :ruta, :mensaje, :pila, :usuario_id, 1, now(), now(), false)
    ON CONFLICT (huella) DO UPDATE SET veces = error_servidor.veces + 1, ultima_vez = now(), pila = EXCLUDED.pila,
      usuario_id = EXCLUDED.usuario_id, resuelto = false
    RETURNING (xmax = 0) AS nuevo`, { replacements: datosDelError(error, req), type: QueryTypes.SELECT });
  // Solo un error nuevo puede pasar el máximo: se queda con los pendientes y los más recientes.
  if (fila?.nuevo) {
    await sequelize.query(`DELETE FROM ${TABLA} WHERE id IN (SELECT id FROM ${TABLA} ORDER BY resuelto ASC, ultima_vez DESC OFFSET :maximo)`,
      { replacements: { maximo: MAXIMO_ERRORES } });
  }
}

export const listarErrores = () => ErrorServidor.findAll({ order: [["resuelto", "ASC"], ["ultima_vez", "DESC"]], limit: MAXIMO_ERRORES });

export async function marcarResuelto(id) {
  const fila = await obtenerOFallar(ErrorServidor, id, "Ese error ya no está en la lista.");
  await fila.update({ resuelto: true });
}

export async function borrarResueltos() {
  return { borrados: await ErrorServidor.destroy({ where: { resuelto: true } }) };
}
