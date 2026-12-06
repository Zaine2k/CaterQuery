// The signed-in user's own account, and the admin's People page
// (backend/src/routes/account.js and staff.js).
import { http } from './http.js';

const save = (path, person) => (person.id ? http('PUT', `${path}/${person.id}`, person) : http('POST', path, person));

export const peopleApi = {
  // { userId, id, role, firstName, lastName, name, email, phone }
  account: () => http('GET', '/account'),
  updateAccount: (details) => http('PUT', '/account', details),
  changePassword: (currentPassword, newPassword) => http('POST', '/account/password', { currentPassword, newPassword }),

  // person: { id?, firstName, lastName, email, phone, password? }. A password is required to add
  // someone, and optional when editing (it resets theirs).
  saveClient: (person) => save('/clients', person),
  deleteClient: (id) => http('DELETE', `/clients/${id}`),
  saveStaff: (person) => save('/staff', person),
  deleteStaff: (id) => http('DELETE', `/staff/${id}`),
};
