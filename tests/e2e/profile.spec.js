import { test, expect } from '@playwright/test';

const profile = { id: 7, nom: 'Ancien', prenoms: 'Jean', email: 'profil@example.com', telephone: '+2250700000000', photo: '', role_id: 2, role: { id: 2, code: 'gestionnaire', libelle: 'Gestionnaire' }, magasin_id: 9, magasin: { id: 9, nom: 'Mon magasin' }, statut: 'actif' };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => !sessionStorage.getItem('agronex.auth') && sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'profile-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'profile.view', 'profile.edit', 'store.view'], id: 7, nom: 'Ancien', email: 'profil@example.com', role: 'Gestionnaire' } })));
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { nom: 'Magasin Central' } }));
});

test('le profil enregistré actualise le header et persiste après rechargement', async ({ page }) => {
  let current = { ...profile };
  await page.route('**/api/v1/auth/me/', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: current });
    expect(route.request().method()).toBe('PATCH');
    expect(route.request().headers().authorization).toBe('Bearer profile-token');
    expect(route.request().postDataJSON()).toEqual({ nom: 'Nouveau' });
    current = { ...current, nom: 'Nouveau' };
    return route.fulfill({ json: current });
  });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Ancien', exact: true }).click();
  await page.getByRole('link', { name: 'Mon profil', exact: true }).click();
  await expect(page.locator('.magasin-details')).toContainText('Gestionnaire');
  await expect(page.locator('.magasin-details')).toContainText('Mon magasin');
  await expect(page.locator('#profile-nom')).toHaveCount(0);
  await page.getByRole('button', { name: 'Modifier mon profil', exact: true }).click();
  await page.getByLabel('Nom', { exact: false }).first().fill('Nouveau');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Votre profil a été mis à jour.');
  await expect(page.getByRole('button', { name: 'Nouveau', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.magasin-details')).toContainText('Nouveau');
  await expect(page.locator('#profile-nom')).toHaveCount(0);
});

test('la photo est affichée, validée et envoyée en multipart', async ({ page }) => {
  const photo = 'https://example.com/portrait.png';
  const newPhoto = 'https://example.com/nouveau.png';
  await page.route('**/api/v1/auth/me/', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { ...profile, photo } });
    expect(route.request().headers()['content-type']).toContain('multipart/form-data; boundary=');
    expect(route.request().postDataBuffer().toString()).toContain('filename="portrait.png"');
    return route.fulfill({ json: { ...profile, photo: newPhoto } });
  });
  await page.goto('/mon-profil');
  await expect(page.getByAltText('Photo de profil')).toHaveAttribute('src', photo);
  await page.getByRole('button', { name: 'Modifier mon profil', exact: true }).click();
  await expect(page.getByAltText('Aperçu de la photo')).toHaveAttribute('src', photo);
  await page.locator('#profile-photo').setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid') });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Choisissez une image PNG, JPG, WebP ou ICO.')).toBeVisible();
  await page.locator('#profile-photo').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64') });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Votre profil a été mis à jour.');
  await expect(page.getByAltText('Photo de profil')).toHaveAttribute('src', newPhoto);
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('agronex.auth')).user.photo)).toBe(newPhoto);
});

test('un refus du serveur conserve la session et les modifications à corriger', async ({ page }) => {
  await page.route('**/api/v1/auth/me/', route => route.request().method() === 'GET' ? route.fulfill({ json: profile }) : route.fulfill({ status: 422, json: { errors: { email: ['Cette adresse est déjà utilisée.'] } } }));
  await page.goto('/mon-profil');
  await page.getByRole('button', { name: 'Modifier mon profil', exact: true }).click();
  await page.getByLabel('Adresse e-mail').fill('autre@example.com');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Cette adresse est déjà utilisée.')).toBeVisible();
  await expect(page.getByLabel('Adresse e-mail')).toHaveValue('autre@example.com');
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('agronex.auth')).user.email)).toBe('profil@example.com');
});

test('annuler revient à la fiche et abandonne les modifications', async ({ page }) => {
  await page.route('**/api/v1/auth/me/', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: profile });
  });
  await page.goto('/mon-profil');
  await page.getByRole('button', { name: 'Modifier mon profil', exact: true }).click();
  await page.locator('#profile-nom').fill('Brouillon');
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mon profil', exact: true })).toBeVisible();
  await expect(page.locator('#profile-nom')).toHaveCount(0);
  await page.getByRole('button', { name: 'Modifier mon profil', exact: true }).click();
  await expect(page.locator('#profile-nom')).toHaveValue('Ancien');
});

