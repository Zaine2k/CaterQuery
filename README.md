# CaterQuery

A mobile-friendly menu-building and catering tool for a catering company. It gives the business one place to manage its events, dishes and menus. Each dish profile (ingredients, allergens, dietary tags) is entered once and reused across events, and every event gets a QR code that opens its menu. Guests scan the code to read the menu, then tell a waiter what they want: nothing is ordered through the app.

CPSC 471 project: Divakar Gaba, Zaine Ancheta, Hussain Butt, Kearmouy Heng.

## Status and task delegation

**Due Friday, Dec 4 at 11:59 PM on D2L.** Three submissions: the final report (one PDF), the code and manual (this repo), and a peer evaluation form from each of us individually.

**Where we are:** the database is done (schema, stored procedures and demo data, see [`db/README.md`](db/README.md)). The frontend pages run on mock data in `frontend/src/api`. The backend only has `/api/health`, so the API routes that connect the two still have to be built.

### Who owns what

| Owner | Area | Backend routes (`backend/src/routes/`) | Frontend pages (`frontend/src/pages/`) |
| --- | --- | --- | --- |
| Divakar | Database, accounts, client side | `auth.js`, `bookings.js`, `payments.js` | Login, Register, Client dashboard |
| Zaine | Admin dishes and menus | `dishes.js`, `menus.js` | Admin dishes, Admin menu builder |
| Hussain | Admin events and staff side | `events.js`, `staff.js` | Admin bookings and events, Staff views |
| Kearmouy | Public menu and final report | `publicMenu.js` | `/menu/:token` |

#### Divakar: database, accounts, client side

- [x] Replace `db/schema.sql` with the final schema that matches our relational model (admin, staff, client, booking, payment, menu, allergen and the junction tables)
- [x] `db/procedures.sql` with our stored procedures: dishes filtered by dietary category, allergens for a dish, approve a booking, assign staff to an event
- [x] `db/seed.sql` with sample dishes, events and menus, plus one test login for each role
- [x] Login and register (API and pages), with each role only able to reach its own pages
- [x] Client: submit a booking request, see booking status and events, make a payment, see payment history
- [ ] Report: implementation section (DBMS used, SQL statements, decisions made going from the EERD to the relational model)

#### Zaine: admin dishes and menus

- [ ] Create, edit and delete dish profiles (name, description, photo)
- [ ] Add ingredients, allergens and dietary categories to a dish
- [ ] Menu builder: create the menu for an event, add and remove dishes, filter the dish list by dietary category
- [ ] Generate the QR code for an event menu
- [ ] Report: screenshots and description of the admin dish and menu pages
- [ ] Final pass on this README so it works as the user manual (setup steps, test logins, what each role can do)

#### Hussain: admin events and staff side

- [ ] Admin: review client bookings, approve or reject them, update booking and event statuses
- [ ] Admin: create and edit events, assign staff, view clients and payments, view upcoming and completed events
- [ ] Staff (read only): assigned events, event details, the event menu, dish ingredients and allergens
- [ ] Report: screenshots and description of these pages, plus the section describing the different users of the system

#### Kearmouy: public menu and final report

- [x] `/menu/:token`, the page the QR code opens, with no login needed: dishes with photos, descriptions, ingredients, allergens and dietary tags
- [x] Filter the menu by dietary category. The menu is view only: guests order verbally with staff at the event, so there is no food request in the app
- [ ] Revised EERD and relational model diagrams, with the changes since our presentation clearly marked
- [ ] Write the abstract (300 words max), introduction, brief system description and references
- [ ] Collect everyone's sections and screenshots, assemble the report and export the PDF

Public menu progress (branch `kearmouy`):

- [x] API: `GET /api/public/menus/:token` in `backend/src/routes/publicMenu.js`, mounted in `backend/src/index.js`. No login, read only. It looks up the event by `menu.qr_token`, gets the dishes from the `get_public_menu` stored procedure, and returns `{ event: { name, date, venue }, dishes, tags, ingredients }`, the same shape as the mock `api.menu()`. A link that is not a UUID, is unknown, or belongs to a cancelled event gets `404 { error: 'This menu link is not valid.' }`.
- [x] `/menu/:token` page (`frontend/src/pages/MenuPage.jsx`) reads that API through `frontend/src/api/publicMenu.js`. It shows "This menu link isn't valid." for a link that neither the API nor the mock data knows, and "Menu unavailable. Try again." if loading fails
- [x] Styled with the CaterQuery "Evening" theme (charcoal, sage, cream; Cormorant SC event name, Barlow text): dishes as single-column cards with the name, description and tags on the left and the photo filling the right edge, small corner radii, a large event name and date/venue line, compact 32px filter chips, a 44px close button, filter rows that swipe left and right on phones and wrap to fit the width on PC, minimal copy. The styles are in `frontend/src/pages/MenuPage.css`, scoped to `.qr-menu`, so no other page or shared component changes. The fonts load from Google Fonts only on this page
- Temporary mock fallback (in `frontend/src/api/publicMenu.js`, marked `TEMPORARY`): the page tries the real API first. If the API is down, or the link is not in the database, it uses the existing mock `api.menu()` instead. This keeps the page usable without a database, and keeps the admin event page's QR code and "Open menu page" link working while events are still mock data. Delete the block once events come from the API
- [x] Dishes grouped by course (Appetizers, Mains, Sides, Desserts, Drinks), alphabetical within each course. Every dish card is the same size: the name is cut to one line, the description to two, and the diet and allergen tags stay on one line that scrolls left and right. Built in `MenuPage.jsx` from the shared `TagFilter`, `DishGrid` and `DishDetail`, which are unchanged
- [x] The menu page design is now the whole app's theme ("Evening": charcoal, sage and cream, Barlow text with Cormorant titles, 4px corners, 32px chips). It lives in `frontend/src/index.css` with the same class names as before, so no page needed changes. Dish cards everywhere show the text on the left and the photo on the right, all the same size, one column on phones and two on PC (the public menu stays one column). Fonts load in `frontend/index.html`. Printing switches back to dark ink on white so QR table cards still print. Shared files touched: `index.css`, `index.html`, `DishCard.jsx` (photo moved after the text), `Layout.jsx` (two-tone wordmark)
- [ ] Needs Divakar: a `course` column on `dish` (e.g. `appetizer`, `main`, `side`, `dessert`, `drink`) in the schema and seed, sent by the API as `dish.course`. Until then a `TEMPORARY` course-by-dish-name map in `MenuPage.jsx` fills in the seeded dishes; delete it once the column exists
- Try it with mock data (no database needed): `npm run dev:frontend`, then open http://localhost:5173/menu/7d1c2f0a-demo-wedding. The other mock menus are `3b9e5d44-demo-holiday` and `a12f8c90-demo-brunch`
- Try it with the database: `npm run db:reset` and `npm run dev`, then open http://localhost:5173/menu/7d1c2f0a-0000-4000-8000-000000000001 (Patel Wedding Reception). The other seeded menus are `3b9e5d44-0000-4000-8000-000000000002` (holiday lunch) and `a12f8c90-0000-4000-8000-000000000003` (brunch, completed)

#### Everyone

- [ ] Fill out and submit your own peer evaluation form on D2L
- [ ] Check your pages at phone width. The interface has to be mobile friendly and mostly click and select, not typing
- [ ] Read the full report once before it is submitted

### Final report sections

| Rubric item | Points | Owner |
| --- | --- | --- |
| Abstract within 300 words | 10 | Kearmouy |
| Introduction | 10 | Kearmouy |
| Brief description of the system | 10 | Kearmouy |
| Different users of the system | 10 | Hussain |
| Revised EER diagram | 10 | Kearmouy |
| Revised relational model diagram | 10 | Kearmouy |
| Revised SQL statements | 10 | Divakar |
| Visual interface with screenshots of the whole system | 30 | Each of us for our own pages |

### Timeline

| When | What |
| --- | --- |
| Thu Dec 3, 9 PM | Divakar pushes the final schema, seed data and login so everyone builds on the same tables |
| Fri Dec 4, 2 PM | Every page works against the seed data |
| Fri Dec 4, 5 PM | Feature freeze. Screenshots taken and report sections sent to Kearmouy |
| Fri Dec 4, 8 PM | Report draft done, everyone reads it |
| Fri Dec 4, 10 PM | Divakar submits the report PDF and the repo link on D2L |
| Fri Dec 4, 11:59 PM | Peer evaluations submitted individually |

### Working together

- Work on your own branch and open a pull request into `master`. Do not push straight to `master`.
- Stay in your own route and page files (see the table above) so we do not get merge conflicts.
- If you need a table or column changed, tell Divakar. Do not edit `db/schema.sql` yourself.
- Never commit `.env`.

## Roles

- **Admin**: create and edit dishes, events and menus; assign staff.
- **Staff**: read-only access to events, menus and dish details.
- **Client**: view their own event's menu, including through the event's QR code.
- **Guest** (no account): scans the event's QR code to read the menu, then orders from a waiter.

## Tech stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | [React](https://react.dev) 19 | UI for the admin, staff and client views |
| | [Vite](https://vite.dev) 6 | Dev server and production build |
| | [React Router](https://reactrouter.com) 7 | Page routing, including `/menu/:eventId` for QR codes |
| Backend | [Node.js](https://nodejs.org) 20+ | JavaScript runtime for the API |
| | [Express](https://expressjs.com) 5 | REST API under `/api` |
| | [node-postgres (pg)](https://node-postgres.com) 8 | Connects the API to PostgreSQL |
| Database | [PostgreSQL](https://www.postgresql.org) | Relational store for events, dishes, ingredients, tags and users |
| Hosting | [Vercel](https://vercel.com) | Production deployment |
| Tooling | npm workspaces, [concurrently](https://github.com/open-cli-tools/concurrently) | One install, and one command to run the frontend and backend together |

## Project structure

```
frontend/                React app (Vite)
  src/
    api/                 Data calls (currently mock data)
    components/          Shared UI pieces
    lib/                 Auth and helpers
    pages/               One file per page
backend/                 Express API
  src/
    routes/              One file per route group
    db.js                PostgreSQL connection
  .env.example           Copy to .env
db/                      SQL schema, procedures and seed data
```

## Getting started

You need Node.js 20+ and PostgreSQL.

```bash
# 1. Install dependencies (root, frontend and backend)
npm install

# 2. Create the database and configure the backend
createdb caterquery
cp backend/.env.example backend/.env   # then edit DATABASE_URL if needed, and set AUTH_SECRET

# 3. Create the tables, stored procedures and demo data
npm run db:reset

# 4. Start the client and server together
npm run dev
```

The client runs at http://localhost:5173 and the API at http://localhost:5000. Visit http://localhost:5000/api/health to check that the API can reach the database.

## Signing in

Sign in at http://localhost:5173/login with one of the test accounts (every password is `password`), or create a client account at `/register`. Staff and admin accounts are not self-service.

| Email | Role |
| --- | --- |
| `admin@caterquery.test` | Admin |
| `sam@caterquery.test` | Staff |
| `client@caterquery.test` | Client |

Passwords are stored as bcrypt hashes and checked inside Postgres by the `authenticate_user` stored function. Signing in sets an HttpOnly session cookie signed with `AUTH_SECRET` from `backend/.env`. If `AUTH_SECRET` is empty the server still runs, but everyone is signed out each time it restarts.

The API checks the role on every request, not just the pages:

| Role | Can do |
| --- | --- |
| Admin | Everything |
| Staff | Read events, menus, dishes and the staff list. No changes, no payments, no client list |
| Client | Request an event, cancel a request that is still pending, pay towards an approved booking, and read their own events and payments. Nothing belonging to another client |
| Not signed in | Log in, sign up, and open a QR menu link |

For a new backend route: `req.user` is `{ id, role, roleId, name, email }`, where `roleId` is the `admin_id`, `staff_id` or `client_id`. Routes are limited by role where they are mounted in `backend/src/index.js`, using `requireRole` and `adminWrites` from `backend/src/auth.js`.

### Client bookings and payments

A client uses **Request an event** on their events page. The request shows as Pending until an admin approves or rejects it under **Booking requests**. Once approved, the client can open the event and use **Make a payment**, and see everything they have paid under **Payments**.

Payments are a demo: no money moves. Card payments are only accepted for published test card numbers such as `4242 4242 4242 4242` (any future expiry, any 3 digit code), so a real card is never stored. Apple Pay is simulated by asking for the last 4 digits of a card.

## Shared database (Neon)

Instead of a local database, you can point the backend at the team's shared Neon database, which already has the schema, procedures and demo data loaded. Ask Zaine for the connection string and put it in your own `backend/.env` as `DATABASE_URL`. Never commit it: `.env` files are gitignored. Skip step 3 above when you use it.

### Be careful when resetting the database

`npm run db:reset` and `npm run db:schema` **drop every table and rebuild it**, and `npm run db:seed` **empties every table** before loading the demo data. They run against whatever `DATABASE_URL` is in `backend/.env`. If that points at the shared Neon database, everyone's data is wiped.

- Before running any of them, check that `DATABASE_URL` in `backend/.env` points where you think it does: `localhost` for your own database, a `neon.tech` address for the shared one.
- Do not reset the shared database without telling the team first.
- Need a table or column changed? Ask Divakar, who changes `db/schema.sql`.
- To try something out, use a local database or your own Neon branch, not the shared database.
- If the shared database is wiped by mistake, Neon can restore it to any point in the last 6 hours: open the project in the [Neon console](https://console.neon.tech) and use **Restore**. Act quickly, since older changes cannot be recovered.
