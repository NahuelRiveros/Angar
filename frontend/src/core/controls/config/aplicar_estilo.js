import { ESTILOS } from "../../../../../core/estilos.js";

const fuentesDescargadas = new Set();

/**
 * Pone en la página las variables y tipografías de un estilo (`core/estilos.js`). Lo usan el arranque
 * (apply_brand_theme.js) y la vitrina del kit para probar estilos. Devuelve false si el estilo no existe.
 */
export function aplicarEstilo(clave, raiz = document.documentElement) {
  const estilo = ESTILOS[clave];
  if (!estilo) return false;
  raiz.dataset.estilo = clave;
  for (const [nombre, valor] of Object.entries(estilo.variables)) raiz.style.setProperty(nombre, valor);
  raiz.style.setProperty("--kt-font-display", estilo.fuentes.display);
  raiz.style.setProperty("--kt-font-body", estilo.fuentes.body);
  // Cada tipografía se descarga una sola vez, y solo la del estilo que se usa.
  if (!fuentesDescargadas.has(clave)) {
    fuentesDescargadas.add(clave);
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: `https://fonts.googleapis.com/css2?${estilo.google}&display=swap` }));
  }
  return true;
}
