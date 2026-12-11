import { test, expect } from '@playwright/test';

const configuration = { id: 1, magasin_id: 1, host: 'smtp.example.com', port: 587, username: 'noreply@example.com', from_email: 'noreply@example.com', securite: 'tls', actif: true };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { id: 1, nom: 'Abidjan' } }));
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'smtp-test-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'settings.view', 'settings.edit', 'store.view'], nom: 'Administrateur', magasin: { nom: 'Abidjan' } } })));
});

test('SMTP : navigation, lecture et enregistrement authentifié', async ({ page }, testInfo) => {
  let payload;
  await page.route(/\/api\/v1\/smtp\/?$/, async route => {
    expect(route.request().headers().authorization).toBe('Bearer smtp-test-token');
    if (route.request().method() === 'PATCH') {
      expect(new URL(route.request().url()).pathname).toBe('/api/v1/smtp/');
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ...configuration, ...payload } });
    }
    return route.fulfill({ json: configuration });
  });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('button', { name: 'Administration', exact: true }).click();
  await page.getByRole('link', { name: 'Configuration', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Configuration SMTP' })).toBeVisible();
  await expect(page.getByLabel('Serveur SMTP')).toHaveValue(configuration.host);
  await expect(page.getByLabel('Activer l’envoi')).toBeChecked();
  await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toBeDisabled();
  await page.getByLabel('Serveur SMTP').fill('mail.example.com');
  await page.getByLabel('Port', { exact: false }).fill('465');
  await page.getByLabel('Sécurité').selectOption('ssl');
  await page.getByLabel('Activer l’envoi').uncheck();
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Configuration SMTP enregistrée.');
  expect(payload).toEqual({ host: 'mail.example.com', port: 465, username: configuration.username, from_email: configuration.from_email, securite: 'ssl', actif: false });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('smtp.png'), fullPage: true });
});

test('SMTP : validation et erreur serveur conservent la saisie', async ({ page }) => {
  let saves = 0;
  await page.route(/\/api\/v1\/smtp\/?$/, route => {
    if (route.request().method() === 'PATCH') {
      saves++;
      return route.fulfill({ status: 400, json: { from_email: ['Adresse refusée par le serveur.'] } });
    }
    return route.fulfill({ json: configuration });
  });
  await page.goto('/administration/configuration');
  await expect(page.getByLabel('Serveur SMTP')).toHaveValue(configuration.host);
  await page.getByLabel('Port', { exact: false }).fill('70000');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Le port doit être compris entre 1 et 65535.')).toBeVisible();
  expect(saves).toBe(0);
  await page.getByLabel('Port', { exact: false }).fill('2525');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Adresse refusée par le serveur.')).toBeVisible();
  await expect(page.getByLabel('Port', { exact: false })).toHaveValue('2525');
  await expect(page.getByText('Configuration SMTP enregistrée.')).toHaveCount(0);
});

test('SMTP : une panne de chargement propose de réessayer', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/v1/smtp', route => ++calls === 1 ? route.abort() : route.fulfill({ json: configuration }));
  await page.goto('/administration/configuration');
  await expect(page.getByRole('alert')).toContainText('Connexion au serveur impossible');
  await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByLabel('Serveur SMTP')).toHaveValue(configuration.host);
});

for (const status of [404, 204]) {
  test(`SMTP : configuration absente (${status}), formulaire et premier enregistrement`, async ({ page }) => {
    let payload;
    await page.route(/\/api\/v1\/smtp\/?$/, route => {
      if (route.request().method() === 'GET') return route.fulfill({ status });
      expect(route.request().method()).toBe('PUT');
      expect(route.request().headers().authorization).toBe('Bearer smtp-test-token');
      payload = route.request().postDataJSON();
      return route.fulfill({ status: 200, json: { ...payload, id: 1, magasin_id: 1 } });
    });
    await page.goto('/administration/configuration');
    await expect(page.getByRole('status')).toContainText('Aucune configuration SMTP');
    await expect(page.getByRole('button', { name: 'Réessayer' })).toBeEnabled();
    await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
    await expect(page.getByText('Renseignez le serveur SMTP.')).toBeVisible();
    expect(payload).toBeUndefined();
    await page.getByLabel('Serveur SMTP').fill('smtp.example.com');
    await page.getByLabel('Identifiant SMTP').fill('noreply@example.com');
    await page.getByLabel('Adresse e-mail d’expédition').fill('noreply@example.com');
    await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
    await expect(page.getByRole('status')).toHaveText('Configuration SMTP enregistrée.');
    expect(payload).toEqual({ host: configuration.host, port: 587, username: configuration.username, from_email: configuration.from_email, securite: 'tls', actif: false });
    await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toBeDisabled();
  });
}
