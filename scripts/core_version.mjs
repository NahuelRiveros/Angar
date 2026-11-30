// Versión del core y sus notas de cambios (VER). La versión es el primer "## x.y.z — AAAA-MM-DD" de CAMBIOS.md;
// debajo, viñetas con lo que trae y, si el proyecto tiene que tocar algo, "Hacer en el proyecto:" con sus viñetas.
// Spec: docs/specs/core/versiones.md.

const TITULO = /^## (\d+\.\d+\.\d+)(?: — (\d{4}-\d{2}-\d{2}))?\s*$/;

export function leerCambios(texto = "") {
  const entradas = [];
  let actual = null;
  let lista = null;
  for (const linea of texto.split(/\r?\n/)) {
    const titulo = linea.match(TITULO);
    if (titulo) {
      actual = { version: titulo[1], fecha: titulo[2] ?? "", cambios: [], hacer: [] };
      lista = actual.cambios;
      entradas.push(actual);
    } else if (/^#{1,2} /.test(linea)) {
      actual = null;
    } else if (!actual) {
      continue;
    } else if (/^hacer en el proyecto:?\s*$/i.test(linea.trim())) {
      lista = actual.hacer;
    } else if (linea.startsWith("- ")) {
      lista.push(linea.slice(2).trim());
    } else if (/^\s+\S/.test(linea) && lista.length) {
      lista[lista.length - 1] += " " + linea.trim();
    }
  }
  return entradas;
}

export const versionDe = (texto) => leerCambios(texto)[0]?.version ?? null;

/** -1, 0 o 1, comparando número por número. Sin versión (null) va antes que cualquiera. */
export function compararVersiones(a, b) {
  if (!a || !b) return a === b ? 0 : a ? 1 : -1;
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  return 0;
}

/** mayor: hay que tocar el proyecto · menor: agrega cosas · parche: arregla. */
export function tipoDeCambio(desde, hasta) {
  if (!desde) return "mayor";
  const [x, y] = [desde, hasta].map((v) => v.split(".").map(Number));
  return x[0] !== y[0] ? "mayor" : x[1] !== y[1] ? "menor" : "parche";
}

/** Problemas de formato de CAMBIOS.md; vacío si está bien. */
export function validarCambios(texto) {
  const entradas = leerCambios(texto);
  if (!entradas.length) return ['No hay ninguna versión: falta un "## x.y.z — AAAA-MM-DD".'];
  const errores = [];
  entradas.forEach((e, i) => {
    if (!e.fecha) errores.push(`${e.version}: falta la fecha ("## ${e.version} — AAAA-MM-DD").`);
    if (!e.cambios.length) errores.push(`${e.version}: no dice qué cambió (viñetas "- …").`);
    if (i && compararVersiones(entradas[i - 1].version, e.version) <= 0) errores.push(`${entradas[i - 1].version} tiene que ser mayor que ${e.version} (la más nueva va arriba).`);
  });
  return errores;
}

/** null si se puede publicar; si no, el motivo. `remota` es la versión que ya está en CoreSistem. */
export function exigirVersionNueva(local, remota) {
  if (!local) return 'CAMBIOS.md no tiene versión: anotá el cambio con "## x.y.z — AAAA-MM-DD".';
  if (compararVersiones(local, remota) <= 0) return `CAMBIOS.md sigue en ${local} (CoreSistem ya tiene ${remota}): anotá este cambio con una versión nueva arriba de todo.`;
  return null;
}

/** Líneas para la consola: de qué versión a cuál, qué trae cada una y qué hay que hacer en el proyecto. */
export function resumirCambios(texto, desde) {
  const entradas = leerCambios(texto);
  const hasta = entradas[0]?.version;
  if (!hasta) return [];
  if (compararVersiones(hasta, desde) <= 0) return [`Versión del core: ${desde} (sin versión nueva)`];
  const tipo = tipoDeCambio(desde, hasta);
  // Sin versión previa se muestra solo la actual: el historial entero no le sirve a quien recién se conecta.
  const nuevas = desde ? entradas.filter((e) => compararVersiones(e.version, desde) > 0) : entradas.slice(0, 1);
  const etiqueta = !desde ? "el proyecto todavía no tenía versión" : tipo === "mayor" ? "⚠ versión mayor: leé lo que hay que hacer" : tipo;
  const lineas = [`Versión del core: ${desde ?? "sin versión"} → ${hasta} (${etiqueta})`];
  for (const e of nuevas) {
    lineas.push(`  ${e.version}${e.fecha ? ` (${e.fecha})` : ""}`);
    for (const c of e.cambios) lineas.push(`    - ${c}`);
    for (const h of e.hacer) lineas.push(`    ⚠ Hacer en el proyecto: ${h}`);
  }
  return lineas;
}

/** Solo lo que el proyecto tiene que hacer a mano entre esas versiones (para repetirlo al final de traer). */
export function tareasPendientes(texto, desde) {
  const entradas = leerCambios(texto);
  return (desde ? entradas.filter((e) => compararVersiones(e.version, desde) > 0) : entradas.slice(0, 1)).flatMap((e) => e.hacer.map((h) => `${e.version}: ${h}`));
}
