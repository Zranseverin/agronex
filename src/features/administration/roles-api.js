import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';

export function accessError(error) {
  const status = error.response?.status;
  if (!error.response) return error.message === 'Invalid access data' ? 'Les données de gestion des accès sont incomplètes ou invalides.' : 'Connexion au serveur impossible. Réessayez.';
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return 'Vous n’avez pas les droits nécessaires pour gérer les rôles et permissions.';
  const data = error.response.data;
  const detail = data?.detail || data?.message || data?.error || data?.non_field_errors;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.join(' ');
  if (status === 404) return 'Le rôle ou le service demandé est introuvable. Actualisez la liste.';
  if (status === 409) return 'Ce rôle est déjà attribué ou ne peut pas être supprimé.';
  return `L’opération a échoué (HTTP ${status}). Réessayez.`;
}

export function permissionIds(role) {
  const values = role.permission_ids ?? role.permissions;
  if (!Array.isArray(values)) throw new Error('Invalid access data');
  const ids = values.map(value => value && typeof value === 'object' ? value.id : value);
  if (ids.some(id => !['number', 'string'].includes(typeof id))) throw new Error('Invalid access data');
  return [...new Map(ids.map(id => [String(id), id])).values()];
}

export function roleName(role) {
  return role.libelle || role.nom || role.name || `Rôle ${role.id}`;
}

function label(value) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  return value.libelle || value.label || value.nom || value.name || value.code || '';
}

export function normalizeModules(data) {
  const source = data?.results ?? data?.modules ?? data;
  const groups = new Map();
  function add(groupKey, groupLabel, values) {
    if (!Array.isArray(values)) throw new Error('Invalid access data');
    const key = String(groupKey);
    if (!groups.has(key)) groups.set(key, { id: key, label: groupLabel || key, permissions: [] });
    for (const permission of values) {
      if (!permission || !['number', 'string'].includes(typeof permission.id)) throw new Error('Invalid access data');
      const action = label(permission.action) || permission.action;
      groups.get(key).permissions.push({ id: permission.id, label: label(permission) || (typeof action === 'string' ? action : `Permission ${permission.id}`) });
    }
  }
  if (Array.isArray(source)) {
    for (const item of source) {
      if (Array.isArray(item.permissions)) add(item.module?.code ?? item.module?.id ?? item.module ?? item.code ?? item.id ?? label(item), label(item.module) || label(item), item.permissions);
      else add(item.module?.code ?? item.module?.id ?? item.module ?? 'general', label(item.module) || 'Général', [item]);
    }
  } else if (source && typeof source === 'object') {
    for (const [key, value] of Object.entries(source)) {
      if (['count', 'next', 'previous'].includes(key)) continue;
      add(key, label(value) || key, Array.isArray(value) ? value : value?.permissions);
    }
  } else throw new Error('Invalid access data');
  const seen = new Set();
  return [...groups.values()].map(group => ({ ...group, permissions: group.permissions.filter(permission => { const key = String(permission.id); if (seen.has(key)) return false; seen.add(key); return true; }) })).filter(group => group.permissions.length);
}

export function roleContract(metadata) {
  const fields = metadata?.actions?.POST;
  return {
    name: fields?.libelle ? 'libelle' : fields?.name ? 'name' : fields?.nom ? 'nom' : 'libelle',
    // Default serializer convention; OPTIONS overrides it when available.
    permissions: fields?.permission_ids ? 'permission_ids' : fields?.permissions && !fields.permissions.read_only ? 'permissions' : 'permission_ids',
    description: !fields || Boolean(fields.description && !fields.description.read_only),
    code: !fields ? { required: true } : fields.code && !fields.code.read_only ? fields.code : null,
  };
}

export const rolesApi = {
  detail: (id, options) => apiClient.get(`${endpoints.roles}${encodeURIComponent(id)}/`, options),
  create: payload => apiClient.post(endpoints.roles, payload),
  update: (id, payload) => apiClient.patch(`${endpoints.roles}${encodeURIComponent(id)}/`, payload),
  remove: id => apiClient.delete(`${endpoints.roles}${encodeURIComponent(id)}/`),
};
