import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "../../api/http.js";

// Errores del servidor (ERR-05). Se leen solo al abrir la pantalla o con "Actualizar": nada periódico ni al volver
// a la pestaña, para no despertar la base sin necesidad.
const datos = (promesa) => promesa.then((r) => r.data.data);
const respuesta = (promesa) => promesa.then((r) => r.data);
const CLAVE = ["sistema", "errores"];

export const useErrores = () => useQuery({ queryKey: CLAVE, queryFn: () => datos(http.get("/sistema/errores")), refetchOnWindowFocus: false });

function useCambio(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE }) });
}
export const useMarcarResuelto = () => useCambio((id) => respuesta(http.patch(`/sistema/errores/${id}/resuelto`)));
export const useBorrarResueltos = () => useCambio(() => respuesta(http.delete("/sistema/errores/resueltos")));
