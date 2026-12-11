import { test, expect } from '@playwright/test';

async function session(page, permissions) {
  await page.addInitScript(permissions => sessionStorage.setItem('agronex.auth', JSON.stringify({
    accessToken: 'test-token', expiresAt: Date.now() + 3600000,
    user: { nom: 'Acheteur', permissions },
  })), permissions);
}

test('les menus et contenus respectent les permissions', async ({ page }) => {
  await session(page, ['achats.view']);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Derniers achats' })).toBeVisible();
  await expect(page.locator('.dash-nav-item').filter({ hasText: 'Achats et pesées' })).toHaveCount(1);
  await expect(page.locator('.dash-admin-toggle')).toHaveCount(0);
  await expect(page.locator('#overview')).toHaveCount(0);
  await expect(page.locator('#production')).toHaveCount(0);
  await expect(page.locator('#financing')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nouvel achat' })).toHaveCount(0);
  await page.goto('/administration/roles');
  await expect(page.getByRole('heading', { name: 'Accès non autorisé' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nouveau rôle' })).toHaveCount(0);
});

test('aucune permission ne donne aucun accès et une session est obligatoire', async ({ page }) => {
  await session(page, []);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Accès non autorisé' })).toBeVisible();
  await expect(page.locator('nav[aria-label="Modules"] > *')).toHaveCount(0);
  const anonymous = await page.context().newPage();
  await anonymous.goto('/administration/roles');
  await expect(anonymous).toHaveURL(/\/login$/);
});
