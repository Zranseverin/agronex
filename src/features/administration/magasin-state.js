import { createContext, useContext } from 'react';

export const MagasinContext = createContext(null);
export function useMagasin() { return useContext(MagasinContext); }

export function magasinError(error, action = 'charger') {
  const status = error.response?.status;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous pour accéder au profil du magasin.';
  if (status === 403) return 'Vous n’avez pas les droits nécessaires pour accéder à ce profil.';
  if (status === 404) return 'Aucun profil de magasin disponible pour cet utilisateur.';
  if (!error.response) return 'Connexion au serveur impossible. Vérifiez votre connexion et réessayez.';
  return `Impossible de ${action} le profil du magasin. Réessayez.`;
}
