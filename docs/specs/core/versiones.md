# Versiones del core (`VER`)

## Objetivo

Saber qué versión del core tiene cada proyecto, qué trae una versión nueva y qué hay que tocar a mano, y no
publicar un cambio del core sin haberlo probado en todos los proyectos.

## Cómo se trabaja

1. Se hace el cambio en CoreSistem (o en un proyecto) y se anota arriba de todo en `CAMBIOS.md` con una versión
   nueva: **mayor** si el proyecto tiene que tocar algo (con "Hacer en el proyecto:"), **menor** si agrega,
   **parche** si arregla.
2. En CoreSistem, con todo commiteado: `node scripts/core_probar.mjs` lo prueba en una copia de cada proyecto
   (tests, lint y build). `--publicar` hace el push y la etiqueta `vX.Y.Z` solo si todos pasan.
3. En cada proyecto: `node scripts/core_traer.mjs` muestra de qué versión a cuál pasa y qué hay que hacer;
   `--traer` lo aplica. `node scripts/core_estado.mjs` muestra la versión de todos.

## Reglas

Tests: `core_versiones.test.mjs`.

| Código | Regla | Estado |
| --- | --- | --- |
| VER-01 | `CAMBIOS.md` (raíz, del core) define la versión: la primera `## x.y.z — AAAA-MM-DD`. Cada versión tiene fecha y al menos una viñeta, y van de la más nueva a la más vieja. | ✅ |
| VER-02 | Mayor = el proyecto tiene que tocar algo; menor = agrega; parche = arregla. Las versiones se comparan número por número. | ✅ |
| VER-03 | `core_traer` muestra la versión del proyecto y la de CoreSistem, lo que trae cada versión intermedia y, con ⚠, lo que hay que hacer a mano (se repite al terminar `--traer`). Un proyecto sin versión ve solo la actual. | ✅ |
| VER-04 | `core_estado` muestra la versión del core de cada proyecto y, si le faltan cambios, a qué versión llegaría. | ⚠️ |
| VER-05 | `core_probar` (solo en CoreSistem) prueba lo commiteado en una copia temporal de cada proyecto, sin tocarlos; publica solo si todos pasan y la versión es nueva. | ✅ |
| VER-06 | `core_subir` no sube cambios si `CAMBIOS.md` no tiene una versión mayor que la de CoreSistem. | ✅ |
