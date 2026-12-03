import { expect, test } from "@playwright/test";

test("home renders with security headers", async ({ page, request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("catalog and product listing render", async ({ page }) => {
  await page.goto("/productos");
  await expect(
    page.getByRole("heading", { name: /Encuentra tu descanso/i }),
  ).toBeVisible();
});

test("admin routes require authentication", async ({ page }) => {
  const response = await page.goto("/admin/pedidos");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Entra a tu tienda." })).toBeVisible();
});
