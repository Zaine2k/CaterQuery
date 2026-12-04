-- CaterQuery demo data
-- Run after schema.sql and procedures.sql. Safe to run again: it empties every table first.
--
-- Test logins (every password is "password"):
--   admin@caterquery.test     Admin
--   sam@caterquery.test       Staff
--   jordan@caterquery.test    Staff
--   client@caterquery.test    Client (Morgan Patel)
--   casey@caterquery.test     Client (Casey Nguyen)
--
-- Event dates are set relative to today so the demo always has upcoming and past events.

BEGIN;

TRUNCATE food_request, dish_has_dietary_category, menu_includes_dish,
         ingredient_can_be_allergen, dish_contains_ingredient,
         allergen, dietary_category, ingredient, dish, menu,
         credit_card, apple_pay, payment, booking, staff_assigned_to_event,
         event, client, staff, admin, app_user
         RESTART IDENTITY CASCADE;

-- ------------------------------------------------------------
-- Users and roles
-- ------------------------------------------------------------

INSERT INTO app_user (fname, lname, email, phone_number, password_hash) VALUES
    ('Alex',   'Admin',  'admin@caterquery.test',  '403-555-0100', crypt('password', gen_salt('bf'))),
    ('Sam',    'Rivera', 'sam@caterquery.test',    '403-555-0101', crypt('password', gen_salt('bf'))),
    ('Jordan', 'Lee',    'jordan@caterquery.test', '403-555-0102', crypt('password', gen_salt('bf'))),
    ('Morgan', 'Patel',  'client@caterquery.test', '403-555-0103', crypt('password', gen_salt('bf'))),
    ('Casey',  'Nguyen', 'casey@caterquery.test',  '403-555-0104', crypt('password', gen_salt('bf')));

INSERT INTO admin  (user_id) SELECT user_id FROM app_user WHERE email = 'admin@caterquery.test';
INSERT INTO staff  (user_id) SELECT user_id FROM app_user
                             WHERE email IN ('sam@caterquery.test', 'jordan@caterquery.test') ORDER BY user_id;
INSERT INTO client (user_id) SELECT user_id FROM app_user
                             WHERE email IN ('client@caterquery.test', 'casey@caterquery.test') ORDER BY user_id;

-- ------------------------------------------------------------
-- Dietary categories, allergens, ingredients
-- ------------------------------------------------------------

INSERT INTO dietary_category (category_name, description) VALUES
    ('Halal',      'Prepared according to Islamic dietary law'),
    ('Vegetarian', 'No meat, poultry or seafood'),
    ('Vegan',      'No animal products'),
    ('Kosher',     'Prepared according to Jewish dietary law');

INSERT INTO allergen (allergen_name, description) VALUES
    ('Nuts',      'Tree nuts and peanuts'),
    ('Dairy',     'Milk and milk products'),
    ('Gluten',    'Wheat, barley and rye'),
    ('Eggs',      NULL),
    ('Shellfish', 'Shrimp, crab, lobster and similar'),
    ('Soy',       NULL),
    ('Sesame',    NULL);

INSERT INTO ingredient (ingredient_name) VALUES
    ('Chicken'), ('Rice'), ('Yogurt'), ('Garam masala'), ('Chickpeas'), ('Tahini'), ('Lemon'),
    ('Garlic'), ('Shrimp'), ('Butter'), ('Flour'), ('Eggs'), ('Almonds'), ('Tofu'), ('Soy sauce'),
    ('Mixed greens'), ('Olive oil'), ('Beef'), ('Potatoes'), ('Sugar'), ('Cream');

-- Which ingredients carry which allergens. Dish allergens are derived from this.
INSERT INTO ingredient_can_be_allergen (ingredient_id, allergen_id)
SELECT i.ingredient_id, a.allergen_id
FROM (VALUES
    ('Yogurt', 'Dairy'), ('Butter', 'Dairy'), ('Cream', 'Dairy'),
    ('Flour', 'Gluten'), ('Soy sauce', 'Gluten'),
    ('Eggs', 'Eggs'),
    ('Almonds', 'Nuts'),
    ('Shrimp', 'Shellfish'),
    ('Tofu', 'Soy'), ('Soy sauce', 'Soy'),
    ('Tahini', 'Sesame')
) AS v (ingredient_name, allergen_name)
JOIN ingredient i ON i.ingredient_name = v.ingredient_name
JOIN allergen   a ON a.allergen_name   = v.allergen_name;

-- ------------------------------------------------------------
-- Dish profiles
-- ------------------------------------------------------------

INSERT INTO dish (dish_name, course, description) VALUES
    ('Chicken Biryani',      'MAIN',      'Spiced basmati rice layered with marinated chicken.'),
    ('Hummus Platter',       'APPETIZER', 'Chickpea hummus with olive oil, served with crudités.'),
    ('Garlic Butter Shrimp', 'APPETIZER', 'Pan-seared shrimp in lemon garlic butter.'),
    ('Almond Cake',          'DESSERT',   'Light sponge with toasted almonds.'),
    ('Teriyaki Tofu Bowl',   'MAIN',      'Glazed tofu over rice with greens.'),
    ('Garden Salad',         'APPETIZER', 'Mixed greens with lemon olive oil dressing.'),
    ('Beef Stew',            'MAIN',      'Slow-braised beef with potatoes.'),
    ('Mashed Potatoes',      'SIDE',      'Creamy whipped potatoes.');

-- Photos: freely licensed images from Wikimedia Commons, found by searching Wikipedia for each dish name.
UPDATE dish SET photo = v.photo
FROM (VALUES
    ('Chicken Biryani',       'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/%22Hyderabadi_Dum_Biryani%22.jpg/960px-%22Hyderabadi_Dum_Biryani%22.jpg'),
    ('Hummus Platter',        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Lebanese_style_hummus.jpg/960px-Lebanese_style_hummus.jpg'),
    ('Garlic Butter Shrimp',  'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Spicy_fried_King_Prawns.jpg/960px-Spicy_fried_King_Prawns.jpg'),
    ('Almond Cake',           'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Colomba_pasquale%2C_edizione_2013_-_ND0_4662_%288564331585%29.jpg/960px-Colomba_pasquale%2C_edizione_2013_-_ND0_4662_%288564331585%29.jpg'),
    ('Teriyaki Tofu Bowl',    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Chen_Mapo_Tofu.jpg/960px-Chen_Mapo_Tofu.jpg'),
    ('Garden Salad',          'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Salad_platter.jpg/960px-Salad_platter.jpg'),
    ('Beef Stew',             'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Irish_Beef_Stew_%2834046928633%29.jpg/960px-Irish_Beef_Stew_%2834046928633%29.jpg'),
    ('Mashed Potatoes',       'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Sous_vide_mashed_potatoes.jpg/960px-Sous_vide_mashed_potatoes.jpg')
) AS v (dish_name, photo)
WHERE dish.dish_name = v.dish_name;

INSERT INTO dish_contains_ingredient (dish_id, ingredient_id)
SELECT d.dish_id, i.ingredient_id
FROM (VALUES
    ('Chicken Biryani', 'Chicken'), ('Chicken Biryani', 'Rice'), ('Chicken Biryani', 'Yogurt'),
    ('Chicken Biryani', 'Garam masala'),
    ('Hummus Platter', 'Chickpeas'), ('Hummus Platter', 'Tahini'), ('Hummus Platter', 'Lemon'),
    ('Hummus Platter', 'Garlic'), ('Hummus Platter', 'Olive oil'),
    ('Garlic Butter Shrimp', 'Shrimp'), ('Garlic Butter Shrimp', 'Butter'),
    ('Garlic Butter Shrimp', 'Garlic'), ('Garlic Butter Shrimp', 'Lemon'),
    ('Almond Cake', 'Flour'), ('Almond Cake', 'Eggs'), ('Almond Cake', 'Almonds'),
    ('Almond Cake', 'Butter'), ('Almond Cake', 'Sugar'),
    ('Teriyaki Tofu Bowl', 'Tofu'), ('Teriyaki Tofu Bowl', 'Soy sauce'),
    ('Teriyaki Tofu Bowl', 'Rice'), ('Teriyaki Tofu Bowl', 'Mixed greens'),
    ('Garden Salad', 'Mixed greens'), ('Garden Salad', 'Olive oil'), ('Garden Salad', 'Lemon'),
    ('Beef Stew', 'Beef'), ('Beef Stew', 'Potatoes'), ('Beef Stew', 'Garlic'), ('Beef Stew', 'Flour'),
    ('Mashed Potatoes', 'Potatoes'), ('Mashed Potatoes', 'Butter'), ('Mashed Potatoes', 'Cream')
) AS v (dish_name, ingredient_name)
JOIN dish       d ON d.dish_name       = v.dish_name
JOIN ingredient i ON i.ingredient_name = v.ingredient_name;

INSERT INTO dish_has_dietary_category (dish_id, dietary_category_id)
SELECT d.dish_id, c.dietary_category_id
FROM (VALUES
    ('Chicken Biryani', 'Halal'),
    ('Hummus Platter', 'Halal'), ('Hummus Platter', 'Vegetarian'),
    ('Hummus Platter', 'Vegan'), ('Hummus Platter', 'Kosher'),
    ('Almond Cake', 'Vegetarian'),
    ('Teriyaki Tofu Bowl', 'Vegetarian'), ('Teriyaki Tofu Bowl', 'Vegan'),
    ('Garden Salad', 'Halal'), ('Garden Salad', 'Vegetarian'),
    ('Garden Salad', 'Vegan'), ('Garden Salad', 'Kosher'),
    ('Beef Stew', 'Halal'),
    ('Mashed Potatoes', 'Vegetarian')
) AS v (dish_name, category_name)
JOIN dish             d ON d.dish_name     = v.dish_name
JOIN dietary_category c ON c.category_name = v.category_name;

-- ------------------------------------------------------------
-- Events, bookings, menus, staff, payments and food requests.
-- Loaded through the stored procedures, so the seed also exercises them.
-- ------------------------------------------------------------

DO $$
DECLARE
    v_admin   INT := (SELECT role_id FROM user_account WHERE email = 'admin@caterquery.test');
    v_sam     INT := (SELECT role_id FROM user_account WHERE email = 'sam@caterquery.test');
    v_jordan  INT := (SELECT role_id FROM user_account WHERE email = 'jordan@caterquery.test');
    v_morgan  INT := (SELECT role_id FROM user_account WHERE email = 'client@caterquery.test');
    v_casey   INT := (SELECT role_id FROM user_account WHERE email = 'casey@caterquery.test');
    v_wedding INT;
    v_lunch   INT;
    v_brunch  INT;
    v_token   UUID;
    v_dishes  INT[];
BEGIN
    -- Three events created by the admin
    v_wedding := create_event_for_client(v_admin, v_morgan, 'Patel Wedding Reception',
                     CURRENT_DATE + 9, 180, 'Riverside Hall', '17:00', '23:00');
    v_lunch   := create_event_for_client(v_admin, v_casey, 'Nguyen Corp Holiday Lunch',
                     CURRENT_DATE + 16, 60, 'Nguyen Corp HQ, Floor 12', '11:30', '14:00');
    v_brunch  := create_event_for_client(v_admin, v_morgan, 'Patel Engagement Brunch',
                     CURRENT_DATE - 13, 40, 'Maple Garden Cafe', '10:00', '13:00');

    -- Fixed QR tokens so the demo menu links never change
    UPDATE menu SET qr_token = '7d1c2f0a-0000-4000-8000-000000000001' WHERE event_id = v_wedding;
    UPDATE menu SET qr_token = '3b9e5d44-0000-4000-8000-000000000002' WHERE event_id = v_lunch;
    UPDATE menu SET qr_token = 'a12f8c90-0000-4000-8000-000000000003' WHERE event_id = v_brunch;

    -- Menus, built from the reusable dish profiles
    v_dishes := ARRAY(SELECT dish_id FROM dish WHERE dish_name IN
        ('Chicken Biryani', 'Hummus Platter', 'Garden Salad', 'Almond Cake'));
    CALL set_menu_dishes(v_wedding, v_dishes);

    v_dishes := ARRAY(SELECT dish_id FROM dish WHERE dish_name IN
        ('Teriyaki Tofu Bowl', 'Garden Salad', 'Beef Stew', 'Mashed Potatoes'));
    CALL set_menu_dishes(v_lunch, v_dishes);

    v_dishes := ARRAY(SELECT dish_id FROM dish WHERE dish_name IN
        ('Hummus Platter', 'Garden Salad'));
    CALL set_menu_dishes(v_brunch, v_dishes);

    -- Staff
    CALL assign_staff_to_event(v_sam,    v_wedding);
    CALL assign_staff_to_event(v_jordan, v_wedding);
    CALL assign_staff_to_event(v_jordan, v_lunch);
    CALL assign_staff_to_event(v_sam,    v_brunch);

    -- Payments (4242... is a published test card number, not a real card)
    PERFORM record_credit_card_payment(
        (SELECT booking_id FROM booking WHERE event_id = v_wedding),
        2500.00, '4242424242424242', DATE '2029-12-31', '123', 'Morgan Patel');
    PERFORM record_apple_pay_payment(
        (SELECT booking_id FROM booking WHERE event_id = v_lunch),
        900.00, 'DAN-5JQ2-88AF-0193', '4821');
    PERFORM record_credit_card_payment(
        (SELECT booking_id FROM booking WHERE event_id = v_brunch),
        600.00, '4242424242424242', DATE '2029-12-31', '123', 'Morgan Patel');

    -- Food requests from the wedding menu: one from a guest, one from the client
    SELECT qr_token INTO v_token FROM menu WHERE event_id = v_wedding;
    PERFORM submit_food_request(v_token,
        (SELECT dish_id FROM dish WHERE dish_name = 'Hummus Platter'), 2, 'Table 6');
    PERFORM submit_food_request(v_token,
        (SELECT dish_id FROM dish WHERE dish_name = 'Garden Salad'), 1, 'No dressing please', v_morgan);

    -- The brunch has already happened
    CALL complete_past_events();

    -- One request still waiting for the admin to approve or reject
    PERFORM request_booking(v_casey, 'Nguyen New Year Dinner', CURRENT_DATE + 37,
        '18:00', '22:00', 45, 'Nguyen Corp HQ, Floor 12',
        'Vegetarian options needed for about half the guests.');
END;
$$;

COMMIT;
