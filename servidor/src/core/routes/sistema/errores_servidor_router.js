import { Router } from "express";
import { z } from "zod";
import * as c from "../../controllers/sistema/errores_servidor_controller.js";
import { requireAuth, requireRole } from "../../middleware/auth_middleware.js";
import { validar } from "../../middleware/validar.js";

// ERR-05: los errores del servidor son técnicos (rutas, pilas): solo los ve el Administrador del sistema.
const esquemaId = z.object({ id: z.coerce.number().int().positive("Id no válido.") });

export const erroresServidorRouter = Router();
erroresServidorRouter.use(requireAuth, requireRole("super_admin"));
erroresServidorRouter.get("/", c.listarErroresController);
erroresServidorRouter.delete("/resueltos", c.borrarResueltosController);
erroresServidorRouter.patch("/:id/resuelto", validar({ params: esquemaId }), c.marcarResueltoController);
