import { test, expect } from '@playwright/test';

test('chaque page démarre et se recharge sans erreur JavaScript ou fichier manquant', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('agronex.auth', JSON.stringify({ accessToken: 'health-token', expiresAt: Date.now() + 3600000, user: { permissions: ['dashboard.view'] } })));
  await page.route('**/api/v1/auth/me/', route => route.fulfill({ json: { permissions: ['dashboard.view'] } }));
  const errors = [];
  page.on('pageerror', error => errors.push(`JavaScript: ${error.message}`));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`Console: ${message.text()}`);
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  page.on('requestfailed', request => errors.push(`Network: ${request.url()} ${request.failure()?.errorText}`));

  for (const path of ['/login', '/mot-de-passe-oublie', '/reset-password', '/reset-password?token=test', '/dashboard']) {
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response.ok(), path).toBe(true);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const reload = await page.reload({ waitUntil: 'networkidle' });
    expect(reload.ok(), `reload ${path}`).toBe(true);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(errors, `Errors on ${path}`).toEqual([]);
  }
});
