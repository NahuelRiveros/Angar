import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Package, ShoppingBag, Truck } from "lucide-react";
import { ESTILOS } from "../../../../../core/estilos.js";
import { aplicarEstilo } from "../../controls/config/aplicar_estilo.js";
import ActionButton from "../../controls/ui/action_button.jsx";
import AdminEmptyState from "../../controls/ui/admin_empty_state.jsx";
import AdminSpinner from "../../controls/ui/admin_spinner.jsx";
import AyudaTooltip from "../../controls/ui/ayuda_tooltip.jsx";
import ComboboxField from "../../controls/ui/combobox_field.jsx";
import ConfirmDialog from "../../controls/ui/confirm_dialog.jsx";
import ConfirmarConMotivo from "../../controls/ui/confirmar_con_motivo.jsx";
import DataGrid from "../../controls/ui/data_grid.jsx";
import ErrorBanner from "../../controls/ui/error_banner.jsx";
import { Cargando, ErrorReintentar } from "../../controls/ui/estados_web.jsx";
import Etiqueta from "../../controls/ui/etiqueta.jsx";
import FilaLista, { Lista } from "../../controls/ui/fila_lista.jsx";
import FormError from "../../controls/ui/form_error.jsx";
import Formulario, { BarraAcciones } from "../../controls/ui/formulario.jsx";
import InputField from "../../controls/ui/input_field.jsx";
import Modal from "../../controls/ui/modal.jsx";
import Pagination from "../../controls/ui/pagination.jsx";
import { Casilla, Encabezado, Pantalla, SegunConsulta, Tarjeta } from "../../controls/ui/pantalla_panel.jsx";
import Pasos from "../../controls/ui/pasos.jsx";
import Pestanas from "../../controls/ui/pestanas.jsx";
import Precio from "../../controls/ui/precio.jsx";
import QuantityInput from "../../controls/ui/quantity_input.jsx";
import SearchField from "../../controls/ui/search_field.jsx";
import SelectField from "../../controls/ui/select_field.jsx";
import SelectorOpciones from "../../controls/ui/selector_opciones.jsx";
import TextareaField from "../../controls/ui/textarea_field.jsx";

// Vitrina del kit (KIT-07): cada pieza de docs/specs/core/componentes.md dibujada con datos de ejemplo y el código
// para usarla. No llama a la API. El selector de estilo prueba los estilos sobre toda la página y, al salir, deja
// el del proyecto como estaba.

const OPCIONES_ESTILO = [{ valor: "", texto: "El del proyecto" }, ...Object.entries(ESTILOS).map(([valor, e]) => ({ valor, texto: e.nombre }))];
const VARIANTES = [["principal", "Principal"], ["secundario", "Secundario"], ["peligro", "Peligro"], ["compra", "Compra"], ["whatsapp", "WhatsApp"]];
const TONOS = ["neutro", "info", "exito", "aviso", "peligro", "destacado"];
const PASOS = [{ clave: "recibido", texto: "Recibido" }, { clave: "confirmado", texto: "Confirmado" }, { clave: "enviado", texto: "Enviado" }, { clave: "entregado", texto: "Entregado" }];
const LOCALIDADES = ["Corrientes", "Resistencia", "Posadas", "Formosa", "Goya", "Paso de los Libres", "Mercedes", "Esquina"].map((l) => ({ value: l, label: l }));
const FILAS = [{ id: 1, producto: "Casco integral", stock: 4, precio: 85000 }, { id: 2, producto: "Guantes", stock: 0, precio: 12000 }, { id: 3, producto: "Campera", stock: 7, precio: 64000 }];
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const consultaFalsa = { cargando: { isPending: true }, error: { isError: true, error: new Error("Sin conexión"), refetch: () => {} }, vacio: { isSuccess: true }, datos: { isSuccess: true } };

function restaurar(raiz, { css, estilo }) {
  raiz.style.cssText = css;
  if (estilo) raiz.dataset.estilo = estilo;
  else delete raiz.dataset.estilo;
}

/** Prueba un estilo sobre toda la página; al salir de la vitrina vuelve el del proyecto. */
function useEstiloDePrueba() {
  const [estilo, setEstilo] = useState("");
  const original = useRef(null);
  useEffect(() => {
    const raiz = document.documentElement;
    original.current = { css: raiz.style.cssText, estilo: raiz.dataset.estilo };
    return () => restaurar(raiz, original.current);
  }, []);
  useEffect(() => {
    const raiz = document.documentElement;
    restaurar(raiz, original.current);
    if (estilo) aplicarEstilo(estilo, raiz);
  }, [estilo]);
  return [estilo, setEstilo];
}

function Muestra({ titulo, codigo, children }) {
  return (
    <Tarjeta titulo={titulo}>
      <div className="flex min-w-0 flex-wrap items-start gap-3">{children}</div>
      {codigo && <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs leading-5 text-slate-100"><code>{codigo}</code></pre>}
    </Tarjeta>
  );
}

function Formularios() {
  const form = useForm({ defaultValues: { nombre: "", rubro: "", nota: "", activo: true, talle: "M" } });
  const [guardado, setGuardado] = useState("");
  const [localidad, setLocalidad] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [busqueda, setBusqueda] = useState("");
  const [barra, setBarra] = useState(false);
  const guardar = async (datos) => {
    await esperar(600);
    setGuardado(`Se guardaría: ${datos.nombre} (${datos.talle}). Es una prueba: no se envía nada.`);
  };
  return (
    <>
      <Muestra titulo="Formulario y campos" codigo={`<Formulario form={form} onEnviar={guardar} textoGuardar="Guardar" cancelar="/panel">
  <InputField label="Nombre" name="nombre" register={form.register} required error={errors.nombre?.message} />
  <SelectField label="Rubro" name="rubro" register={form.register} options={[{ value, label }]} />
  <Casilla name="activo" register={form.register} label="Se ve en la web" />
  <Controller name="talle" control={form.control} render={({ field }) =>
    <SelectorOpciones etiqueta="Talle" opciones={[{ valor: "M", texto: "M" }]} valor={field.value} onCambiar={field.onChange} />} />
</Formulario>`}>
        <div className="w-full max-w-xl">
          <Formulario form={form} onEnviar={guardar} textoGuardar="Probar guardar">
            <InputField label="Nombre" name="nombre" register={form.register} required requiredMessage="Escribí el nombre." error={form.formState.errors.nombre?.message} helperText="Obligatorio: probá guardar vacío." />
            <SelectField label="Rubro" name="rubro" register={form.register} options={[{ value: "motos", label: "Motos" }, { value: "repuestos", label: "Repuestos" }]} />
            <TextareaField label="Nota" name="nota" register={form.register} placeholder="Algo para recordar" />
            <Casilla name="activo" register={form.register} label="Se ve en la web" ayuda="Si no está tildado, queda oculto." />
            <Controller name="talle" control={form.control} render={({ field }) => (
              <SelectorOpciones etiqueta="Talle" opciones={[{ valor: "S", texto: "S" }, { valor: "M", texto: "M" }, { valor: "L", texto: "L", tachada: true }]} valor={field.value} onCambiar={field.onChange} />
            )} />
          </Formulario>
          {guardado && <p className="mt-3 text-sm text-emerald-700" role="status">{guardado}</p>}
        </div>
      </Muestra>

      <Muestra titulo="Campos sueltos" codigo={`<ComboboxField label="Localidad" options={[{ value, label }]} value={v} onChange={setV} />
<QuantityInput value={n} onChange={setN} max={99} />
<SearchField value={q} onSearch={setQ} label="Buscar pedidos" />
<FormError message="No se pudo guardar." />`}>
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <ComboboxField label="Localidad" options={LOCALIDADES} value={localidad} onChange={setLocalidad} />
          <SearchField value={busqueda} onSearch={setBusqueda} label="Buscar pedidos" />
          <QuantityInput value={cantidad} onChange={setCantidad} max={99} />
          <FormError message="Así se ve el error general de un formulario." />
        </div>
      </Muestra>

      <Muestra titulo="Barra fija de un formulario largo" codigo={`<BarraAcciones resumen="3 talles · 2 fotos">…botones…</BarraAcciones>`}>
        <ActionButton variante="secundario" onClick={() => setBarra((b) => !b)}>{barra ? "Ocultar barra" : "Mostrar barra"}</ActionButton>
        {barra && <div className="w-full"><BarraAcciones resumen="3 talles · 2 fotos"><ActionButton onClick={() => setBarra(false)}>Guardar producto</ActionButton></BarraAcciones></div>}
      </Muestra>
    </>
  );
}

function Listados() {
  const [filtro, setFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  return (
    <>
      <Muestra titulo="Filtros, lista y páginas" codigo={`<Pestanas etiqueta="Estado" opciones={[{ valor: "", texto: "Todos", cantidad: 12 }]} valor={estado} onCambiar={setEstado} />
<Lista>
  <FilaLista icono={Package} titulo="Casco integral" subtitulo="Talle M" etiquetas={<Etiqueta tono="exito">Activo</Etiqueta>} extra={<Precio monto={85000} />} to="/admin/…" />
</Lista>
<Pagination page={page} pages={5} total={48} onChange={setPage} />`}>
        <div className="w-full min-w-0 space-y-3">
          <Pestanas etiqueta="Estado" valor={filtro} onCambiar={setFiltro} opciones={[{ valor: "", texto: "Todos", cantidad: 12 }, { valor: "recibido", texto: "Recibido", cantidad: 3 }, { valor: "enviado", texto: "Enviado", cantidad: 7 }, { valor: "cancelado", texto: "Cancelado", cantidad: 2 }]} />
          <Lista>
            <FilaLista icono={Package} titulo="Casco integral" subtitulo="Talle M · código CI-01" etiquetas={<Etiqueta tono="exito">Activo</Etiqueta>} extra={<Precio monto={85000} anterior={92000} />} to="/panel/kit" />
            <FilaLista icono={ShoppingBag} titulo="Pedido #7 · Eva Prueba" subtitulo="25/11, 10:30" etiquetas={<Etiqueta tono="aviso">Recibido</Etiqueta>} acciones={<ActionButton variante="secundario">Ver</ActionButton>} />
            <FilaLista icono={Truck} titulo="Envío a Goya" subtitulo="Sin precio cargado" extra={<Precio monto={null} />} />
          </Lista>
          <Pagination page={pagina} pages={5} total={48} onChange={setPagina} />
        </div>
      </Muestra>

      <Muestra titulo="Tabla" codigo={`<DataGrid rows={filas} columns={[{ key: "producto", label: "Producto", sortable: true }, { key: "stock", label: "Stock", render: (f) => … }]} searchColumns={["producto"]} />`}>
        <div className="w-full min-w-0">
          <DataGrid rows={FILAS} searchColumns={["producto"]} columns={[
            { key: "producto", label: "Producto", sortable: true },
            { key: "stock", label: "Stock", render: (f) => (f.stock ? f.stock : <Etiqueta tono="peligro">Agotado</Etiqueta>) },
            { key: "precio", label: "Precio", render: (f) => <Precio monto={f.precio} tamano="chico" /> },
          ]} />
        </div>
      </Muestra>
    </>
  );
}

function Estados() {
  const [caso, setCaso] = useState("cargando");
  return (
    <>
      <Muestra titulo="Cargando, error y vacío (panel)" codigo={`<SegunConsulta consulta={consulta} vacia={!items.length} icono={Package} tituloVacio="Todavía no hay productos">
  {() => …la lista…}
</SegunConsulta>`}>
        <div className="w-full space-y-3">
          <Pestanas etiqueta="Estado de la consulta" valor={caso} onCambiar={setCaso} opciones={[{ valor: "cargando", texto: "Cargando" }, { valor: "error", texto: "Error" }, { valor: "vacio", texto: "Vacío" }, { valor: "datos", texto: "Con datos" }]} />
          <SegunConsulta consulta={consultaFalsa[caso]} vacia={caso === "vacio"} icono={Package} tituloVacio="Todavía no hay productos" descripcionVacio="Cargá el primero con el botón Nuevo.">
            {() => <p className="text-slate-700">Acá va la lista con los datos.</p>}
          </SegunConsulta>
        </div>
      </Muestra>

      <Muestra titulo="Piezas sueltas y web pública" codigo={`<ErrorReintentar consulta={consulta} mensaje="No pudimos cargar tu pedido." />
<Cargando className="h-24" />  ·  <AdminSpinner />  ·  <AdminEmptyState title="…" />  ·  <ErrorBanner message="…" />`}>
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <ErrorReintentar consulta={consultaFalsa.error} mensaje="No pudimos cargar tu pedido." />
          <Cargando className="h-24" />
          <AdminSpinner />
          <AdminEmptyState title="Sin resultados" description="Probá con otra búsqueda." />
          <ErrorBanner message="No se pudo guardar. Revisá la conexión." />
        </div>
      </Muestra>
    </>
  );
}

function Ventanas() {
  const [abierta, setAbierta] = useState("");
  const cerrar = () => setAbierta("");
  return (
    <Muestra titulo="Ventanas y confirmaciones" codigo={`<Modal open={abierto} onClose={cerrar} title="Editar">…</Modal>
<ConfirmDialog open={abierto} title="¿Borrar la foto?" message="No se puede deshacer." onConfirm={borrar} onClose={cerrar} />
<ConfirmarConMotivo titulo="Cancelar pedido #7" textoConfirmar="Cancelar pedido" peligro onConfirmar={(motivo) => …} onClose={cerrar} />`}>
      <ActionButton variante="secundario" onClick={() => setAbierta("modal")}>Abrir ventana</ActionButton>
      <ActionButton variante="secundario" onClick={() => setAbierta("confirmar")}>Confirmar algo</ActionButton>
      <ActionButton variante="peligro" onClick={() => setAbierta("motivo")}>Cancelar con motivo</ActionButton>
      <Modal open={abierta === "modal"} onClose={cerrar} title="Una ventana del kit">
        <p className="text-slate-700">Para formularios cortos sin salir de la pantalla.</p>
      </Modal>
      <ConfirmDialog open={abierta === "confirmar"} title="¿Borrar la foto?" message="No se puede deshacer." confirmLabel="Borrar" onConfirm={cerrar} onClose={cerrar} />
      {abierta === "motivo" && <ConfirmarConMotivo titulo="Cancelar pedido #7" textoConfirmar="Cancelar pedido" peligro onConfirmar={async () => cerrar()} onClose={cerrar} />}
    </Muestra>
  );
}

export default function KitPage() {
  const [estilo, setEstilo] = useEstiloDePrueba();
  return (
    <Pantalla>
      <Encabezado titulo="Vitrina del kit" descripcion="Las piezas del core con datos de ejemplo y el código para usarlas (docs/specs/core/componentes.md)." />
      <Tarjeta titulo="Estilo">
        <Pestanas etiqueta="Probar estilo" opciones={OPCIONES_ESTILO} valor={estilo} onCambiar={setEstilo} />
        <p className="mt-3 text-sm wrap-anywhere text-slate-600">
          {estilo ? `${ESTILOS[estilo].descripcion} Solo se prueba acá: al salir vuelve el del proyecto. Para usarlo: estilo = "${estilo}" en frontend/src/proyecto/config/theme_config.js.` : "Así se ve con el estilo y los colores de este proyecto."}
        </p>
      </Tarjeta>

      <Muestra titulo="Botones" codigo={`<ActionButton variante="peligro" onClick={…}>Cancelar pedido</ActionButton>
<ActionButton to="/admin/x/nuevo">Nuevo</ActionButton>   <ActionButton cargando>Guardando</ActionButton>
<Link to="/carrito" className={BOTON_SECUNDARIO}>Ver carrito</Link>`}>
        {VARIANTES.map(([variante, texto]) => <ActionButton key={variante} variante={variante}>{texto}</ActionButton>)}
        <ActionButton tamano="grande">Grande</ActionButton>
        <ActionButton cargando>Guardando</ActionButton>
        <ActionButton variante="secundario" to="/panel/kit">Link con forma de botón</ActionButton>
        <span className="inline-flex items-center gap-1 self-center text-sm text-slate-600">Ayuda <AyudaTooltip texto="Una explicación corta, al tocar la i." /></span>
      </Muestra>

      <Muestra titulo="Etiquetas, precios y pasos" codigo={`<Etiqueta tono="peligro">Agotado</Etiqueta>
<Precio monto={15000} anterior={18000} tamano="grande" />
<Pasos pasos={[{ clave: "recibido", texto: "Recibido" }, …]} actual="confirmado" fechas={{ recibido: fecha }} />`}>
        <div className="flex flex-wrap gap-2">{TONOS.map((tono) => <Etiqueta key={tono} tono={tono}>{tono}</Etiqueta>)}</div>
        <div className="flex w-full flex-wrap items-end gap-6">
          <Precio monto={15000} anterior={18000} tamano="grande" />
          <Precio monto={15000.5} />
          <Precio monto={null} />
        </div>
        <div className="w-full"><Pasos pasos={PASOS} actual="confirmado" fechas={{ recibido: "2026-11-25T13:00:00Z", confirmado: "2026-11-25T15:30:00Z" }} /></div>
      </Muestra>

      <Formularios />
      <Listados />
      <Estados />
      <Ventanas />
    </Pantalla>
  );
}
