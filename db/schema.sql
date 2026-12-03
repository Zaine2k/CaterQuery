-- CaterQuery starter schema (DRAFT).
-- Based on the entities in the project proposal; finalize after the ER diagram (weeks 1-2).

CREATE TABLE IF NOT EXISTS app_user (
  user_id       SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(120) NOT NULL,
  role          VARCHAR(10)  NOT NULL CHECK (role IN ('admin', 'staff', 'client'))
);

CREATE TABLE IF NOT EXISTS event (
  event_id    SERIAL PRIMARY KEY,
  client_id   INT NOT NULL REFERENCES app_user(user_id),
  name        VARCHAR(150) NOT NULL,
  event_date  DATE NOT NULL,
  venue       VARCHAR(200) NOT NULL,
  guest_count INT CHECK (guest_count >= 0),
  qr_token    UUID NOT NULL UNIQUE DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS dish (
  dish_id     SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  description TEXT,
  photo_url   TEXT
);

CREATE TABLE IF NOT EXISTS ingredient (
  ingredient_id SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL UNIQUE
);

-- Allergens and dietary categories (e.g. halal, vegetarian, gluten free, contains nuts).
CREATE TABLE IF NOT EXISTS dietary_tag (
  tag_id SERIAL PRIMARY KEY,
  name   VARCHAR(50) NOT NULL UNIQUE,
  kind   VARCHAR(10) NOT NULL CHECK (kind IN ('allergen', 'diet'))
);

CREATE TABLE IF NOT EXISTS dish_ingredient (
  dish_id       INT REFERENCES dish(dish_id) ON DELETE CASCADE,
  ingredient_id INT REFERENCES ingredient(ingredient_id) ON DELETE CASCADE,
  PRIMARY KEY (dish_id, ingredient_id)
);

CREATE TABLE IF NOT EXISTS dish_tag (
  dish_id INT REFERENCES dish(dish_id) ON DELETE CASCADE,
  tag_id  INT REFERENCES dietary_tag(tag_id) ON DELETE CASCADE,
  PRIMARY KEY (dish_id, tag_id)
);

-- An event's menu: dishes pulled from existing profiles.
CREATE TABLE IF NOT EXISTS event_dish (
  event_id INT REFERENCES event(event_id) ON DELETE CASCADE,
  dish_id  INT REFERENCES dish(dish_id) ON DELETE RESTRICT,
  PRIMARY KEY (event_id, dish_id)
);

CREATE TABLE IF NOT EXISTS staff_assignment (
  event_id INT REFERENCES event(event_id) ON DELETE CASCADE,
  staff_id INT REFERENCES app_user(user_id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, staff_id)
);
