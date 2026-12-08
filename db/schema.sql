-- CaterQuery database schema
-- DBMS: PostgreSQL 14+
--
-- Table and column names follow our relational model, written in snake_case.
-- Running this file REBUILDS the database: every table is dropped and created again.
-- Load order: schema.sql, then procedures.sql, then seed.sql (npm run db:reset does all three).

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- crypt() and gen_salt() for password hashing

-- Tables that are no longer used (early draft schema, and food requests), in case someone still has them
DROP TABLE IF EXISTS staff_assignment, event_dish, dish_tag, dish_ingredient, dietary_tag, food_request CASCADE;

DROP TABLE IF EXISTS
    booking_requests_dish, booking_needs_dietary_category, booking_avoids_allergen,
    dish_has_dietary_category, menu_includes_dish,
    ingredient_can_be_allergen, dish_contains_ingredient,
    allergen, dietary_category, ingredient, dish, menu,
    credit_card, apple_pay, payment, booking, staff_assigned_to_event,
    event, client, staff, admin, app_user
    CASCADE;

-- ============================================================
-- USERS: specialization into Admin / Staff / Client
-- ============================================================

CREATE TABLE app_user (                   -- "User" in the relational model (USER is reserved in SQL)
    user_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fname          VARCHAR(50)  NOT NULL,
    lname          VARCHAR(50)  NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    phone_number   VARCHAR(20),
    password_hash  VARCHAR(255) NOT NULL,   -- bcrypt hash made with crypt(). Never the plain password.
    CHECK (email = lower(email))
);

CREATE TABLE admin (
    admin_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   INT NOT NULL UNIQUE REFERENCES app_user (user_id) ON DELETE CASCADE
);

CREATE TABLE staff (
    staff_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   INT NOT NULL UNIQUE REFERENCES app_user (user_id) ON DELETE CASCADE
);

CREATE TABLE client (
    client_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INT NOT NULL UNIQUE REFERENCES app_user (user_id) ON DELETE CASCADE
);

-- ============================================================
-- EVENTS, STAFF, AND BOOKINGS
-- ============================================================

CREATE TABLE event (
    event_id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_status          VARCHAR(12) NOT NULL DEFAULT 'REQUESTED'
                          CHECK (event_status IN ('REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
    event_date            DATE NOT NULL,
    event_name            VARCHAR(150) NOT NULL,
    expected_guest_count  INT NOT NULL CHECK (expected_guest_count > 0),
    start_time            TIME,
    end_time              TIME,
    venue                 VARCHAR(200),
    service_style         VARCHAR(10)                 -- how the food is served; NULL = not decided
                          CHECK (service_style IN ('DROP_OFF', 'BUFFET', 'ON_SITE')),
    quoted_price_per_guest NUMERIC(8, 2)              -- CAD; NULL = add up the menu's dishes instead
                          CHECK (quoted_price_per_guest >= 0),
    CHECK (end_time > start_time)
);

-- Staff ASSIGNED TO Event (M:N). A staff member works many events over time.
CREATE TABLE staff_assigned_to_event (
    staff_id  INT NOT NULL REFERENCES staff (staff_id) ON DELETE CASCADE,
    event_id  INT NOT NULL REFERENCES event (event_id) ON DELETE CASCADE,
    PRIMARY KEY (staff_id, event_id)
);

CREATE TABLE booking (
    booking_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_status  VARCHAR(12) NOT NULL DEFAULT 'PENDING'
                    CHECK (booking_status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
    booking_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    description     TEXT,
    admin_id        INT REFERENCES admin (admin_id) ON DELETE SET NULL,
                    -- NULL only while the request is waiting for an admin to pick it up
    client_id       INT NOT NULL REFERENCES client (client_id) ON DELETE RESTRICT,
    event_id        INT NOT NULL UNIQUE                -- UNIQUE makes Booking to Event 1:1
                    REFERENCES event (event_id) ON DELETE CASCADE
);

-- ============================================================
-- PAYMENTS: specialization into Apple Pay / Credit Card
-- ============================================================

CREATE TABLE payment (
    payment_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_date    TIMESTAMPTZ NOT NULL DEFAULT now(),          -- "Date" in the relational model
    payment_status  VARCHAR(10) NOT NULL DEFAULT 'COMPLETED'     -- "Status" in the relational model
                    CHECK (payment_status IN ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED')),
    amount          NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    client_id       INT NOT NULL REFERENCES client (client_id)   ON DELETE RESTRICT,
    booking_id      INT NOT NULL REFERENCES booking (booking_id) ON DELETE RESTRICT
);

-- Subtype tables share the payment's key, so one card can be used for many payments.
CREATE TABLE apple_pay (
    payment_id             INT PRIMARY KEY REFERENCES payment (payment_id) ON DELETE CASCADE,
    device_account_number  VARCHAR(32) NOT NULL,
    four_digits_of_card    CHAR(4) NOT NULL CHECK (four_digits_of_card ~ '^[0-9]{4}$')
);

CREATE TABLE credit_card (
    payment_id        INT PRIMARY KEY REFERENCES payment (payment_id) ON DELETE CASCADE,
    card_number       VARCHAR(19) NOT NULL,            -- test card numbers only for the course demo
    expiration_date   DATE NOT NULL,
    cvv               VARCHAR(4) NOT NULL,             -- test data only. A real system must not store this.
    card_holder_name  VARCHAR(100) NOT NULL
);

-- ============================================================
-- MENUS: weak entity, identified by its owning Event
-- ============================================================

CREATE TABLE menu (
    menu_id           INT NOT NULL DEFAULT 1,          -- partial key
    menu_title        VARCHAR(150) NOT NULL,
    menu_description  TEXT,
    last_updated      TIMESTAMPTZ NOT NULL DEFAULT now(),
    event_id          INT NOT NULL REFERENCES event (event_id) ON DELETE CASCADE,
    qr_token          UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
                      -- the QR code encodes /menu/<qr_token>, so guests need no account
    PRIMARY KEY (menu_id, event_id),
    UNIQUE (event_id)                                  -- an event has at most one menu
);

-- ============================================================
-- DISH PROFILES: entered once, reused across every event menu
-- ============================================================

CREATE TABLE dish (
    dish_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dish_name    VARCHAR(150) NOT NULL UNIQUE,
    description  TEXT,
    photo        TEXT,                    -- URL of the dish photo
    course       VARCHAR(10) NOT NULL DEFAULT 'MAIN'   -- where the dish sits in a meal
                 CHECK (course IN ('APPETIZER', 'MAIN', 'SIDE', 'DESSERT', 'DRINK')),
    price_per_guest NUMERIC(8, 2)         -- CAD per guest; NULL = price on request
                 CHECK (price_per_guest >= 0),
    spice_level  SMALLINT NOT NULL DEFAULT 0   -- 0 not spicy, 1 mild, 2 medium, 3 hot
                 CHECK (spice_level BETWEEN 0 AND 3)
);

CREATE TABLE ingredient (
    ingredient_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ingredient_name  VARCHAR(100) NOT NULL UNIQUE,
    description      TEXT
);

CREATE TABLE dietary_category (
    dietary_category_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_name        VARCHAR(50) NOT NULL UNIQUE,
    description          TEXT
);

CREATE TABLE allergen (
    allergen_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    allergen_name  VARCHAR(100) NOT NULL UNIQUE,
    description    TEXT
);

-- Dish CONTAINS Ingredient (M:N)
CREATE TABLE dish_contains_ingredient (
    dish_id        INT NOT NULL REFERENCES dish (dish_id)             ON DELETE CASCADE,
    ingredient_id  INT NOT NULL REFERENCES ingredient (ingredient_id) ON DELETE RESTRICT,
    PRIMARY KEY (dish_id, ingredient_id)
);

-- Ingredient CAN BE Allergen (M:N, optional on the ingredient side)
CREATE TABLE ingredient_can_be_allergen (
    ingredient_id  INT NOT NULL REFERENCES ingredient (ingredient_id) ON DELETE CASCADE,
    allergen_id    INT NOT NULL REFERENCES allergen (allergen_id)     ON DELETE CASCADE,
    PRIMARY KEY (ingredient_id, allergen_id)
);

-- Menu INCLUDES Dish (M:N)
CREATE TABLE menu_includes_dish (
    menu_id   INT NOT NULL,
    event_id  INT NOT NULL,
    dish_id   INT NOT NULL REFERENCES dish (dish_id) ON DELETE RESTRICT,
              -- RESTRICT: a dish that is on a menu cannot be deleted
    PRIMARY KEY (menu_id, event_id, dish_id),
    FOREIGN KEY (menu_id, event_id)
        REFERENCES menu (menu_id, event_id) ON DELETE CASCADE
);

-- Dish HAS Dietary Category (M:N), used to filter dishes and menus
CREATE TABLE dish_has_dietary_category (
    dish_id              INT NOT NULL REFERENCES dish (dish_id) ON DELETE CASCADE,
    dietary_category_id  INT NOT NULL
                         REFERENCES dietary_category (dietary_category_id) ON DELETE CASCADE,
    PRIMARY KEY (dish_id, dietary_category_id)
);

-- Booking NEEDS Dietary Category (M:N, with how many guests)
CREATE TABLE booking_needs_dietary_category (
    booking_id           INT NOT NULL REFERENCES booking (booking_id) ON DELETE CASCADE,
    dietary_category_id  INT NOT NULL
                         REFERENCES dietary_category (dietary_category_id) ON DELETE RESTRICT,
    guest_count          INT NOT NULL CHECK (guest_count > 0),
    PRIMARY KEY (booking_id, dietary_category_id)
);

-- Booking AVOIDS Allergen (M:N, with how many guests)
CREATE TABLE booking_avoids_allergen (
    booking_id   INT NOT NULL REFERENCES booking (booking_id)   ON DELETE CASCADE,
    allergen_id  INT NOT NULL REFERENCES allergen (allergen_id) ON DELETE RESTRICT,
    guest_count  INT NOT NULL CHECK (guest_count > 0),
    PRIMARY KEY (booking_id, allergen_id)
);

-- Booking REQUESTS Dish (M:N): what the client would like. The menu is still the admin's decision.
CREATE TABLE booking_requests_dish (
    booking_id  INT NOT NULL REFERENCES booking (booking_id) ON DELETE CASCADE,
    dish_id     INT NOT NULL REFERENCES dish (dish_id)       ON DELETE CASCADE,
    PRIMARY KEY (booking_id, dish_id)
);

-- ============================================================
-- INDEXES on the foreign keys the application filters by most
-- ============================================================

CREATE INDEX idx_booking_client      ON booking (client_id);
CREATE INDEX idx_booking_admin       ON booking (admin_id);
CREATE INDEX idx_event_date          ON event (event_date);
CREATE INDEX idx_assigned_event      ON staff_assigned_to_event (event_id);
CREATE INDEX idx_payment_client      ON payment (client_id);
CREATE INDEX idx_payment_booking     ON payment (booking_id);
CREATE INDEX idx_includes_dish       ON menu_includes_dish (dish_id);
CREATE INDEX idx_dish_diet_category  ON dish_has_dietary_category (dietary_category_id);
CREATE INDEX idx_dish_course         ON dish (course);
