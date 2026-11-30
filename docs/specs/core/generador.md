# Generador de piezas (`GEN`)

## Objetivo

Que una pieza nueva de un rubro salga siempre igual, ya armada con las capas del servidor y el kit de la web, en
vez de copiar los moldes `_scaffold` a mano. Menos errores y menos tokens: Claude genera y después ajusta.

## Cómo se usa

```text
node scripts/nuevo.mjs entidad <rubro> <nombre>           → muestra qué archivos crearía
node scripts/nuevo.mjs entidad <rubro> <nombre> --crear   → los crea y dice qué conectar
  --plural <p>   --texto "categoría" --texto-plural "categorías"   --ruta /taller/proveedores   --permiso compras.editar
```

Una **entidad** es una lista que el personal administra desde el panel: alta, edición y baja lógica, con nombre y
"se ve". Genera 9 archivos:

| Dónde | Archivos |
| --- | --- |
| `servidor/src/modulos/<rubro>/` | `models/<n>.js`, `services/<n>_esquemas.js` (Zod), `services/<n>_service.js`, `controllers/<n>_controller.js`, `routes/<n>_router.js` |
| `servidor/tests/` | `<n>.test.mjs`: caso feliz, error y permiso de las rutas |
| `frontend/src/modules/<rubro>/<plural>/` | `<plural>_api.js`, `use_<plural>.js` (TanStack Query), `<plural>_page.jsx` (kit) |

Conectarlo queda a mano, con las líneas exactas que imprime: el modelo y el router en `modulo.js`, el permiso en
`proyecto/permisos_rubros.js`, la ruta en `rutas.jsx` y el ítem en `menu.panel`. Así se ve en el diff qué cambió en
cada archivo del proyecto. Los campos propios y quién puede usarlo son decisiones del negocio: van a la spec del rubro.

## Reglas

Tests: `core_generador.test.mjs`.

| Código | Regla | Estado |
| --- | --- | --- |
| GEN-01 | De un nombre en minúsculas con `_` salen el plural en español (de la primera palabra), las clases, la ruta de la API, la del panel y el permiso; cada uno se puede cambiar con su opción. Un nombre con mayúsculas, espacios o acentos se rechaza. | ✅ |
| GEN-02 | Una entidad son 9 archivos en las capas de siempre: controllers sin try/catch, rutas con `requireAuth` y `requirePermiso`, la pantalla con piezas del kit, datos por hooks y sin colores escritos a mano. | ✅ |
| GEN-03 | Sin `--crear` solo muestra; con `--crear` escribe. Nunca pisa un archivo existente y no crea nada si el rubro no existe. Lo generado compila y su test pasa. | ✅ |
