import { test, expect } from '@playwright/test';
import { applicationModules } from '../../src/config/application-permissions';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'modules-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view', 'permissions.view', 'permissions.create', 'permissions.edit', 'permissions.delete', 'store.view'], nom: 'Admin' } })));
  await page.route('**/api/v1/magasins/profil/', route => route.fulfill({ json: { nom: 'Central' } }));
});

test('créer un module puis ajouter une action et les retrouver dans le catalogue', async ({ page }) => {
  const items = [];
  await page.route('**/api/v1/permissions/modules/', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: items.length ? [{ module: 'stocks', permissions: items }] : [] });
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer modules-token');
    expect(route.request().postDataJSON()).toEqual({ module: 'stocks', code: 'stocks.consulter', libelle: 'Consulter les stocks' });
    const item = { id: 1, ...route.request().postDataJSON() };
    items.push(item);
    return route.fulfill({ status: 201, json: item });
  });
  await page.route('**/api/v1/permissions/', async route => {
    if (route.request().method() === 'POST') {
      expect(route.request().headers().authorization).toBe('Bearer modules-token');
      const body = route.request().postDataJSON();
      expect(body.code).toBe('stocks.creer');
      expect(Object.keys(body).sort()).toEqual(['code', 'libelle', 'module']);
      const item = { id: items.length + 1, ...body };
      items.push(item);
      return route.fulfill({ status: 201, json: item });
    }
    return route.fulfill({ json: { results: items, next: null } });
  });
  await page.goto('/administration/modules-actions');
  await expect(page.getByRole('heading', { name: 'Modules et actions', exact: true })).toBeVisible();
  await page.getByLabel('Module *', { exact: true }).fill('stocks');
  await page.getByLabel('Libellé de l’action *').fill('Consulter les stocks');
  await page.getByLabel('Code unique de l’action *').fill('stocks.consulter');
  await page.getByRole('button', { name: 'Créer le module et l’action', exact: true }).click();
  await expect(page.locator('.modules-catalog')).toContainText('Consulter les stocks');
  await page.getByRole('button', { name: 'Ajouter une action', exact: true }).click();
  await expect(page.getByLabel('Module *', { exact: true })).toHaveValue('stocks');
  await page.getByLabel('Libellé de l’action *').fill('Créer un stock');
  await page.getByLabel('Code unique de l’action *').fill('stocks.creer');
  await page.getByRole('button', { name: 'Créer l’action', exact: true }).click();
  await expect(page.locator('.modules-catalog')).toContainText('Créer un stock');
  expect(items).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('un doublon conserve les champs à corriger', async ({ page }) => {
  await page.route('**/api/v1/permissions/modules/', route => route.request().method() === 'GET' ? route.fulfill({ json: [] }) : route.fulfill({ status: 400, json: { code: ['Ce code existe déjà.'] } }));
  await page.goto('/administration/modules-actions');
  await page.getByLabel('Module *', { exact: true }).fill('stocks');
  await page.getByLabel('Libellé de l’action *').fill('Consulter');
  await page.getByLabel('Code unique de l’action *').fill('stocks.consulter');
  await page.getByRole('button', { name: 'Créer le module et l’action' }).click();
  await expect(page.getByText('Ce code existe déjà.')).toBeVisible();
  await expect(page.getByLabel('Code unique de l’action *')).toHaveValue('stocks.consulter');
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('le catalogue global est complété sans doublon et reprend après une erreur', async ({ page }) => {
  const items = [{ id: 1, module: 'roles', code: 'roles.view', libelle: 'Consulter les rôles' }];
  let rejectOnce = true;
  const writes = [];
  const handler = async route => {
    if (route.request().method() === 'GET') {
      const grouped = Map.groupBy(items, item => item.module);
      return route.fulfill({ json: [...grouped].map(([module, permissions]) => ({ module, permissions })) });
    }
    const payload = route.request().postDataJSON();
    expect(Object.keys(payload).sort()).toEqual(['code', 'libelle', 'module']);
    expect(items.some(item => item.code === payload.code)).toBe(false);
    if (rejectOnce && payload.code === 'stocks.create') {
      rejectOnce = false;
      return route.fulfill({ status: 503, json: { detail: 'Service temporairement indisponible.' } });
    }
    const exists = items.some(item => item.module === payload.module);
    expect(route.request().url().endsWith('/modules/')).toBe(!exists);
    writes.push(payload);
    items.push({ id: items.length + 1, ...payload });
    return route.fulfill({ status: 201, json: items.at(-1) });
  };
  await page.route('**/api/v1/permissions/modules/', handler);
  await page.route('**/api/v1/permissions/', handler);
  await page.goto('/administration/modules-actions');
  const button = page.getByRole('button', { name: 'Enregistrer tous les modules et actions' });
  await button.click();
  await expect(page.getByRole('alert')).toContainText('stocks.create');
  const partial = writes.length;
  expect(partial).toBeGreaterThan(0);
  await button.click();
  await expect(page.getByText(/Catalogue commun enregistré/)).toBeVisible();
  const total = applicationModules.reduce((sum, module) => sum + module.actions.length, 0);
  expect(items).toHaveLength(total);
  expect(writes).toHaveLength(total - 1);
  expect(items.find(item => item.code === 'roles.view').libelle).toBe('Consulter les rôles');
  await button.click();
  await expect(page.getByText(/0 action\(s\) créée\(s\)/)).toBeVisible();
  expect(writes).toHaveLength(total - 1);
});
