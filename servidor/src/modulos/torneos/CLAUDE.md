# Rubro torneos (servidor)

Complementa `../../../../CLAUDE.md`. Claude lo lee al trabajar en esta carpeta. Las rutas de abajo son anteriores a
conectar el proyecto al core: `services/…` ahora está en `servidor/src/modulos/torneos/services/…`.

## Decisiones de negocio ya tomadas (no inventar otras; preguntar lo que falte)

- Suscripción **por organizador**. Hoy se cobra **por transferencia**: el organizador sube el
  comprobante y el equipo lo aprueba o rechaza en `/admin/suscripciones`. MercadoPago está
  programado pero apagado (`cobro_config.js`). También hay extensión manual desde el panel. Prueba gratis de 14 días, una sola vez por cuenta. Cada pago suma
  30 días al vencimiento (o desde hoy si ya venció). Aviso 7 días antes; sin días de gracia.
  Vencida = solo lectura (ve sus torneos, no crea ni edita, tampoco carga resultados de un torneo
  en curso); la vista pública del torneo sigue andando.
- Al registrarse todos son `jugador`; el rol `organizador` se suma al empezar a organizar.
- Zonas configurables por categoría (3 a 5 parejas, clasifican 1 o 2; la llave cruza
  zonas: 1ºA vs 2ºB). Formato de partido de zona: un set a 6, un set a 9, mejor de 3 o mejor
  de 3 con super tie-break (se copia al partido al crearlo).
- Inscripción por dos vías: el jugador con cuenta se anota online (queda pendiente hasta que
  el organizador la confirma o rechaza con motivo) y el organizador carga parejas a mano
  (entran confirmadas). Una inscripción viva por jugador y categoría; el cupo cuenta confirmadas.
- Zonas: sorteo automático con cabezas de serie separadas (azar criptográfico) y ajuste a mano;
  nunca una zona de 2 (salvo que haya solo 2 parejas). El cupo se elige de una lista de cantidades
  que dan zonas iguales (u "Otro número", con aviso de zonas desparejas); si al sortear las
  confirmadas no dan zonas iguales, se avisa y se deja sortear igual. Rearmar o mover solo sin resultados.
- Tabla: ganados → dif. de sets → dif. de games → entre ellas (empate de dos) → games a favor →
  sorteo (número al azar guardado en `inscripcion.sorteo` al entrar en una zona; la tabla marca
  `desempate`). El super tie-break cuenta como un set y un game.
- Llave sin pases: si sobran lugares, los completan los mejores del puesto siguiente (terceros, o
  segundos si clasifica 1) por promedio por partido (ganados, sets, games, games a favor, sorteo); si
  no alcanzan, pases. La lista de cupo marca con ★ los cupos de llave justa.
- Llave: se arma con las zonas terminadas y el torneo en juego. Los 1º de zona son cabezas en
  orden (A, B…), después los 2º y los mejores terceros; si quedan pases, son de los 1º. Nadie cruza
  en primera ronda a alguien de su zona y, si se puede, el 2º queda en la otra mitad. Sin partido por el 3º: los semifinalistas lo comparten.
  Con llave armada las zonas quedan cerradas; para corregirlas se deshace la llave (solo sin
  resultados de llave). Corregir un partido cuyo siguiente ya se jugó y cambia el ganador: se frena.
- El precio del mes es configurable por variable de entorno; el valor del ejemplo no es real.
- Jugadores: cada cuenta tiene un código público (`MP-XXXXX`). Al anotarse, el compañero va por
  nombre (sin cuenta) o se lo invita por su código: la inscripción queda "esperando" hasta que
  acepta (si rechaza, se cancela) y el organizador confirma recién después. El historial
  (torneos, títulos, mejor puesto) es público y solo deportivo, en participantes y perfiles.

Plan por etapas (todas hechas): 1) limpieza de la base ✅ 2) suscripción por organizador ✅
3) torneos, categorías, reglas y premios ✅ 4) inscripciones y zonas ✅ 5) llaves y partidos ✅
6) vista pública del torneo ✅. Etapa 7 (perfil de jugador) en parte: código de jugador, invitar
al compañero, historial, participantes y perfiles hechos; faltan estrellas, foto y ranking.

## Configuración que manda

- `client_config.js`: id de la instalación y políticas de acceso (registro público, contraseñas).
- `permisos_config.js`: permisos del **equipo de la plataforma** (`suscripciones.ver`,
  `contenido.editar`, `usuarios.gestionar`…), sus grupos, dependencias (`requiere`) y los roles
  que los reciben al aparecer (`porDefecto`). Qué rol tiene cada permiso vive en la base
  (`rol_permiso`) y se edita en `/admin/permisos`. `admin` y `super_admin` tienen todos siempre.
  `organizador` y `jugador` son `rolesFuera`: no usan permisos; lo de un torneo lo autoriza
  ser su dueño y tener la suscripción vigente.
- `cobro_config.js`: medios de pago del plan (MercadoPago apagado), datos bancarios (hoy
  `[COMPLETAR]`: mientras falte alguno no se puede transferir) y reglas del comprobante.
- `torneo_config.js`: estados del torneo, transiciones, qué se edita en cada estado
  (`EDICION_POR_ESTADO`), niveles, ramas, puestos de premio y límites. Lo usan API e interfaz.
- `deployment_config.js`: direcciones públicas de Render/Vercel (hoy de EJEMPLO).
- `frontend/src/config/`: marca, tema, navegación y textos del home.
- Ante diferencias entre comentarios y código, comprobar rutas, servicios y tests antes de concluir.

## Cada parte del servidor

Suscripción: tablas `suscripcion` (una por organizador) y `pago_suscripcion` (pagos de
MercadoPago, extensiones manuales y ajustes). Reglas puras en
`services/suscripciones/suscripcion_reglas.js` (fechas `YYYY-MM-DD` en hora argentina; rige mientras
hoy <= vencimiento); base de datos en `suscripcion_service.js`. El webhook consulta el pago a
MercadoPago y es idempotente por `mp_payment_id` (fila bloqueada en la transacción). Toda ruta que
crea o edita algo de un organizador lleva `requireAuth, requireSuscripcionVigente`
(`middleware/suscripcion_middleware.js`: 403 sin plan, 402 vencido; los GET no lo llevan).
Precio: `PRECIO_SUSCRIPCION_MENSUAL`. Comprobantes de transferencia: archivo privado en Cloudinary
(`subirArchivoPrivado`), formato validado por contenido, se ven con enlace firmado de 5 minutos;
una sola transferencia pendiente por organizador; aprobar suma 30 días con la fila bloqueada.

Torneos (`/api/torneos`, pantallas `/mis-torneos` y `/mis-torneos/:id`): tablas `torneo`,
`torneo_categoria` y `torneo_premio`. Reglas puras en `services/torneos/torneo_reglas.js`; el
servicio verifica el dueño (ajeno = 404) y bloquea el torneo en cada escritura. Lecturas solo con
`requireAuth`; escrituras con `requireSuscripcionVigente`. Cada escritura devuelve el torneo
completo y el frontend lo guarda directo en la caché (`detalle/use_cambio_torneo.js`). Cada pestaña del
detalle abre con `detalle/guia_seccion.jsx` (qué se hace ahí y qué se puede según el estado, leído de
`EDICION_POR_ESTADO`/`PERMITIDO`); si cambia una regla, actualizar también esos textos.

Juego (etapa 4): tablas `inscripcion`, `zona` y `partido` (+ formato de zona en `torneo_categoria`).
Lógica pura en `services/torneos/zona_reglas.js` (marcadores, tamaños de zonas, sorteo, fixture
por fechas y tabla) e `inscripcion_reglas.js`; servicios `inscripcion_service.js`,
`zona_service.js` y `publico_service.js`. Cuándo se puede cada cosa: `PERMITIDO` de
`torneo_config.js`. Rutas: `/api/torneos/:id/inscripciones|categorias/:id/zonas|partidos/:id/resultado`
(organizador), `/api/inscripciones` (jugador) y `/api/publico/torneos` (sin cuenta, nunca borradores
ni teléfonos). Pantallas: pestañas Inscripciones y Zonas del detalle, `/torneos`, `/torneos/:id` y
`/mis-inscripciones`. Probar con `curl` desde Git Bash rompe la ñ (no manda UTF-8): usar Node o el navegador.

Llave (etapa 5): `partido` con fase "llave", `ronda` y `orden` (posición; define a qué partido
avanza el ganador) y parejas vacías hasta que se definen; `formato_llave` en la categoría.
Lógica pura en `services/torneos/llave_reglas.js` (siembra, pases, avance, podio) y base en
`llave_service.js`. El tamaño de zonas y de llave (`tamaniosDeZonas`, `potenciaDeDos`, `nombreRonda`,
`planDeLlave`, `zonasIguales`, `cuposConZonasIguales`) vive en `torneo_config.js` porque también lo muestra la interfaz
(`detalle/calculo_llave.jsx`: formulario y tarjeta de categoría, pestaña Zonas antes de sortear);
`zona_reglas`/`llave_reglas` lo reexportan y un test cruza el cálculo con el sorteo y la llave reales.
La clasificación (tablas + mejores terceros) sale de una sola función, `clasificacionDeCategoria`
(`zona_reglas.js`), que usan las zonas y la llave vía `clasificacionDe` (`llave_service.js`).
Modelos de reglamento editables: `detalle/reglamentos_modelo.js` (el de zonas y llave se arma con las categorías). El resultado de cualquier partido va por `PUT /partidos/:id/resultado`, que
responde las zonas o la llave según la fase (`fase` en la respuesta). Día, hora y cancha (opcionales) van por
`PUT /partidos/:id/programacion` (`PERMITIDO.programarPartidos`: inscripción o en juego); rearmar zonas los borra. Pestaña Llave en el detalle.

Cobro de la inscripción (por torneo): `torneo.monto_inscripcion` (general) y `cobro_titular|banco|cbu|alias`
(públicos en la ficha), `torneo_categoria.monto_inscripcion` (por pareja; null = no cobra por MiPadel) e
`inscripcion.pago_*` (estado null | en_revision | aprobado | rechazado, comprobante privado en Cloudinary).
La pareja manda el comprobante (`POST /api/inscripciones/:id/comprobante`, reglas en `motivoParaNoSubirComprobante`);
el organizador lo ve con enlace firmado y lo aprueba (confirma con el cupo controlado) o lo rechaza con motivo
(`/api/torneos/:id/inscripciones/:id/pago/aprobar|rechazar`). Confirmar sin comprobante (efectivo) sigue andando.

Avisos por correo (`services/common/avisos_service.js`, textos en `avisos_reglas.js`): a `SUPERADMIN_EMAIL_FIJO` (`env.js`)
cuando alguien activa por primera vez su cuenta de organizador y cuando manda el comprobante del plan; al organizador
del torneo con cada inscripción online nueva y cada comprobante de inscripción. Se mandan en segundo plano después de
guardar (un error del correo nunca rompe la acción), nunca a dominios de prueba (`@example.test`…) y se apagan con
`AVISOS_POR_CORREO=no` (los tests de integración y la demo lo hacen solos).
Al anotarse en una categoría que cobra, la ficha pública lleva a `/mis-inscripciones?pagar=<id>&nueva=1` (pago destacado).
Campanita de la barra (`modules/torneos/avisos/campana_avisos.jsx`, en `navbar_config.extras`): invitaciones sin responder y
comprobantes por mandar o rechazados (`avisos/avisos_inscripciones.js`, mismas reglas que el servidor), con la misma consulta
de Mis inscripciones (`inscripciones/use_mis_inscripciones.js`, 5 min en caché, sin polling).
Mis inscripciones: pestañas Activas / Jugadas / Bajas (`?ver=`), lo que pide acción primero y un "próximo paso"
por tarjeta (`inscripciones/secciones_inscripciones.js`).

Usuarios registrados (inicio del panel, solo `super_admin` con `requireRole`): `GET /api/admin/registrados`
(`registrados_service.js`): totales (todos, 7 y 30 días) y los últimos con nombre y fecha, sin contacto ni cuentas de prueba.

Demo: la lógica vive en `services/demo/demo_torneos_service.js` (una creación a la vez). Se crea sola al arrancar con
`DEMO_AL_INICIAR=si` (después del listen; si ya existe no hace nada), desde `/panel` (super admin: crear y borrar en
cascada, `/api/admin/demo`) o con `servidor/scripts/demo_torneos.mjs`. Crea con los servicios dos torneos de la cuenta "Organización Demo"
(`@example.test`, contraseña al azar): uno finalizado y otro en juego (mixto en llave, caballeros en zonas, Suma 9
con zonas terminadas). Solo toca torneos de esa cuenta con la marca `DEMO:` en la descripción.

Herramientas del organizador: duplicar torneo (`POST /api/torneos/:id/duplicar`, campos copiables explícitos en
`torneo_reglas.js`: queda en borrador, sin fechas ni parejas), Excel de inscriptos armado en el navegador
(`detalle/exportar_inscripciones.js`, `;` + BOM y celdas a prueba de fórmulas) y `/mis-torneos/:id/imprimir`
(fixture y llave para imprimir o guardar PDF; el marco del sitio se oculta con `print:hidden`).

Avisos al jugador (campanita + mail): tabla `aviso_usuario` y `usuario.recibir_mails` (preferencia en Mi perfil).
`services/avisos/avisos_jugador_service.js` (`avisarAJugadores`, en segundo plano; borra lo de más de 90 días): inscripción
confirmada o rechazada, comprobante rechazado, invitación (con mail) y horario cargado a mano (solo campanita). Textos en
`avisos_reglas.js`. Rutas `/api/avisos` (mis avisos, `POST /leidos`, `PUT /preferencias`). La campanita suma lo pendiente
(calculado) y las novedades no leídas; al abrirla se marcan leídas.

Cronograma automático: reglas puras en `services/torneos/cronograma_reglas.js` (turnos por día y franja, una pareja no juega
dos a la vez, descanso en turnos, llave después de las zonas y ronda por ronda, lo cargado a mano se respeta, sin azar) y
`cronograma_service.js`: `POST /api/torneos/:id/cronograma/previsualizar` (no guarda) y `POST /cronograma` (guarda y manda
un solo aviso por jugador con todos sus horarios). Botón "Armar cronograma" en la pestaña Zonas (`detalle/cronograma_modal.jsx`).

Lista pública `/torneos`: `GET /api/publico/torneos?q&estado&rama&nivel` (filtros con allowlist en
`publico_reglas.js`; rama/nivel = alguna categoría que lo juegue) trae por torneo categorías, formato, parejas,
lugares libres y premio del campeón en dos consultas por página; los filtros viven en la URL (`tarjeta_torneo.jsx`).

Vista pública (etapa 6): `GET /api/publico/torneos/:id/categorias/:categoriaId` devuelve zonas
(tabla, fixture, resultados) y llave con podio, solo con nombres de parejas, para torneos en
inscripción, en juego o finalizados. Cache-Control de 30 s y botón "Actualizar": sin consultas
automáticas (Neon cobra mientras está despierta). En `/torneos/:id`: `ResultadosPublicos` y
`BotonCompartir` (menú del sistema en celular; en la compu copia el link).

Jugadores (etapa 7, parte): `usuario.codigo_jugador` (lo pone un hook al crear; el arranque completa
las cuentas viejas con `asignarCodigosFaltantes`) e `inscripcion.usuario2_id` (compañero invitado).
Índices únicos parciales impiden estar dos veces vivo en una categoría como titular o invitado; el
cruce (titular en una e invitado en otra) lo frena `yaAnotado` con la categoría bloqueada. Historial:
`services/jugadores/jugador_service.js` (`participacionesDe` trae a varios jugadores en una sola
consulta) y `jugador_reglas.js` (puesto alcanzado por ronda de llave; etiquetas `PUESTOS_ALCANZADOS`
en `torneo_config.js`). Rutas: `/api/jugadores/yo`, `/api/jugadores/:codigo` (público),
`/api/publico/torneos/:id/participantes`, `POST /api/inscripciones/:id/invitacion`. Pantallas:
`/mi-perfil`, `/jugadores/:codigo` y la sección Participantes de `/torneos/:id`. El registro sin
`returnTo` termina en `/mi-perfil?bienvenida=1`; Mi perfil muestra `suscripcion/tarjeta_organizador.jsx`
(invita a organizar o resume el plan; la activación sigue siendo automática en `/mi-suscripcion`).
