# Database

PostgreSQL 14 or newer. Four files, loaded in this order:

| File | What it holds |
| --- | --- |
| `schema.sql` | The 22 tables. Running it drops and rebuilds everything. |
| `procedures.sql` | Views, stored procedures, functions and triggers. |
| `seed.sql` | Demo data. Empties the tables first, so it can be run again any time. |
| `more_dishes.sql` | 16 more demo dishes. Only adds, so it is safe on the shared database (`npm run db:dishes`). |

```bash
npm run db:reset    # schema + procedures + seed (use this the first time)
npm run db:schema   # schema + procedures, no data
npm run db:seed     # reload the demo data only
npm run db:migrate  # bring an existing database up to date, keeping its data
```

`db:migrate` is the one to use on the shared database. It runs every file in `db/migrations/` and then `procedures.sql`. None of them drop or empty a table, and all of them are safe to run more than once:

| Migration | Adds |
| --- | --- |
| `001_dish_course.sql` | `dish.course` |
| `002_dish_photos.sql` | Photos for the demo dishes (a dish that already has one keeps it) |
| `003_dish_price_spice.sql` | `dish.price_per_guest` and `dish.spice_level` |
| `004_dietary_needs.sql` | `booking_needs_dietary_category` and `booking_avoids_allergen` |
| `005_booking_choices.sql` | `booking_requests_dish`, `event.service_style` and `event.quoted_price_per_guest` |

Re-running `procedures.sql` picks up new stored procedures, such as the account procedures used by **My account** and the **People** page.

Dish photos are links stored in `dish.photo`. The demo dishes use freely licensed images from Wikimedia Commons. On the dish form, **Find a photo** searches Wikipedia for the dish name and fills in the first photo it finds, and a dish saved with no photo gets one the same way.

## Test logins

Every password is `password`.

| Email | Role |
| --- | --- |
| `admin@caterquery.test` | Admin |
| `sam@caterquery.test` | Staff |
| `jordan@caterquery.test` | Staff |
| `client@caterquery.test` | Client (Morgan Patel) |
| `casey@caterquery.test` | Client (Casey Nguyen) |

The seed has four events: two upcoming, one completed, and one booking request still pending so the admin has something to approve. Demo menu link: `/menu/7d1c2f0a-0000-4000-8000-000000000001`.

## Stored procedures

Functions return a value, so call them with `SELECT`. Procedures do not, so call them with `CALL`.

| Name | Call | What it does |
| --- | --- | --- |
| `authenticate_user(email, password)` | `SELECT *` | Returns the user with `role` and `role_id`, or no rows if the login is wrong |
| `register_client(fname, lname, email, phone, password)` | `SELECT` | Creates the user and client rows, returns `user_id`. Used by sign up and by an admin adding a client |
| `create_staff_account(fname, lname, email, phone, password)` | `SELECT` | Admin adds a staff member: creates the user and staff rows, returns `user_id` |
| `update_account(user_id, fname, lname, email, phone)` | `CALL` | Changes a person's details. Refuses an email another account already uses |
| `change_password(user_id, current, new)` | `CALL` | Checks the current password, then sets the new one. `current` is NULL only when an admin resets someone's password |
| `delete_account(user_id)` | `CALL` | Removes a client or staff member. Refuses an admin, and a client with events on record |
| `search_dishes(diet_ids, free_from_ids, search, event_id)` | `SELECT *` | Dishes that have every diet, none of the allergens, and match the search text. Every argument is optional |
| `get_dish_allergens(dish_id)` | `SELECT *` | A dish's allergens, worked out from its ingredients |
| `request_booking(client_id, name, date, start, end, guests, venue, description)` | `SELECT` | Client asks for an event. Creates the event and a pending booking, returns `booking_id` |
| `approve_booking(booking_id, admin_id)` | `CALL` | Booking becomes approved, event confirmed, and the event gets its menu and QR token. An empty menu starts with the dishes the client asked for |
| `reject_booking(booking_id, admin_id)` | `CALL` | Booking becomes rejected, event cancelled |
| `create_event_for_client(admin_id, client_id, name, date, guests, venue, start, end)` | `SELECT` | Admin creates an event directly. Returns `event_id` |
| `set_dietary_needs(event_id, tag_ids, guest_counts)` | `CALL` | Replaces the dietary needs of an event's guests. Refuses a need for more guests than are expected |
| `get_menu_coverage(event_id)` | `SELECT *` | Each dietary need with how many mains and dishes on the menu suit it. `suitable_mains = 0` means those guests have no main they can eat |
| `assign_staff_to_event(staff_id, event_id)` | `CALL` | Assigns staff, and refuses if they are already working another event at that time |
| `set_menu_dishes(event_id, dish_ids)` | `CALL` | Replaces the event's menu with exactly these dishes |
| `get_public_menu(qr_token)` | `SELECT *` | The dishes behind a QR code |
| `record_credit_card_payment(booking_id, amount, card_number, expiration_date, cvv, holder)` | `SELECT` | Writes the payment and its credit card row together |
| `record_apple_pay_payment(booking_id, amount, device_account_number, last_four)` | `SELECT` | Writes the payment and its Apple Pay row together |
| `complete_past_events()` | `CALL` | Marks confirmed events whose date has passed as completed |

When a rule is broken they raise an error with a message that can be shown to the user as is, for example `This staff member is already working "Patel Wedding Reception" at that time`.

From the backend:

```js
import { query } from '../db.js';

// Login
const { rows } = await query('SELECT * FROM authenticate_user($1, $2)', [email, password]);
if (rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });

// Menu builder filter: Halal dishes with no dairy
await query('SELECT * FROM search_dishes($1, $2)', [[1], [2]]);

// Save an event's menu
await query('CALL set_menu_dishes($1, $2)', [eventId, dishIds]);
```

Five views are there to save joins: `user_account` (each user with their role), `dish_allergen` (each dish with its allergens), `booking_need_list` (the dietary needs of each booking's guests), and `tag_list` and `dish_tag_list` (dietary categories and allergens as the single list of tags the frontend uses).

Four triggers run two functions: `enforce_single_role`, on the `admin`, `staff` and `client` tables (a user is an admin, a staff member or a client, never two), and `touch_menu`, on `menu_includes_dish` (keeps `menu.last_updated` correct when dishes are added or removed).

## How API fields map to columns

The API sends camelCase names. They line up with the database like this:

| Frontend field | Database |
| --- | --- |
| `user.name` | `app_user.fname` and `lname` |
| `user.role` | `user_account.role` |
| `dish.name`, `photoUrl` | `dish.dish_name`, `photo` (the image URL) |
| `dish.course` | `dish.course`: `APPETIZER`, `MAIN`, `SIDE`, `DESSERT` or `DRINK`, default `MAIN` |
| `dish.pricePerGuest`, `spiceLevel` | `dish.price_per_guest` (CAD, NULL = price on request), `dish.spice_level` (0 not spicy to 3 hot, default 0). The price is shown to admins and the event's client only, never staff; the public QR menu returns `spiceLevel` but never the price |
| `event.estimate`, `paid`, `balance`, `unpricedCount` | Computed in the API: estimate is `quoted_price_per_guest` or, without one, the sum of the menu's priced dishes, times `expected_guest_count`; paid is the sum of COMPLETED payments; balance is estimate minus paid (never below 0); unpricedCount is menu dishes with no price |
| `dish.ingredientIds` | `dish_contains_ingredient` |
| `tags` | `tag_list` view (dietary categories, plus allergens with ids offset by 1000) |
| `dish.tagIds` | `dish_tag_list` view. Diet tags are stored in `dish_has_dietary_category`, allergen tags are derived |
| `event.name`, `date`, `guestCount` | `event.event_name`, `event_date`, `expected_guest_count` |
| `event.clientId` | `booking.client_id` (join on `event_id`) |
| `event.staffIds` | `staff_assigned_to_event` |
| `event.dishIds` | `menu_includes_dish` |
| `event.dietaryNeeds` | `booking_needs_dietary_category` and `booking_avoids_allergen`, read through `get_menu_coverage` |
| `event.serviceStyle`, `quotedPricePerGuest` | `event.service_style`, `event.quoted_price_per_guest` (never sent to staff) |
| `event.requestedDishIds` | `booking_requests_dish` |
| `event.qrToken` | `menu.qr_token` |

Two things to know:

- **Allergens are not set on a dish.** They come from the dish's ingredients through `ingredient_can_be_allergen`. The API ignores allergen tags when a dish is saved and returns the derived ones, so the allergen chips on the dish form should display what the ingredients give instead of being toggled by hand.
- **`clientId` and `staffIds` are `client_id` and `staff_id`,** not `user_id`. `authenticate_user` returns both: `role_id` is the one to use in these columns.

## Changes from the relational model we submitted

Building the app showed a few places where the model had to change. These need to be marked on the revised EERD and relational model in the final report.

1. **User** has a `password_hash` column, needed for login.
2. **Staff** no longer holds `EventID`. Staff to event is many to many (`staff_assigned_to_event`), because a staff member works more than one event.
3. **Event** has a `venue` column, and `start_time` and `end_time` are optional.
4. **Client** no longer holds `PaymentID`. A client makes many payments, so **Payment** holds `client_id`. Payment also has `booking_id` and `amount`.
5. **Apple Pay** and **Credit Card** are keyed by `payment_id`. With the card number as the key, a card could only ever be used once.
6. **Dish** no longer holds `EventID` and `MenuID`. A dish tied to one menu could not be reused. `menu_includes_dish` is keyed by (`menu_id`, `event_id`, `dish_id`) and `dish_contains_ingredient` by (`dish_id`, `ingredient_id`).
7. **Dietary Category** no longer holds `EventID` and `MenuID`. Categories are attached to dishes (`dish_has_dietary_category`).
8. **Menu** has a `qr_token` column, which the QR code points to.
9. **Dish** has a `course` column (appetizer, main, side, dessert or drink), so a menu can be grouped by course.
10. **Dish** has `price_per_guest` and `spice_level` columns, used for event cost estimates and the spice meter.
11. **Food Request** was added and then removed: guests order in person with the staff at the event, so the menu is view only.
12. **Booking** has two new many to many relationships, each with a `guest_count`: `booking_needs_dietary_category` ("20 guests are halal") and `booking_avoids_allergen` ("5 guests avoid nuts").
13. **Booking** to **Dish** is a new many to many relationship, `booking_requests_dish`: the dishes the client asked for.
14. **Event** has `service_style` (drop-off, buffet or cooked on site) and `quoted_price_per_guest` columns.
