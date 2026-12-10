import { createContext, useContext } from 'react';

export const MagasinContext = createContext(null);
export function useMagasin() { return useContext(MagasinContext); }

function textMessage(value, depth = 0) {
  if (depth > 4) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(item => textMessage(item, depth + 1)).filter(Boolean).join(' ');
  if (value && typeof value === 'object') return Object.values(value).map(item => textMessage(item, depth + 1)).filter(Boolean).join(' ');
  return '';
}

export function magasinError(error, action = 'charger', fieldKeys = []) {
  const status = error.response?.status;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous pour accéder au profil du magasin.';
  if (status === 403) return 'Vous n’avez pas les droits nécessaires pour accéder à ce profil.';
  if (status === 404) return 'Aucun profil de magasin disponible pour cet utilisateur.';
  if (!error.response) return 'Connexion au serveur impossible. Vérifiez votre connexion et réessayez.';
  const data = error.response.data;
  const source = data?.errors && typeof data.errors === 'object' ? data.errors : data;
  const general = textMessage(data?.detail) || textMessage(data?.message) || textMessage(data?.error) || textMessage(data?.non_field_errors) || textMessage(source?.non_field_errors);
  const other = source && typeof source === 'object' && !Array.isArray(source)
    ? Object.entries(source).filter(([key]) => !fieldKeys.includes(key) && !['detail', 'message', 'error', 'errors', 'non_field_errors', 'status', 'code'].includes(key)).map(([key, value]) => { const text = textMessage(value); return text ? `${key} : ${text}` : ''; }).filter(Boolean).join(' ')
    : textMessage(source);
  const detail = [general, other].filter(Boolean).join(' ');
  if (status === 413) return 'Les fichiers dépassent la taille acceptée par le serveur (HTTP 413). Choisissez des images plus petites.';
  if (status === 415) return `Le serveur refuse le format de téléversement des images (HTTP 415).${detail ? ` ${detail}` : ''}`;
  if (status === 405) return `Le serveur refuse la méthode utilisée pour enregistrer le profil (HTTP 405).${detail ? ` ${detail}` : ''}`;
  if (status === 429) return 'Trop de demandes. Réessayez plus tard (HTTP 429).';
  if (status >= 500) return `Le serveur a rencontré une erreur pendant l’enregistrement du profil (HTTP ${status}).${detail ? ` ${detail}` : ''}`;
  if (detail) return detail;
  if (fieldKeys.length) return 'Vérifiez les champs indiqués ci-dessous.';
  const verb = action === 'enregistrer' ? 'd’enregistrer' : 'de charger';
  return `Impossible ${verb} le profil du magasin (HTTP ${status}).`;
}
