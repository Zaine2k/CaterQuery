-- Adds the dietary needs of a booking's guests ("20 halal, 5 no nuts") to a database that
-- already exists, WITHOUT dropping or emptying anything. Safe on the shared database, and
-- safe to run more than once.
--   npm run db:migrate
-- A fresh install does not need this: schema.sql already has the tables.

-- Booking NEEDS Dietary Category (M:N, with how many guests)
CREATE TABLE IF NOT EXISTS booking_needs_dietary_category (
    booking_id           INT NOT NULL REFERENCES booking (booking_id) ON DELETE CASCADE,
    dietary_category_id  INT NOT NULL
                         REFERENCES dietary_category (dietary_category_id) ON DELETE RESTRICT,
    guest_count          INT NOT NULL CHECK (guest_count > 0),
    PRIMARY KEY (booking_id, dietary_category_id)
);

-- Booking AVOIDS Allergen (M:N, with how many guests)
CREATE TABLE IF NOT EXISTS booking_avoids_allergen (
    booking_id   INT NOT NULL REFERENCES booking (booking_id)   ON DELETE CASCADE,
    allergen_id  INT NOT NULL REFERENCES allergen (allergen_id) ON DELETE RESTRICT,
    guest_count  INT NOT NULL CHECK (guest_count > 0),
    PRIMARY KEY (booking_id, allergen_id)
);
