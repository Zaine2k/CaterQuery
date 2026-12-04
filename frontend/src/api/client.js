// A client's own booking requests and payments
// (backend/src/routes/bookings.js and payments.js). The client is always the signed-in user.
import { http } from './http.js';

export const clientApi = {
  // booking: { name, date, startTime, endTime, guestCount, venue, description }. Resolves to the new event.
  requestBooking: (booking) => http('POST', '/bookings', booking),
  // Withdraws a request that is still pending. Resolves to the event.
  cancelBooking: (eventId) => http('POST', `/bookings/${eventId}/cancel`),

  // [{ id, date, status, amount, method, lastFour, eventId, eventName }], newest first.
  myPayments: () => http('GET', '/payments'),
  // { eventId, amount, method: 'card', cardNumber, expiry, cvv, cardHolderName }
  // { eventId, amount, method: 'applePay', lastFour }
  pay: (payment) => http('POST', '/payments', payment),
};
