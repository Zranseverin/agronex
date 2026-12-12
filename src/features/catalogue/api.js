import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { journalPageQuery } from '../administration/journals-api';

export function message(error) {
  const data = error.response?.data;
  const messages = Object.values(data?.errors || data || {}).flat().filter(v => typeof v === 'string');
  return messages.join(' ') || 'Opération impossible. Vérifiez vos accès et réessayez.';
}

async function load(path, all, signal) {
  const seen = new Set();
  const items = [];
  let query = '';
  do {
    if (seen.has(query)) throw Error();
    seen.add(query);
    const data = await apiClient.get(path + query, { signal });
    if (!all) return data;
    items.push(...data.results);
    query = journalPageQuery(data.next, path);
  } while (query != null);
  return items;
}

export function useData(path, version, all = false) {
  const [state, setState] = useState({});
  const key = JSON.stringify([path, version, all]);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    load(path, all, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, error: message(error) });
    });
    return () => controller.abort();
  }, [path, key, all]);
  return state.key === key ? state : {};
}
