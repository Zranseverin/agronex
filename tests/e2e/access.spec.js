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
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nouveau rôle' })).toHaveCount(0);
});

test('aucune permission ne donne aucun accès et une session est obligatoire', async ({ page }) => {
  await session(page, []);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Bienvenue' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('nav[aria-label="Modules"] > *')).toHaveCount(0);
  const anonymous = await page.context().newPage();
  await anonymous.goto('/administration/roles');
  await expect(anonymous).toHaveURL(/\/login$/);
});

test('la consultation du magasin ne montre aucun lien de modification', async ({ page }) => {
  await session(page, ['store.view']);
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { id: 1, nom: 'Central' } }));
  await page.goto('/magasin/profil');
  await expect(page.locator('.magasin-identity')).toContainText('Central');
  await expect(page.locator('a[href="/administration/magasin"]')).toHaveCount(0);
  await page.goto('/administration/magasin');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('les actions du catalogue sont absentes en consultation seule', async ({ page }) => {
  await session(page, ['permissions.view']);
  await page.route('**/api/v1/permissions/modules/', route => route.fulfill({ json: [{ module: 'stocks', permissions: [{ id: 1, code: 'stocks.view', libelle: 'Consulter' }] }] }));
  await page.goto('/administration/modules-actions');
  await expect(page.locator('.modules-group')).toContainText('stocks.view');
  await expect(page.locator('.modules-group button')).toHaveCount(0);
  await expect(page.locator('.access-heading-action')).toHaveCount(0);
  await expect(page.locator('.access-editor')).toHaveCount(0);
});

test('les boutons de gestion des roles sont absents en consultation seule', async ({ page }) => {
  await session(page, ['roles.view']);
  await page.route('**/api/v1/roles/', route => route.fulfill({ json: route.request().method() === 'OPTIONS' ? { actions: { POST: { libelle: { required: true }, permission_ids: {} } } } : [{ id: 1, libelle: 'Acheteur', permissions: [] }] }));
  await page.route('**/api/v1/roles/1/', route => route.fulfill({ json: { id: 1, libelle: 'Acheteur', permissions: [] } }));
  await page.route('**/api/v1/permissions/modules/', route => route.fulfill({ json: [] }));
  await page.goto('/administration/roles');
  await expect(page.locator('.access-heading-action')).toHaveCount(0);
  await page.locator('.access-role').click();
  await expect(page.locator('#role-name')).toHaveValue('Acheteur');
  await expect(page.locator('#role-name')).toBeDisabled();
  await expect(page.locator('.access-save')).toHaveCount(0);
  await expect(page.locator('.access-delete')).toHaveCount(0);
});

test('le profil et la configuration masquent leurs boutons de modification', async ({ page }) => {
  await session(page, ['profile.view', 'settings.view']);
  await page.route('**/api/v1/auth/me/', route => route.fulfill({ json: { nom: 'Acheteur', email: 'acheteur@example.com' } }));
  await page.route('**/api/v1/smtp', route => route.fulfill({ json: { host: 'smtp.example.com', port: 587 } }));
  await page.goto('/mon-profil');
  await expect(page.locator('.magasin-details')).toContainText('acheteur@example.com');
  await expect(page.locator('.magasin-action')).toHaveCount(0);
  await page.goto('/administration/configuration');
  await expect(page.locator('#smtp-host')).toHaveValue('smtp.example.com');
  await expect(page.locator('#smtp-host')).toBeDisabled();
  await expect(page.locator('button[type="submit"]')).toHaveCount(0);
});
