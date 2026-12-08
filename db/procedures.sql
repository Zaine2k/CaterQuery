-- CaterQuery views, stored procedures, functions and triggers
-- Run after schema.sql. Safe to run again: everything uses CREATE OR REPLACE.
--
-- Contents
--   Views       user_account, dish_allergen, tag_list, dish_tag_list, booking_need_list
--   Accounts    register_client, create_staff_account, update_account, change_password,
--               delete_account, authenticate_user, enforce_single_role (trigger)
--   Dishes      search_dishes, get_dish_allergens
--   Bookings    request_booking, approve_booking, reject_booking, create_event_for_client,
--               set_dietary_needs, get_menu_coverage
--   Events      assign_staff_to_event, complete_past_events
--   Menus       set_menu_dishes, get_public_menu, touch_menu (trigger)
--   Payments    record_credit_card_payment, record_apple_pay_payment

-- Food requests were removed. Dropping their table does not drop this function, so remove it here.
DROP FUNCTION IF EXISTS submit_food_request(UUID, INT, INT, VARCHAR, INT);

-- ============================================================
-- VIEWS
-- ============================================================

-- One row per user with the role worked out from the subtype tables.
CREATE OR REPLACE VIEW user_account AS
SELECT u.user_id, u.fname, u.lname, u.email, u.phone_number,
       CASE WHEN a.admin_id  IS NOT NULL THEN 'admin'
            WHEN s.staff_id  IS NOT NULL THEN 'staff'
            WHEN c.client_id IS NOT NULL THEN 'client'
       END AS role,
       COALESCE(a.admin_id, s.staff_id, c.client_id) AS role_id
FROM app_user u
LEFT JOIN admin  a ON a.user_id = u.user_id
LEFT JOIN staff  s ON s.user_id = u.user_id
LEFT JOIN client c ON c.user_id = u.user_id;

-- A dish's allergens are never typed in. They come from its ingredients.
CREATE OR REPLACE VIEW dish_allergen AS
SELECT DISTINCT dci.dish_id, al.allergen_id, al.allergen_name
FROM dish_contains_ingredient dci
JOIN ingredient_can_be_allergen ica ON ica.ingredient_id = dci.ingredient_id
JOIN allergen al ON al.allergen_id = ica.allergen_id;

-- The frontend shows dietary categories and allergens as one list of "tags".
-- These two views give it that shape without merging the tables: allergen ids are
-- offset by 1000 so the two id ranges cannot collide.
CREATE OR REPLACE VIEW tag_list AS
SELECT dietary_category_id AS tag_id, category_name::VARCHAR AS name, 'diet' AS kind
FROM dietary_category
UNION ALL
SELECT 1000 + allergen_id, allergen_name, 'allergen'
FROM allergen;

CREATE OR REPLACE VIEW dish_tag_list AS
SELECT dish_id, dietary_category_id AS tag_id FROM dish_has_dietary_category
UNION ALL
SELECT dish_id, 1000 + allergen_id FROM dish_allergen;

-- The dietary needs of each booking's guests, as the same tags.
CREATE OR REPLACE VIEW booking_need_list AS
SELECT booking_id, dietary_category_id AS tag_id, guest_count FROM booking_needs_dietary_category
UNION ALL
SELECT booking_id, 1000 + allergen_id, guest_count FROM booking_avoids_allergen;

-- ============================================================
-- ACCOUNTS
-- ============================================================

-- Creates a user and its client row together. Returns the new user_id.
CREATE OR REPLACE FUNCTION register_client(
    p_fname VARCHAR, p_lname VARCHAR, p_email VARCHAR, p_phone VARCHAR, p_password TEXT
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_user_id INT;
BEGIN
    IF length(p_password) < 8 THEN
        RAISE EXCEPTION 'Password must be at least 8 characters';
    END IF;

    INSERT INTO app_user (fname, lname, email, phone_number, password_hash)
    VALUES (trim(p_fname), trim(p_lname), lower(trim(p_email)), p_phone,
            crypt(p_password, gen_salt('bf')))
    RETURNING user_id INTO v_user_id;

    INSERT INTO client (user_id) VALUES (v_user_id);
    RETURN v_user_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'An account with that email already exists';
END;
$$;

-- An admin adds a staff member: creates the user and its staff row together.
-- Staff cannot sign themselves up. Returns the new user_id.
CREATE OR REPLACE FUNCTION create_staff_account(
    p_fname VARCHAR, p_lname VARCHAR, p_email VARCHAR, p_phone VARCHAR, p_password TEXT
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_user_id INT;
BEGIN
    IF length(p_password) < 8 THEN
        RAISE EXCEPTION 'Password must be at least 8 characters';
    END IF;

    INSERT INTO app_user (fname, lname, email, phone_number, password_hash)
    VALUES (trim(p_fname), trim(p_lname), lower(trim(p_email)), p_phone,
            crypt(p_password, gen_salt('bf')))
    RETURNING user_id INTO v_user_id;

    INSERT INTO staff (user_id) VALUES (v_user_id);
    RETURN v_user_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'An account with that email already exists';
END;
$$;

-- Changes a user's name, email and phone. Used by "My account" and by an admin editing a person.
CREATE OR REPLACE PROCEDURE update_account(
    p_user_id INT, p_fname VARCHAR, p_lname VARCHAR, p_email VARCHAR, p_phone VARCHAR
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE app_user
       SET fname = trim(p_fname), lname = trim(p_lname),
           email = lower(trim(p_email)), phone_number = NULLIF(trim(p_phone), '')
     WHERE user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'That account does not exist';
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'An account with that email already exists';
END;
$$;

-- Sets a new password. The current password must be given and correct, unless p_current is
-- NULL, which only the API passes when an admin resets someone else's password.
CREATE OR REPLACE PROCEDURE change_password(p_user_id INT, p_current TEXT, p_new TEXT)
LANGUAGE plpgsql AS $$
DECLARE
    v_hash VARCHAR;
BEGIN
    SELECT password_hash INTO v_hash FROM app_user WHERE user_id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That account does not exist';
    ELSIF p_current IS NOT NULL AND v_hash <> crypt(p_current, v_hash) THEN
        RAISE EXCEPTION 'Your current password is not correct';
    ELSIF length(p_new) < 8 THEN
        RAISE EXCEPTION 'Password must be at least 8 characters';
    END IF;

    UPDATE app_user SET password_hash = crypt(p_new, gen_salt('bf')) WHERE user_id = p_user_id;
END;
$$;

-- Removes a client or staff account. A client who has bookings is kept, because their
-- events and payments must stay on record. Admin accounts cannot be removed this way.
CREATE OR REPLACE PROCEDURE delete_account(p_user_id INT)
LANGUAGE plpgsql AS $$
DECLARE
    v_role TEXT;
BEGIN
    SELECT role INTO v_role FROM user_account WHERE user_id = p_user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That account does not exist';
    ELSIF v_role = 'admin' THEN
        RAISE EXCEPTION 'Admin accounts cannot be removed';
    ELSIF EXISTS (SELECT 1 FROM booking b JOIN client c ON c.client_id = b.client_id
                  WHERE c.user_id = p_user_id) THEN
        RAISE EXCEPTION 'This client has events on record, so they cannot be removed';
    END IF;

    -- Cascades to the admin, staff or client row and to staff assignments.
    DELETE FROM app_user WHERE user_id = p_user_id;
END;
$$;

-- Returns the matching account, or no rows when the email or password is wrong.
CREATE OR REPLACE FUNCTION authenticate_user(p_email VARCHAR, p_password TEXT)
RETURNS TABLE (user_id INT, fname VARCHAR, lname VARCHAR, email VARCHAR, role TEXT, role_id INT)
LANGUAGE sql STABLE AS $$
    SELECT ua.user_id, ua.fname, ua.lname, ua.email, ua.role, ua.role_id
    FROM user_account ua
    JOIN app_user u ON u.user_id = ua.user_id
    WHERE u.email = lower(trim(p_email))
      AND u.password_hash = crypt(p_password, u.password_hash);
$$;

-- The specialization is disjoint: a user is an admin, a staff member or a client, never two.
CREATE OR REPLACE FUNCTION enforce_single_role() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_count INT;
BEGIN
    SELECT (SELECT count(*) FROM admin  WHERE user_id = NEW.user_id)
         + (SELECT count(*) FROM staff  WHERE user_id = NEW.user_id)
         + (SELECT count(*) FROM client WHERE user_id = NEW.user_id)
    INTO v_count;

    IF v_count > 1 THEN
        RAISE EXCEPTION 'User % already has a role', NEW.user_id;
    END IF;
    RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_admin_single_role
    AFTER INSERT OR UPDATE OF user_id ON admin
    FOR EACH ROW EXECUTE FUNCTION enforce_single_role();
CREATE OR REPLACE TRIGGER trg_staff_single_role
    AFTER INSERT OR UPDATE OF user_id ON staff
    FOR EACH ROW EXECUTE FUNCTION enforce_single_role();
CREATE OR REPLACE TRIGGER trg_client_single_role
    AFTER INSERT OR UPDATE OF user_id ON client
    FOR EACH ROW EXECUTE FUNCTION enforce_single_role();

-- ============================================================
-- DISHES
-- ============================================================

-- The dish filter used by the dish list, the menu builder and the public menu.
--   p_diet_ids       the dish must have EVERY one of these dietary categories
--   p_free_from_ids  the dish must contain NONE of these allergens
--   p_search         optional text matched against the dish name
--   p_event_id       optional: only dishes on that event's menu
CREATE OR REPLACE FUNCTION search_dishes(
    p_diet_ids      INT[] DEFAULT '{}',
    p_free_from_ids INT[] DEFAULT '{}',
    p_search        TEXT  DEFAULT NULL,
    p_event_id      INT   DEFAULT NULL
) RETURNS SETOF dish
LANGUAGE sql STABLE AS $$
    SELECT d.*
    FROM dish d
    WHERE (p_search IS NULL OR trim(p_search) = ''
           OR d.dish_name ILIKE '%' || trim(p_search) || '%')
      AND (p_event_id IS NULL OR EXISTS (
              SELECT 1 FROM menu_includes_dish mid
              WHERE mid.dish_id = d.dish_id AND mid.event_id = p_event_id))
      AND (SELECT count(*) FROM dish_has_dietary_category dhc
           WHERE dhc.dish_id = d.dish_id
             AND dhc.dietary_category_id = ANY (p_diet_ids))
          = cardinality(ARRAY(SELECT DISTINCT unnest(p_diet_ids)))
      AND NOT EXISTS (
              SELECT 1 FROM dish_allergen da
              WHERE da.dish_id = d.dish_id
                AND da.allergen_id = ANY (p_free_from_ids))
    ORDER BY d.dish_name;
$$;

CREATE OR REPLACE FUNCTION get_dish_allergens(p_dish_id INT)
RETURNS TABLE (allergen_id INT, allergen_name VARCHAR)
LANGUAGE sql STABLE AS $$
    SELECT da.allergen_id, da.allergen_name
    FROM dish_allergen da
    WHERE da.dish_id = p_dish_id
    ORDER BY da.allergen_name;
$$;

-- ============================================================
-- BOOKINGS
-- ============================================================

-- A client asks for an event. Creates the event (REQUESTED) and its booking (PENDING)
-- in one transaction. Returns the booking_id.
CREATE OR REPLACE FUNCTION request_booking(
    p_client_id   INT,
    p_event_name  VARCHAR,
    p_event_date  DATE,
    p_start_time  TIME,
    p_end_time    TIME,
    p_guest_count INT,
    p_venue       VARCHAR DEFAULT NULL,
    p_description TEXT    DEFAULT NULL
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_event_id   INT;
    v_booking_id INT;
BEGIN
    IF p_event_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'The event date cannot be in the past';
    END IF;

    INSERT INTO event (event_name, event_date, start_time, end_time, expected_guest_count, venue)
    VALUES (p_event_name, p_event_date, p_start_time, p_end_time, p_guest_count, p_venue)
    RETURNING event_id INTO v_event_id;

    INSERT INTO booking (client_id, event_id, description)
    VALUES (p_client_id, v_event_id, p_description)
    RETURNING booking_id INTO v_booking_id;

    RETURN v_booking_id;
END;
$$;

-- An admin accepts a pending booking: the booking becomes APPROVED, the event CONFIRMED,
-- and the event gets its menu and QR token. If the admin has not built a menu yet, it starts
-- with the dishes the client asked for.
CREATE OR REPLACE PROCEDURE approve_booking(p_booking_id INT, p_admin_id INT)
LANGUAGE plpgsql AS $$
DECLARE
    v_event_id INT;
    v_status   VARCHAR;
BEGIN
    SELECT event_id, booking_status INTO v_event_id, v_status
    FROM booking WHERE booking_id = p_booking_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking % does not exist', p_booking_id;
    ELSIF v_status <> 'PENDING' THEN
        RAISE EXCEPTION 'Booking % is already %', p_booking_id, lower(v_status);
    END IF;

    UPDATE booking SET booking_status = 'APPROVED', admin_id = p_admin_id
    WHERE booking_id = p_booking_id;

    UPDATE event SET event_status = 'CONFIRMED' WHERE event_id = v_event_id;

    INSERT INTO menu (event_id, menu_title)
    SELECT v_event_id, event_name || ' Menu' FROM event WHERE event_id = v_event_id
    ON CONFLICT (event_id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM menu_includes_dish WHERE event_id = v_event_id) THEN
        INSERT INTO menu_includes_dish (menu_id, event_id, dish_id)
        SELECT m.menu_id, m.event_id, r.dish_id
        FROM menu m JOIN booking_requests_dish r ON r.booking_id = p_booking_id
        WHERE m.event_id = v_event_id;
    END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE reject_booking(p_booking_id INT, p_admin_id INT)
LANGUAGE plpgsql AS $$
DECLARE
    v_event_id INT;
    v_status   VARCHAR;
BEGIN
    SELECT event_id, booking_status INTO v_event_id, v_status
    FROM booking WHERE booking_id = p_booking_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking % does not exist', p_booking_id;
    ELSIF v_status <> 'PENDING' THEN
        RAISE EXCEPTION 'Booking % is already %', p_booking_id, lower(v_status);
    END IF;

    UPDATE booking SET booking_status = 'REJECTED', admin_id = p_admin_id
    WHERE booking_id = p_booking_id;

    UPDATE event SET event_status = 'CANCELLED' WHERE event_id = v_event_id;
END;
$$;

-- An admin creates an event directly for a client (the "New event" page).
-- The booking is recorded as already approved. Returns the event_id.
CREATE OR REPLACE FUNCTION create_event_for_client(
    p_admin_id    INT,
    p_client_id   INT,
    p_event_name  VARCHAR,
    p_event_date  DATE,
    p_guest_count INT,
    p_venue       VARCHAR DEFAULT NULL,
    p_start_time  TIME    DEFAULT NULL,
    p_end_time    TIME    DEFAULT NULL
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_event_id INT;
BEGIN
    INSERT INTO event (event_name, event_date, start_time, end_time,
                       expected_guest_count, venue, event_status)
    VALUES (p_event_name, p_event_date, p_start_time, p_end_time,
            p_guest_count, p_venue, 'CONFIRMED')
    RETURNING event_id INTO v_event_id;

    INSERT INTO booking (client_id, event_id, admin_id, booking_status, description)
    VALUES (p_client_id, v_event_id, p_admin_id, 'APPROVED', 'Created by admin');

    INSERT INTO menu (event_id, menu_title) VALUES (v_event_id, p_event_name || ' Menu');

    RETURN v_event_id;
END;
$$;

-- Replaces the dietary needs of an event's guests. The two arrays line up: p_guest_counts[1]
-- guests have the need p_tag_ids[1], and so on. Tag ids are the ones in tag_list.
CREATE OR REPLACE PROCEDURE set_dietary_needs(p_event_id INT, p_tag_ids INT[], p_guest_counts INT[])
LANGUAGE plpgsql AS $$
DECLARE
    v_booking_id INT;
    v_guests     INT;
BEGIN
    SELECT b.booking_id, e.expected_guest_count INTO v_booking_id, v_guests
    FROM event e JOIN booking b ON b.event_id = e.event_id
    WHERE e.event_id = p_event_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event % has no booking', p_event_id;
    ELSIF v_guests < ANY (p_guest_counts) THEN
        RAISE EXCEPTION 'A dietary need cannot cover more than the % expected guests', v_guests;
    END IF;

    DELETE FROM booking_needs_dietary_category WHERE booking_id = v_booking_id;
    DELETE FROM booking_avoids_allergen        WHERE booking_id = v_booking_id;

    INSERT INTO booking_needs_dietary_category (booking_id, dietary_category_id, guest_count)
    SELECT v_booking_id, n.tag_id, n.guests
    FROM unnest(p_tag_ids, p_guest_counts) AS n (tag_id, guests) WHERE n.tag_id <= 1000;

    INSERT INTO booking_avoids_allergen (booking_id, allergen_id, guest_count)
    SELECT v_booking_id, n.tag_id - 1000, n.guests
    FROM unnest(p_tag_ids, p_guest_counts) AS n (tag_id, guests) WHERE n.tag_id > 1000;
END;
$$;

-- For each dietary need of an event's guests: how many mains, and how many dishes in all,
-- on its menu suit them. suitable_mains = 0 means those guests have no main they can eat.
-- A dish with no ingredients entered never counts as free from an allergen.
-- Each need is checked on its own: a guest who is both halal and nut free is not combined.
CREATE OR REPLACE FUNCTION get_menu_coverage(p_event_id INT)
RETURNS TABLE (tag_id INT, name VARCHAR, kind TEXT, guest_count INT, suitable_mains INT, suitable_dishes INT)
LANGUAGE sql STABLE AS $$
    SELECT t.tag_id, t.name, t.kind, n.guest_count,
           (count(d.dish_id) FILTER (WHERE d.course = 'MAIN'))::INT,
           count(d.dish_id)::INT
    FROM booking b
    JOIN booking_need_list n ON n.booking_id = b.booking_id
    JOIN tag_list t          ON t.tag_id = n.tag_id
    LEFT JOIN menu_includes_dish mid ON mid.event_id = b.event_id
         AND CASE t.kind
             WHEN 'diet' THEN
                 EXISTS (SELECT 1 FROM dish_tag_list dt WHERE dt.dish_id = mid.dish_id AND dt.tag_id = t.tag_id)
             ELSE
                 EXISTS (SELECT 1 FROM dish_contains_ingredient dci WHERE dci.dish_id = mid.dish_id)
                 AND NOT EXISTS (SELECT 1 FROM dish_tag_list dt WHERE dt.dish_id = mid.dish_id AND dt.tag_id = t.tag_id)
             END
    LEFT JOIN dish d ON d.dish_id = mid.dish_id
    WHERE b.event_id = p_event_id
    GROUP BY t.tag_id, t.name, t.kind, n.guest_count
    ORDER BY t.kind DESC, t.name;
$$;

-- ============================================================
-- EVENTS
-- ============================================================

-- Assigns a staff member to an event, refusing a double booking: the same person
-- cannot work two events whose times overlap on the same day. An event with no
-- times set is treated as taking the whole day.
CREATE OR REPLACE PROCEDURE assign_staff_to_event(p_staff_id INT, p_event_id INT)
LANGUAGE plpgsql AS $$
DECLARE
    v_new      event%ROWTYPE;
    v_conflict VARCHAR;
BEGIN
    SELECT * INTO v_new FROM event WHERE event_id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event % does not exist', p_event_id;
    ELSIF v_new.event_status IN ('CANCELLED', 'COMPLETED') THEN
        RAISE EXCEPTION 'Staff cannot be assigned to a % event', lower(v_new.event_status);
    END IF;

    SELECT e.event_name INTO v_conflict
    FROM staff_assigned_to_event sae
    JOIN event e ON e.event_id = sae.event_id
    WHERE sae.staff_id = p_staff_id
      AND e.event_id <> p_event_id
      AND e.event_status <> 'CANCELLED'
      AND e.event_date = v_new.event_date
      AND COALESCE(e.start_time, TIME '00:00') < COALESCE(v_new.end_time, TIME '23:59:59')
      AND COALESCE(v_new.start_time, TIME '00:00') < COALESCE(e.end_time, TIME '23:59:59')
    LIMIT 1;

    IF v_conflict IS NOT NULL THEN
        RAISE EXCEPTION 'This staff member is already working "%" at that time', v_conflict;
    END IF;

    INSERT INTO staff_assigned_to_event (staff_id, event_id)
    VALUES (p_staff_id, p_event_id)
    ON CONFLICT DO NOTHING;
END;
$$;

-- Marks confirmed events whose date has passed as COMPLETED.
CREATE OR REPLACE PROCEDURE complete_past_events()
LANGUAGE sql AS $$
    UPDATE event SET event_status = 'COMPLETED'
    WHERE event_status = 'CONFIRMED' AND event_date < CURRENT_DATE;
$$;

-- ============================================================
-- MENUS
-- ============================================================

-- Replaces the dishes on an event's menu with exactly p_dish_ids.
-- Creates the menu first if the event does not have one yet.
CREATE OR REPLACE PROCEDURE set_menu_dishes(p_event_id INT, p_dish_ids INT[])
LANGUAGE plpgsql AS $$
DECLARE
    v_menu_id INT;
BEGIN
    INSERT INTO menu (event_id, menu_title)
    SELECT event_id, event_name || ' Menu' FROM event WHERE event_id = p_event_id
    ON CONFLICT (event_id) DO NOTHING;

    SELECT menu_id INTO v_menu_id FROM menu WHERE event_id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event % does not exist', p_event_id;
    END IF;

    DELETE FROM menu_includes_dish
    WHERE event_id = p_event_id AND menu_id = v_menu_id
      AND dish_id <> ALL (p_dish_ids);

    INSERT INTO menu_includes_dish (menu_id, event_id, dish_id)
    SELECT v_menu_id, p_event_id, d FROM unnest(p_dish_ids) AS d
    ON CONFLICT DO NOTHING;
END;
$$;

-- The dishes behind a QR code. No login is involved: the token is the only key.
CREATE OR REPLACE FUNCTION get_public_menu(p_qr_token UUID)
RETURNS SETOF dish
LANGUAGE sql STABLE AS $$
    SELECT d.*
    FROM menu m
    JOIN menu_includes_dish mid ON mid.menu_id = m.menu_id AND mid.event_id = m.event_id
    JOIN dish d ON d.dish_id = mid.dish_id
    WHERE m.qr_token = p_qr_token
    ORDER BY d.dish_name;
$$;

-- Keeps menu.last_updated correct whenever a dish is added to or removed from a menu.
CREATE OR REPLACE FUNCTION touch_menu() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE menu SET last_updated = now()
    WHERE menu_id  = COALESCE(NEW.menu_id,  OLD.menu_id)
      AND event_id = COALESCE(NEW.event_id, OLD.event_id);
    RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_touch_menu
    AFTER INSERT OR DELETE ON menu_includes_dish
    FOR EACH ROW EXECUTE FUNCTION touch_menu();

-- ============================================================
-- PAYMENTS
-- ============================================================

-- Shared checks and the supertype row. Used by the two functions below.
CREATE OR REPLACE FUNCTION create_payment(p_booking_id INT, p_amount NUMERIC)
RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_client_id  INT;
    v_status     VARCHAR;
    v_payment_id INT;
BEGIN
    SELECT client_id, booking_status INTO v_client_id, v_status
    FROM booking WHERE booking_id = p_booking_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking % does not exist', p_booking_id;
    ELSIF v_status <> 'APPROVED' THEN
        RAISE EXCEPTION 'Only an approved booking can be paid for';
    END IF;

    INSERT INTO payment (amount, client_id, booking_id)
    VALUES (p_amount, v_client_id, p_booking_id)
    RETURNING payment_id INTO v_payment_id;

    RETURN v_payment_id;
END;
$$;

-- Each of these writes the payment row and its subtype row in one transaction.
CREATE OR REPLACE FUNCTION record_credit_card_payment(
    p_booking_id INT, p_amount NUMERIC, p_card_number VARCHAR,
    p_expiration_date DATE, p_cvv VARCHAR, p_card_holder_name VARCHAR
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_payment_id INT;
BEGIN
    IF p_expiration_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'This card has expired';
    END IF;

    v_payment_id := create_payment(p_booking_id, p_amount);

    INSERT INTO credit_card (payment_id, card_number, expiration_date, cvv, card_holder_name)
    VALUES (v_payment_id, p_card_number, p_expiration_date, p_cvv, p_card_holder_name);

    RETURN v_payment_id;
END;
$$;

CREATE OR REPLACE FUNCTION record_apple_pay_payment(
    p_booking_id INT, p_amount NUMERIC,
    p_device_account_number VARCHAR, p_four_digits_of_card CHAR
) RETURNS INT
LANGUAGE plpgsql AS $$
DECLARE
    v_payment_id INT;
BEGIN
    v_payment_id := create_payment(p_booking_id, p_amount);

    INSERT INTO apple_pay (payment_id, device_account_number, four_digits_of_card)
    VALUES (v_payment_id, p_device_account_number, p_four_digits_of_card);

    RETURN v_payment_id;
END;
$$;
