import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { applicationModules } from '../../config/application-permissions';

// Always read the server again so a retry can resume after partial success.
export async function registerApplicationPermissions(onProgress = () => {}) {
  const groups = await apiClient.get(endpoints.permissionModules);
  const source = Array.isArray(groups) ? groups : groups?.results;
  if (!Array.isArray(source) || source.some(group => !Array.isArray(group.permissions))) throw new Error('Invalid access data');
  const modules = new Set(source.map(group => group.module));
  const codes = new Set(source.flatMap(group => group.permissions.map(action => action.code)));
  const total = applicationModules.reduce((sum, group) => sum + group.actions.length, 0);
  let created = 0;
  let skipped = 0;
  for (const group of applicationModules) {
    for (const action of group.actions) {
      if (codes.has(action.code)) skipped++;
      else {
        try {
          await apiClient.post(modules.has(group.module) ? endpoints.permissions : endpoints.permissionModules, action);
        } catch (error) {
          error.registration = { created, skipped, action: action.code };
          throw error;
        }
        codes.add(action.code);
        modules.add(group.module);
        created++;
      }
      onProgress({ created, skipped, total });
    }
  }
  return { created, skipped, total };
}
