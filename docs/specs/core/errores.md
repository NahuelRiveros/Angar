# Errores del servidor (`ERR`)

## Objetivo

Enterarse de lo que falla en producción antes de que avise un cliente, sin servicios pagos y sin gastar base de
más: el servidor anota cada error inesperado y el Administrador del sistema los ve en **Configuración → Errores
del servidor** (`/panel/errores`).

## Cómo funciona

- Solo se anotan los errores **inesperados** (los que responden 500). Los esperados (`ErrorApp`: "no existe",
  "ya existe", permisos…, JSON roto, CORS) no, porque ya tienen su mensaje para el usuario.
- Se guarda: método, ruta, mensaje, pila (dónde falló), cuenta que lo provocó, cuántas veces pasó y cuándo.
  **Nunca** lo que se envió (body) ni la consulta (`?…`): pueden traer claves o datos personales.
- El mismo error es una sola fila: la "huella" es método + ruta + mensaje, con los números de la ruta como `:id`
  (`/pedidos/7` y `/pedidos/8` son el mismo). Si se repite, suma `veces`; si estaba resuelto, vuelve a pendiente.
- Se guardan hasta 200 errores distintos: al pasarse, se van primero los resueltos y después los más viejos.
- La base se toca solo cuando hay un error (una escritura) y cuando alguien abre la pantalla. Nada periódico.
- La tabla es `error_servidor`, del core; la crea el arranque como las demás del core.

## Reglas

Tests: `core_errores.test.mjs`, `core_errores.integration.mjs`, `errores.spec.js`.

| Código | Regla | Estado |
| --- | --- | --- |
| ERR-01 | Solo se anotan los errores que responden 500; los de `ErrorApp`, JSON inválido y CORS, no. En los tests (`NODE_ENV=test`) no se anota. | ✅ |
| ERR-02 | Anotar no hace esperar la respuesta ni la rompe: si la base tampoco anda, queda en la consola y el usuario recibe el 500 de siempre. | ✅ |
| ERR-03 | Se guarda método, ruta sin consulta y con `:id`, mensaje (hasta 500 letras), pila (hasta 4000) y cuenta; nunca el body ni la consulta. El mismo error en otro id es la misma fila. | ✅ |
| ERR-04 | Si se repite, suma `veces` y vuelve a pendiente. Máximo 200 errores distintos: al pasarse se borran primero los resueltos y después los más viejos. | ✅ |
| ERR-05 | Solo el Administrador del sistema los ve (`/panel/errores` y `/api/sistema/errores`): pendientes primero, detalle con la pila, "Resuelto" y "Borrar resueltos". La pantalla no consulta sola (ni periódicamente ni al volver a la pestaña). | ✅ |
