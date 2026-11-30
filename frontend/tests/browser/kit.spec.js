import { expect, test } from "@playwright/test";

// KIT-07: la vitrina del kit, con API simulada (solo la sesión). Corre en todos los proyectos: es del core.
async function entrar(page, roles) {
  await page.addInitScript(() => localStorage.setItem("token", "sesion-de-prueba"));
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE" };
  await page.route((url) => url.pathname.startsWith("/api/"), (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (new URL(route.request().url()).pathname === "/api/auth/me") return route.fulfill({ headers: cors, json: { ok: true, usuario: { id: 1, nombre: "Eva", apellido: "Prueba", roles, permisos: [] } } });
    return route.fulfill({ headers: cors, json: { ok: true, data: [] } });
  });
  // Las tipografías de Google no hacen falta para probar: sin red, la prueba no espera por ellas.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
}

const variable = (page, nombre) => page.evaluate((n) => document.documentElement.style.getPropertyValue(n), nombre);
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();

test("KIT-07: muestra las piezas, prueba un estilo y al salir deja el del proyecto", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  await page.goto("/panel/kit");
  await expect(page.getByRole("heading", { name: "Vitrina del kit" })).toBeVisible();
  for (const titulo of ["Botones", "Formulario y campos", "Filtros, lista y páginas", "Ventanas y confirmaciones"]) await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
  const delProyecto = await variable(page, "--kt-teal-700");

  await page.getByRole("button", { name: "Moderno" }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.estilo)).toBe("moderno");
  expect(await variable(page, "--kt-teal-700")).toBe("#4f46e5");
  await sinDesborde(page);

  await page.getByRole("button", { name: "El del proyecto" }).click();
  await expect.poll(() => variable(page, "--kt-teal-700")).toBe(delProyecto);

  await page.getByRole("button", { name: "Clásico" }).click();
  await page.getByRole("link", { name: "Link con forma de botón" }).waitFor();
  await page.goto("/panel");
  await expect.poll(() => variable(page, "--kt-teal-700")).toBe(delProyecto);
});

test("KIT-07: el formulario de ejemplo valida y no envía nada", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  const envios = [];
  page.on("request", (r) => r.method() !== "GET" && r.method() !== "OPTIONS" && envios.push(r.url()));
  await page.goto("/panel/kit");
  await page.getByRole("button", { name: "Probar guardar" }).click();
  await expect(page.getByText("Escribí el nombre.")).toBeVisible();
  await page.getByLabel("Nombre").fill("Casco");
  await page.getByRole("button", { name: "Probar guardar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Se guardaría: Casco (M)" })).toBeVisible();
  expect(envios).toEqual([]);
});

test("KIT-07: sin ser Administrador del sistema no se entra", async ({ page }) => {
  await entrar(page, ["admin"]);
  await page.goto("/panel/kit");
  await expect(page.getByRole("heading", { name: "Vitrina del kit" })).toHaveCount(0);
});
