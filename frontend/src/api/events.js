// Real backend calls for events, staff and clients. Vite proxies /api to the Express server.
import { http } from './http.js';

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
