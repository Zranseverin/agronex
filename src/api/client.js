import { apiConfig } from '../config/api.config';
import { ApiError } from './errors';
import { getAccessToken } from '../features/auth/session';

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  const accessToken = getAccessToken();
  const isMultipart = body instanceof FormData;
  try {
    response = await fetch(`${apiConfig.baseUrl}${path}`, {
      method,
      credentials: apiConfig.credentials,
      headers: {
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(body !== undefined && !isMultipart ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: isMultipart ? body : JSON.stringify(body) } : {}),
      signal,
    });
  } catch (cause) {
    throw new ApiError('Connexion au serveur impossible.', undefined, { cause });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError('Réponse API invalide.', { status: response.status });
    }
  }
  if (!response.ok) {
    throw new ApiError('La requête API a échoué.', { status: response.status, data });
  }
  return data;
}

export const apiClient = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  options: (path, options) => request(path, { ...options, method: 'OPTIONS' }),
};
