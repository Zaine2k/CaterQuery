# CaterQuery

A mobile-friendly web app that gives a catering business one place to manage its events, dishes and menus. Each dish profile (ingredients, allergens, dietary tags, price) is entered once and reused across events, and every event gets a QR code that opens its menu for guests.

CPSC 471 (Data Base Management Systems) project, University of Calgary: Divakar Gaba, Zaine Ancheta, Hussain Butt, Kearmouy Heng.

**[Open the live website](https://caterquery.vercel.app/)**: sign in with a [test account](#test-accounts), or create your own.

**[Watch the demo video](https://youtu.be/zvAiM7bNTwA)** (2 minutes): a client, the admin and staff each use the app to run one birthday party.

[![Watch the CaterQuery demo video on YouTube](demo-video/thumbnail.png)](https://youtu.be/zvAiM7bNTwA)

**Contents:** [Getting started](#getting-started) · [Test accounts](#test-accounts) · [User guide](#user-guide) · [Who can do what](#who-can-do-what) · [Database](#database) · [Tech stack](#tech-stack) · [Project structure](#project-structure) · [Deployment](#deployment-vercel) · [Shared database](#shared-database-neon)

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer and [PostgreSQL](https://www.postgresql.org) 14 or newer.

```bash
# 1. Install dependencies (root, frontend and backend)
npm install

# 2. Create a database and configure the backend
createdb caterquery
cp backend/.env.example backend/.env
#    In backend/.env set DATABASE_URL (e.g. postgres://localhost:5432/caterquery)
#    and AUTH_SECRET (any long random string)

# 3. Create the tables, stored procedures and demo data
npm run db:reset

# 4. Start the web app and the API together
npm run dev
```

Open http://localhost:5173 and sign in with one of the test accounts below. The API runs at http://localhost:5000, and http://localhost:5000/api/health checks that it can reach the database.

**Emails (optional):** clients are emailed when their booking is approved or rejected once the `SMTP_` settings in `backend/.env` are filled in (see `backend/.env.example`). The `.test` demo accounts are never emailed.

## Test accounts

Every password is `password`. On the sign-in page, the **Admin**, **Staff** and **Client** buttons under "Demo" fill these in for you.

| Email | Role | Name |
| --- | --- | --- |
| `admin@caterquery.test` | Admin | Alex Admin |
| `sam@caterquery.test` | Staff | Sam Rivera |
| `jordan@caterquery.test` | Staff | Jordan Lee |
| `client@caterquery.test` | Client | Morgan Patel |
| `casey@caterquery.test` | Client | Casey Nguyen |

The demo data has four events: two upcoming and confirmed, one completed, and one booking request still waiting for the admin. To see a guest menu without scanning a code, open the [Patel Wedding Reception menu](https://caterquery.vercel.app/menu/7d1c2f0a-0000-4000-8000-000000000001), or the same `/menu/...` path on your local copy.

## User guide

The app has three kinds of account (admin, staff and client) and a public menu page for guests, who need no account. Everything works on a phone, and almost everything is done by tapping rather than typing.

The homepage is for people thinking of booking: it shows the popular dishes (the ones on the most event menus) and the whole menu, which they can narrow by course, diet, allergens, spice or search, then **Book an event** to create an account and go on to the booking form. Signing in brings you back to the homepage, where **Sign in** and **Sign up** are replaced by a **Dashboard** button and your profile.

Every signed-in user has the same top bar: the pages for their role (**Dashboard** first) and their profile at the top right, which opens links to the homepage, the dashboard and **My account**, and **Sign out**. The logo also goes to the homepage. On a phone the pages are a tab bar along the bottom of the screen.

### Admin

The admin runs the business: bookings, events, dishes, menus and people.

**Dashboard** (the **Dashboard** tab)

- Four tiles at the top: upcoming events, pending requests, money collected, and balance owed.
- **Booking requests** lists events clients have asked for. Tap **Approve** to confirm one (the event gets its QR code, and its menu starts with the dishes the client asked for) or **Reject** to decline it.
- **Search** finds an event by name, client or venue, past ones included. **Calendar** shows a month at a time: tap a day to list its events.
- Below that is the next event, with photos of its food, then the other upcoming events. **Show past and cancelled** reveals the rest. Events whose date has passed are marked completed automatically.
- Tap any event to open it.

**Creating an event for a client:** tap **New event**, then fill in the name, pick the client, date, times (optional), venue and guest count. Tap staff names to assign them. Tap the guests' dietary needs and enter how many guests have each. Pick the **service style** (drop-off, buffet or cooked on site). Build the menu by tapping dishes in the list below, or start from **Add the dishes from another event**. As you pick, the form warns you if guests with a dietary need have no main they can eat. The list can be narrowed by diet (Halal, Vegan, ...), by allergens to avoid ("Free from"), or by search. Enter a **quoted price per guest** if you want to set the price yourself. Tap **Save event**. Assigning someone who is already working another event at the same time is refused.

**An event's page**

- Progress (requested, approved, confirmed, completed) and the details: date, time, venue, guests, client, staff.
- The **QR code** for the menu. **Open menu page** shows what guests see, and **Print QR** prints the code on its own for table cards.
- **Cost:** the estimate (the quoted price per guest or, without one, the menu's dish prices added up, times the guest count), what has been paid, and the balance due.
- **Dietary needs** of the guests, with how many dishes on the menu suit each one.
- **Duplicate** starts a new event with the same client, menu and details. Pick the new date and staff.
- **Prep sheet** opens a printable page for the kitchen: guests, dietary needs, each dish with its ingredients and allergens, and a checklist of every ingredient.
- **Payments** the client has made, and the **Menu**, grouped by course. Tap a dish for its ingredients and allergens.
- **Edit** changes any detail, the staff or the menu. **Mark completed** and **Cancel event** change its status. **Delete** removes an event that has no payments.

**Dishes** (the **Dishes** tab): every dish profile, filterable by diet, allergens and search.

- **New dish**, or **Edit** on a dish: name, description, course (appetizer, main, side, dessert, drink), price per guest, spice level, dietary tags and ingredients. Ticking Vegan also ticks Vegetarian.
- **Allergens are worked out from the ingredients**, never typed in by hand. When adding a new ingredient, tick the allergens it contains.
- **Photo:** paste an image link, tap **Find a photo** to search for one by the dish name, or leave it empty and a photo is found when you save.
- **Delete** removes a dish. One that is on an event's menu cannot be deleted until it is taken off that menu.

**People** (the **People** tab), with **Clients** and **Staff** tabs:

- **Search** by name, email or phone number, and sort by first name (A to Z or Z to A) or last name.
- **Add client** or **Add staff member** creates an account with a temporary password to give them. Staff accounts can only be made here.
- **Edit** changes someone's details. Typing a new password resets theirs.
- **Remove** deletes an account. A client with events on record cannot be removed, since their bookings and payments must stay on file.
- Tap a person to see their events.

### Staff

Staff work the events. Their access is read only: they can look everything up but not change it.

- **Dashboard** shows the events they are assigned to. **All events** shows every event.
- An event's page has the date, time, venue, guest count, client, the other staff, the QR code, and the full menu.
- Tap a dish to answer a guest's question on the spot: its description, ingredients, allergens, dietary tags and spice level.
- **Prep sheet** opens the printable kitchen page for the event.
- Staff never see prices or payments.

### Client

Clients are the people who book the caterer.

1. **Sign up:** tap **Sign up** on the homepage (or **Create an account** on the sign-in page), then enter your name, email, optional phone and a password.
2. **Request an event:** tap **Book an event** on the homepage, or **Request an event** on your dashboard. Tap a type (Wedding, Birthday, ...) or type a name, then pick the date, times, guest count and venue, tap your guests' dietary needs and how many guests have each, choose how it should be served, tap the dishes you would like, and add any notes. Tap **Send request**.
3. The request shows as **Pending** until the caterer answers, and you get an email when they do (if emails are set up). While it is pending you can open it and tap **Cancel request**.
4. Once approved, open the event to see its details, menu, cost estimate and balance due, and the QR code to share with guests.
5. **Make a payment** on an approved event: enter the amount, then pay by **Credit card** or **Apple Pay**. This is a demo and no money moves: only test card numbers are accepted, such as `4242 4242 4242 4242` with any future expiry and any 3 digit code. **Fill in the test card** does this for you.
6. **Payments** (top bar) lists every payment you have made and the total.

### Guest (no account)

Guests scan the QR code at the event, or open its link. The menu page shows the event name, date and venue, then every dish grouped by course, with photos, dietary tags and allergen labels.

- Tap a diet at the top (Halal, Vegan, ...) to show only dishes that fit, or open the filter (the arrow under the bar) to hide dishes with a given allergen.
- Tap a dish for its full description and ingredients.
- The menu is view only. Guests order in person with the staff.

### Everyone: My account

Tap **Account** in the top bar to change your name, email or phone, or to change your password (your current password is needed).

## Who can do what

The API checks the role on every request, not just the pages:

| Role | Can do |
| --- | --- |
| Admin | Everything |
| Staff | Read events, menus, dishes and the staff list, and edit their own account. No other changes, no prices or payments, no client list |
| Client | Request an event, cancel a request while it is pending, pay towards an approved booking, read their own events and payments, and edit their own account. Nothing belonging to another client |
| Not signed in | See the homepage and its dishes (no prices), sign in, sign up, and open a QR menu link |

Passwords are stored only as bcrypt hashes and checked inside PostgreSQL by the `authenticate_user` stored function. Signing in sets an HttpOnly session cookie signed with `AUTH_SECRET` from `backend/.env`. If `AUTH_SECRET` is empty the server still runs, but everyone is signed out each time it restarts.

For developers adding a backend route: `req.user` is `{ id, role, roleId, name, email }`, where `roleId` is the `admin_id`, `staff_id` or `client_id`. Routes are limited by role where they are mounted in `backend/src/index.js`, using `requireRole` and `adminWrites` from `backend/src/auth.js`.

## Database

PostgreSQL, with 22 tables, 23 stored procedures and functions, 5 views and 4 triggers. All of it is in [`db/`](db), and [`db/README.md`](db/README.md) documents every stored procedure, how API fields map to columns, and the changes from the relational model we submitted.

| Command | What it does |
| --- | --- |
| `npm run db:reset` | Drops and rebuilds every table, then loads the procedures and demo data. Use it the first time |
| `npm run db:schema` | Drops and rebuilds every table and loads the procedures, with no data |
| `npm run db:seed` | Empties every table and reloads the demo data |
| `npm run db:migrate` | Brings an existing database up to date without touching its data |
| `npm run db:dishes` | Adds the extra demo dishes to an existing database. Only adds, never changes or removes anything |

The app's main operations run through stored procedures, for example `request_booking`, `approve_booking`, `assign_staff_to_event` (which refuses double booking a staff member), `set_menu_dishes`, `search_dishes` (the diet and allergen filter), `get_public_menu` (the QR menu) and `record_credit_card_payment`.

## Tech stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | [React](https://react.dev) 19 | Pages for admins, staff, clients and guests |
| | [Vite](https://vite.dev) 6 | Dev server and production build |
| | [React Router](https://reactrouter.com) 7 | Page routing, including `/menu/:token` for QR codes |
| | [lucide-react](https://lucide.dev), [qrcode.react](https://github.com/zpao/qrcode.react) | Icons and QR codes |
| Backend | [Node.js](https://nodejs.org) 20+ | JavaScript runtime for the API |
| | [Express](https://expressjs.com) 5 | REST API under `/api` |
| | [node-postgres (pg)](https://node-postgres.com) 8 | Connects the API to PostgreSQL |
| | [Nodemailer](https://nodemailer.com) | Booking emails (optional) |
| Database | [PostgreSQL](https://www.postgresql.org) 14+ | Tables, stored procedures, views and triggers; `pgcrypto` for password hashing |
| Hosting | [Vercel](https://vercel.com), [Neon](https://neon.tech) | The live website and its database |
| Tooling | npm workspaces, [concurrently](https://github.com/open-cli-tools/concurrently) | One install, and one command to run the frontend and backend together |

## Project structure

```
frontend/                React app (Vite)
  src/
    api/                 Calls to the backend API
    components/          Shared UI pieces (ui/, dishes/, events/, layout/)
    lib/                 Sign-in state and helpers
    pages/               One file per page
backend/                 Express API
  src/
    routes/              One file per group of endpoints
    auth.js              Sessions and role checks
    db.js                PostgreSQL connection
    applySchema.js       Runs the SQL files in db/
  .env.example           Copy to .env
db/
  schema.sql             Tables
  procedures.sql         Stored procedures, functions, views and triggers
  seed.sql               Demo data
  more_dishes.sql        Extra demo dishes, loaded after seed.sql
  migrations/            Updates for an existing database
api/index.mjs            Runs the backend on Vercel
vercel.json              Vercel build settings
demo-video/              Demo video and its thumbnail
docs/TEAM.md             How the work was split in the team
```

## Deployment (Vercel)

The live website runs on Vercel: the built frontend (`npm run build`, output in `frontend/dist`) as static files, and the Express API as one serverless function (`api/index.mjs`). To deploy your own copy, import the repository in Vercel, choose the **Other** preset, and set two environment variables:

- `DATABASE_URL`: a PostgreSQL connection string. On Neon, use the pooled one.
- `AUTH_SECRET`: any long random string. Without it, people are signed out at random.

The test accounts are public, so give the site its own database or Neon branch, not the team's shared one. Print QR codes from the live website: a code points to the address it was made on.

## Shared database (Neon)

Instead of a local database, the backend can point at the team's shared Neon database. Ask Zaine for the connection string and put it in your own `backend/.env` as `DATABASE_URL`. Never commit it: `.env` files are gitignored. Skip step 3 of Getting started when you use it, and run `npm run db:migrate` instead after pulling changes that add columns or procedures.

### Be careful when resetting the database

`npm run db:reset` and `npm run db:schema` **drop every table and rebuild it**, and `npm run db:seed` **empties every table** before loading the demo data. They run against whatever `DATABASE_URL` is in `backend/.env`. If that points at the shared Neon database, everyone's data is wiped. `npm run db:migrate` is the safe one.

- Before running any of them, check that `DATABASE_URL` in `backend/.env` points where you think it does: `localhost` for your own database, a `neon.tech` address for the shared one.
- Do not reset the shared database without telling the team first.
- To try something out, use a local database or your own Neon branch, not the shared database.
- If the shared database is wiped by mistake, Neon can restore it to any point in the last 6 hours: open the project in the [Neon console](https://console.neon.tech) and use **Restore**. Act quickly, since older changes cannot be recovered.
