# CaterQuery

A mobile-friendly web app that gives a catering business one place to manage its events, dishes and menus. Each dish profile (ingredients, allergens, dietary tags) is entered once and reused across events, and every event gets a QR code that opens its menu.

CPSC 471 project: Divakar Gaba, Zaine Ancheta, Hussain Butt, Kearmouy Heng.

## Roles

- **Admin**: create and edit dishes, events and menus; assign staff.
- **Staff**: read-only access to events, menus and dish details.
- **Client**: view their own event's menu, including through the event's QR code.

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
| Tooling | npm workspaces, [concurrently](https://github.com/open-cli-tools/concurrently) | One install, and one command to run the client and server together |

## Project structure

```
client/     React frontend
server/     Express API
db/         SQL schema
```

## Getting started

You need Node.js 20+ and PostgreSQL.

```bash
# 1. Install dependencies (root, client and server)
npm install

# 2. Create the database and configure the server
createdb caterquery
cp server/.env.example server/.env   # then edit DATABASE_URL if needed

# 3. Create the tables
npm run db:schema

# 4. Start the client and server together
npm run dev
```

The client runs at http://localhost:5173 and the API at http://localhost:5000. Visit http://localhost:5000/api/health to check that the API can reach the database.
