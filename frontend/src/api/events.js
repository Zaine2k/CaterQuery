// Real backend calls for events, staff and clients. Vite proxies /api to the Express server.
async function http(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404 && method === 'GET') return null;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || res.statusText);
  return json;
}

export const eventsApi = {
  events(filters = {}) {
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    ).toString();
    return http('GET', `/events${params ? `?${params}` : ''}`);
  },
  event: (id) => http('GET', `/events/${id}`),
  saveEvent: (event) =>
    event.id ? http('PUT', `/events/${event.id}`, event) : http('POST', '/events', event),
  deleteEvent: (id) => http('DELETE', `/events/${id}`),
  approveEvent: (id, adminId) => http('POST', `/events/${id}/approve`, { adminId }),
  rejectEvent: (id, adminId) => http('POST', `/events/${id}/reject`, { adminId }),
  setEventStatus: (id, status) => http('PATCH', `/events/${id}/status`, { status }),
  staff: () => http('GET', '/staff'),
  clients: () => http('GET', '/clients'),
  eventPayments: (id) => http('GET', `/events/${id}/payments`),
  eventRequests: (id) => http('GET', `/events/${id}/requests`),
};
