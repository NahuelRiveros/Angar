// Prueba el core de CoreSistem (lo commiteado) en una copia de cada proyecto antes de publicarlo (VER-05).
// Los proyectos no se tocan: se arma una copia temporal de cada uno (git worktree), se le ponen los archivos del
// core que cambiaron desde la versión que ya tiene y se corre su verificar.mjs.
//
// Uso (desde CoreSistem):
//   node scripts/core_probar.mjs              → prueba en los proyectos de la carpeta de al lado (tests, lint y build)
//   node scripts/core_probar.mjs ../A ../B    → solo en esos
//   --rapido                                  → sin build
//   --detalle                                 → salida completa de lo que falle
//   --publicar                                → si todos pasan: push a CoreSistem y etiqueta vX.Y.Z

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RAIZ, REPO_CORE, archivosDelCore, leerLista } from "./core_lista.mjs";
import { exigirVersionNueva, validarCambios, versionDe } from "./core_version.mjs";

const args = process.argv.slice(2);
const publicar = args.includes("--publicar");
const opcionesVerificar = args.filter((a) => a === "--rapido" || a === "--detalle");
const sinGit = (url) => url.replace(/\.git$/, "");
const correr = (cwd, params, env) => execFileSync("git", params, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: env ? { ...process.env, ...env } : process.env }).trim();
const git = (params) => correr(RAIZ, params);
const salir = (texto) => { console.log(texto); process.exit(1); };

if (sinGit(git(["remote", "get-url", "origin"])) !== sinGit(REPO_CORE)) salir("core_probar se corre desde CoreSistem (acá se prueba el core antes de publicarlo).");
if (git(["status", "--porcelain", "--untracked-files=no"])) salir("Hay cambios sin commitear: commitealos primero (se prueba lo commiteado).");

const textoCambios = fs.readFileSync(path.join(RAIZ, "CAMBIOS.md"), "utf8");
const errores = validarCambios(textoCambios);
if (errores.length) salir("CAMBIOS.md tiene problemas:\n" + errores.map((e) => "  - " + e).join("\n"));
const version = versionDe(textoCambios);
git(["fetch", "-q", "origin"]);
const nuevos = Number(git(["rev-list", "--count", "origin/main..HEAD"]));
const versionPublicada = (() => { try { return versionDe(git(["show", "origin/main:CAMBIOS.md"])); } catch { return null; } })();
const problemaVersion = nuevos ? exigirVersionNueva(version, versionPublicada) : null;
if (problemaVersion) salir(problemaVersion);
console.log(nuevos ? `Core ${version}: ${nuevos} commit(s) sin publicar (CoreSistem tiene ${versionPublicada ?? "sin versión"}).` : `Core ${version}: no hay nada nuevo sin publicar; se prueba igual.`);

const reglas = leerLista(fs.readFileSync(path.join(RAIZ, "core_lista.txt"), "utf8"));
const carpetas = args.filter((a) => !a.startsWith("--")).map((c) => path.resolve(c));
const proyectos = (carpetas.length ? carpetas : fs.readdirSync(path.dirname(RAIZ), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(path.dirname(RAIZ), e.name)))
  .filter((c) => c !== RAIZ && fs.existsSync(path.join(c, ".git-core")));
if (!proyectos.length) salir("No encontré proyectos conectados al core (con .git-core) en esas carpetas.");

function probar(proyecto) {
  const nombre = path.basename(proyecto);
  // La última versión de CoreSistem que el proyecto ya mezcló: desde ahí se aplican los cambios.
  let base;
  try { base = correr(proyecto, ["merge-base", "HEAD", "origin/main"], { GIT_DIR: path.join(proyecto, ".git-core") }); } catch { return { nombre, ok: false, texto: "no se pudo leer su .git-core" }; }
  try { git(["merge-base", "--is-ancestor", base, "HEAD"]); } catch { return { nombre, ok: false, texto: "tiene una versión del core que CoreSistem no conoce: corré ahí core_estado" }; }
  const cambian = archivosDelCore(git(["diff", "--name-only", base, "HEAD"]).split("\n").filter(Boolean), reglas);
  if (!cambian.length) return { nombre, ok: true, texto: "ya tiene este core" };

  const copia = fs.mkdtempSync(path.join(os.tmpdir(), `core-probar-${nombre}-`));
  const enlaces = [];
  try {
    correr(proyecto, ["worktree", "add", "-q", "--detach", copia, "HEAD"]);
    for (const archivo of cambian) {
      const destino = path.join(copia, archivo);
      let contenido = null;
      try { contenido = execFileSync("git", ["show", `HEAD:${archivo}`], { cwd: RAIZ, maxBuffer: 64 * 1024 * 1024 }); } catch { /* borrado en el core */ }
      if (contenido === null) fs.rmSync(destino, { force: true });
      else { fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, contenido); }
    }
    // Las dependencias se usan las del proyecto (enlace, no copia): instalar en cada prueba tardaría minutos.
    for (const parte of ["frontend", "servidor"]) {
      const modulos = path.join(proyecto, parte, "node_modules");
      if (!fs.existsSync(modulos)) continue;
      fs.symlinkSync(modulos, path.join(copia, parte, "node_modules"), "junction");
      enlaces.push(path.join(copia, parte, "node_modules"));
    }
    const resultado = spawnSync(process.execPath, ["scripts/verificar.mjs", ...opcionesVerificar], { cwd: copia, encoding: "utf8" });
    const salida = `${resultado.stdout ?? ""}${resultado.stderr ?? ""}`.trim();
    const resumen = salida.split("\n").filter((l) => /^(✅|❌)/.test(l) || (opcionesVerificar.includes("--detalle") && resultado.status));
    return { nombre, ok: resultado.status === 0, texto: `${cambian.length} archivo(s) del core cambian`, resumen };
  } finally {
    // Primero los enlaces: así borrar la copia nunca entra a los node_modules del proyecto.
    for (const enlace of enlaces) fs.unlinkSync(enlace);
    try { correr(proyecto, ["worktree", "remove", "--force", copia]); } catch { /* se limpia abajo */ }
    fs.rmSync(copia, { recursive: true, force: true });
    correr(proyecto, ["worktree", "prune"]);
  }
}

const resultados = [];
for (const proyecto of proyectos) {
  console.log(`\n== ${path.basename(proyecto)}`);
  const r = probar(proyecto);
  resultados.push(r);
  console.log(`${r.ok ? "✅" : "❌"} ${r.texto}`);
  if (r.resumen?.length) console.log(r.resumen.map((l) => "   " + l).join("\n"));
}

const fallaron = resultados.filter((r) => !r.ok).map((r) => r.nombre);
if (fallaron.length) salir(`\nNo pasó en: ${fallaron.join(", ")}. No se publica. Detalle: node scripts/core_probar.mjs ../${fallaron[0]} --detalle`);
console.log(`\nEl core ${version} pasa en ${resultados.length} proyecto(s).`);
if (!publicar) {
  console.log(nuevos ? "Para publicarlo: node scripts/core_probar.mjs --publicar" : "");
  process.exit(0);
}
if (!nuevos) { console.log("No hay nada nuevo para publicar."); process.exit(0); }
git(["push", "-q", "origin", "main"]);
git(["tag", "-a", `v${version}`, "-m", `Core ${version}`]);
git(["push", "-q", "origin", `v${version}`]);
console.log(`Publicado: CoreSistem ${version} (etiqueta v${version}). En cada proyecto: node scripts/core_traer.mjs --traer`);
