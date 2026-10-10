import { expect, test } from "@playwright/test";
import { expect as authExpect, test as authTest } from "./fixtures";

const hasAuthCredentials =
  Boolean(process.env.TEST_EMAIL) && Boolean(process.env.TEST_PASSWORD);

test.describe("Admin Audit Security & Protection", () => {
  test("redirects unauthenticated user from /admin/audit to /login", async ({
    page,
  }) => {
    await page.goto("/admin/audit");
    await expect(page).toHaveURL(/\/login$/);
  });
});

authTest.describe("Admin Audit Logs & Timeline Flow", () => {
  authTest.skip(
    !hasAuthCredentials,
    "TEST_EMAIL/TEST_PASSWORD not configured for authenticated e2e.",
  );

  authTest(
    "renders audit widget on admin dashboard and navigates to audit page",
    async ({ authenticatedPage }) => {
      const page = authenticatedPage;

      await page.goto("/admin");
      await authExpect(
        page.getByRole("heading", { name: /panel de control/i }),
      ).toBeVisible();

      // Check for Recent Audit widget and ActionCard
      await authExpect(
        page.getByRole("heading", { name: /registro de actividad y auditor[ií]a/i }),
      ).toBeVisible();
      await authExpect(
        page.getByRole("heading", { name: /registro de cambios/i }),
      ).toBeVisible();

      // Navigate to /admin/audit
      await page.getByRole("link", { name: /ver historial/i }).first().click();
      await authExpect(page).toHaveURL(/\/admin\/audit/);

      // Verify page title and structure
      await authExpect(
        page.getByRole("heading", { name: /registro de auditor[ií]a/i }),
      ).toBeVisible();

      // Verify filter form presence
      await authExpect(page.locator("#table_name")).toBeVisible();
      await authExpect(page.locator("#action")).toBeVisible();
      await authExpect(page.locator("#date_from")).toBeVisible();
      await authExpect(page.locator("#date_to")).toBeVisible();

      // Apply filter
      await page.selectOption("#table_name", "players");
      await page.getByRole("button", { name: /aplicar filtros/i }).click();

      await authExpect(page).toHaveURL(/table_name=players/);
      await authExpect(page.getByRole("link", { name: /limpiar filtros/i })).toBeVisible();
    },
  );
});
