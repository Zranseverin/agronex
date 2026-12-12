import { test, expect } from '@playwright/test';

for (const prices of [false, true]) {
  test(prices ? 'Prix de campagne' : 'Catalogue produits', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({
      accessToken: 'test', expiresAt: Date.now() + 3600000, user: { is_superuser: true, nom: 'Test' },
    })));
    const product = { id: 0, code: 'CACAO', libelle: 'Cacao' };
    const list = results => ({ count: results.length, next: null, previous: null, results });
    await page.route('**/api/v1/campagnes/', r => r.fulfill({ json: list([{ id: 0, code: '2026' }]) }));
    if (prices) await page.route('**/api/v1/produits/', r => r.fulfill({ json: list([product]) }));
    const base = prices ? 'campagnes/0/prix/' : 'produits/';
    const writes = [];
    let item;
    await page.route('**/api/v1/' + base + '**', route => {
      const request = route.request();
      const detail = !request.url().endsWith(base);
      if (detail) expect(request.url()).toContain(base + (prices ? 'cacao/' : '0/'));
      const method = request.method();
      if (method === 'GET') {
        const rows = item ? [item] : [];
        return route.fulfill({ json: detail ? item : prices ? rows : list(rows) });
      }
      writes.push([method, request.postDataJSON()]);
      if (method === 'DELETE') {
        item = null;
        return route.fulfill({ status: 204 });
      }
      item = { id: 0, ...item, ...request.postDataJSON() };
      return route.fulfill({ json: item });
    });
    const click = name => page.getByRole('button', { name, exact: true }).click();
    await page.goto(prices ? '/prix' : '/produits');
    if (prices) await page.getByLabel('Campagne', { exact: true }).selectOption('0');
    await click(prices ? 'Ajouter un prix' : 'Nouveau produit');
    const listPath = prices ? '/prix/0' : '/produits';
    const detailPath = prices ? '/prix/0/produits/cacao' : '/produits/0';
    await expect(page).toHaveURL(listPath + '/nouveau');
    if (prices) await page.getByLabel('Produit', { exact: true }).selectOption('CACAO');
    else await page.getByLabel('Code', { exact: true }).fill('CACAO');
    const field = page.getByLabel(prices ? 'Prix (FCFA/kg)' : 'Libellé', { exact: true });
    await field.fill(prices ? '2800' : 'Cacao');
    await click('Enregistrer');
    for (const action of ['Modifier', 'Remplacer', 'Supprimer']) {
      await page.getByRole('button', { name: /^Consulter / }).click();
      await expect(page).toHaveURL(detailPath);
      await click(action);
      if (action !== 'Supprimer') {
        await expect(page).toHaveURL(detailPath + '/' + action.toLowerCase());
        if (action === 'Modifier') await page.reload();
      }
      if (action !== 'Supprimer') await field.fill(prices ? '2900' : 'Cacao brut');
      await click(action === 'Modifier' ? 'Enregistrer' : action === 'Remplacer' ? 'Confirmer le remplacement' : 'Confirmer la suppression');
    }
    await expect(page.getByText('Suppression effectuée.')).toBeVisible();
    expect(writes.map(([method]) => method)).toEqual(['POST', 'PATCH', 'PUT', 'DELETE']);
    expect(writes[0][1]).toEqual(prices ? { produit_id: 'cacao', prix_fcfa_kg: 2800 } : { code: 'CACAO', libelle: 'Cacao' });
    expect(writes[1][1]).toEqual(prices ? { prix_fcfa_kg: 2900 } : { libelle: 'Cacao brut' });
  });
}

test('menu actualisé avec les droits du rôle sur une session déjà ouverte', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({
    accessToken: 'test', expiresAt: Date.now() + 3600000,
    user: { id: 1, role: { permissions: ['dashboard.view'] } },
  })));
  let permissions = ['dashboard.view', 'products.view', 'campaigns.view', 'prices.view'];
  await page.route('**/auth/me/', route => route.fulfill({
    json: { id: 1, role: { permissions: permissions.map(code => ({ code })) } },
  }));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(sessionStorage.getItem('agronex.auth')).user.role.permissions.length)).toBe(4);
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await menu.isVisible()) await menu.click();
  for (const name of ['Produits', 'Campagnes', 'Prix des campagnes']) {
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
  }
  permissions = ['dashboard.view', 'produits.view', 'prix.view'];
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('link', { name: 'Produits', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Prix des campagnes', exact: true })).toHaveCount(0);
});
