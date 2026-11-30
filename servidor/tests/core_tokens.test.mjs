import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// TOK: lo que Claude carga siempre se mantiene corto. Spec: docs/specs/core/trabajo_con_claude.md.
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (relativo) => readFileSync(path.join(raiz, relativo), "utf8");
const descripcion = (texto) => texto.match(/^description: (.*)$/m)?.[1] ?? "";

test("TOK-01: el CLAUDE.md de la plantilla y los skills del core se mantienen cortos", () => {
  assert.ok(statSync(path.join(raiz, "plantilla_proyecto/CLAUDE.md")).size <= 4096, "CLAUDE.md de la plantilla: hasta 4 KB");
  const skills = readdirSync(path.join(raiz, ".claude/skills")).filter((s) => existsSync(path.join(raiz, ".claude/skills", s, "SKILL.md")));
  for (const skill of skills) {
    const texto = leer(`.claude/skills/${skill}/SKILL.md`);
    assert.ok(descripcion(texto).length <= 450, `${skill}: descripción de hasta 450 caracteres (se carga siempre)`);
    assert.ok(Buffer.byteLength(texto) <= 5120, `${skill}: hasta 5 KB`);
  }
  for (const agente of readdirSync(path.join(raiz, ".claude/agents"))) {
    assert.ok(descripcion(leer(`.claude/agents/${agente}`)).length <= 450, `${agente}: descripción de hasta 450 caracteres`);
  }
});

test("TOK-02: el mapa del proyecto entra en 60 líneas y nombra lo importante", () => {
  const mapa = execFileSync(process.execPath, [path.join(raiz, "scripts/mapa.mjs")], { encoding: "utf8" });
  assert.ok(mapa.trim().split("\n").length <= 60, "hasta 60 líneas");
  for (const parte of ["Módulos del core prendidos", "## Rubros", "## Specs", "verificar.mjs"]) assert.match(mapa, new RegExp(parte));
});

test("TOK-03: verificar corre solo los pasos pedidos y dice cuáles hay si no existe", () => {
  let salida = "";
  try { execFileSync(process.execPath, [path.join(raiz, "scripts/verificar.mjs"), "--solo", "no-existe"], { encoding: "utf8" }); } catch (error) { salida = error.stdout; }
  assert.match(salida, /Ningún paso se llama "no-existe"\. Los que hay: Tests del servidor/);
});

test("TOK-04: no se leen archivos pesados que no aportan", () => {
  const { deny, allow } = JSON.parse(leer(".claude/settings.json")).permissions;
  for (const regla of ["Read(./**/package-lock.json)", "Read(./**/node_modules/**)", "Read(./**/dist/**)", "Read(./**/test-results/**)", "Read(./.claude/worktrees/**)"]) assert.ok(deny.includes(regla), regla);
  for (const regla of ["Bash(node scripts/mapa.mjs)", "Bash(node scripts/core_estado.mjs)", "Bash(node scripts/verificar.mjs --solo *)"]) assert.ok(allow.includes(regla), regla);
});
