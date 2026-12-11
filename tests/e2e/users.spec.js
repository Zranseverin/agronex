import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'users-test-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'accounts.create', 'store.view'], nom: 'Administrateur' } })));
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { id: 9, nom: 'Magasin Central' } }));
  await page.route(/\/api\/v1\/roles\/.*$/, route => {
    expect(route.request().headers().authorization).toBe('Bearer users-test-token');
    const secondPage = new URL(route.request().url()).searchParams.has('page');
    return route.fulfill({ json: secondPage ? { results: [{ id: 2, libelle: 'Gestionnaire' }], next: null } : { results: [{ id: 1, libelle: 'Acheteur' }], next: '/api/v1/roles/?page=2' } });
  });
});

async function fillUser(page) {
  await page.getByRole('textbox', { name: 'Nom', exact: true }).fill('Kouassi');
  await page.getByLabel('Prénoms').fill('Aya');
  await page.getByLabel('Adresse e-mail').fill('aya@example.com');
  await expect(page.getByRole('combobox', { name: 'Rôle', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Rôle', exact: true }).selectOption({ label: 'Gestionnaire' });
}

test('utilisateur : import de photo, validation et conservation après refus serveur', async ({ page }, testInfo) => {
  const imageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6foAAAAASUVORK5CYII=', 'base64');
  let requests = 0;
  await page.route('**/api/v1/compte/users/', async route => {
    requests++;
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(request.headers().authorization).toBe('Bearer users-test-token');
    expect(request.headers()['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    const form = await new Response(request.postDataBuffer(), { headers: { 'Content-Type': request.headers()['content-type'] } }).formData();
    expect(form.get('photo').name).toBe('portrait.png');
    expect(Buffer.from(await form.get('photo').arrayBuffer())).toEqual(imageBytes);
    expect(form.get('nom')).toBe('Kouassi');
    expect(form.get('role_id')).toBe('2');
    expect(form.get('statut')).toBe('actif');
    expect(form.get('telephone')).toBe('+2250512345678');
    if (requests === 1) return route.fulfill({ status: 400, json: { photo: ['Photo refusée par le serveur.'] } });
    return route.fulfill({ status: 201, json: { id: 10, nom: 'Kouassi', prenoms: 'Aya', email: 'aya@example.com', email_envoye: true } });
  });
  await page.goto('/administration/comptes/nouveau');
  await fillUser(page);
  const photo = page.getByLabel('Photo', { exact: true });
  await page.getByLabel('Téléphone', { exact: true }).fill('+225 05 12 34 56 78');
  await photo.setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid') });
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.locator('#user-photo-error')).toContainText('Choisissez une image');
  expect(requests).toBe(0);
  await photo.setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: imageBytes });
  await expect(page.getByRole('img', { name: 'Aperçu de la photo' })).toHaveAttribute('src', /^blob:/);
  await page.getByRole('button', { name: 'Annuler le choix de la photo' }).click();
  await expect(page.getByRole('img', { name: 'Aperçu de la photo' })).toHaveCount(0);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importer la photo' }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: imageBytes });
  await expect(page.getByText('portrait.png', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('photo-utilisateur.png'), fullPage: true });
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.locator('#user-photo-error')).toHaveText('Photo refusée par le serveur.');
  expect(await photo.evaluate(input => input.files[0]?.name)).toBe('portrait.png');
  await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('Kouassi');
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Compte créé.');
  expect(requests).toBe(2);
  await page.getByRole('button', { name: 'Créer un autre utilisateur' }).click();
  expect(await photo.evaluate(input => input.files.length)).toBe(0);
  await expect(page.getByRole('img', { name: 'Aperçu de la photo' })).toHaveCount(0);
});

test('utilisateur : téléphone ivoirien, logos et validation avant création', async ({ page }) => {
  let payload;
  await page.route('**/api/v1/compte/users/', route => {
    payload = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { ...payload, id: 10, email_envoye: true } });
  });
  await page.goto('/administration/comptes/nouveau');
  await fillUser(page);
  const phone = page.getByLabel('Téléphone', { exact: true });
  const phoneField = page.locator('.smtp-field').filter({ has: phone });
  await expect(phoneField.getByText('+225', { exact: true })).toBeVisible();
  for (const [prefix, operator] of [['07', 'Orange CI'], ['05', 'MTN CI'], ['01', 'Moov Africa CI']]) {
    await phone.fill(prefix);
    const logo = phoneField.getByRole('img', { name: operator, exact: true });
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  }
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.locator('#user-telephone-error')).toHaveText('Saisissez un numéro ivoirien de 10 chiffres.');
  expect(payload).toBeUndefined();
  await phone.fill('');
  await expect(phoneField.getByRole('img')).toHaveCount(0);
  await phone.fill('+225 07 12 34 56 78');
  await expect(phone).toHaveValue('0712345678');
  await expect(phoneField.getByRole('img', { name: 'Orange CI' })).toBeVisible();
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Compte créé.');
  expect(payload.telephone).toBe('+2250712345678');
  await page.getByRole('button', { name: 'Créer un autre utilisateur' }).click();
  await expect(phone).toHaveValue('');
  await expect(phoneField.getByRole('img')).toHaveCount(0);
});

for (const emailSent of [true, false]) {
  test(`utilisateur : création pour le magasin connecté, email_envoye=${emailSent}`, async ({ page }, testInfo) => {
    let payload;
    let requests = 0;
    await page.route('**/api/v1/compte/users/', route => {
      expect(route.request().method()).toBe('POST');
      expect(route.request().headers().authorization).toBe('Bearer users-test-token');
      requests++;
      payload = route.request().postDataJSON();
      return route.fulfill({ status: 201, json: { ...payload, id: 10, magasin_id: 9, email_envoye: emailSent } });
    });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
    const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole('button', { name: 'Administration', exact: true }).click();
    await page.getByRole('link', { name: 'Création de compte' }).click();
    await expect(page.getByRole('heading', { name: 'Créer un utilisateur' })).toBeVisible();
    await fillUser(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('creation-user.png'), fullPage: true });
    await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Compte créé.');
    await expect(page.getByRole('status')).toContainText(emailSent ? 'L’e-mail a été envoyé' : 'l’e-mail n’a pas été envoyé');
    expect(payload).toEqual({ nom: 'Kouassi', prenoms: 'Aya', email: 'aya@example.com', role_id: 2, statut: 'actif' });
    expect(requests).toBe(1);
    await expect(page.getByRole('button', { name: 'Créer le compte', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Créer un autre utilisateur' }).click();
    await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('');
  });
}

test('utilisateur : validation locale et erreur serveur conservent la saisie', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/v1/compte/users/', route => {
    requests++;
    return route.fulfill({ status: 400, json: { email: ['Cette adresse e-mail est déjà utilisée.'] } });
  });
  await page.goto('/administration/comptes/nouveau');
  await expect(page.getByRole('button', { name: 'Créer le compte', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.locator('#user-nom-error')).toHaveText('Renseignez le champ « Nom ».');
  const summary = page.getByRole('alert').filter({ hasText: 'Corrigez les champs suivants' });
  await expect(summary).toBeFocused();
  await summary.getByRole('link', { name: 'Renseignez le champ « Nom ».' }).click();
  await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toBeFocused();
  expect(requests).toBe(0);
  await fillUser(page);
  await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
  await expect(page.getByText('Cette adresse e-mail est déjà utilisée.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('Kouassi');
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('utilisateur : erreur et liste de rôles vide empêchent la création', async ({ page }) => {
  let reads = 0;
  await page.route(/\/api\/v1\/roles\/.*$/, route => ++reads === 1 ? route.abort() : route.fulfill({ json: [] }));
  await page.goto('/administration/comptes/nouveau');
  await expect(page.getByRole('alert')).toContainText('Impossible de charger les choix');
  await expect(page.getByRole('button', { name: 'Créer le compte', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByText('Aucun choix disponible.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Créer le compte', exact: true })).toBeDisabled();
});

for (const scenario of [
  { name: 'erreur globale', status: 400, json: { non_field_errors: ['La configuration SMTP du magasin est absente.'] }, expected: 'La configuration SMTP du magasin est absente.' },
  { name: 'validation imbriquée', status: 422, json: { message: 'Données refusées.', errors: { email: ['Cette adresse est déjà utilisée.'] } }, expected: 'Cette adresse est déjà utilisée.', summary: 'Données refusées.' },
  { name: 'champ requis absent du contrat', status: 400, json: { magasin_id: ['Ce champ est obligatoire.'] }, expected: 'magasin_id : Ce champ est obligatoire.' },
  { name: 'panne serveur non JSON', status: 500, body: '<html>Server Error</html>', expected: 'Le serveur a rencontré une erreur pendant la création du compte (HTTP 500).' },
]) {
  test(`utilisateur : diagnostic ${scenario.name}`, async ({ page }) => {
    await page.route('**/api/v1/compte/users/', route => route.fulfill({ status: scenario.status, ...(scenario.json ? { json: scenario.json } : { body: scenario.body, contentType: 'text/html' }) }));
    await page.goto('/administration/comptes/nouveau');
    await fillUser(page);
    await page.getByRole('button', { name: 'Créer le compte', exact: true }).click();
    await expect(page.getByText(scenario.expected, { exact: true })).toBeVisible();
    if (scenario.summary) await expect(page.getByText(scenario.summary, { exact: true })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('Kouassi');
    await expect(page.getByRole('status')).toHaveCount(0);
  });
}
