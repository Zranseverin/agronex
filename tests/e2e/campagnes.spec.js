import { test, expect } from '@playwright/test';

const campaign = { id: 0, code: '2026/2027', date_debut: '2026-10-01', date_fin: '2027-09-30', statut: 'preparation', magasin_id: 1, user_id: 7, created_at: '2026-12-11T10:00:00Z' };
const allRights = ['campaigns.view', 'campaigns.create', 'campaigns.edit', 'campaigns.delete'];
async function session(page, permissions = allRights) {
  await page.addInitScript(permissions => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'campaign-token', expiresAt: Date.now() + 3600000, user: { nom: 'Responsable', permissions } })), permissions);
}

test('campagnes : menu, liste paginée et détail', async ({ page }, testInfo) => {
  await session(page);
  await page.route(/\/api\/v1\/campagnes\/.*$/, route => {
    expect(route.request().headers().authorization).toBe('Bearer campaign-token');
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/0/')) return route.fulfill({ json: campaign });
    const second = url.searchParams.get('page') === '2';
    return route.fulfill({ json: { count: 2, next: second ? null : 'https://api.example.org/api/v1/campagnes/?page=2', previous: second ? '/api/v1/campagnes/' : null, results: [second ? campaign : { ...campaign, id: 1, code: '2025/2026' }] } });
  });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Bienvenue' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('link', { name: 'Campagnes', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Consulter la campagne 2025/2026' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('campagnes-list.png'), fullPage: true });
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect(page).toHaveURL('/campagnes?page=2');
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled();
  await page.getByRole('link', { name: 'Consulter la campagne 2026/2027' }).click();
  await expect(page.getByRole('heading', { name: '2026/2027', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.journal-fields')).toContainText('01/10/2026');
  await page.getByRole('link', { name: 'Retour aux campagnes' }).click();
  await expect(page).toHaveURL('/campagnes?page=2');
  await page.getByRole('button', { name: 'Précédent' }).click();
  await expect(page.getByRole('link', { name: 'Consulter la campagne 2025/2026' })).toBeVisible();
});

test('campagnes : création, validation et refus serveur sans perte de saisie', async ({ page }, testInfo) => {
  await session(page);
  let writes = 0;
  await page.route('**/api/v1/campagnes/', route => {
    writes++;
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ code: '2026/2027', date_debut: '2026-10-01', date_fin: '2027-09-30', statut: 'preparation' });
    return writes === 1 ? route.fulfill({ status: 422, json: { errors: { code: ['Ce code existe déjà.'] } } }) : route.fulfill({ status: 201, json: campaign });
  });
  await page.route('**/api/v1/campagnes/0/', route => route.fulfill({ json: campaign }));
  await page.goto('/campagnes/nouvelle');
  await page.getByRole('button', { name: 'Créer la campagne' }).click();
  await expect(page.getByText('Renseignez le code.', { exact: true })).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Code *', { exact: true }).fill('2026/2027');
  await page.getByLabel('Date de début *').fill('2026-10-01');
  await page.getByLabel('Date de fin *').fill('2026-09-30');
  await page.getByRole('button', { name: 'Créer la campagne' }).click();
  await expect(page.getByText(/La date de fin doit/)).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Date de fin *').fill('2026-10-01');
  await page.getByRole('button', { name: 'Créer la campagne' }).click();
  await expect(page.getByText(/La date de fin doit/)).toBeVisible();
  expect(writes).toBe(0);
  await page.getByLabel('Date de fin *').fill('2027-09-30');
  await page.getByRole('button', { name: 'Créer la campagne' }).click();
  await expect(page.getByText('Ce code existe déjà.')).toBeVisible();
  await expect(page.getByLabel('Code *', { exact: true })).toHaveValue('2026/2027');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('campagne-form.png'), fullPage: true });
  await page.getByRole('button', { name: 'Créer la campagne' }).click();
  await expect(page).toHaveURL('/campagnes/0');
  await expect(page.getByRole('status')).toHaveText('Campagne créée.');
});

test('campagnes : modification PATCH et statut en cours', async ({ page }) => {
  await session(page);
  let current = { ...campaign };
  let payload;
  await page.route('**/api/v1/campagnes/0/', route => {
    if (route.request().method() === 'PATCH') { payload = route.request().postDataJSON(); current = { ...current, ...payload }; }
    return route.fulfill({ json: current });
  });
  await page.goto('/campagnes/0/modifier');
  await expect(page.getByLabel('Code *', { exact: true })).toHaveValue('2026/2027');
  await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toBeDisabled();
  await page.getByLabel('Statut *').selectOption('en_cours');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page).toHaveURL('/campagnes/0');
  await expect(page.getByText('En cours', { exact: true })).toBeVisible();
  expect(payload).toEqual({ code: campaign.code, date_debut: campaign.date_debut, date_fin: campaign.date_fin, statut: 'en_cours' });
});

test('campagnes : terminer et supprimer avec confirmation, conserver les erreurs', async ({ page }) => {
  await session(page);
  let current = { ...campaign };
  let deletes = 0;
  let patches = 0;
  await page.route('**/api/v1/campagnes/0/', route => {
    if (route.request().method() === 'PATCH') { patches++; expect(route.request().postDataJSON()).toEqual({ statut: 'cloturee' }); current = { ...current, statut: 'cloturee' }; }
    if (route.request().method() === 'DELETE') { deletes++; return deletes === 1 ? route.fulfill({ status: 409, json: { detail: 'La campagne contient des achats.' } }) : route.fulfill({ status: 204 }); }
    return route.fulfill({ json: current });
  });
  await page.route('**/api/v1/campagnes/', route => route.fulfill({ json: { count: 0, results: [], next: null, previous: null } }));
  await page.goto('/campagnes/0');
  await page.getByRole('button', { name: 'Terminer la campagne' }).click();
  expect(patches).toBe(0);
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(page.getByText('Terminée', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Terminer la campagne' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Supprimer la campagne' }).click();
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  expect(deletes).toBe(0);
  await page.getByRole('button', { name: 'Supprimer la campagne' }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('La campagne contient des achats.');
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(page).toHaveURL('/campagnes');
  await expect(page.getByText('Aucune campagne disponible.')).toBeVisible();
});

test('campagnes : consultation seule et routes protégées', async ({ page }) => {
  await session(page, ['campaigns.view']);
  let writes = 0;
  await page.route(/\/api\/v1\/campagnes\/.*$/, route => {
    if (route.request().method() !== 'GET') writes++;
    return route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/0/') ? campaign : { count: 1, results: [campaign], next: null, previous: null } });
  });
  await page.goto('/campagnes');
  await expect(page.getByRole('link', { name: 'Nouvelle campagne' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Consulter la campagne 2026/2027' }).click();
  await expect(page.getByRole('link', { name: 'Modifier la campagne' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Supprimer|Terminer/ })).toHaveCount(0);
  for (const path of ['/campagnes/nouvelle', '/campagnes/0/modifier']) {
    await page.goto(path);
    await expect(page).toHaveURL('/dashboard');
  }
  expect(writes).toBe(0);
});

test('campagnes : menu masqué sans droit et aucune requête', async ({ page }) => {
  await session(page, []);
  let calls = 0;
  await page.route('**/api/v1/campagnes/**', route => { calls++; return route.fulfill({ json: {} }); });
  await page.goto('/campagnes');
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('a[href="/campagnes"]')).toHaveCount(0);
  expect(calls).toBe(0);
});

test('campagnes : les anciens codes ne donnent aucun accès API', async ({ page }) => {
  await session(page, ['campagnes.view', 'campagnes.create', 'campagnes.edit', 'campagnes.delete']);
  let calls = 0;
  await page.route('**/api/v1/campagnes/**', route => { calls++; return route.fulfill({ json: {} }); });
  await page.goto('/campagnes');
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('a[href="/campagnes"]')).toHaveCount(0);
  expect(calls).toBe(0);
});

test('campagnes : erreur API, nouvel essai, liste vide et détail absent', async ({ page }) => {
  await session(page);
  let reads = 0;
  await page.route('**/api/v1/campagnes/', route => ++reads === 1 ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: { count: 0, results: [], next: null, previous: null } }));
  await page.route('**/api/v1/campagnes/0/', route => route.fulfill({ status: 404, json: {} }));
  await page.goto('/campagnes');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByText('Aucune campagne disponible.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled();
  await page.goto('/campagnes/0');
  await expect(page.getByRole('alert')).toContainText('introuvable');
});

test('campagnes : la modification autorise les statuts accept?s par le serveur', async ({ page }) => {
  await session(page, ['campaigns.view', 'campaigns.edit']);
  await page.route('**/api/v1/campagnes/0/', route => route.fulfill({ json: campaign }));
  await page.goto('/campagnes/0/modifier');
  await expect(page.getByLabel('Statut *')).toHaveValue('preparation');
  await expect(page.locator('option[value="cloturee"]')).toHaveCount(1);
});
