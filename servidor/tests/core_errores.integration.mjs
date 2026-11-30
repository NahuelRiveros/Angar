import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// ERR contra el PostgreSQL LOCAL (.env.local o variables DB_*), en un schema nuevo que se borra al terminar.
dotenv.config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });
process.env.NODE_ENV = "test";
process.env.BD_URL = "";
process.env.BD_URL_SUPABASE = "";
process.env.DB_HOST = "127.0.0.1";
process.env.DB_SSL = "false";
process.env.SUPERADMIN_USUARIO = "";
const schema = "core_test_" + randomUUID().replaceAll("-", "");
process.env.DB_SCHEMA = schema;
process.env.BD_ESQUEMA = schema;

const { sequelize } = await import("../src/core/database/sequelize.js");
const { bootstrap_database } = await import("../src/core/database/bootstrap.js");
const { ErrorServidor } = await import("../src/core/models/index.js");
const errores = await import("../src/core/services/sistema/errores_servidor_service.js");

const pedido = (id) => ({ method: "GET", originalUrl: `/api/pedidos/${id}` });

test("PostgreSQL: registro de errores del servidor", async () => {
  try {
    await bootstrap_database();
    const caida = new Error("se cortó la conexión");

    // ERR-03: el mismo error en otro pedido suma veces en la misma fila.
    await errores.registrarError(caida, pedido(7));
    await errores.registrarError(caida, { ...pedido(8), user: { usuario_id: 3 } });
    let [fila] = await errores.listarErrores();
    assert.deepEqual([fila.veces, fila.ruta, fila.usuario_id, fila.resuelto], [2, "/api/pedidos/:id", 3, false]);

    // ERR-04: resuelto; si vuelve a pasar, vuelve a pendiente.
    await errores.marcarResuelto(fila.id);
    assert.equal((await ErrorServidor.findByPk(fila.id)).resuelto, true);
    await errores.registrarError(caida, pedido(9));
    fila = await ErrorServidor.findByPk(fila.id);
    assert.deepEqual([fila.veces, fila.resuelto], [3, false]);
    await assert.rejects(errores.marcarResuelto(999999), (e) => e.codigo === "NO_EXISTE");

    // ERR-04: al pasar el máximo se van primero los resueltos y después los más viejos; los pendientes nuevos quedan.
    await errores.marcarResuelto(fila.id);
    for (let i = 0; i < errores.MAXIMO_ERRORES; i++) await errores.registrarError(new Error(`falla ${i}`), pedido(1));
    assert.equal(await ErrorServidor.count(), errores.MAXIMO_ERRORES);
    assert.equal(await ErrorServidor.findByPk(fila.id), null, "el resuelto fue el que se fue");
    await errores.registrarError(new Error("una más"), pedido(1));
    assert.equal(await ErrorServidor.count(), errores.MAXIMO_ERRORES);
    assert.equal(await ErrorServidor.count({ where: { mensaje: "falla 0" } }), 0, "el pendiente más viejo se va");
    assert.equal(await ErrorServidor.count({ where: { mensaje: "una más" } }), 1);

    const [primero] = await errores.listarErrores();
    await errores.marcarResuelto(primero.id);
    assert.deepEqual(await errores.borrarResueltos(), { borrados: 1 });
    assert.equal(await ErrorServidor.count(), errores.MAXIMO_ERRORES - 1);
  } finally {
    await sequelize.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await sequelize.close();
  }
});
