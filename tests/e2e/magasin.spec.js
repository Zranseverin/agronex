import { test, expect } from '@playwright/test';

const profile = { id: 7, nom: 'Magasin Abidjan', logo: '', favicon: '', adresse: 'Plateau', telephone: '0102030405', cel: '0708091011', email: 'magasin@example.com', region_id: 1, region: { id: 1, code: 'ABJ', libelle: 'Abidjan' }, departement_id: 2, departement: { id: 2, code: 'ABJ', libelle: 'Abidjan' }, commune_id: 3, commune: { id: 3, code: 'PLT', libelle: 'Plateau' }, registre_commerce: 'RC-007', statut: 'actif', created_at: '2026-12-09T14:06:36Z', updated_at: '2026-12-09T14:06:36Z' };

const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6foAAAAASUVORK5CYII=', 'base64');

for (const scenario of [
  { name: 'format multipart refusé', status: 415, json: { detail: 'Unsupported media type "multipart/form-data" in request.' }, expected: 'Le serveur refuse le format de téléversement des images (HTTP 415). Unsupported media type "multipart/form-data" in request.' },
  { name: 'fichiers trop volumineux', status: 413, body: '<html>Request Entity Too Large</html>', expected: 'Les fichiers dépassent la taille acceptée par le serveur (HTTP 413). Choisissez des images plus petites.' },
  { name: 'panne serveur', status: 500, body: '<html>Server Error</html>', expected: 'Le serveur a rencontré une erreur pendant l’enregistrement du profil (HTTP 500).' },
  { name: 'erreurs de fichiers imbriquées', status: 422, json: { message: 'Les fichiers sont invalides.', errors: { logo: ['Le format du logo n’est pas accepté.'], favicon: ['Le favicon doit être une image valide.'] } }, expected: 'Les fichiers sont invalides.', fieldError: 'Le format du logo n’est pas accepté.' },
]) {
  test(`magasin : diagnostic du téléversement ${scenario.name}`, async ({ page }) => {
    let writes = 0;
    await page.route('**/api/v1/magasins/profil/', route => {
      if (route.request().method() !== 'PATCH') return route.fulfill({ json: profile });
      writes++;
      expect(route.request().headers()['content-type']).toMatch(/^multipart\/form-data; boundary=/);
      return route.fulfill({ status: scenario.status, ...(scenario.json ? { json: scenario.json } : { body: scenario.body, contentType: 'text/html' }) });
    });
    await page.goto('/administration/magasin');
    const logo = page.getByLabel('Logo', { exact: true });
    const favicon = page.getByLabel('Favicon', { exact: true });
    await logo.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: tinyPng });
    await favicon.setInputFiles({ name: 'favicon.png', mimeType: 'image/png', buffer: tinyPng });
    await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
    await expect(page.getByText(scenario.expected, { exact: true })).toBeVisible();
    if (scenario.fieldError) await expect(page.locator('#magasin-logo-error')).toHaveText(scenario.fieldError);
    expect(await logo.evaluate(input => input.files[0]?.name)).toBe('logo.png');
    expect(await favicon.evaluate(input => input.files[0]?.name)).toBe('favicon.png');
    expect(writes).toBe(1);
    await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toBeEnabled();
    await expect(page.getByText('Profil du magasin enregistré.', { exact: true })).toHaveCount(0);
  });
}

test('magasin : téléversement des images, validation et nouvel essai après refus', async ({ page }, testInfo) => {
  let saves = 0;
  await page.route('**/media/*', route => route.fulfill({ contentType: 'image/png', body: tinyPng }));
  await page.route('**/api/v1/magasins/profil/', async route => {
    const request = route.request();
    if (request.method() !== 'PATCH') return route.fulfill({ json: { ...profile, logo: '/media/old-logo.png' } });
    saves++;
    expect(request.headers().authorization).toBe('Bearer profile-test-token');
    expect(request.headers()['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    const form = await new Response(request.postDataBuffer(), { headers: { 'Content-Type': request.headers()['content-type'] } }).formData();
    expect(form.get('logo').name).toBe('logo.png');
    expect(form.get('favicon').name).toBe('favicon.png');
    expect(Buffer.from(await form.get('logo').arrayBuffer())).toEqual(tinyPng);
    expect(form.get('nom')).toBe('Magasin avec images');
    expect(form.get('telephone')).toBeNull();
    if (saves === 1) return route.fulfill({ status: 400, json: { logo: ['Image refusée par le serveur.'] } });
    return route.fulfill({ json: { ...profile, nom: 'Magasin avec images', logo: '/media/logo.png', favicon: '/media/favicon.png' } });
  });
  await page.goto('/administration/magasin');
  const logo = page.getByLabel('Logo', { exact: true });
  const favicon = page.getByLabel('Favicon', { exact: true });
  await expect(page.getByRole('img', { name: 'Aperçu du logo' })).toHaveAttribute('src', /\/media\/old-logo.png$/);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importer le logo', exact: true }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ name: 'selection.png', mimeType: 'image/png', buffer: tinyPng });
  await expect(page.getByText('selection.png', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Annuler le choix du logo' }).click();
  await expect(page.getByRole('img', { name: 'Aperçu du logo' })).toHaveAttribute('src', /\/media\/old-logo.png$/);
  await expect(page.getByRole('button', { name: 'Enregistrer les modifications' })).toBeDisabled();
  const transfer = await page.evaluateHandle(bytes => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], 'depot.png', { type: 'image/png' }));
    return data;
  }, [...tinyPng]);
  await page.locator('.magasin-upload-zone').first().dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
  await expect(page.getByText('depot.png', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Aperçu du logo' })).toHaveAttribute('src', /^blob:/);
  await logo.setInputFiles({ name: 'document.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid') });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Choisissez une image PNG, JPG, WebP ou ICO.', { exact: true })).toBeVisible();
  expect(saves).toBe(0);
  await logo.setInputFiles({ name: 'unsupported.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Choisissez une image PNG, JPG, WebP ou ICO.', { exact: true })).toBeVisible();
  expect(saves).toBe(0);
  await logo.setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(2 * 1024 * 1024 + 1) });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('L’image ne doit pas dépasser 2 Mo.')).toBeVisible();
  expect(saves).toBe(0);
  await logo.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: tinyPng });
  await favicon.setInputFiles({ name: 'favicon.png', mimeType: 'image/png', buffer: tinyPng });
  await page.getByLabel('Nom du magasin').fill('Magasin avec images');
  await expect(page.getByRole('img', { name: 'Aperçu du logo' })).toHaveAttribute('src', /^blob:/);
  await expect(page.getByRole('img', { name: 'Aperçu du favicon' })).toHaveAttribute('src', /^blob:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('import-images.png'), fullPage: true });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Image refusée par le serveur.')).toBeVisible();
  expect(await logo.evaluate(input => input.files[0]?.name)).toBe('logo.png');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  await expect(page.getByRole('img', { name: 'Aperçu du logo' })).toHaveAttribute('src', /\/media\/logo.png$/);
  expect(await logo.evaluate(input => input.files.length)).toBe(0);
  expect(saves).toBe(2);
});

test.beforeEach(async ({ page }) => {
  const localities = {
    regions: [{ id: 1, libelle: 'Abidjan' }, { id: 2, libelle: 'Yamoussoukro' }],
    departements: [{ id: 2, libelle: 'Abidjan', region_id: 1 }, { id: 4, libelle: 'Yamoussoukro', region: { id: 2 } }, { id: 5, libelle: 'Attiégouakro', region: 2 }],
    communes: [{ id: 3, libelle: 'Plateau', departement_id: 2 }, { id: 6, libelle: 'Yamoussoukro centre', departement: { id: 4 } }, { id: 7, libelle: 'Attiégouakro centre', departement: 5 }],
  };
  await page.route(/\/api\/v1\/(regions|departements|communes)\/$/, route => route.fulfill({ json: localities[new URL(route.request().url()).pathname.split('/').at(-2)] }));
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'profile-test-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'store.view', 'store.edit'], nom: 'Administrateur', magasin: { nom: 'Ancien nom' } } })));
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

test('magasin : les changements rechargent les listes paginées depuis l’API', async ({ page }) => {
  let departmentReads = 0;
  let communeReads = 0;
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: profile }));
  await page.route(/\/api\/v1\/departements\/.*$/, route => {
    const secondPage = new URL(route.request().url()).searchParams.get('page') === '2';
    if (secondPage) return route.fulfill({ json: { count: 2, next: null, results: [{ id: 4, libelle: `Département actualisé ${departmentReads}`, region_id: 2, region: { id: 2, libelle: 'Yamoussoukro' } }] } });
    departmentReads++;
    return route.fulfill({ json: { count: 2, next: '/api/v1/departements/?page=2', results: [{ id: 2, libelle: 'Abidjan', region_id: 1 }] } });
  });
  await page.route('**/api/v1/communes/', route => {
    communeReads++;
    return route.fulfill({ json: { count: 2, next: null, results: [
      { id: 3, libelle: 'Plateau', departement_id: 2, departement: { id: 2, region_id: 1 } },
      { id: 6, libelle: `Commune actualisée ${communeReads}`, departement_id: 4, departement: { id: 4, region_id: 2, region: { id: 2 } } },
    ] } });
  });
  await page.goto('/administration/magasin');
  const region = page.getByRole('combobox', { name: 'Région', exact: true });
  const departement = page.getByRole('combobox', { name: 'Département', exact: true });
  const commune = page.getByRole('combobox', { name: 'Commune', exact: true });
  await expect(commune).toBeEnabled();
  expect(departmentReads).toBe(1);
  expect(communeReads).toBe(1);
  await region.selectOption('2');
  await expect(departement.locator('option')).toHaveText(['Sélectionner', 'Département actualisé 2']);
  await expect(commune).toBeDisabled();
  expect(communeReads).toBe(1);
  await departement.selectOption('4');
  await expect(commune.locator('option')).toHaveText(['Sélectionner', 'Commune actualisée 2']);
  await region.selectOption('1');
  await expect(departement.locator('option')).toHaveText(['Sélectionner', 'Abidjan']);
  expect(departmentReads).toBe(3);
  await departement.selectOption('2');
  await expect(commune.locator('option')).toHaveText(['Sélectionner', 'Plateau']);
  expect(communeReads).toBe(3);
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
  expect(payload).toEqual({ nom: 'Magasin Central', telephone: '+2250123456789' });
  await expect(page.locator('.reference-magasin-link')).toHaveText('Magasin Central');
  await page.getByRole('link', { name: 'Voir le profil' }).click();
  await expect(page.getByRole('heading', { name: 'Magasin Central', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('magasin.png'), fullPage: true });
});

test('magasin : indicatif ivoirien et logos des opérateurs pendant la saisie', async ({ page }, testInfo) => {
  let payload;
  await page.route('**/api/v1/magasins/profil/', route => {
    if (route.request().method() === 'PATCH') {
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ...profile, ...payload } });
    }
    return route.fulfill({ json: { ...profile, telephone: '+2250102030405' } });
  });
  await page.goto('/administration/magasin');
  const phone = page.getByLabel('Téléphone', { exact: true });
  const phoneField = page.locator('.smtp-field').filter({ has: phone });
  await expect(phone).toHaveValue('0102030405');
  await expect(phoneField.getByText('+225', { exact: true })).toBeVisible();
  for (const [prefix, operator] of [['07', 'Orange CI'], ['05', 'MTN CI'], ['01', 'Moov Africa CI']]) {
    await phone.fill(prefix);
    const logo = phoneField.getByRole('img', { name: operator, exact: true });
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  }
  await phone.fill('02');
  await expect(phoneField.getByRole('img')).toHaveCount(0);
  await phone.fill('07');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText('Saisissez un numéro ivoirien de 10 chiffres.')).toBeVisible();
  expect(payload).toBeUndefined();
  await phone.fill('+225 07 12 34 56 78');
  await expect(phone).toHaveValue('0712345678');
  await expect(phoneField.getByRole('img', { name: 'Orange CI' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('telephone-operateur.png'), fullPage: true });
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  expect(payload).toEqual({ telephone: '+2250712345678' });
  await expect(phone).toHaveValue('0712345678');
  await phone.fill('');
  await expect(phoneField.getByRole('img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status')).toHaveText('Profil du magasin enregistré.');
  expect(payload).toEqual({ telephone: '' });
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
