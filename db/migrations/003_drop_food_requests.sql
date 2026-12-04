-- Removes food requests from a database that already exists, WITHOUT touching anything else.
-- Guests now read the menu from the QR code and order from a waiter, so the app no longer
-- stores food requests. Safe on the shared database, and safe to run more than once.
--   npm run db:migrate
-- A fresh install does not need this: schema.sql and procedures.sql no longer create them.

DROP FUNCTION IF EXISTS submit_food_request(UUID, INT, INT, VARCHAR, INT);
DROP TABLE IF EXISTS food_request;
