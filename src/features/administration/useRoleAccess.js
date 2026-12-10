import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { accessError, normalizeModules, permissionIds, roleContract, rolesApi } from './roles-api';

export function useAccessModules() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await apiClient.get(endpoints.permissionModules, { signal: controller.signal });
        const modules = normalizeModules(data);
        if (!controller.signal.aborted) setState({ attempt, modules, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) setState({ attempt, modules: [], error: accessError(error) });
      }
    }
    load();
    return () => controller.abort();
  }, [attempt]);
  return { ...(state?.attempt === attempt ? state : { modules: [], error: '', loading: true }), retry: () => setAttempt(value => value + 1) };
}

export function useRoleDetail(id) {
  const [state, setState] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([id, attempt]);
  useEffect(() => {
    if (id == null) return;
    const controller = new AbortController();
    async function load() {
      try {
        const data = await rolesApi.detail(id, { signal: controller.signal });
        const role = { ...data, permissions: permissionIds(data) };
        if (!controller.signal.aborted) setState({ key, role, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) setState({ key, role: null, error: accessError(error) });
      }
    }
    load();
    return () => controller.abort();
  }, [id, key]);
  return { ...(id == null ? { role: null } : state?.key === key ? state : { role: null, loading: true }), retry: () => setAttempt(value => value + 1) };
}

export function useRoleContract() {
  const [contract, setContract] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiClient.options(endpoints.roles, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setContract(roleContract(data));
    }).catch(() => { if (!controller.signal.aborted) setContract(roleContract(null)); });
    return () => controller.abort();
  }, []);
  return contract;
}
