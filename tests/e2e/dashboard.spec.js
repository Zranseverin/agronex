import { test, expect } from '@playwright/test';

test('dashboard : sections, filtres et absence de débordement', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  await expect(page.getByLabel('Indicateurs').locator('article')).toHaveCount(8);
  await expect(page.locator('#purchases tbody tr')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('dashboard.png'), fullPage: true });
  await page.getByRole('combobox', { name: 'Produit', exact: true }).selectOption('Cacao');
  await expect(page.locator('#purchases')).toContainText('Aucun achat pour ces filtres.');
  await page.getByRole('combobox', { name: 'Campagne', exact: true }).selectOption('2025/2026');
  await expect(page.getByRole('status')).toContainText('Aucune donnée');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Campagne', exact: true }).selectOption('2026/2027');
  await page.getByRole('combobox', { name: 'Produit', exact: true }).selectOption('Tous les produits');
  await expect(page.getByRole('progressbar')).toHaveCount(3);
  await expect(page.locator('#purchases tbody tr')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('dashboard : ajout local d’un achat et retour du focus', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Nouvel achat', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Fournisseur', { exact: true }).fill('Planteur Test');
  await dialog.getByRole('combobox', { name: 'Produit', exact: true }).selectOption('Cacao');
  await dialog.getByLabel('Poids net (kg)').fill('100');
  await dialog.getByLabel('Prix au kg (FCFA)').fill('2000');
  await dialog.getByRole('button', { name: 'Ajouter à la démonstration' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Nouvel achat', exact: true })).toBeFocused();
  await expect(page.locator('#purchases tbody tr')).toHaveCount(5);
  await expect(page.locator('#purchases tbody tr').first()).toContainText('Planteur Test');
  await expect(page.getByRole('status')).toContainText('effacé au rechargement');
  await page.reload();
  await expect(page.locator('#purchases tbody tr')).toHaveCount(4);
});

test('dashboard : navigation mobile et déconnexion', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({
    accessToken: 'test-token', expiresAt: Date.now() + 3600000,
    user: { nom: 'Administrateur', role: { libelle: 'Administrateur' } },
  })));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Ouvrir le menu', exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.getByRole('navigation', { name: 'Modules' })).toBeVisible();
    await page.getByRole('link', { name: 'Achats et pesées' }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
  }
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('agronex.auth'))).toBeNull();
});
