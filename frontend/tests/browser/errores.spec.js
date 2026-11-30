import { expect, test } from "@playwright/test";

// ERR-05: la pantalla de errores del servidor, con API simulada. Es del core: corre en todos los proyectos.
const ERRORES = [
  { id: 1, metodo: "POST", ruta: "/api/auth/login", mensaje: "no existe la relación «usuario»", pila: "Error: no existe la relación\n    at login (auth_service.js:20)", usuario_id: null, veces: 3, primera_vez: "2026-11-30T12:00:00Z", ultima_vez: "2026-11-30T13:00:00Z", resuelto: false },
  { id: 2, metodo: "GET", ruta: "/api/pedidos/:id", mensaje: "se cortó la conexión", pila: null, usuario_id: 4, veces: 1, primera_vez: "2026-11-29T12:00:00Z", ultima_vez: "2026-11-29T12:00:00Z", resuelto: true },
];

async function entrar(page, roles) {
  const llamadas = [];
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE" };
  await page.addInitScript(() => localStorage.setItem("token", "sesion-de-prueba"));
  await page.route((url) => url.pathname.startsWith("/api/"), (route) => {
    const pedido = route.request();
    if (pedido.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const clave = `${pedido.method()} ${new URL(pedido.url()).pathname.replace(/^\/api/, "")}`;
    llamadas.push(clave);
    if (clave === "GET /auth/me") return route.fulfill({ headers: cors, json: { ok: true, usuario: { id: 1, nombre: "Eva", apellido: "Prueba", roles, permisos: [] } } });
    if (clave === "GET /sistema/errores") return route.fulfill({ headers: cors, json: { ok: true, data: ERRORES } });
    return route.fulfill({ headers: cors, json: { ok: true, mensaje: "Quedó como resuelto.", data: [] } });
  });
  return llamadas;
}

test("ERR-05: muestra los pendientes, el detalle y marca resuelto", async ({ page }) => {
  const llamadas = await entrar(page, ["super_admin"]);
  await page.goto("/panel/errores");
  await expect(page.getByText("no existe la relación «usuario»")).toBeVisible();
  await expect(page.getByText("3 veces")).toBeVisible();
  await expect(page.getByText("se cortó la conexión"), "los resueltos no se ven en Pendientes").toHaveCount(0);

  await page.getByRole("button", { name: "Ver" }).click();
  await expect(page.getByRole("dialog").getByText("at login (auth_service.js:20)")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Resuelto", exact: true }).click();
  await expect.poll(() => llamadas.includes("PATCH /sistema/errores/1/resuelto")).toBe(true);
  await page.getByRole("button", { name: /Resueltos/ }).click();
  await expect(page.getByText("se cortó la conexión")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});

test("ERR-05: sin ser Administrador del sistema no se entra ni se consulta", async ({ page }) => {
  const llamadas = await entrar(page, ["admin"]);
  await page.goto("/panel/errores");
  await expect(page.getByRole("heading", { name: "Errores del servidor" })).toHaveCount(0);
  expect(llamadas).not.toContain("GET /sistema/errores");
});
