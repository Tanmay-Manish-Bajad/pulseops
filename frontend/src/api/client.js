const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboard: () => request('/api/dashboard'),

  listServices: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
    ).toString();
    return request(`/api/services${qs ? `?${qs}` : ''}`);
  },
  createService: (payload) =>
    request('/api/services', { method: 'POST', body: JSON.stringify(payload) }),
  deleteService: (id, force = false) =>
    request(`/api/services/${id}${force ? '?force=true' : ''}`, { method: 'DELETE' }),

  listIncidents: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
    ).toString();
    return request(`/api/incidents${qs ? `?${qs}` : ''}`);
  },
  createIncident: (payload) =>
    request('/api/incidents', { method: 'POST', body: JSON.stringify(payload) }),
  updateIncident: (id, payload) =>
    request(`/api/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addIncidentNote: (id, note) =>
    request(`/api/incidents/${id}/notes`, { method: 'POST', body: JSON.stringify({ note }) }),
  deleteIncident: (id) =>
    request(`/api/incidents/${id}`, { method: 'DELETE' }),
};
