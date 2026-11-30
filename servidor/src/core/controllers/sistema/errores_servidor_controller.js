import { datos, hecho } from "../common/responder.js";
import * as errores from "../../services/sistema/errores_servidor_service.js";

export const listarErroresController = datos(() => errores.listarErrores());
export const marcarResueltoController = hecho("ERROR_RESUELTO", "Quedó como resuelto.", ({ params }) => errores.marcarResuelto(params.id));
export const borrarResueltosController = hecho("ERRORES_BORRADOS", "Se borraron los resueltos.", () => errores.borrarResueltos());
