# Rubro torneos (web)

Complementa `../../../../CLAUDE.md` y `../../../CLAUDE.md`. Las reglas de negocio están en
`servidor/src/modulos/torneos/CLAUDE.md`. Las pantallas y piezas de cada parte (detalle, inscripciones, avisos,
jugadores) se describen ahí junto con su API.

## Marcos

Dos marcos en `app/router.jsx`: el sitio (`AppLayout`, navbar y footer) y el panel de gestión
(`PanelLayout`). Lo del equipo va en `app/routes/panel.routes.jsx` y su menú se arma en
`config/navbar_config/panel_gestion.js` reutilizando los ítems (roles y permisos) de cada dropdown.

## Estructura anterior al core (referencia: hoy lo de torneos vive en este rubro)

```text
frontend/src/
  app/router.jsx, app/routes/       rutas (sitio y panel)
  auth/                            sesión
  api/                             cliente HTTP y APIs comunes
  controls/                        controles compartidos, layout, acceso
  controls/layout/panel/           marco del panel de gestión (/panel): menú lateral por rol
  controls/ui/                     campos, modal, data_grid, confirm_dialog
  modules/                         pantallas por área (home, usuarios, panel, jugadores, suscripcion, torneos)
  modules/torneos/                 api, comun (monto, torneo_ui), organizador (páginas), detalle (pestañas),
                                   publico, inscripciones (Mis inscripciones) y avisos (campanita)
  hooks/                           hooks compartidos
  config/                          configuración visual y funcional
servidor/src/
  app.js, server.js                app y arranque con bootstrap/seed
  routes/ -> controllers/ -> services/  capas agrupadas por dominio
  services/common/                reglas compartidas y utilidades
  models/                         modelos y relaciones (models/index.js)
  database/                       conexión, bootstrap y seeds
  middleware/                     autenticación, permisos y suscripción
  configuracion_servidor/env.js    configuración de entorno
servidor/tests/                    node:test sin base de datos
frontend/tests/browser/           Playwright con API simulada (hoy sin specs)
```
