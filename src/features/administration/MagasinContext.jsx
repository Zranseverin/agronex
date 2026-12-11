import { useAccess } from '../auth/useAccess';
import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { getAccessToken } from '../auth/session';

import { MagasinContext, magasinError } from './magasin-state';

export function MagasinProvider({ children }) {
  const can = useAccess();
  const allowed = can("store.view") || can("store.edit");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    async function load() {
      try {
        if (!getAccessToken()) {
          if (!controller.signal.aborted) setError('Connectez-vous pour accéder au profil de votre magasin.');
          return;
        }
        const data = await apiClient.get(endpoints.magasinProfile, { signal: controller.signal });
        if (!data || typeof data.nom !== 'string') throw new Error('Invalid profile');
        if (!controller.signal.aborted) { setProfile(data); setError(''); }
      } catch (cause) {
        if (!controller.signal.aborted) setError(magasinError(cause));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt, allowed]);
  function reload() { setLoading(true); setError(''); setAttempt(value => value + 1); }
  return <MagasinContext.Provider value={{ profile, loading, error, reload, setProfile }}>{children}</MagasinContext.Provider>;
}

