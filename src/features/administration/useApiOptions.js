import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { apiConfig } from '../../config/api.config';

export default function useApiOptions(endpoint, scope = '') {
  const [state, setState] = useState({ options: [], loading: true, error: '' });
  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify([endpoint, scope, attempt]);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    async function load() {
      try {
        let path = endpoint;
        const options = [];
        const visited = new Set();
        while (path) {
          if (visited.has(path) || visited.size >= 100) throw new Error('Invalid pagination');
          visited.add(path);
          const data = await apiClient.get(path, { signal: controller.signal });
          const items = Array.isArray(data) ? data : data?.results;
          if (!Array.isArray(items)) throw new Error('Invalid options');
          options.push(...items);
          path = null;
          if (!Array.isArray(data) && data.next) {
            const base = new URL(`${apiConfig.baseUrl}${endpoint}`, window.location.origin);
            const next = new URL(data.next, base);
            if (next.pathname !== base.pathname) throw new Error('Invalid pagination path');
            // Always use our API client and original endpoint, including behind the local proxy.
            path = endpoint.split('?')[0] + next.search;
          }
        }
        if (!controller.signal.aborted) setState({ requestKey, options, loading: false, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) setState({ requestKey, options: [], loading: false, error: error.response?.status === 403 ? 'Accès à cette liste non autorisé.' : 'Impossible de charger les choix. Réessayez.' });
      }
    }
    load();
    return () => controller.abort();
  }, [endpoint, requestKey]);
  const current = !endpoint ? { options: [], loading: false, error: '' }
    : state.requestKey === requestKey ? state : { options: [], loading: true, error: '' };
  return { ...current, retry: () => setAttempt(value => value + 1) };
}
