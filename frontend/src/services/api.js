import { getCognitoToken } from '../config/amplify.js';

const API = import.meta.env.VITE_API_BASE_URL;

export async function api(path, { token, ...options } = {}) {
  if (!API) {
    throw new Error('API is not configured. Set VITE_API_BASE_URL to use live data.');
  }
  const authToken = token ?? (await getCognitoToken());
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
      ...options?.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}
