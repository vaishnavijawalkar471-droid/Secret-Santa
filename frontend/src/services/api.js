const API = import.meta.env.VITE_API_BASE_URL;
export async function api(path, { token, ...options } = {}) {
  if (!API) throw new Error('API is not configured yet. This screen is using demo data.');
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...options?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}
