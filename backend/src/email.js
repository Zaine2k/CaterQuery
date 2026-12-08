import nodemailer from 'nodemailer';
import { query } from './db.js';

// Emails a client when their booking request is approved or rejected.
// Off unless SMTP_HOST is set in backend/.env (see .env.example).
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
const port = Number(SMTP_PORT) || 587;

const mailer = SMTP_HOST
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    })
  : null;

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-CA', { dateStyle: 'full', timeZone: 'UTC' });

// Never throws: the booking is already saved, so a mail problem is only logged.
export async function emailBookingDecision(event, approved) {
  if (!mailer) return;
  try {
    const { rows } = await query(
      'SELECT u.fname, u.email FROM client c JOIN app_user u ON u.user_id = c.user_id WHERE c.client_id = $1',
      [event.clientId],
    );
    const client = rows[0];
    // .test addresses are the demo accounts. They can never receive mail.
    if (!client || client.email.endsWith('.test')) return;

    const site = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
    const body = approved
      ? `Your event "${event.name}" on ${formatDate(event.date)} is confirmed.\n\nSee the details, menu and QR code here:\n${site}/events/${event.id}`
      : `We are not able to take your event "${event.name}" on ${formatDate(event.date)}.\n\nYou are welcome to request another date:\n${site}/bookings/new`;

    await mailer.sendMail({
      from: EMAIL_FROM || SMTP_USER,
      to: client.email,
      subject: approved ? `Confirmed: ${event.name}` : `About your request: ${event.name}`,
      text: `Hi ${client.fname},\n\n${body}\n\nCaterQuery`,
    });
  } catch (err) {
    console.error(`Booking email for event ${event.id} was not sent: ${err.message}`);
  }
}
