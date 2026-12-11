import { test, expect } from '@playwright/test';

test('connexion : validation et affichage du mot de passe', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByText('Saisissez une adresse e-mail valide.')).toBeVisible();
  await expect(page.getByText('Saisissez votre mot de passe.')).toBeVisible();
  await page.locator('#password').fill('secret-test');
  await page.getByRole('button', { name: 'Afficher le mot de passe', exact: true }).click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'text');
});

test('une réponse sans jeton ne permet pas la connexion', async ({ page }) => {
  await page.route('**/auth/login', route => route.fulfill({ json: { ok: true } }));
  await page.route('**/auth/me/', route => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
  await page.goto('/login');
  await page.locator('#email').fill('test@example.com');
  await page.locator('#password').fill('secret-test');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('connexion Bearer : session et ouverture du tableau de bord', async ({ page }) => {
  let meCalls = 0;
  await page.route('**/auth/me/', route => {
    meCalls += 1;
    return route.fulfill({ status: 404 });
  });
  await page.route('**/api/v1/auth/login', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ email: 'test@example.com', password: 'secret-test' });
    await route.fulfill({ json: {
      access_token: 'test-access-token', token_type: 'Bearer', expires_in: 3600,
      user: { permissions: ['dashboard.view'], id: 1, nom: 'Administrateur', email: 'test@example.com' },
    } });
  });
  await page.goto('/login');
  await page.locator('#email').fill('test@example.com');
  await page.locator('#password').fill('secret-test');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  const session = await page.evaluate(() => JSON.parse(sessionStorage.getItem('agronex.auth')));
  expect(session.accessToken).toBe('test-access-token');
  expect(session.user.id).toBe(1);
  expect(session.expiresAt).toBeGreaterThan(Date.now());
  expect(meCalls).toBe(0);
});

test('identifiants refusés : reste sur la connexion', async ({ page }) => {
  await page.route('**/auth/login', route => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
  await page.goto('/login');
  await page.locator('#email').fill('test@example.com');
  await page.locator('#password').fill('secret-test');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('agronex.auth'))).toBeNull();
});

test('mot de passe oublié : navigation et confirmation après réponse API', async ({ page }) => {
  await page.route('**/auth/forgot-password', async route => {
    expect(route.request().postDataJSON()).toEqual({ email: 'test@example.com' });
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/login');
  await page.getByRole('link', { name: 'Mot de passe oublié ?' }).click();
  await page.getByLabel('Adresse e-mail').fill('test@example.com');
  await page.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(page.getByRole('status')).toContainText('Si un compte correspond');
});

test('mot de passe oublié : une panne ne simule pas un envoi réussi', async ({ page }) => {
  await page.route('**/auth/forgot-password', route => route.abort());
  await page.goto('/mot-de-passe-oublie');
  await page.getByLabel('Adresse e-mail').fill('test@example.com');
  await page.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(page.getByRole('alert')).toContainText('Impossible');
  await expect(page.getByRole('button', { name: 'Envoyer le lien' })).toBeEnabled();
});

test('réinitialisation : jeton manquant et confirmation différente', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByRole('alert')).toContainText('invalide ou expiré');
  await page.goto('/reset-password?token=test-token');
  await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('nouveau-secret');
  await page.getByLabel('Confirmer le mot de passe').fill('autre-secret');
  await page.getByRole('button', { name: 'Réinitialiser le mot de passe' }).click();
  await expect(page.getByText('Les mots de passe ne correspondent pas.')).toBeVisible();
});

test('réinitialisation : envoi du jeton et suppression du jeton après succès', async ({ page }) => {
  await page.route('**/auth/reset-password', async route => {
    expect(route.request().postDataJSON()).toEqual({ token: 'test-token', password: 'nouveau-secret', password_confirmation: 'nouveau-secret' });
    await route.fulfill({ status: 204 });
  });
  await page.goto('/reset-password?token=test-token');
  await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('nouveau-secret');
  await page.getByLabel('Confirmer le mot de passe').fill('nouveau-secret');
  await page.getByRole('button', { name: 'Réinitialiser le mot de passe' }).click();
  await expect(page.getByRole('status')).toContainText('a été réinitialisé');
  await expect(page).toHaveURL(/\/reset-password$/);
});

test('réinitialisation : lien expiré refusé par le serveur', async ({ page }) => {
  await page.route('**/auth/reset-password', route => route.fulfill({ status: 410, json: {} }));
  await page.goto('/reset-password?token=expired');
  await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('nouveau-secret');
  await page.getByLabel('Confirmer le mot de passe').fill('nouveau-secret');
  await page.getByRole('button', { name: 'Réinitialiser le mot de passe' }).click();
  await expect(page.getByRole('link', { name: 'Demander un nouveau lien' })).toBeVisible();
});

test('pages adaptatives : images chargées, pas de débordement et formulaire accessible', async ({ page }) => {
  for (const path of ['/login', '/mot-de-passe-oublie', '/reset-password?token=test']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole('button', { name: /Se connecter|Envoyer le lien|Réinitialiser le mot de passe/ }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: /Se connecter|Envoyer le lien|Réinitialiser le mot de passe/ })).toBeInViewport();
  }
});

test('diaporama : défilement automatique et pause', async ({ page }) => {
  await page.clock.install();
  await page.goto('/login');
  const slides = page.locator('[aria-roledescription="diapositive"]');
  await expect(slides.nth(0)).toHaveAttribute('aria-hidden', 'false');
  await page.clock.fastForward(4500);
  await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: 'Mettre le défilement en pause' }).click();
  await page.clock.fastForward(9000);
  await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'false');
});
