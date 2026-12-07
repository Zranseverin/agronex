import { apiConfig } from '../config/api.config';
import { ApiError } from './errors';

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${apiConfig.baseUrl}${path}`, {
      method,
      credentials: apiConfig.credentials,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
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
};
