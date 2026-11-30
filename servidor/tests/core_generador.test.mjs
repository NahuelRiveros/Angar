import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { armarEntidad, nombres, principal } from "../../scripts/nuevo.mjs";

// GEN: el generador de piezas. Spec: docs/specs/core/generador.md.
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("GEN-01: de un nombre salen todos los demás, en español", () => {
  const n = nombres("taller", "proveedor");
  assert.deepEqual([n.plural, n.Singular, n.Plural, n.plurales, n.rutaApi, n.rutaPanel, n.permiso], ["proveedores", "Proveedor", "Proveedores", "proveedores", "/proveedores", "/admin/proveedores", "proveedores.editar"]);
  assert.equal(nombres("t", "tipo_service").plural, "tipos_service", "se pluraliza la primera palabra");
  assert.equal(nombres("t", "luz").plural, "luces");
  assert.equal(nombres("t", "categoria", { texto: "categoría", textoPlural: "categorías" }).textoPlural, "categorías");
  assert.equal(nombres("t", "proveedor", { ruta: "/taller/proveedores", permiso: "compras.editar" }).rutaApi, "/taller/proveedores");
  assert.throws(() => nombres("t", "Proveedor"), /minúsculas/);
  assert.throws(() => nombres("t", "tipo service"), /minúsculas/);
  assert.throws(() => nombres("t", "lunes", { plural: "lunes" }), /--plural/);
});

test("GEN-02: una entidad son 9 archivos en las capas de siempre, con el kit y sin colores a mano", () => {
  const { archivos, pasos } = armarEntidad(nombres("taller", "proveedor"));
  assert.deepEqual(Object.keys(archivos), [
    "servidor/src/modulos/taller/models/proveedor.js", "servidor/src/modulos/taller/services/proveedor_esquemas.js",
    "servidor/src/modulos/taller/services/proveedor_service.js", "servidor/src/modulos/taller/controllers/proveedor_controller.js",
    "servidor/src/modulos/taller/routes/proveedor_router.js", "servidor/tests/proveedor.test.mjs",
    "frontend/src/modules/taller/proveedores/proveedores_api.js", "frontend/src/modules/taller/proveedores/use_proveedores.js",
    "frontend/src/modules/taller/proveedores/proveedores_page.jsx",
  ]);
  const pagina = archivos["frontend/src/modules/taller/proveedores/proveedores_page.jsx"];
  for (const pieza of ["<Pantalla>", "<SegunConsulta", "<FilaLista", "<Formulario", "<ConfirmDialog"]) assert.ok(pagina.includes(pieza), pieza);
  assert.doesNotMatch(pagina, /\[#|fetch\(|axios/, "colores del tema y datos por hooks");
  assert.doesNotMatch(archivos["servidor/src/modulos/taller/controllers/proveedor_controller.js"], /try\s*{/);
  assert.match(archivos["servidor/src/modulos/taller/routes/proveedor_router.js"], /use\(requireAuth, requirePermiso\("proveedores\.editar"\)\)/);
  assert.equal(pasos.length, 5);
  assert.match(pasos.join("\n"), /modulo\.js[\s\S]*permisos_rubros\.js[\s\S]*rutas\.jsx[\s\S]*menu\.panel/);
});

test("GEN-03: crea en el proyecto sin pisar nada; lo generado compila y su test pasa", (t) => {
  t.mock.method(console, "log", () => {});
  const tmp = mkdtempSync(path.join(os.tmpdir(), "core-generador-"));
  const enlaces = [];
  // El código generado importa el core y zod: se enlazan los del repo para correrlo de verdad.
  const enlazar = (relativo) => {
    if (!existsSync(path.join(raiz, relativo))) return;
    mkdirSync(path.dirname(path.join(tmp, relativo)), { recursive: true });
    symlinkSync(path.join(raiz, relativo), path.join(tmp, relativo), "junction");
    enlaces.push(path.join(tmp, relativo));
  };
  try {
    assert.equal(principal(["entidad", "taller", "proveedor", "--crear"], tmp), 1, "sin rubro no crea nada");
    mkdirSync(path.join(tmp, "servidor/src/modulos/taller"), { recursive: true });
    mkdirSync(path.join(tmp, "frontend/src/modules/taller"), { recursive: true });
    assert.equal(principal(["entidad", "taller", "proveedor"], tmp), 0);
    assert.equal(existsSync(path.join(tmp, "servidor/tests/proveedor.test.mjs")), false, "sin --crear solo muestra");
    assert.equal(principal(["entidad", "taller", "proveedor", "--crear"], tmp), 0);
    assert.equal(principal(["entidad", "taller", "proveedor", "--crear"], tmp), 1, "no pisa lo que ya existe");

    const { archivos } = armarEntidad(nombres("taller", "proveedor"));
    for (const [relativo, contenido] of Object.entries(archivos)) assert.equal(readFileSync(path.join(tmp, relativo), "utf8"), contenido);
    for (const relativo of Object.keys(archivos).filter((r) => r.endsWith(".js") && r.startsWith("servidor"))) execFileSync(process.execPath, ["--check", path.join(tmp, relativo)]);

    enlazar("servidor/src/core");
    enlazar("servidor/node_modules");
    if (enlaces.length === 2) {
      // Sin NODE_TEST_CONTEXT: si no, el test de adentro le habla en binario al runner de afuera.
      const { NODE_TEST_CONTEXT: _contexto, ...env } = process.env;
      const salida = execFileSync(process.execPath, ["--test", "--test-reporter=spec", path.join(tmp, "servidor/tests/proveedor.test.mjs")], { encoding: "utf8", env });
      assert.match(salida, /ℹ pass 3/);
    }
  } finally {
    for (const enlace of enlaces) unlinkSync(enlace); // primero los enlaces: así borrar nunca entra al repo
    rmSync(tmp, { recursive: true, force: true });
  }
});
