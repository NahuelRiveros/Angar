import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  compararVersiones, exigirVersionNueva, leerCambios, resumirCambios, tareasPendientes, tipoDeCambio, validarCambios, versionDe,
} from "../../scripts/core_version.mjs";

// VER: versiones del core. Spec: docs/specs/core/versiones.md.
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (relativo) => readFileSync(path.join(raiz, relativo), "utf8");

const EJEMPLO = `# Cambios del core

## 2.0.0 — 2026-12-10

- El tema se lee de theme_config.js.

Hacer en el proyecto:
- Agregar \`estilo\` en theme_config.js,
  con el valor null si no se usa.

## 1.1.0 — 2026-12-01

- Agrega la vitrina del kit.

## 1.0.0 — 2026-11-30

- Primera versión.
`;

test("VER-01: CAMBIOS.md del core tiene versiones válidas, la más nueva arriba", () => {
  assert.deepEqual(validarCambios(leer("CAMBIOS.md")), []);
  assert.match(versionDe(leer("CAMBIOS.md")), /^\d+\.\d+\.\d+$/);
  assert.ok(leer("core_lista.txt").includes("!CAMBIOS.md"), "CAMBIOS.md viaja con el core");

  const entradas = leerCambios(EJEMPLO);
  assert.deepEqual(entradas.map((e) => e.version), ["2.0.0", "1.1.0", "1.0.0"]);
  assert.deepEqual(entradas[0].hacer, ["Agregar `estilo` en theme_config.js, con el valor null si no se usa."]);
  assert.match(validarCambios("## 1.0.0 — 2026-11-30\n- a\n\n## 1.1.0 — 2026-12-01\n- b\n")[0], /1\.0\.0 tiene que ser mayor que 1\.1\.0/);
  assert.match(validarCambios("## 1.0.0\n- a\n")[0], /falta la fecha/);
  assert.match(validarCambios("## 1.0.0 — 2026-11-30\n")[0], /no dice qué cambió/);
  assert.match(validarCambios("# nada")[0], /No hay ninguna versión/);
});

test("VER-02: mayor, menor y parche; se compara número por número", () => {
  assert.equal(compararVersiones("1.10.0", "1.9.0"), 1);
  assert.equal(compararVersiones("1.0.0", "1.0.0"), 0);
  assert.equal(compararVersiones(null, "1.0.0"), -1);
  assert.equal(tipoDeCambio("1.2.3", "2.0.0"), "mayor");
  assert.equal(tipoDeCambio("1.2.3", "1.3.0"), "menor");
  assert.equal(tipoDeCambio("1.2.3", "1.2.4"), "parche");
});

test("VER-03: traer muestra de qué versión a cuál, lo que trae y lo que hay que hacer", () => {
  const lineas = resumirCambios(EJEMPLO, "1.0.0").join("\n");
  assert.match(lineas, /Versión del core: 1\.0\.0 → 2\.0\.0 \(⚠ versión mayor/);
  assert.match(lineas, /Agrega la vitrina del kit/);
  assert.match(lineas, /⚠ Hacer en el proyecto: Agregar `estilo`/);
  assert.doesNotMatch(lineas, /Primera versión/, "lo que el proyecto ya tiene no se repite");
  assert.deepEqual(tareasPendientes(EJEMPLO, "1.1.0"), ["2.0.0: Agregar `estilo` en theme_config.js, con el valor null si no se usa."]);
  assert.deepEqual(tareasPendientes(EJEMPLO, "2.0.0"), []);
  assert.match(resumirCambios(EJEMPLO, "2.0.0")[0], /sin versión nueva/);

  const sinVersion = resumirCambios(EJEMPLO, null).join("\n");
  assert.match(sinVersion, /sin versión → 2\.0\.0 \(el proyecto todavía no tenía versión\)/);
  assert.doesNotMatch(sinVersion, /vitrina/, "quien recién se conecta ve solo la versión actual");

  const traer = leer("scripts/core_traer.mjs");
  assert.match(traer, /resumirCambios\(/);
  assert.match(traer, /tareasPendientes\(/);
});

test("VER-05 y VER-06: no se publica ni se sube sin una versión nueva", () => {
  assert.equal(exigirVersionNueva("1.1.0", "1.0.0"), null);
  assert.equal(exigirVersionNueva("1.0.0", null), null);
  assert.match(exigirVersionNueva("1.0.0", "1.0.0"), /sigue en 1\.0\.0/);
  assert.match(exigirVersionNueva(null, "1.0.0"), /no tiene versión/);
  assert.match(leer("scripts/core_subir.mjs"), /exigirVersionNueva\(/);
  const probar = leer("scripts/core_probar.mjs");
  assert.match(probar, /exigirVersionNueva\(/);
  // Primero se sueltan los enlaces a node_modules y recién después se borra la copia.
  assert.ok(probar.indexOf("fs.unlinkSync(enlace)") < probar.indexOf("fs.rmSync(copia"), "nunca borrar a través del enlace");
});
