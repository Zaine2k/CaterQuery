# Team

How we split the work on CaterQuery, our CPSC 471 project. The app is finished: every page uses the API and the PostgreSQL database, and it runs at https://caterquery.vercel.app/. Setup and the user guide are in the [README](../README.md), and the database is documented in [`db/README.md`](../db/README.md).

## Who built what

Each of us led an area. Later on we also worked in each other's files, so this lists the main work, not every change.

### Divakar: database, accounts, client side

- The schema from our relational model, the stored procedures, views and triggers, and the demo data
- Sign in, sign up and sessions, with each API route limited by role
- Clients: booking requests, payments and payment history
- **My account**, and the **People** page for managing clients and staff
- Dish courses and photos, including **Find a photo**
- The README as a user manual

### Zaine: dishes, menus, homepage

- Project setup, the shared components, and the shared Neon database
- Dish profiles and event menus (API and pages)
- The logo, the homepage, and the dashboards for each role
- Guests' dietary needs, with the warning when a menu has no main for them
- The prep sheet, service styles, quoted prices, and clients choosing dishes
- Search, calendar and sorting
- The Vercel deployment and the demo video

### Hussain: events and staff side

- The events, staff and clients API
- Admin: approving and rejecting bookings, event statuses, and payments on the event page
- Staff: read-only events and menus
- Dish prices and spice levels, and event cost totals
- The icons and small interface components used on every page

### Kearmouy: guest menu and design

- The QR menu page and its API, with no sign-in needed
- Diet and allergen filters for guests, on phones and computers
- The "Evening" theme (charcoal, sage and cream) that became the look of the whole app
- The top bar shared by every role

## Final report

| Section | Owner |
| --- | --- |
| Abstract, introduction and system description | Kearmouy |
| Different users of the system | Hussain |
| Revised EER and relational model diagrams | Kearmouy |
| SQL statements and implementation | Divakar |
| Interface screenshots | Each of us, for our own pages |

## Making changes

- Work on your own branch and open a pull request into `master`.
- To change a table, edit `db/schema.sql`, add a file to `db/migrations/`, and add that file to `db:migrate` in `backend/package.json`. Then run `npm run db:migrate`, which keeps the existing data.
- Never commit `.env`.
