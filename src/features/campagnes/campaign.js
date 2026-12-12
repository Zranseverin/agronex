import { endpoints } from '../../api/endpoints';
export const statuses = { preparation: 'Préparation', en_cours: 'En cours', cloturee: 'Terminée' };
export const detailPath = id => `${endpoints.campagnes}${encodeURIComponent(id)}/`;
export const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('/') : 'Non renseignée';

export function errorMessage(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return typeof data?.detail === 'string' ? data.detail : 'Cette opération n’est pas disponible avec vos permissions actuelles.';
  if (status === 404) return 'Cette campagne est introuvable.';
  return typeof data?.detail === 'string' ? data.detail : typeof data?.message === 'string' ? data.message : 'Impossible de charger ou d’enregistrer la campagne. Réessayez.';
}
