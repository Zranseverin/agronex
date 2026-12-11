import { apiConfig } from '../../config/api.config';

export function journalPageQuery(link, endpoint) {
  if (!link) return null;
  const base = new URL(`${apiConfig.baseUrl}${endpoint}`, window.location.origin);
  const next = new URL(link, base);
  if (next.pathname !== base.pathname) throw new Error('Invalid journal pagination');
  // Keep requests on the configured API, including when the API returns an absolute URL.
  return next.search;
}

export function journalError(error) {
  const status = error.response?.status;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return 'Ce journal n’est pas disponible avec vos permissions actuelles.';
  if (status === 404) return 'Cette entrée du journal est introuvable.';
  return 'Impossible de charger le journal. Réessayez.';
}

export function journalDate(value) {
  if (!value) return 'Non renseignée';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Non renseignée' : date.toLocaleString('fr-FR');
}

export function journalValues(value) {
  if (value == null || value === '') return 'Aucune valeur';
  if (typeof value === 'string') {
    try { return JSON.stringify(JSON.parse(value), null, 2); }
    catch { return value; }
  }
  return JSON.stringify(value, null, 2);
}
