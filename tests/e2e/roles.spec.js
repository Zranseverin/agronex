import { test, expect } from '@playwright/test';

const permissions = [
  { id: 11, code: 'achats.consulter', libelle: 'Consulter', module: 'Achats et pesées', magasin_id: 9 },
  { id: 12, code: 'achats.creer', libelle: 'Créer', module: 'Achats et pesées', magasin_id: 9 },
  { id: 13, code: 'rapports.exporter', libelle: 'Exporter', module: 'Rapports', magasin_id: 9 },
];
const role = { id: 0, code: 'GEST', libelle: 'Gestionnaire', description: 'Gestion du magasin', magasin_id: 9, permissions: [permissions[0], { id: 999, code: 'legacy', libelle: 'Permission existante' }], permissions_count: 2 };
const metadata = { actions: { POST: { code: { required: true, max_length: 30 }, libelle: { required: true }, description: { required: false }, permission_ids: { required: false } } } };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'roles-test-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'roles.view', 'roles.create', 'roles.edit', 'roles.delete', 'store.view'], nom: 'Administrateur' } }));
    localStorage.setItem('agronex.roles-preview.v1', JSON.stringify([{ id: 'local', libelle: 'Ancien rôle local', permissions: [] }]));
  });
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { id: 9, nom: 'Magasin Central' } }));
  await page.route('**/api/v1/permissions/modules/', route => {
    expect(route.request().headers().authorization).toBe('Bearer roles-test-token');
    return route.fulfill({ json: { 'Achats et pesées': permissions.slice(0, 2), Rapports: [permissions[2]] } });
  });
  await page.route('**/api/v1/roles/', route => route.request().method() === 'OPTIONS' ? route.fulfill({ json: metadata }) : route.fulfill({ json: { results: [role], next: null } }));
  await page.route('**/api/v1/roles/0/', route => route.fulfill({ json: role }));
});

test('rôles API : navigation, pagination, permissions et modification sans perte', async ({ page }, testInfo) => {
  let payload;
  await page.route(/\/api\/v1\/roles\/\?.*$/, route => route.fulfill({ json: { results: [{ id: 2, libelle: 'Acheteur', permissions_count: 0 }], next: null } }));
  await page.route('**/api/v1/roles/', route => route.request().method() === 'OPTIONS' ? route.fulfill({ json: metadata }) : route.fulfill({ json: { results: [role], next: '/api/v1/roles/?page=2' } }));
  await page.route('**/api/v1/roles/0/', route => {
    expect(route.request().headers().authorization).toBe('Bearer roles-test-token');
    if (route.request().method() === 'PATCH') {
      payload = route.request().postDataJSON();
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: role });
  });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord', exact: true })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('button', { name: 'Administration', exact: true }).click();
  await page.getByRole('link', { name: 'Rôles et permissions' }).click();
  await expect(page).toHaveURL(/\/administration\/roles$/);
  await expect(page.getByRole('button', { name: /^Acheteur/ })).toBeVisible();
  await expect(page.getByText('Ancien rôle local', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /^Gestionnaire/ }).click();
  await expect(page.getByLabel('Code du rôle')).toHaveValue('GEST');
  const read = page.getByRole('checkbox', { name: 'Consulter — Achats et pesées', exact: true });
  const create = page.getByRole('checkbox', { name: 'Créer — Achats et pesées', exact: true });
  await expect(read).toBeChecked();
  await expect(create).not.toBeChecked();
  await expect(page.getByText(/Elles seront conservées à l’enregistrement/)).toBeVisible();
  await page.getByRole('searchbox', { name: 'Rechercher un module' }).fill('Achats');
  await expect(page.getByRole('group', { name: 'Rapports', exact: true })).toHaveCount(0);
  await read.uncheck();
  await create.check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('roles-permissions-api.png'), fullPage: true });
  await page.getByRole('button', { name: 'Enregistrer le rôle', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Rôle enregistré.' })).toBeVisible();
  expect(payload).toMatchObject({ code: 'GEST', libelle: 'Gestionnaire', description: 'Gestion du magasin' });
  expect(payload.permission_ids.sort((a, b) => a - b)).toEqual([12, 999]);
  expect(payload).not.toHaveProperty('magasin_id');
});

test('rôles API : création et erreurs de validation avec contrat permissions', async ({ page }) => {
  let requests = 0;
  let created = false;
  let payload;
  const fields = { ...metadata.actions.POST, permission_ids: undefined, permissions: { required: false, read_only: false } };
  await page.route('**/api/v1/roles/', route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ json: { actions: { POST: fields } } });
    if (request.method() === 'GET') return route.fulfill({ json: { results: created ? [role, { id: 10, libelle: 'Responsable régional', permissions_count: 2 }] : [role], next: null } });
    requests++;
    payload = request.postDataJSON();
    expect(request.headers().authorization).toBe('Bearer roles-test-token');
    expect(request.method()).toBe('POST');
    if (requests === 1) return route.fulfill({ status: 422, json: { code: ['Ce code est déjà utilisé.'] } });
    created = true;
    return route.fulfill({ status: 201, json: { id: 10, ...payload } });
  });
  await page.goto('/administration/roles');
  await page.getByRole('button', { name: 'Nouveau rôle', exact: true }).click();
  await expect(page.getByLabel('Code du rôle')).toBeVisible();
  await page.getByLabel('Nom du rôle').fill('Responsable régional');
  await page.getByRole('button', { name: 'Enregistrer le rôle', exact: true }).click();
  await expect(page.getByText('Renseignez le code du rôle.')).toBeVisible();
  expect(requests).toBe(0);
  await page.getByLabel('Code du rôle').fill('REGION');
  await page.getByLabel('Description', { exact: true }).fill('Suivi régional');
  await page.getByRole('checkbox', { name: /Toutes les actions de Achats et pesées/ }).check();
  await page.getByRole('button', { name: 'Enregistrer le rôle', exact: true }).click();
  await expect(page.getByText('Ce code est déjà utilisé.')).toBeVisible();
  await expect(page.getByLabel('Code du rôle')).toBeFocused();
  await expect(page.getByRole('checkbox', { name: 'Créer — Achats et pesées', exact: true })).toBeChecked();
  await page.getByLabel('Code du rôle').fill('REGION_NEW');
  await page.getByRole('button', { name: 'Enregistrer le rôle', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Rôle créé.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Responsable régional/ })).toBeVisible();
  expect(payload).toEqual({ code: 'REGION_NEW', libelle: 'Responsable régional', description: 'Suivi régional', permissions: [11, 12] });
});

test('rôles API : refus de supprimer un rôle attribué puis suppression confirmée', async ({ page }) => {
  let deletes = 0;
  let deleted = false;
  await page.route('**/api/v1/roles/', route => route.request().method() === 'OPTIONS' ? route.fulfill({ json: metadata }) : route.fulfill({ json: deleted ? [] : [role] }));
  await page.route('**/api/v1/roles/0/', route => {
    if (route.request().method() !== 'DELETE') return route.fulfill({ json: role });
    deletes++;
    if (deletes === 1) return route.fulfill({ status: 409, json: { detail: 'Ce rôle est attribué à des utilisateurs.' } });
    deleted = true;
    return route.fulfill({ status: 204 });
  });
  await page.goto('/administration/roles');
  await page.getByRole('button', { name: /^Gestionnaire/ }).click();
  await page.getByRole('button', { name: 'Supprimer le rôle', exact: true }).click();
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  expect(deletes).toBe(0);
  await page.getByRole('button', { name: 'Supprimer le rôle', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer la suppression', exact: true }).click();
  await expect(page.getByText('Ce rôle est attribué à des utilisateurs.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Gestionnaire/ })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmer la suppression', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Rôle supprimé.' })).toBeVisible();
  await expect(page.getByText('Aucun rôle. Créez votre premier rôle.')).toBeVisible();
  expect(deletes).toBe(2);
});

test('rôles API : catalogue indisponible et détail incomplet protègent les droits existants', async ({ page }) => {
  let reads = 0;
  let detailReads = 0;
  let writes = 0;
  await page.route('**/api/v1/permissions/modules/', route => ++reads === 1 ? route.fulfill({ status: 403, json: { detail: 'Forbidden' } }) : route.fulfill({ json: [{ module: 'Achats', permissions: permissions.slice(0, 2) }] }));
  await page.route('**/api/v1/roles/0/', route => {
    if (route.request().method() !== 'GET') { writes++; return route.abort(); }
    return route.fulfill({ json: ++detailReads === 1 ? { id: 0, code: 'GEST', libelle: 'Gestionnaire' } : role });
  });
  await page.goto('/administration/roles');
  await page.getByRole('button', { name: /^Gestionnaire/ }).click();
  await expect(page.getByRole('alert')).toContainText('Les données de gestion des accès sont incomplètes ou invalides.');
  await page.getByRole('button', { name: 'Recharger le rôle' }).click();
  await expect(page.getByRole('button', { name: 'Enregistrer le rôle', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Recharger les permissions' }).click();
  await expect(page.getByRole('checkbox', { name: 'Consulter — Achats', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Enregistrer le rôle', exact: true })).toBeDisabled();
  expect(writes).toBe(0);
});
