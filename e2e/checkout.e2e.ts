import { expect, test, type Page } from '@playwright/test';

// Sin E2E_PAY la prueba llega al resumen y no cobra: así no descuenta stock en cada corrida.
const shouldPay = process.env.E2E_PAY === '1';

async function expectWithinViewport(page: Page): Promise<void> {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows, 'la página no debe desbordar a lo ancho').toBe(false);
  await expect(page.getByText('Invalid PrimeUI License')).toHaveCount(0);
}

async function openFirstProduct(page: Page): Promise<void> {
  await page.goto('/');
  const firstProduct = page.locator('a[href^="/products/"]').first();
  await expect(firstProduct).toBeVisible();
  await firstProduct.click();
  await expect(page).toHaveURL(/\/products\//);
  await expect(page.getByText(/disponibles?$/).first()).toBeVisible();
}

async function fillContact(page: Page): Promise<void> {
  await page.getByLabel('Correo').fill('e2e@example.com');
  await page.getByLabel('Dirección').fill('Calle 10 # 20-30');
  await page.getByLabel('Ciudad').fill('Bogotá');
  await page.getByLabel('Departamento').fill('Cundinamarca');
  await page.getByRole('button', { name: 'Continuar' }).click();
}

async function fillCard(page: Page): Promise<void> {
  await page.getByLabel('Número').fill('4242424242424242');
  await expect(page.locator('[data-brand="visa"]').first()).toBeVisible();
  await page.getByLabel('Vencimiento').fill('12/29');
  await page.getByLabel('CVV').fill('123');
  await page.getByLabel('Nombre en la tarjeta').fill('E2E Compra');
  await page.getByRole('button', { name: 'Ver resumen' }).click();
}

async function payAndReturn(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Pagar', exact: true }).click();
  await expect(page.getByText('Pago aprobado')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/Te llevamos al producto en \d+ s/)).toBeVisible();
  await expect(page).toHaveURL(/\/products\//, { timeout: 20_000 });
}

test('el catálogo carga sus fotos y cabe en la pantalla', async ({ page }) => {
  await page.goto('/');
  const photo = page.locator('img').first();
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  await expectWithinViewport(page);
});

test('del producto al resumen de pago con tarjeta Visa', async ({ page }) => {
  await openFirstProduct(page);
  await expectWithinViewport(page);

  await page.getByRole('button', { name: 'Pagar con tarjeta de crédito' }).click();
  await expect(page).toHaveURL(/\/checkout/);
  await fillContact(page);
  await page.getByRole('button', { name: 'Pagar con tarjeta de crédito' }).click();
  await fillCard(page);

  await expect(page.getByText('Tarifa base')).toBeVisible();
  await expect(page.getByText('Total', { exact: true })).toBeVisible();
  await page.getByText('Acepto el reglamento').click();
  await expect(page.getByRole('button', { name: 'Pagar', exact: true })).toBeEnabled();
  await expectWithinViewport(page);

  if (shouldPay) await payAndReturn(page);
});
