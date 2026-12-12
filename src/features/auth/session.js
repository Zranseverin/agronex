const SESSION_KEY = 'agronex.auth';
let lastLogin = 0;

export function hasFreshLoginPermissions() {
  const user = getSessionUser();
  return Date.now() - lastLogin < 5000 && (user?.is_superuser === true ||
    Array.isArray(user?.permissions) || Array.isArray(user?.role?.permissions));
}

export function updateSessionUser(user) {
  if (!getAccessToken()) throw new Error('Votre session a expiré. Reconnectez-vous.');
  const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, user: { ...session.user, ...user } }));
  window.dispatchEvent(new Event('agronex:user-updated'));
}

export function clearSession() {
  lastLogin = 0;
  sessionStorage.removeItem(SESSION_KEY);
}

export function getSessionUser() {
  if (!getAccessToken()) return null;
  return JSON.parse(sessionStorage.getItem(SESSION_KEY)).user;
}

export function saveSession(data) {
  if (!data?.access_token || data.token_type?.toLowerCase() !== 'bearer' || !data.user || !(data.expires_in > 0)) {
    throw new Error('Réponse de connexion invalide.');
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    accessToken: data.access_token,
    user: data.user,
    expiresAt: Date.now() + data.expires_in * 1000,
  }));
  lastLogin = Date.now();
}

export function getAccessToken() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (session?.expiresAt > Date.now()) return session.accessToken;
  } catch { /* Une session illisible doit être renouvelée. */ }
  sessionStorage.removeItem(SESSION_KEY);
  return null;
}
