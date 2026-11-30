import { useState } from "react";
import { Bug, RotateCw } from "lucide-react";
import ActionButton from "../../controls/ui/action_button.jsx";
import ConfirmDialog from "../../controls/ui/confirm_dialog.jsx";
import Etiqueta from "../../controls/ui/etiqueta.jsx";
import FilaLista, { Lista } from "../../controls/ui/fila_lista.jsx";
import Modal from "../../controls/ui/modal.jsx";
import { Encabezado, Pantalla, SegunConsulta } from "../../controls/ui/pantalla_panel.jsx";
import Pestanas from "../../controls/ui/pestanas.jsx";
import { useToast } from "../../controls/toast/use_toast.js";
import { formatearFechaHora } from "../../utils/formatear_fecha.js";
import { mensajeError } from "../../utils/errores.js";
import { useBorrarResueltos, useErrores, useMarcarResuelto } from "./errores_api.js";

// ERR-05: los errores inesperados del servidor, para enterarse antes de que avise un cliente.
export default function ErroresPage() {
  const toast = useToast();
  const consulta = useErrores();
  const resolver = useMarcarResuelto();
  const borrar = useBorrarResueltos();
  const [filtro, setFiltro] = useState("pendientes");
  const [viendo, setViendo] = useState(null);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  const todos = consulta.data ?? [];
  const pendientes = todos.filter((e) => !e.resuelto);
  const visibles = filtro === "pendientes" ? pendientes : filtro === "resueltos" ? todos.filter((e) => e.resuelto) : todos;

  async function hacer(accion, valor, siFalla) {
    try { toast.success((await accion.mutateAsync(valor)).mensaje); }
    catch (error) { toast.error(mensajeError(error, siFalla)); }
  }

  return (
    <Pantalla>
      <Encabezado titulo="Errores del servidor" descripcion="Lo que falló sin que el sistema lo esperara. Si un error se repite, suma veces en la misma fila.">
        <ActionButton variante="secundario" onClick={() => consulta.refetch()} cargando={consulta.isFetching}><RotateCw size={16} aria-hidden="true" /> Actualizar</ActionButton>
        {todos.length > pendientes.length && <ActionButton variante="secundario" onClick={() => setConfirmarBorrado(true)}>Borrar resueltos</ActionButton>}
      </Encabezado>
      <Pestanas etiqueta="Qué errores ver" valor={filtro} onCambiar={setFiltro} opciones={[
        { valor: "pendientes", texto: "Pendientes", cantidad: pendientes.length },
        { valor: "resueltos", texto: "Resueltos", cantidad: todos.length - pendientes.length },
        { valor: "todos", texto: "Todos", cantidad: todos.length },
      ]} />
      <SegunConsulta consulta={consulta} vacia={!visibles.length} icono={Bug}
        tituloVacio={filtro === "pendientes" ? "No hay errores pendientes" : "No hay errores acá"} descripcionVacio="Cuando algo falle en el servidor, va a aparecer en esta lista.">
        {() => (
          <Lista>
            {visibles.map((e) => (
              <FilaLista key={e.id} icono={Bug} titulo={e.mensaje} subtitulo={`${e.metodo} ${e.ruta} · última vez ${formatearFechaHora(e.ultima_vez)}`}
                etiquetas={<>
                  <Etiqueta tono={e.resuelto ? "exito" : "peligro"}>{e.resuelto ? "Resuelto" : "Pendiente"}</Etiqueta>
                  {e.veces > 1 && <Etiqueta tono="aviso">{e.veces} veces</Etiqueta>}
                </>}
                acciones={<>
                  <ActionButton variante="secundario" onClick={() => setViendo(e)}>Ver</ActionButton>
                  {!e.resuelto && <ActionButton variante="secundario" cargando={resolver.isPending && resolver.variables === e.id}
                    onClick={() => hacer(resolver, e.id, "No se pudo marcar.")}>Resuelto</ActionButton>}
                </>} />
            ))}
          </Lista>
        )}
      </SegunConsulta>

      <Modal open={Boolean(viendo)} onClose={() => setViendo(null)} title="Detalle del error">
        {viendo && (
          <div className="space-y-3 text-sm text-slate-700">
            <p className="font-semibold text-slate-900 wrap-anywhere">{viendo.mensaje}</p>
            <p>{viendo.metodo} {viendo.ruta}</p>
            <p>Primera vez: {formatearFechaHora(viendo.primera_vez)} · última: {formatearFechaHora(viendo.ultima_vez)} · {viendo.veces} {viendo.veces === 1 ? "vez" : "veces"}</p>
            {viendo.usuario_id && <p>Cuenta que lo provocó la última vez: #{viendo.usuario_id}</p>}
            {viendo.pila && <pre className="max-h-72 overflow-auto rounded-xl bg-slate-900 p-3 text-xs leading-5 text-slate-100">{viendo.pila}</pre>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={confirmarBorrado} title="¿Borrar los errores resueltos?" message="Los pendientes quedan." confirmLabel="Borrar"
        loading={borrar.isPending} onConfirm={async () => { await hacer(borrar, undefined, "No se pudo borrar."); setConfirmarBorrado(false); }}
        onClose={() => setConfirmarBorrado(false)} />
    </Pantalla>
  );
}
