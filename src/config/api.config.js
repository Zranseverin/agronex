import { env } from './env';

export const apiConfig = {
  baseUrl: env.apiBaseUrl.replace(/\/+$/, ''),
  credentials: 'include',
};
