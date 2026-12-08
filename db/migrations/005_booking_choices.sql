-- Adds the dishes a client asks for, how the food is served, and a quoted price per guest to a
-- database that already exists, WITHOUT dropping or emptying anything. Safe on the shared
-- database, and safe to run more than once.
--   npm run db:migrate
-- A fresh install does not need this: schema.sql already has them.

ALTER TABLE event ADD COLUMN IF NOT EXISTS service_style VARCHAR(10);
ALTER TABLE event ADD COLUMN IF NOT EXISTS quoted_price_per_guest NUMERIC(8, 2);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_service_style_check' AND conrelid = 'event'::regclass) THEN
        ALTER TABLE event ADD CONSTRAINT event_service_style_check CHECK (service_style IN ('DROP_OFF', 'BUFFET', 'ON_SITE'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_quoted_price_per_guest_check' AND conrelid = 'event'::regclass) THEN
        ALTER TABLE event ADD CONSTRAINT event_quoted_price_per_guest_check CHECK (quoted_price_per_guest >= 0);
    END IF;
END $$;

-- Booking REQUESTS Dish (M:N): what the client would like. The menu is still the admin's decision.
CREATE TABLE IF NOT EXISTS booking_requests_dish (
    booking_id  INT NOT NULL REFERENCES booking (booking_id) ON DELETE CASCADE,
    dish_id     INT NOT NULL REFERENCES dish (dish_id)       ON DELETE CASCADE,
    PRIMARY KEY (booking_id, dish_id)
);
