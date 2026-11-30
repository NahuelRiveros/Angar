# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## MiPadel

Guía de trabajo para Claude Code en este repositorio. Las instrucciones explícitas
del usuario tienen prioridad; no volver a pedir una autorización ya otorgada.

## Estructura (desde 2026-11: conectado al core, como DistribuCG y Stilos)

> Spec: `docs/specs/cambios/2026-11-conectar-al-core.md`. Las rutas de archivos de las secciones de abajo
> son anteriores: lo de torneos ahora vive en el rubro.
- Core compartido (no se edita acá salvo para mejorarlo y subirlo): `core/`, `frontend/src/core/`, `servidor/src/core/`.
  `node scripts/core_traer.mjs` trae mejoras de CoreSistem; `core_subir.mjs --subir` sube las de acá.
- Datos de MiPadel: `proyecto/` (client_config con `suscripcionDelSoftware: false`, permisos_rubros con roles
  jugador/organizador), `frontend/src/proyecto/` (marca, colores, menú del celular) y `servidor/src/proyecto/`.
- Rubro torneos: `servidor/src/modulos/torneos/` (modulo.js, arranque.js, configuracion.js, models con tabla `jugador`),
  `frontend/src/modules/torneos/` (modulo.js, modulo_pantallas.jsx con `inicio` y `avisosSitio`, rutas.jsx, menu.js)
  y `rubros/torneos/` (torneo_config.js, cobro_config.js). El plan del organizador está en `/api/plan-organizador`.
- Variables: `servidor/.env.local` (PC) y `.env.produccion` (Render); moldes `*.example`.
- Detalle del rubro, cargado solo al trabajar ahí: `servidor/src/modulos/torneos/CLAUDE.md` (decisiones de negocio y
  cada parte del servidor), `frontend/src/modules/torneos/CLAUDE.md` (pantallas) y `servidor/CLAUDE.md` (base y pruebas).

## Proyecto

Sistema web (SaaS) para organizar torneos de pádel. Un organizador paga una suscripción
mensual y gestiona sus torneos: categorías, reglas, premios, inscripción de parejas,
zonas (grupos), llaves eliminatorias y partidos. Los jugadores tienen cuenta gratis.

Nació de la base de DistribuCG (una distribuidora): se conservaron usuarios, registro,
login con Google, recuperación de contraseña, roles y permisos, panel de gestión, home
configurable, cinta de anuncios, ubicación, subida de imágenes y la suscripción con
MercadoPago. Distribuidora, indumentaria, stock, ARCA y el sistema de módulos de negocio
(`gate_config.js`, `modulo_negocio`) se eliminaron: no volver a agregarlos.

Las decisiones de negocio ya tomadas están en `servidor/src/modulos/torneos/CLAUDE.md`: no inventar otras; preguntar lo que falte.

## Stack

JavaScript ESM y JSX; no introducir TypeScript. React 19, Vite, Tailwind 4,
React Router, TanStack Query, axios, React Hook Form y Zod en el frontend.
Express 5, Sequelize 6 y PostgreSQL en el servidor. Zod no está instalado en el backend.

## Comandos reales (desde la raíz)

No hay package.json raíz ni workspaces; cada paquete instala sus dependencias.

| Acción | Comando |
| --- | --- |
| Instalar frontend | `npm --prefix frontend ci` |
| Instalar servidor | `npm --prefix servidor ci` |
| Frontend local | `npm --prefix frontend run dev` |
| Servidor local | `npm --prefix servidor run dev` (ver protección de base) |
| Lint del frontend | `npm --prefix frontend run lint` |
| Build del frontend | `npm --prefix frontend run build` |
| Reglas unitarias | `npm --prefix servidor test` |
| Integración (PostgreSQL local: suscripción y torneos) | `npm --prefix servidor run test:integration` |
| Navegador | `npm --prefix frontend run test:e2e` |
| Revisar los `.env.local`/`.env.produccion` (solo nombres, sin valores) | `npm --prefix servidor run env:verificar` (lo corre el usuario; lee sus archivos) |
| Torneos demo (también en producción, pide `--confirmo`) | `npm --prefix servidor run demo -- --ver` · `--crear --confirmo` · `--borrar --confirmo` |

Un solo test: `node --test --test-name-pattern="permisos" servidor/tests/ux_rules.test.mjs`;
en Playwright, `npm --prefix frontend run test:e2e -- --project=desktop -g "texto del test"`
(proyectos: `desktop`, `mobile`, `small-mobile`).

No hay Vitest, MSW ni Supertest configurados, ni lint de backend.
No anunciar que se ejecutó una suite inexistente.
El script `test` apunta a archivos concretos: al agregar otro test,
actualizar el script o ejecutarlo explícitamente con `node --test`.

## Base de datos y pruebas

- Proteger los datos. No ejecutar migraciones, DDL, seeds, escrituras de prueba,
  scripts de mantenimiento ni sincronizaciones contra la base real como verificación.
- El arranque de `server.js` ejecuta bootstrap y seed; el bootstrap puede hacer
  `sync({ alter: true })`. Arrancar el backend no es una comprobación de solo lectura.
  Verificar un destino de desarrollo aislado antes de iniciarlo.
- Un cambio de esquema/modelos requiere una petición que lo incluya o una decisión explícita.
- Detalle (variables, schemas, bases locales, tests de integración): `servidor/CLAUDE.md`.

## Forma de trabajar

- Explicar en español simple el objetivo y, antes de tocar más de cinco archivos, el plan.
- Revisar `git status`, las instrucciones aplicables y las implementaciones cercanas.
  Respetar cambios del usuario, la rama actual y los worktrees existentes.
- Buscar primero controles, hooks, servicios y configuración reutilizables.
- Continuar autónomamente con el trabajo autorizado. Preguntar solo por decisiones de negocio
  que no se puedan resolver con el código/documentación o por acciones fuera de alcance.
- Cambios enfocados; no extender una tarea con refactors ajenos.
- No hacer commit, push o despliegue salvo instrucción explícita del usuario.
- Al cerrar: qué cambió, verificación real y limitaciones. No afirmar que pasó lo que no se ejecutó.

## Convenciones de implementación

- Archivos nuevos en snake_case; componentes en PascalCase; nombres del negocio en español.
  Conservar convenciones existentes cuando se amplía un archivo.
- `const`, `async/await`, `===`, `?.` y `??`; comentarios sobre decisiones, no sobre lo obvio.
- React: controles genéricos en `controls/`; pantallas y lógica del rubro en `modules/`.
  APIs con el cliente `api/http.js`; usar TanStack Query y los patrones existentes para datos.
- Hooks antes de returns condicionales. Cubrir carga, error recuperable, vacío y envío pendiente.
  Formularios con React Hook Form/Zod cuando corresponda; labels, teclado y tamaños móviles.
- Reutilizar los tokens de tema y configuración de marca; no cambiar la identidad por aplicar un skill.
- Servidor: rutas autorizan, controladores adaptan HTTP y servicios contienen negocio/SQL.
  Mantener los contratos existentes `{ ok, data, mensaje, codigo, ... }`.
  Los controladores actuales usan try/catch: no quitarlos sin verificar el manejo de errores.
- Validar body/query/params a mano (no hay Zod en el backend); no inventar `req.datos` ni middlewares.
  Usar allowlists de campos y parámetros SQL; no interpolar entradas del usuario.
- Pagos de suscripción, resultados que avanzan una llave y operaciones concurrentes:
  transacciones, locks e idempotencia (el webhook de MercadoPago puede repetirse).
- Autorización efectiva en servidor: dueño del torneo y suscripción vigente para organizadores;
  `requirePermiso(...)` (alcanza con uno) para el equipo; `requireRole` para `super_admin`.
  Un permiso nuevo se agrega en `permisos_config.js` y lo sincroniza el arranque (`sincronizarPermisos`).
- Para fechas de negocio usar explícitamente `America/Argentina/Buenos_Aires`.
- Neon/Supabase: evitar N+1, listas ilimitadas y polling sin necesidad.

## Secretos y permisos de Claude

No leer ni mostrar archivos .env reales, tokens, contraseñas o cadenas de conexión.
Consultar nombres y ejemplos sanitizados; `VITE_*` es público. No copiar permisos locales
de otro proyecto ni habilitar bypass de permisos. `.claude/settings.json` conserva permisos
existentes. Las reglas de herramientas complementan estas instrucciones; no garantizan
bloquear todos los comandos equivalentes de otras shells.

## Skills y revisión

Skills en `.claude/skills/` (usar cada uno según el trabajo, no auditorías completas para cualquier cambio) y el revisor
`.claude/agents/code-reviewer.md` (solo lectura, cuando se pide). frontend-design también está en `frontend/.agents/skills/`:
conservar la licencia y mantener ambas copias iguales.

## Gastar pocos tokens

- Empezar con `node scripts/mapa.mjs` y el `CLAUDE.md` o la spec del área; buscar con Grep (con `glob`) antes de abrir archivos.
- Probar lo tocado con `node scripts/verificar.mjs --solo <servidor|frontend|lint|build>`; el `--completo` al final.
- Este archivo, corto: el detalle nuevo va al `CLAUDE.md` de su carpeta o a su spec.

## Definición de terminado

Verificar lo afectado con los comandos disponibles y comunicar resultados reales.
Agregar pruebas para lógica de negocio nueva o corregida, con caso válido y error relevante.
No exigir tests nuevos para cambios puramente documentales o de configuración del agente.
Sin secretos, depuración accidental, archivos temporales o cambios de base no autorizados.
Actualizar estas instrucciones si cambian rutas, comandos o arquitectura.
