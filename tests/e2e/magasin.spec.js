import { test, expect } from '@playwright/test';

const profile = { id: 7, nom: 'Magasin Abidjan', logo: '', favicon: '', adresse: 'Plateau', telephone: '0102030405', cel: '0708091011', email: 'magasin@example.com', region_id: 1, region: { id: 1, code: 'ABJ', libelle: 'Abidjan' }, departement_id: 2, departement: { id: 2, code: 'ABJ', libelle: 'Abidjan' }, commune_id: 3, commune: { id: 3, code: 'PLT', libelle: 'Plateau' }, registre_commerce: 'RC-007', statut: 'actif', created_at: '2026-12-09T14:06:36Z', updated_at: '2026-12-09T14:06:36Z' };

test.beforeEach(async ({ page }) => {
  const localities = {
    regions: [{ id: 1, libelle: 'Abidjan' }, { id: 2, libelle: 'Yamoussoukro' }],
    departements: [{ id: 2, libelle: 'Abidjan', region_id: 1 }, { id: 4, libelle: 'Yamoussoukro', region: { id: 2 } }, { id: 5, libelle: 'Attiégouakro', region: 2 }],
    communes: [{ id: 3, libelle: 'Plateau', departement_id: 2 }, { id: 6, libelle: 'Yamoussoukro centre', departement: { id: 4 } }, { id: 7, libelle: 'Attiégouakro centre', departement: 5 }],
  };
  await page.route(/\/api\/v1\/(regions|departements|communes)\/$/, route => route.fulfill({ json: localities[new URL(route.request().url()).pathname.split('/').at(-2)] }));
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'profile-test-token', expiresAt: Date.now() + 3600000, user: { nom: 'Administrateur', magasin: { nom: 'Ancien nom' } } })));
});

test('magasin : les localités sont choisies par libellé et envoyées par identifiant', async ({ page }) => {
  let payload;
  await page.route('**/api/v1/magasins/profil/', route => {
    if (route.request().method() === 'PATCH') {
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ...profile, ...payload, region: { id: 2, libelle: 'Yamoussoukro' } } });
    }
    return route.fulfill({ json: profile });
  });
  await page.goto('/administration/magasin');
  const region = page.getByRole('combobox', { name: 'Région', exact: true });
  await expect(region).toBeEnabled();
  await expect(region).toHaveValue('1');
  await region.selectOption({ label: 'Yamoussoukro' });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  expect(payload).toEqual({ region_id: 2, departement_id: null, commune_id: null });
});

test('magasin : région, département et commune forment des listes liées', async ({ page }) => {
  let payload;
  await page.route('**/api/v1/magasins/profil/', route => {
    if (route.request().method() === 'PATCH') {
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ...profile, ...payload } });
    }
    return route.fulfill({ json: profile });
  });
  await page.goto('/administration/magasin');
  const region = page.getByRole('combobox', { name: 'Région', exact: true });
  const departement = page.getByRole('combobox', { name: 'Département', exact: true });
  const commune = page.getByRole('combobox', { name: 'Commune', exact: true });
  await expect(commune).toBeEnabled();
  await expect(departement.locator('option')).toHaveText(['Sélectionner', 'Abidjan']);
  await expect(commune).toHaveValue('3');
  await region.selectOption('2');
  await expect(departement).toHaveValue('');
  await expect(commune).toHaveValue('');
  await expect(commune).toBeDisabled();
  await expect(departement.locator('option')).toHaveText(['Sélectionner', 'Yamoussoukro', 'Attiégouakro']);
  await departement.selectOption('4');
  await expect(commune.locator('option')).toHaveText(['Sélectionner', 'Yamoussoukro centre']);
  await commune.selectOption('6');
  await departement.selectOption('5');
  await expect(commune).toHaveValue('');
  await expect(commune.locator('option')).toHaveText(['Sélectionner', 'Attiégouakro centre']);
  await commune.selectOption('7');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  expect(payload).toEqual({ region_id: 2, departement_id: 5, commune_id: 7 });
  await region.selectOption('');
  await expect(departement).toBeDisabled();
  await expect(commune).toBeDisabled();
  await expect(departement).toHaveValue('');
  await expect(commune).toHaveValue('');
});

test('magasin : navbar, consultation, modification et nom actualisé', async ({ page }, testInfo) => {
  let payload;
  await page.route('**/api/v1/magasins/profil/', route => {
    expect(route.request().headers().authorization).toBe('Bearer profile-test-token');
    if (route.request().method() === 'PATCH') {
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ...profile, ...payload } });
    }
    return route.fulfill({ json: profile });
  });
  await page.goto('/dashboard');
  await expect(page.locator('.reference-magasin-link')).toHaveText(profile.nom);
  await page.getByRole('button', { name: 'Administrateur', exact: true }).click();
  await page.getByRole('link', { name: 'Profil du magasin', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profil du magasin', exact: true })).toBeVisible();
  await expect(page.locator('.magasin-details')).toContainText(profile.email);
  await page.getByRole('link', { name: 'Modifier le profil' }).click();
  await expect(page.getByLabel('Nom du magasin')).toHaveValue(profile.nom);
  await page.getByLabel('Nom du magasin').fill('Magasin Central');
  await page.getByLabel('Téléphone', { exact: true }).fill('0123456789');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  expect(payload).toEqual({ nom: 'Magasin Central', telephone: '0123456789' });
  await expect(page.locator('.reference-magasin-link')).toHaveText('Magasin Central');
  await page.getByRole('link', { name: 'Voir le profil' }).click();
  await expect(page.getByRole('heading', { name: 'Magasin Central', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('magasin.png'), fullPage: true });
});

test('magasin : validation et refus du serveur préservent la saisie', async ({ page }) => {
  let saves = 0;
  await page.route('**/api/v1/magasins/profil/', route => {
    if (route.request().method() === 'PATCH') {
      saves++;
      return route.fulfill({ status: 400, json: { email: ['Cette adresse est déjà utilisée.'] } });
    }
    return route.fulfill({ json: profile });
  });
  await page.goto('/administration/magasin');
  await expect(page.getByLabel('Nom du magasin')).toHaveValue(profile.nom);
  await page.getByLabel('Nom du magasin').fill('');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Renseignez le champ « Nom du magasin ».')).toBeVisible();
  expect(saves).toBe(0);
  await page.getByLabel('Nom du magasin').fill('Magasin modifié');
  await page.getByLabel('Adresse e-mail', { exact: true }).fill('autre@example.com');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Cette adresse est déjà utilisée.')).toBeVisible();
  await expect(page.getByLabel('Nom du magasin')).toHaveValue('Magasin modifié');
});

test('magasin : panne et réponse vide après enregistrement', async ({ page }) => {
  let reads = 0;
  let updated = profile;
  await page.route('**/api/v1/magasins/profil/', route => {
    if (route.request().method() === 'PATCH') {
      updated = { ...profile, ...route.request().postDataJSON() };
      return route.fulfill({ status: 204 });
    }
    if (++reads === 1) return route.abort();
    return route.fulfill({ json: updated });
  });
  await page.goto('/administration/magasin');
  await expect(page.getByRole('alert')).toContainText('Connexion au serveur impossible');
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByLabel('Nom du magasin')).toHaveValue(profile.nom);
  await page.getByLabel('Nom du magasin').fill('Nouveau nom');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  await expect(page.locator('.reference-magasin-link')).toHaveText('Nouveau nom');
  expect(reads).toBe(3);
});
