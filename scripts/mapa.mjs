// Mapa corto del proyecto para empezar a trabajar sin recorrer carpetas (TOK-02): qué módulos están
// prendidos, qué rubros hay y cuántos archivos tiene cada parte, qué specs existen y qué comandos usar.
// Se arma en el momento, así nunca queda viejo. Uso: node scripts/mapa.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RAIZ } from "./core_lista.mjs";

const existe = (relativo) => fs.existsSync(path.join(RAIZ, relativo));
const carpetas = (relativo) => (existe(relativo) ? fs.readdirSync(path.join(RAIZ, relativo), { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith("_")).map((e) => e.name) : []);
const contar = (relativo) => (existe(relativo) ? fs.readdirSync(path.join(RAIZ, relativo), { recursive: true }).filter((n) => /\.(m?js|jsx|sql)$/.test(n)).length : 0);
const lineas = [];
const decir = (texto = "") => lineas.push(texto);

const proyecto = path.basename(RAIZ);
let prendidos = "—";
if (existe("proyecto/gate_config.js")) {
  const { projectModules } = await import(pathToFileURL(path.join(RAIZ, "proyecto/gate_config.js")).href);
  prendidos = Object.entries(projectModules).filter(([, v]) => v).map(([k]) => k).join(", ") || "ninguno";
}
let estilo = "el de siempre";
if (existe("frontend/src/proyecto/config/theme_config.js")) {
  const texto = fs.readFileSync(path.join(RAIZ, "frontend/src/proyecto/config/theme_config.js"), "utf8");
  estilo = texto.match(/export const estilo = "([^"]+)"/)?.[1] ?? estilo;
}

decir(`# ${proyecto}`);
decir(`Módulos del core prendidos: ${prendidos} · estilo: ${estilo}`);
decir();
decir("## Rubros (lo propio del negocio)");
const rubros = [...new Set([...carpetas("frontend/src/modules"), ...carpetas("servidor/src/modulos")])];
if (!rubros.length) decir("- ninguno todavía");
for (const rubro of rubros) {
  const partes = [`web ${contar(`frontend/src/modules/${rubro}`)}`, `servidor ${contar(`servidor/src/modulos/${rubro}`)}`];
  const subs = carpetas(`servidor/src/modulos/${rubro}`).join(", ");
  decir(`- ${rubro}: archivos ${partes.join(" · ")}${subs ? ` (servidor: ${subs})` : ""}`);
}
decir();
decir("## Core");
decir(`- web: frontend/src/core (${contar("frontend/src/core")} archivos) · servidor: servidor/src/core (${contar("servidor/src/core")})`);
decir(`- módulos opcionales: ${carpetas("servidor/src/core/opcionales").join(", ") || "—"}`);
decir("- fichas: docs/specs/core/componentes.md (web) · servidor.md · estilos.md · modulos.md");
decir();
decir("## Specs (reglas con código, cada una con su test)");
for (const area of carpetas("docs/specs")) {
  const archivos = fs.readdirSync(path.join(RAIZ, "docs/specs", area)).filter((n) => n.endsWith(".md")).map((n) => n.replace(/\.md$/, ""));
  decir(`- ${area}: ${archivos.join(", ")}`);
}
decir();
decir("## Comandos");
decir("- node scripts/verificar.mjs --rapido | --solo servidor|frontend|lint|build · --completo (con base y navegador)");
decir("- node scripts/nuevo.mjs entidad <rubro> <nombre> [--crear] → lista del panel con sus capas (docs/specs/core/generador.md)");
decir("- node scripts/core_estado.mjs · core_traer.mjs [--traer] · core_subir.mjs [--subir] · core_probar.mjs (en CoreSistem)");
console.log(lineas.join("\n"));
