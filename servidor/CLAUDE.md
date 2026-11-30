# Servidor de MiPadel: base de datos y pruebas

Complementa `../CLAUDE.md` (sus reglas de protección de la base valen siempre).

- La conexión está en `database/sequelize.js`; la URL sale de `BD_URL_SUPABASE` (en `env.js` queda como `env.BD_URL`).
- Variables de entorno (igual que DistribuCG): dos moldes por paquete, `.env.local.example` (tu PC; `env.js` lee solo`
  `servidor/.env.local`) y `.env.produccion.example` (para pegar en Render/Vercel). Nombres en español (`CLAVE_SESIONES`,`
  `URL_FRONTEND_VERCEL`, `URL_API_RENDER`, `BD_URL_SUPABASE`, `CLOUDINARY_NOMBRE_CUENTA`…); `env.js` todavía lee los`
  anteriores (`leer(nuevo, anterior)`) y `env:verificar` los marca. El SSL se activa solo con base remota. Super admin:`
  `SUPERADMIN_USUARIO` + `SUPERADMIN_CONTRASENA` (entra con usuario; email fijo para recuperar). Al agregar una variable:`
  sumarla a los dos moldes y, si es obligatoria, a `scripts/verificar_env.mjs`.
  Esquemas: `mipadel` en producción y `mipadel_test` (predeterminado) para pruebas; solo minúsculas.
  Nunca apuntar a `gc_dist`/`gc_dist_test` (son de DistribuCG).
- Base local de desarrollo: PostgreSQL 17 en `localhost`, base `mipadel` (la de DistribuCG es
  `Distribuidora`: no usarla). El `.env.local` deja `BD_URL_SUPABASE` vacía y usa `DB_*`.
- `servidor/tests/ux_rules.test.mjs` prueba reglas sin conexión a la base.
- `suscripcion`, `torneo`, `juego`, `llave` y `jugadores` `.integration.mjs` solo corren contra `localhost` (si `BD_URL_SUPABASE` está cargada, se saltea),
  crea un schema `mipadel_it_<aleatorio>` y borra solo ese schema al terminar.
- Playwright levanta solo Vite en `127.0.0.1:4178` y simula la API; no necesita el backend.
- No enviar correos, procesar pagos externos ni subir archivos reales al ejecutar pruebas.
