import { test, expect } from '@playwright/test';

test('dashboard statique : contenu de la maquette et affichage adaptatif', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'desktop') await page.setViewportSize({ width: 1676, height: 837 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'dashboard-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'achats.view', 'achats.create', 'production.view', 'finances.view', 'prix.view', 'store.view'] } })));
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { nom: 'Abidjan' } }));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  await expect(page.getByLabel('Indicateurs').locator('article')).toHaveCount(8);
  await expect(page.getByRole('progressbar')).toHaveCount(3);
  await expect(page.locator('.reference-purchases tbody tr')).toHaveCount(4);
  await expect(page.locator('.reference-financing-row')).toHaveCount(6);
  await expect(page.getByText('données de démonstration, fictives', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('dashboard.png'), fullPage: true });
  const sidebar = page.getByRole('complementary', { name: 'Navigation principale' });
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) {
    await expect(sidebar).not.toBeVisible();
    await menu.click();
    await expect(sidebar).toBeVisible();
    await sidebar.getByRole('link', { name: 'Achats et pesées' }).click();
    await expect(sidebar).not.toBeVisible();
    await expect(page).toHaveURL(/#purchases$/);
  } else {
    await expect(sidebar).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('dashboard : la déconnexion efface la session', async ({ page }) => {
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { id: 1, nom: 'Abidjan' } }));
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({
    accessToken: 'test-token', expiresAt: Date.now() + 3600000,
    user: { permissions: ['dashboard.view', 'achats.view', 'achats.create', 'production.view', 'finances.view', 'prix.view', 'store.view'], nom: 'Administrateur', role: 'Gestionnaire', magasin: { nom: 'Abidjan' } },
  })));
  await page.goto('/dashboard');
  const account = page.getByRole('button', { name: 'Administrateur', exact: true });
  await expect(account).toHaveAttribute('aria-expanded', 'false');
  await account.click();
  await expect(page.locator('#account-dropdown')).toContainText('Gestionnaire');
  await expect(page.locator('#account-dropdown')).toContainText('Abidjan');
  await page.keyboard.press('Escape');
  await expect(account).toHaveAttribute('aria-expanded', 'false');
  await expect(account).toBeFocused();
  await account.click();
  await page.locator('.reference-navbar').getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('agronex.auth'))).toBeNull();
});
