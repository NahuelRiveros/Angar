// Genera piezas nuevas de un rubro ya conectadas entre sí y armadas con el kit del core (GEN). Spec:
// docs/specs/core/generador.md.
//
// Uso (desde la raíz del proyecto):
//   node scripts/nuevo.mjs entidad <rubro> <nombre>            → muestra qué archivos crearía, sin tocar nada
//   node scripts/nuevo.mjs entidad <rubro> <nombre> --crear    → los crea y dice qué conectar a mano
// Opciones: --plural <p> · --texto "categoría" --texto-plural "categorías" (con acentos, para la pantalla)
//           --ruta /taller/proveedores (API) · --permiso proveedores.editar
//
// Una "entidad" es una lista que el personal administra desde el panel (alta, edición, baja lógica): modelo,
// esquemas Zod, service, controller, router y test en el servidor; API, hooks de TanStack Query y la pantalla
// en la web. Nunca pisa un archivo que ya existe.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pascal = (t) => t.split("_").map((p) => p[0].toUpperCase() + p.slice(1)).join("");
const camel = (t) => pascal(t)[0].toLowerCase() + pascal(t).slice(1);
const kebab = (t) => t.replaceAll("_", "-");
const pluralizar = (p) => (/[aeiou]$/.test(p) ? `${p}s` : p.endsWith("z") ? `${p.slice(0, -1)}ces` : `${p}es`);
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);

/** Todos los nombres que salen de uno: proveedor → proveedores, Proveedor, /proveedores, proveedores.editar… */
export function nombres(rubro, singular, opciones = {}) {
  for (const [valor, que] of [[rubro, "El rubro"], [singular, "El nombre"]]) {
    if (!/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(valor ?? "")) throw new Error(`${que} va en minúsculas, sin acentos ni espacios, con _ entre palabras (ej. tipo_service).`);
  }
  // En español se pluraliza la primera palabra: tipo_service → tipos_service.
  const [primera, ...resto] = singular.split("_");
  const plural = opciones.plural ?? [pluralizar(primera), ...resto].join("_");
  if (plural === singular) throw new Error("El plural tiene que ser distinto del singular: pasalo con --plural.");
  return {
    rubro, singular, plural,
    Singular: pascal(singular), Plural: pascal(plural), plurales: camel(plural),
    texto: opciones.texto ?? singular.replaceAll("_", " "),
    textoPlural: opciones.textoPlural ?? plural.replaceAll("_", " "),
    tabla: singular,
    rutaApi: opciones.ruta ?? `/${kebab(plural)}`,
    rutaPanel: `/admin/${kebab(plural)}`,
    permiso: opciones.permiso ?? `${plural}.editar`,
    codigo: singular.toUpperCase(),
  };
}

/** { ruta relativa: contenido } de cada archivo, y los pasos para conectarlo. Sin tocar el disco. */
export function armarEntidad(n) {
  const srv = `servidor/src/modulos/${n.rubro}`;
  const web = `frontend/src/modules/${n.rubro}/${n.plural}`;
  const archivos = {
    [`${srv}/models/${n.singular}.js`]: `import { DataTypes } from "sequelize";
import { defineModel } from "../../../core/models/common/define_model.js";

// ${mayuscula(n.textoPlural)} (generado con scripts/nuevo.mjs: sumá las columnas propias). La tabla la crea el arranque
// cuando el modelo está en \`modelos\` de modulo.js, después de las tablas que referencia.
export const ${n.Singular} = defineModel("${n.Singular}", {
  nombre: { type: DataTypes.STRING(100), allowNull: false },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  creado_en: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  eliminado_en: { type: DataTypes.DATE, allowNull: true }, // baja lógica: lo borrado no se pierde
}, { tableName: "${n.tabla}" });
`,
    [`${srv}/services/${n.singular}_esquemas.js`]: `import { z } from "zod";

// Lo que se puede cargar de ${n.textoPlural}. Sin base de datos, para probarlo solo (servidor/tests/${n.singular}.test.mjs).
export const esquema${n.Singular} = z.object({
  nombre: z.string({ error: "Escribí el nombre." }).trim().min(1, "Escribí el nombre.").max(100, "Máximo 100 caracteres."),
  activo: z.boolean().default(true),
});

export const esquemaId${n.Singular} = z.object({ id: z.coerce.number().int().positive("Id no válido.") });
`,
    [`${srv}/services/${n.singular}_service.js`]: `import { ErrorApp } from "../../../core/services/common/errores.js";
import { obtenerOFallar } from "../../../core/services/common/consultas.js";
import { ${n.Singular} } from "../models/${n.singular}.js";

// ${mayuscula(n.textoPlural)}: recibe datos ya validados (${n.singular}_esquemas.js) y, si algo esperado falla, lanza un ErrorApp.
const CAMPOS = ["id", "nombre", "activo"];
const vigentes = { eliminado_en: null };
const buscar = (id) => obtenerOFallar(${n.Singular}, { id, ...vigentes }, "No se encontró: puede que lo hayan borrado.");

async function exigirNombreLibre(nombre, menos = null) {
  const otro = await ${n.Singular}.findOne({ where: { nombre, ...vigentes }, attributes: ["id"] });
  if (otro && otro.id !== menos) throw new ErrorApp("NOMBRE_REPETIDO", \`Ya existe "\${nombre}".\`, 409);
}

export const listar${n.Plural} = () => ${n.Singular}.findAll({ where: vigentes, attributes: CAMPOS, order: [["nombre", "ASC"]] });

export async function crear${n.Singular}(datos) {
  await exigirNombreLibre(datos.nombre);
  const nuevo = await ${n.Singular}.create(datos);
  return { id: nuevo.id };
}

export async function actualizar${n.Singular}(id, datos) {
  const fila = await buscar(id);
  await exigirNombreLibre(datos.nombre, fila.id);
  await fila.update(datos);
}

export async function borrar${n.Singular}(id) {
  const fila = await buscar(id);
  await fila.update({ eliminado_en: new Date() });
}
`,
    [`${srv}/controllers/${n.singular}_controller.js`]: `import { datos, hecho } from "../../../core/controllers/common/responder.js";
import * as servicio from "../services/${n.singular}_service.js";

// Una línea por ruta; sin try/catch: los errores los responde el manejador central del core.
export const listar${n.Plural}Controller = datos(() => servicio.listar${n.Plural}());
export const crear${n.Singular}Controller = hecho("${n.codigo}_GUARDADO", "Se guardó.", ({ body }) => servicio.crear${n.Singular}(body), 201);
export const actualizar${n.Singular}Controller = hecho("${n.codigo}_GUARDADO", "Se guardó.", ({ params, body }) => servicio.actualizar${n.Singular}(params.id, body));
export const borrar${n.Singular}Controller = hecho("${n.codigo}_BORRADO", "Se borró.", ({ params }) => servicio.borrar${n.Singular}(params.id));
`,
    [`${srv}/routes/${n.singular}_router.js`]: `import { Router } from "express";
import { requireAuth, requirePermiso } from "../../../core/middleware/auth_middleware.js";
import { validar } from "../../../core/middleware/validar.js";
import * as c from "../controllers/${n.singular}_controller.js";
import { esquema${n.Singular}, esquemaId${n.Singular} } from "../services/${n.singular}_esquemas.js";

// ${mayuscula(n.textoPlural)} (panel). Va en \`rutas\` de modulo.js como ["${n.rutaApi}", ${n.plurales}Router].
export const ${n.plurales}Router = Router();
${n.plurales}Router.use(requireAuth, requirePermiso("${n.permiso}"));
${n.plurales}Router.get("/", c.listar${n.Plural}Controller);
${n.plurales}Router.post("/", validar({ body: esquema${n.Singular} }), c.crear${n.Singular}Controller);
${n.plurales}Router.put("/:id", validar({ params: esquemaId${n.Singular}, body: esquema${n.Singular} }), c.actualizar${n.Singular}Controller);
${n.plurales}Router.delete("/:id", validar({ params: esquemaId${n.Singular} }), c.borrar${n.Singular}Controller);
`,
    [`servidor/tests/${n.singular}.test.mjs`]: `import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { esquema${n.Singular}, esquemaId${n.Singular} } from "../src/modulos/${n.rubro}/services/${n.singular}_esquemas.js";

test("${n.Plural}: un nombre válido se guarda sin espacios de más", () => {
  assert.deepEqual(esquema${n.Singular}.parse({ nombre: "  Ejemplo " }), { nombre: "Ejemplo", activo: true });
});

test("${n.Plural}: sin nombre o con un id que no es número, avisa en español", () => {
  const sinNombre = esquema${n.Singular}.safeParse({ nombre: "  " });
  assert.equal(sinNombre.success, false);
  assert.equal(sinNombre.error.issues[0].message, "Escribí el nombre.");
  assert.equal(esquemaId${n.Singular}.safeParse({ id: "abc" }).success, false);
});

test("${n.Plural}: todas las rutas piden ingresar y el permiso ${n.permiso}", () => {
  const rutas = readFileSync(new URL("../src/modulos/${n.rubro}/routes/${n.singular}_router.js", import.meta.url), "utf8");
  assert.match(rutas, /${n.plurales}Router\\.use\\(requireAuth, requirePermiso\\("${n.permiso.replaceAll(".", "\\.")}"\\)\\)/);
});
`,
    [`${web}/${n.plural}_api.js`]: `import { http } from "../../../core/api/http.js";

// API de ${n.textoPlural} (servidor/src/modulos/${n.rubro}/routes/${n.singular}_router.js).
const datos = (promesa) => promesa.then((r) => r.data.data);
const respuesta = (promesa) => promesa.then((r) => r.data);

export const get${n.Plural} = () => datos(http.get("${n.rutaApi}"));
export const guardar${n.Singular} = ({ id, ...valores }) => respuesta(id ? http.put(\`${n.rutaApi}/\${id}\`, valores) : http.post("${n.rutaApi}", valores));
export const borrar${n.Singular} = (id) => respuesta(http.delete(\`${n.rutaApi}/\${id}\`));
`,
    [`${web}/use_${n.plural}.js`]: `import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { borrar${n.Singular}, get${n.Plural}, guardar${n.Singular} } from "./${n.plural}_api.js";

const CLAVE = ["${n.rubro}", "${n.plural}"];

export const use${n.Plural} = () => useQuery({ queryKey: CLAVE, queryFn: get${n.Plural} });

function useCambio(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE }) });
}
export const useGuardar${n.Singular} = () => useCambio(guardar${n.Singular});
export const useBorrar${n.Singular} = () => useCambio(borrar${n.Singular});
`,
    [`${web}/${n.plural}_page.jsx`]: `import { useState } from "react";
import { useForm } from "react-hook-form";
import { List, Pencil, Plus, Trash2 } from "lucide-react";
import ActionButton from "../../../core/controls/ui/action_button.jsx";
import ConfirmDialog from "../../../core/controls/ui/confirm_dialog.jsx";
import Etiqueta from "../../../core/controls/ui/etiqueta.jsx";
import FilaLista, { Lista } from "../../../core/controls/ui/fila_lista.jsx";
import Formulario from "../../../core/controls/ui/formulario.jsx";
import InputField from "../../../core/controls/ui/input_field.jsx";
import Modal from "../../../core/controls/ui/modal.jsx";
import { Casilla, Encabezado, Pantalla, SegunConsulta } from "../../../core/controls/ui/pantalla_panel.jsx";
import { useToast } from "../../../core/controls/toast/use_toast.js";
import { mensajeError } from "../../../core/utils/errores.js";
import { useBorrar${n.Singular}, useGuardar${n.Singular}, use${n.Plural} } from "./use_${n.plural}.js";

// ${mayuscula(n.textoPlural)} en el panel: lista, alta, edición y baja, con las piezas del kit (/panel/kit).
export default function ${n.Plural}Page() {
  const toast = useToast();
  const consulta = use${n.Plural}();
  const borrar = useBorrar${n.Singular}();
  const [editando, setEditando] = useState(null); // null: cerrado · {}: alta · fila: edición
  const [aBorrar, setABorrar] = useState(null);

  async function confirmarBorrado() {
    try { toast.success((await borrar.mutateAsync(aBorrar.id)).mensaje); }
    catch (error) { toast.error(mensajeError(error, "No se pudo borrar.")); }
    setABorrar(null);
  }

  const agregar = <ActionButton onClick={() => setEditando({})}><Plus size={16} aria-hidden="true" /> Agregar</ActionButton>;
  return (
    <Pantalla>
      <Encabezado titulo="${mayuscula(n.textoPlural)}" descripcion="[COMPLETAR: qué se administra acá, en una frase.]">{agregar}</Encabezado>
      <SegunConsulta consulta={consulta} vacia={consulta.data?.length === 0} icono={List}
        tituloVacio="Todavía no hay ${n.textoPlural}" descripcionVacio="Cargá el primero con Agregar." accionVacio={agregar}>
        {() => (
          <Lista>
            {consulta.data.map((fila) => (
              <FilaLista key={fila.id} titulo={fila.nombre} etiquetas={!fila.activo && <Etiqueta>No se ve</Etiqueta>}
                acciones={<>
                  <ActionButton variante="secundario" onClick={() => setEditando(fila)} aria-label={\`Editar \${fila.nombre}\`}><Pencil size={16} aria-hidden="true" /></ActionButton>
                  <ActionButton variante="peligro" onClick={() => setABorrar(fila)} aria-label={\`Borrar \${fila.nombre}\`}><Trash2 size={16} aria-hidden="true" /></ActionButton>
                </>} />
            ))}
          </Lista>
        )}
      </SegunConsulta>
      {editando && <Editar${n.Singular} fila={editando} onClose={() => setEditando(null)} />}
      <ConfirmDialog open={Boolean(aBorrar)} title={\`¿Borrar "\${aBorrar?.nombre ?? ""}"?\`} message="Deja de aparecer en la lista." confirmLabel="Borrar"
        loading={borrar.isPending} onConfirm={confirmarBorrado} onClose={() => setABorrar(null)} />
    </Pantalla>
  );
}

/** Alta y edición. Los errores del servidor (por campo o generales) los muestra <Formulario>. */
function Editar${n.Singular}({ fila, onClose }) {
  const toast = useToast();
  const guardar = useGuardar${n.Singular}();
  const form = useForm({ defaultValues: { nombre: fila.nombre ?? "", activo: fila.activo ?? true } });
  const { register, formState: { errors } } = form;

  async function enviar(valores) {
    toast.success((await guardar.mutateAsync({ ...valores, id: fila.id })).mensaje);
    onClose();
  }
  return (
    <Modal open onClose={onClose} busy={guardar.isPending} title={fila.id ? \`Editar \${fila.nombre}\` : "Agregar ${n.texto}"}>
      <Formulario form={form} onEnviar={enviar} cancelar={onClose}>
        <InputField label="Nombre" name="nombre" register={register} required requiredMessage="Escribí el nombre." error={errors.nombre?.message} autoComplete="off" />
        <Casilla name="activo" register={register} label="Se ve" ayuda="Si no está tildado, queda guardado pero no se muestra." />
      </Formulario>
    </Modal>
  );
}
`,
  };

  const pasos = [
    `servidor/src/modulos/${n.rubro}/modulo.js:
      import { ${n.Singular} } from "./models/${n.singular}.js";
      import { ${n.plurales}Router } from "./routes/${n.singular}_router.js";
      en modelos: ${n.Singular},   ·   en rutas: ["${n.rutaApi}", ${n.plurales}Router],`,
    `proyecto/permisos_rubros.js, en los permisos del rubro (y su grupo):
      { codigo: "${n.permiso}", grupo: "[COMPLETAR]", nombre: "Editar ${n.textoPlural}", descripcion: "[COMPLETAR]", porDefecto: ["supervisor"] },`,
    `frontend/src/modules/${n.rubro}/rutas.jsx:
      const ${n.Plural}Page = lazy(() => import("./${n.plural}/${n.plural}_page.jsx"));
      en rutasPanel: { path: "${n.rutaPanel}", element: protegida(<${n.Plural}Page />, { permisos: ["${n.permiso}"] }) },`,
    `frontend/src/modules/${n.rubro}/modulo.js, en menu.panel (con import { List } from "lucide-react", u otro ícono):
      { label: "${mayuscula(n.textoPlural)}", to: "${n.rutaPanel}", requiereAuth: true, permisos: ["${n.permiso}"], icon: List },`,
    "Probar: node scripts/verificar.mjs --solo servidor (y después el resto). Las decisiones de negocio (campos, quién puede) van a la spec del rubro.",
  ];
  return { archivos, pasos };
}

/** `raiz`: la carpeta del proyecto (los tests usan una temporal). Devuelve el código de salida. */
export function principal(args, raiz = RAIZ) {
  const [tipo, rubro, nombre] = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.match(/^--(plural|texto|texto-plural|ruta|permiso)$/));
  const opcion = (clave) => { const i = args.indexOf(`--${clave}`); return i >= 0 ? args[i + 1] : undefined; };
  if (tipo !== "entidad" || !rubro || !nombre) {
    console.log("Uso: node scripts/nuevo.mjs entidad <rubro> <nombre> [--crear] [--plural …] [--texto …] [--texto-plural …] [--ruta …] [--permiso …]");
    return 1;
  }
  let n;
  try { n = nombres(rubro, nombre, { plural: opcion("plural"), texto: opcion("texto"), textoPlural: opcion("texto-plural"), ruta: opcion("ruta"), permiso: opcion("permiso") }); }
  catch (error) { console.log(error.message); return 1; }
  const rubros = fs.existsSync(path.join(raiz, "servidor/src/modulos")) ? fs.readdirSync(path.join(raiz, "servidor/src/modulos")).filter((r) => !r.startsWith("_")) : [];
  if (!rubros.includes(rubro) || !fs.existsSync(path.join(raiz, "frontend/src/modules", rubro))) {
    console.log(`No existe el rubro "${rubro}" (en servidor/src/modulos y frontend/src/modules). Los que hay: ${rubros.join(", ") || "ninguno"}.`);
    return 1;
  }
  const { archivos, pasos } = armarEntidad(n);
  const existentes = Object.keys(archivos).filter((r) => fs.existsSync(path.join(raiz, r)));
  if (existentes.length) {
    console.log("Estos archivos ya existen y no se pisan:\n" + existentes.map((r) => "  " + r).join("\n"));
    return 1;
  }
  const crear = args.includes("--crear");
  console.log(`${crear ? "Creados" : "Se crearían"} (${n.textoPlural}: API ${n.rutaApi}, panel ${n.rutaPanel}, permiso ${n.permiso}):`);
  for (const [relativo, contenido] of Object.entries(archivos)) {
    console.log("  " + relativo);
    if (!crear) continue;
    fs.mkdirSync(path.dirname(path.join(raiz, relativo)), { recursive: true });
    fs.writeFileSync(path.join(raiz, relativo), contenido);
  }
  if (!crear) {
    console.log("\nNo se creó nada. Para crearlos: agregá --crear");
    return 0;
  }
  console.log("\nFalta conectarlo (a mano, así se ve qué cambia en cada archivo):");
  pasos.forEach((paso, i) => console.log(`\n${i + 1}. ${paso}`));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
