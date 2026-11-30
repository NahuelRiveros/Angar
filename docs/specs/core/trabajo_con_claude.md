# Trabajar con Claude gastando pocos tokens (`TOK`)

## Objetivo

Que cada sesión de Claude en un proyecto del core cueste lo justo: lo que se carga siempre, corto; lo que se
lee, lo necesario; lo que imprimen los comandos, un resumen. Menos tokens también es menos espera.

## Qué se paga en cada sesión

| Qué | Cuándo se carga | Cómo se cuida |
| --- | --- | --- |
| `CLAUDE.md` de la raíz | Siempre, entero | Corto (hasta 4 KB): reglas y dónde está cada cosa. El detalle va a la spec o a un `CLAUDE.md` de su carpeta (Claude lo lee solo cuando trabaja ahí). |
| Descripciones de skills y agentes | Siempre | Una o dos líneas. El cuerpo del skill se lee solo cuando se usa. |
| Archivos que se leen | Cada vez | Buscar antes de leer (Grep con `glob`), leer por partes los largos, y nunca lockfiles, `dist/` o `node_modules/` (bloqueados en `.claude/settings.json`). |
| Salida de comandos | Cada vez | `node scripts/verificar.mjs` muestra solo totales y lo que falló; `--solo` corre solo lo tocado. |

## Reglas

Tests: `core_tokens.test.mjs`.

| Código | Regla | Estado |
| --- | --- | --- |
| TOK-01 | El `CLAUDE.md` de la plantilla mide hasta 4 KB; las descripciones de skills y agentes, hasta 450 caracteres; el cuerpo de cada skill del core, hasta 5 KB. | ✅ |
| TOK-02 | `node scripts/mapa.mjs` resume el proyecto (módulos prendidos, rubros, specs, fichas y comandos) en hasta 60 líneas: se usa al empezar en vez de recorrer carpetas. | ✅ |
| TOK-03 | `verificar.mjs` muestra un resumen por paso y, si algo falla, solo las líneas del error; `--solo <palabra>` corre solo esos pasos. | ✅ |
| TOK-04 | `.claude/settings.json` bloquea leer lockfiles, `node_modules/`, `dist/`, resultados de pruebas, `.map`, `.min.js` y las copias de `.claude/worktrees/`, y permite sin preguntar los comandos que solo miran (mapa, estado del core, verificar). | ✅ |
| TOK-05 | Las fichas del core (`componentes.md`, `servidor.md`, `estilos.md`, `modulos.md`) son la puerta de entrada: se leen antes que el código, y una pieza se busca ahí antes de abrir carpetas. | ✅ |

## Cómo se trabaja

1. Empezar con `node scripts/mapa.mjs` y la spec del área. Si es el core, la ficha que corresponda.
2. Buscar con Grep (con `glob` o `type`) y leer solo las líneas que hacen falta.
3. Probar con `verificar.mjs --solo …` lo tocado; el `--completo` al final.
4. Si el `CLAUDE.md` de un proyecto crece, mover el detalle a su spec o a un `CLAUDE.md` de la carpeta del rubro.
