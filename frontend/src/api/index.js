// The app's data calls, all served by the Express API (backend/src/routes).
// Import from here: import { api } from '../api';
import { authApi } from './auth.js';
import { dishesApi } from './dishes.js';
import { eventsApi } from './events.js';
import { clientApi } from './client.js';
import { peopleApi } from './people.js';

export const api = {
  ...authApi,
  ...dishesApi,
  ...eventsApi,
  ...clientApi,
  ...peopleApi,
};
