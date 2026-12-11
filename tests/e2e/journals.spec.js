import { test, expect } from '@playwright/test';

const audit = { id: 42, utilisateur_id: 7, action: 'UPDATE', table_cible: 'users', enregistrement_id: 15, anciennes_valeurs: { nom: 'Ancien nom' }, nouvelles_valeurs: { nom: 'Nouveau nom', password: '[masqué]' }, justification: 'Correction du nom', adresse_ip: '192.0.2.1', date_action: '2026-12-11T10:30:00Z' };
const connexion = { id: 42, utilisateur_id: 7, identifiant: 'utilisateur@example.com', succes: true, adresse_ip: '192.0.2.1', appareil: 'Mozilla/5.0', date_connexion: '2026-12-11T10:30:00Z' };

async function session(page, permissions) {
  await page.addInitScript(permissions => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'journals-token', expiresAt: Date.now() + 3600000, user: { nom: 'Responsable', permissions } })), permissions);
}

for (const [kind, permission, entry, title] of [
  ['audit', 'journal_audit.view', audit, 'Journal d’audit'],
  ['connexions', 'journal_connexions.view', connexion, 'Journal de connexion'],
]) {
  const endpoint = `/journal-${kind}/`;
  const path = `/administration/journal-${kind}`;

  test(`${kind} : navigation, pagination, détail et rechargement`, async ({ page }, testInfo) => {
    await session(page, [permission]);
    let details = 0;
    await page.route(`**/api/v1/journal-${kind}/**`, route => {
      expect(route.request().method()).toBe('GET');
      expect(route.request().headers().authorization).toBe('Bearer journals-token');
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('/42/')) { details++; return route.fulfill({ json: entry }); }
      const second = url.searchParams.get('page') === '2';
      return route.fulfill({ json: { count: 2, next: second ? null : `https://api.example.org/api/v1${endpoint}?page=2`, previous: second ? `https://api.example.org/api/v1${endpoint}` : null, results: [second ? entry : { ...entry, id: 0 }] } });
    });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Bienvenue' })).toBeVisible();
    const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole('button', { name: 'Administration', exact: true }).click();
    await page.getByRole('link', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Consulter l’entrée 0' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${kind}-list.png`), fullPage: true });
    await expect(page.getByRole('button', { name: 'Précédent' })).toBeDisabled();
    await page.getByRole('button', { name: 'Suivant' }).click();
    await expect(page).toHaveURL(`${path}?page=2`);
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled();
    await page.getByRole('link', { name: 'Consulter l’entrée 42' }).click();
    await expect(page).toHaveURL(`${path}/42?page=2`);
    await expect(page.getByRole('heading', { name: 'Entrée n° 42' })).toBeVisible();
    if (kind === 'audit') {
      await expect(page.locator('.journal-values')).toContainText('Ancien nom');
      await expect(page.locator('.journal-values')).toContainText('Nouveau nom');
      await expect(page.locator('.journal-values')).toContainText('[masqué]');
      await expect(page.locator('.journal-fields')).toContainText('Correction du nom');
    } else {
      await expect(page.locator('.journal-result')).toHaveText('Réussie');
      await expect(page.locator('.journal-fields')).toContainText('Mozilla/5.0');
    }
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Entrée n° 42' })).toBeVisible();
    expect(details).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${kind}-detail.png`), fullPage: true });
    await page.getByRole('link', { name: 'Retour au journal' }).click();
    await expect(page).toHaveURL(`${path}?page=2`);
    await page.getByRole('button', { name: 'Précédent' }).click();
    await expect(page.getByRole('link', { name: 'Consulter l’entrée 0' })).toBeVisible();
  });

  test(`${kind} : erreur, nouvel essai et liste vide`, async ({ page }) => {
    await session(page, [permission]);
    let reads = 0;
    await page.route(`**/api/v1/journal-${kind}/`, route => ++reads === 1 ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: { count: 0, results: [], next: null, previous: null } }));
    await page.goto(path);
    await expect(page.getByRole('alert')).toContainText('Impossible de charger le journal');
    await page.getByRole('button', { name: 'Réessayer' }).click();
    await expect(page.getByText('Aucune entrée dans ce journal.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled();
    await page.getByRole('button', { name: 'Actualiser' }).click();
    await expect(page.getByText('Aucune entrée dans ce journal.')).toBeVisible();
    expect(reads).toBe(3);
  });

  test(`${kind} : menu masqué et aucune requête sans permission`, async ({ page }) => {
    await session(page, []);
    let calls = 0;
    await page.route(`**/api/v1/journal-${kind}/**`, route => { calls++; return route.fulfill({ json: {} }); });
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: title, exact: true })).toHaveCount(0);
    await page.goto(`${path}/42`);
    await expect(page).toHaveURL('/dashboard');
    expect(calls).toBe(0);
  });

  test(`${kind} : permission héritée du rôle et séparation des modules`, async ({ page }) => {
    await page.addInitScript(permission => sessionStorage.setItem('agronex.auth', JSON.stringify({
      accessToken: 'journals-token', expiresAt: Date.now() + 3600000,
      user: { permissions: [], role: { id: 3, libelle: 'Contrôleur', permissions: [{ id: 91, code: permission }] } },
    })), permission);
    await page.route(`**/api/v1/journal-${kind}/`, route => route.fulfill({ json: { count: 1, results: [entry], next: null, previous: null } }));
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Consulter l’entrée 42' })).toBeVisible();
    const otherKind = kind === 'audit' ? 'connexions' : 'audit';
    await expect(page.locator(`a[href="/administration/journal-${otherKind}"]`)).toHaveCount(0);
    let calls = 0;
    await page.route(`**/api/v1/journal-${otherKind}/**`, route => { calls++; return route.fulfill({ json: {} }); });
    await page.goto(`/administration/journal-${otherKind}/42`);
    await expect(page).toHaveURL('/dashboard');
    expect(calls).toBe(0);
  });
}

test('les permissions des deux modules peuvent être attribuées à un rôle', async ({ page }) => {
  await session(page, ['roles.view', 'roles.edit']);
  const permissions = [{ id: 91, module: 'journal_audit', code: 'journal_audit.view', libelle: 'Consulter le journal d’audit' }, { id: 92, module: 'journal_connexions', code: 'journal_connexions.view', libelle: 'Consulter le journal de connexion' }];
  const role = { id: 3, libelle: 'Contrôleur', permissions: [] };
  let payload;
  await page.route('**/api/v1/roles/', route => route.fulfill({ json: route.request().method() === 'OPTIONS' ? { actions: { POST: { libelle: { required: true }, permission_ids: {} } } } : [role] }));
  await page.route('**/api/v1/permissions/modules/', route => route.fulfill({ json: permissions.map(permission => ({ module: permission.module, permissions: [permission] })) }));
  await page.route('**/api/v1/roles/3/', route => {
    if (route.request().method() === 'PATCH') { payload = route.request().postDataJSON(); return route.fulfill({ json: role }); }
    return route.fulfill({ json: role });
  });
  await page.goto('/administration/roles');
  await page.getByRole('button', { name: /Contrôleur/ }).click();
  await expect(page.locator('.access-module')).toHaveCount(2);
  await page.getByRole('checkbox', { name: /Consulter le journal d’audit/ }).check();
  await page.getByRole('checkbox', { name: /Consulter le journal de connexion/ }).check();
  await page.getByRole('button', { name: 'Enregistrer le rôle' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Rôle enregistré.' })).toBeVisible();
  expect(payload).toEqual({ libelle: 'Contrôleur', permission_ids: [91, 92] });
});

test('connexion : échec explicite et détail introuvable', async ({ page }) => {
  await session(page, ['journal_connexions.view']);
  await page.route('**/api/v1/journal-connexions/', route => route.fulfill({ json: { count: 1, results: [{ ...connexion, succes: false }], next: null, previous: null } }));
  await page.route('**/api/v1/journal-connexions/42/', route => route.fulfill({ status: 404, json: {} }));
  await page.goto('/administration/journal-connexions');
  await expect(page.getByText('Échouée', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Consulter l’entrée 42' }).click();
  await expect(page.getByRole('alert')).toContainText('introuvable');
  await expect(page.locator('.journal-detail')).toHaveCount(0);
});

test('audit : valeurs texte et réponse invalide', async ({ page }) => {
  await session(page, ['journal_audit.view']);
  let valid = true;
  await page.route('**/api/v1/journal-audit/42/', route => route.fulfill({ json: valid ? { ...audit, anciennes_valeurs: 'texte brut', nouvelles_valeurs: '{"nom":"Valeur JSON"}' } : { detail: 'incorrect' } }));
  await page.goto('/administration/journal-audit/42');
  await expect(page.locator('.journal-values')).toContainText('texte brut');
  await expect(page.locator('.journal-values')).toContainText('Valeur JSON');
  valid = false;
  await page.getByRole('button', { name: 'Actualiser' }).click();
  await expect(page.getByRole('alert')).toContainText('Impossible de charger');
  await expect(page.locator('.journal-detail')).toHaveCount(0);
});
