# Cambios del core

La versión del core es la primera de esta lista (spec: `docs/specs/core/versiones.md`). Cada cambio que se sube
se anota arriba de todo con una versión nueva:

- **mayor** (`2.0.0`): el proyecto tiene que tocar algo o se rompe → va con "Hacer en el proyecto:".
- **menor** (`1.1.0`): agrega algo nuevo; el proyecto sigue andando sin tocar nada.
- **parche** (`1.0.1`): arregla algo que ya existía.

`core_traer` muestra lo que llega entre la versión del proyecto y la de CoreSistem, y repite al final lo que hay que
hacer a mano.

## 1.3.0 — 2026-11-30

- Errores del servidor: cada error inesperado (500) queda anotado en la tabla `error_servidor` (la crea el arranque)
  y el Administrador del sistema los ve en Configuración → Errores del servidor (`/panel/errores`). Sin el body ni
  datos personales, agrupados por huella y hasta 200 (ERR-01 a ERR-05).
- `FilaLista` en el celular angosto: si el título y el precio o los botones no entran juntos, estos bajan a otra línea.

## 1.2.0 — 2026-11-30

- Generador de piezas: `node scripts/nuevo.mjs entidad <rubro> <nombre> --crear` arma una lista del panel (modelo,
  esquemas, service, controller, router, test, API, hooks y pantalla con el kit) y dice qué conectar (GEN-01 a GEN-03).

## 1.1.0 — 2026-11-30

- Vitrina del kit en `/panel/kit` (menú Configuración, solo el Administrador del sistema): cada pieza con datos de
  ejemplo, su código y un selector para probar los estilos minimalista, moderno y clásico (KIT-07).
- `Pasos` entra en el celular angosto: letra más chica y guion si una palabra no entra.
- `aplicarEstilo` (`controls/config/aplicar_estilo.js`): la misma forma de aplicar un estilo en el arranque y en la vitrina.

## 1.0.0 — 2026-11-30

- Primera versión numerada. Incluye usuarios, permisos y roles, panel de gestión, ayuda, inicio de la tienda y
  ubicación; los módulos opcionales catálogo, pedidos y stock; el kit de componentes web; las consultas y
  respuestas reutilizables del servidor; los estilos minimalista, moderno y clásico; los moldes `_scaffold`, los
  skills genéricos y el trabajo con pocos tokens (`mapa.mjs`, `verificar.mjs --solo`).
- Versiones del core: este archivo, `core_traer` y `core_estado` muestran la versión, `core_subir` exige una
  versión nueva y `core_probar` prueba el core en una copia de cada proyecto antes de publicarlo.
