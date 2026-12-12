import { apiClient } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { saveSession } from '../session';

export const authApi = {
  login: async ({ email, password }) => {
    const data = await apiClient.post(endpoints.auth.login, { email, password });
    saveSession(data);
    return data;
  },
  me: options => apiClient.get(endpoints.auth.me, options),
  logout: () => apiClient.post(endpoints.auth.logout),
  forgotPassword: ({ email }) => apiClient.post(endpoints.auth.forgotPassword, { email }),
  resetPassword: ({ token, password, password_confirmation }) => apiClient.post(endpoints.auth.resetPassword, {
    token,
    password,
    password_confirmation,
  }),
};
