import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { datosDelError, rutaSinDatos } from "../src/core/services/sistema/errores_servidor_service.js";

// ERR: registro de errores del servidor. Spec: docs/specs/core/errores.md. Contra la base: core_errores.integration.mjs.
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (relativo) => readFileSync(path.join(raiz, relativo), "utf8");

test("ERR-03: la ruta se guarda sin datos de nadie y el mismo error en otro id es uno solo", () => {
  assert.equal(rutaSinDatos("/api/pedidos/7/estado?dni=30111222&token=abc"), "/api/pedidos/:id/estado");
  assert.equal(rutaSinDatos("/api/pedidos/8"), "/api/pedidos/:id");
  assert.equal(rutaSinDatos("/api/v2/productos"), "/api/v2/productos", "un número dentro de una palabra no es un id");
  assert.equal(rutaSinDatos(undefined), "/");
  const error = new Error("relation \"x\" does not exist");
  const a = datosDelError(error, { method: "GET", originalUrl: "/api/pedidos/7?q=juan", user: { usuario_id: 4 } });
  const b = datosDelError(error, { method: "GET", originalUrl: "/api/pedidos/8" });
  assert.equal(a.huella, b.huella);
  assert.deepEqual([a.metodo, a.ruta, a.usuario_id, b.usuario_id], ["GET", "/api/pedidos/:id", 4, null]);
  assert.notEqual(datosDelError(error, { method: "POST", originalUrl: "/api/pedidos/7" }).huella, a.huella);
});

test("ERR-03: nunca guarda lo que se envió y recorta lo largo", () => {
  const error = new Error("x".repeat(900));
  error.stack = "y".repeat(9000);
  const d = datosDelError(error, { method: "POST", originalUrl: "/api/auth/login", body: { clave: "secreta" } });
  assert.equal(d.mensaje.length, 500);
  assert.equal(d.pila.length, 4000);
  assert.doesNotMatch(JSON.stringify(d), /secreta/);
  assert.deepEqual(Object.keys(d).sort(), ["huella", "mensaje", "metodo", "pila", "ruta", "usuario_id"]);
  assert.equal(datosDelError("texto suelto").mensaje, "texto suelto");
});

test("ERR-01 y ERR-02: solo se anota lo inesperado, sin esperar ni romper la respuesta", () => {
  const app = leer("servidor/src/core/app.js");
  const manejador = app.slice(app.indexOf("export function manejarErrores"));
  // Los errores esperados (ErrorApp, JSON roto, CORS) responden antes: nunca llegan a registrarError.
  assert.ok(manejador.indexOf("instanceof ErrorApp") < manejador.indexOf("registrarError("));
  assert.ok(manejador.indexOf('"CORS_NO_PERMITIDO"') < manejador.indexOf("registrarError("));
  assert.match(manejador, /registrarError\(err, req\)\.catch\(/, "sin await y con catch");
});

test("ERR-05: los errores solo los ve el Administrador del sistema, sin consultas periódicas", () => {
  assert.match(leer("servidor/src/core/routes/sistema/errores_servidor_router.js"), /use\(requireAuth, requireRole\("super_admin"\)\)/);
  assert.match(leer("frontend/src/core/app/routes/panel.routes.jsx"), /path: "\/panel\/errores", element: protegida\(<ErroresPage \/>, \["super_admin"\]\)/);
  const api = leer("frontend/src/core/modules/errores/errores_api.js");
  assert.match(api, /refetchOnWindowFocus: false/);
  assert.doesNotMatch(api, /refetchInterval/);
});
