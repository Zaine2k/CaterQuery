-- More demo dishes: 16 dishes across every course, with their ingredients, allergens and diets.
--   npm run db:dishes
-- Only adds rows, so it is safe on the shared database and safe to run more than once:
-- a dish or ingredient whose name already exists is left exactly as it is.
-- db:seed and db:reset run this after seed.sql. It is not part of db:migrate, so a dish
-- an admin has deleted does not come back with every migration.
--
-- Photos: freely licensed images from Wikimedia Commons, found through Wikipedia.

BEGIN;

-- ------------------------------------------------------------
-- Ingredients that do not exist yet, and the allergens they carry
-- ------------------------------------------------------------

CREATE TEMP TABLE new_ingredient ON COMMIT DROP AS
SELECT v.ingredient_name, v.allergens
FROM (VALUES
    ('Peas',          ARRAY[]::text[]),
    ('Tomatoes',      ARRAY[]::text[]),
    ('Onions',        ARRAY[]::text[]),
    ('Basil',         ARRAY[]::text[]),
    ('Parsley',       ARRAY[]::text[]),
    ('Rosemary',      ARRAY[]::text[]),
    ('Eggplant',      ARRAY[]::text[]),
    ('Zucchini',      ARRAY[]::text[]),
    ('Bell peppers',  ARRAY[]::text[]),
    ('Cabbage',       ARRAY[]::text[]),
    ('Carrots',       ARRAY[]::text[]),
    ('Seasonal fruit', ARRAY[]::text[]),
    ('Cardamom',      ARRAY[]::text[]),
    ('Ginger',        ARRAY[]::text[]),
    ('Black tea',     ARRAY[]::text[]),
    ('Bread',         ARRAY['Gluten']),
    ('Egg pasta',     ARRAY['Gluten', 'Eggs']),
    ('Mayonnaise',    ARRAY['Eggs']),
    ('Milk',          ARRAY['Dairy']),
    ('Cheese',        ARRAY['Dairy']),
    ('Cream cheese',  ARRAY['Dairy'])
) AS v (ingredient_name, allergens)
WHERE NOT EXISTS (SELECT 1 FROM ingredient i WHERE lower(i.ingredient_name) = lower(v.ingredient_name));

INSERT INTO ingredient (ingredient_name) SELECT ingredient_name FROM new_ingredient;

INSERT INTO ingredient_can_be_allergen (ingredient_id, allergen_id)
SELECT i.ingredient_id, a.allergen_id
FROM new_ingredient n
JOIN ingredient i ON i.ingredient_name = n.ingredient_name
JOIN allergen   a ON a.allergen_name   = ANY (n.allergens);

-- ------------------------------------------------------------
-- Dishes that do not exist yet
-- ------------------------------------------------------------

CREATE TEMP TABLE new_dish ON COMMIT DROP AS
SELECT v.*
FROM (VALUES
    ('Vegetable Samosas', 'APPETIZER', 'Crisp pastry filled with spiced potatoes and peas.', 6.50, 2,
     ARRAY['Flour', 'Potatoes', 'Peas', 'Garam masala'], ARRAY['Halal', 'Vegetarian', 'Vegan'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Samosas%2C_snack_food_at_Wikipedia%27s_16th_Birthday_celebration_in_Chittagong_%2801%29.jpg/960px-Samosas%2C_snack_food_at_Wikipedia%27s_16th_Birthday_celebration_in_Chittagong_%2801%29.jpg'),
    ('Tomato Bruschetta', 'APPETIZER', 'Grilled bread topped with tomatoes, garlic and basil.', 6.00, 0,
     ARRAY['Bread', 'Tomatoes', 'Garlic', 'Basil', 'Olive oil'], ARRAY['Halal', 'Vegetarian', 'Vegan'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/2014_Bruschetta_The_Larder_Chiang_Mai.jpg/960px-2014_Bruschetta_The_Larder_Chiang_Mai.jpg'),
    ('Falafel Bites', 'APPETIZER', 'Herbed chickpea fritters with a lemon tahini dip.', 7.00, 1,
     ARRAY['Chickpeas', 'Onions', 'Parsley', 'Garlic', 'Tahini', 'Lemon'], ARRAY['Halal', 'Vegetarian', 'Vegan', 'Kosher'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Falafels_2.jpg/960px-Falafels_2.jpg'),
    ('Butter Chicken', 'MAIN', 'Tender chicken in a creamy spiced tomato sauce.', 17.00, 1,
     ARRAY['Chicken', 'Tomatoes', 'Butter', 'Cream', 'Yogurt', 'Garam masala'], ARRAY['Halal'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Butter_Chicken_%26_Butter_Naan_-_Home_-_Chandigarh_-_India_-_0006.jpg/960px-Butter_Chicken_%26_Butter_Naan_-_Home_-_Chandigarh_-_India_-_0006.jpg'),
    ('Chana Masala', 'MAIN', 'Chickpeas simmered with tomatoes, onions and ginger.', 12.50, 3,
     ARRAY['Chickpeas', 'Tomatoes', 'Onions', 'Ginger', 'Garlic', 'Garam masala'], ARRAY['Halal', 'Vegetarian', 'Vegan'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Chana_masala.jpg/960px-Chana_masala.jpg'),
    ('Herb Roast Chicken', 'MAIN', 'Roast chicken with rosemary, lemon and garlic.', 16.00, 0,
     ARRAY['Chicken', 'Rosemary', 'Lemon', 'Garlic', 'Olive oil'], ARRAY['Halal'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Max%27s_Roasted_Chicken_-_Evan_Swigart.jpg/960px-Max%27s_Roasted_Chicken_-_Evan_Swigart.jpg'),
    ('Beef Lasagna', 'MAIN', 'Layers of egg pasta, beef tomato sauce and melted cheese.', 15.50, 0,
     ARRAY['Egg pasta', 'Beef', 'Tomatoes', 'Onions', 'Cheese', 'Milk', 'Butter', 'Flour'], ARRAY[]::text[],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Lasagne_-_stonesoup.jpg/960px-Lasagne_-_stonesoup.jpg'),
    ('Garlic Naan', 'SIDE', 'Soft flatbread brushed with garlic butter.', 3.50, 0,
     ARRAY['Flour', 'Yogurt', 'Garlic', 'Butter'], ARRAY['Halal', 'Vegetarian'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Annapurna_Naan.jpg/960px-Annapurna_Naan.jpg'),
    ('Ratatouille', 'SIDE', 'Slow-cooked eggplant, zucchini, peppers and tomatoes.', 7.00, 0,
     ARRAY['Eggplant', 'Zucchini', 'Bell peppers', 'Tomatoes', 'Garlic', 'Olive oil'], ARRAY['Halal', 'Vegetarian', 'Vegan'],
     'https://upload.wikimedia.org/wikipedia/commons/3/37/Ratatouille_home_cooked.jpg'),
    ('Coleslaw', 'SIDE', 'Shredded cabbage and carrots in a creamy dressing.', 4.50, 0,
     ARRAY['Cabbage', 'Carrots', 'Mayonnaise', 'Lemon'], ARRAY['Vegetarian'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/2015-12-20_Spitzkohlsalat_mit_M%C3%B6hren_anagoria.JPG/960px-2015-12-20_Spitzkohlsalat_mit_M%C3%B6hren_anagoria.JPG'),
    ('Gulab Jamun', 'DESSERT', 'Warm milk dumplings soaked in cardamom syrup.', 5.50, 0,
     ARRAY['Milk', 'Flour', 'Butter', 'Sugar', 'Cardamom'], ARRAY['Halal', 'Vegetarian'],
     'https://upload.wikimedia.org/wikipedia/commons/c/c1/Gulab-jamun-wallpaper-1.jpg'),
    ('Baked Cheesecake', 'DESSERT', 'Baked vanilla cheesecake topped with berries.', 7.50, 0,
     ARRAY['Cream cheese', 'Eggs', 'Flour', 'Butter', 'Sugar', 'Seasonal fruit'], ARRAY['Vegetarian'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Baked_cheesecake_with_raspberries_and_blueberries.jpg/960px-Baked_cheesecake_with_raspberries_and_blueberries.jpg'),
    ('Fresh Fruit Salad', 'DESSERT', 'Seasonal fruit with a squeeze of lemon.', 5.00, 0,
     ARRAY['Seasonal fruit', 'Lemon'], ARRAY['Halal', 'Vegetarian', 'Vegan', 'Kosher'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Fruktsallad_%28Fruit_salad%29.jpg/960px-Fruktsallad_%28Fruit_salad%29.jpg'),
    ('Sweet Lassi', 'DRINK', 'Chilled yogurt drink with a hint of cardamom.', 4.50, 0,
     ARRAY['Yogurt', 'Milk', 'Sugar', 'Cardamom'], ARRAY['Halal', 'Vegetarian'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Salt_lassi.jpg/960px-Salt_lassi.jpg'),
    ('Fresh Lemonade', 'DRINK', 'Freshly squeezed lemons, lightly sweetened.', 3.50, 0,
     ARRAY['Lemon', 'Sugar'], ARRAY['Halal', 'Vegetarian', 'Vegan', 'Kosher'],
     'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Lemonade_-_27682817724.jpg/960px-Lemonade_-_27682817724.jpg'),
    ('Masala Chai', 'DRINK', 'Black tea brewed with milk, ginger and cardamom.', 3.50, 0,
     ARRAY['Black tea', 'Milk', 'Ginger', 'Cardamom', 'Sugar'], ARRAY['Halal', 'Vegetarian'],
     'https://upload.wikimedia.org/wikipedia/commons/8/89/Chai_In_Sakora.jpg')
) AS v (dish_name, course, description, price_per_guest, spice_level, ingredients, diets, photo)
WHERE NOT EXISTS (SELECT 1 FROM dish d WHERE lower(d.dish_name) = lower(v.dish_name));

INSERT INTO dish (dish_name, course, description, price_per_guest, spice_level, photo)
SELECT dish_name, course, description, price_per_guest, spice_level, photo FROM new_dish;

INSERT INTO dish_contains_ingredient (dish_id, ingredient_id)
SELECT d.dish_id, i.ingredient_id
FROM new_dish n
JOIN dish       d ON d.dish_name = n.dish_name
JOIN ingredient i ON lower(i.ingredient_name) IN (SELECT lower(x) FROM unnest(n.ingredients) AS x);

INSERT INTO dish_has_dietary_category (dish_id, dietary_category_id)
SELECT d.dish_id, c.dietary_category_id
FROM new_dish n
JOIN dish             d ON d.dish_name     = n.dish_name
JOIN dietary_category c ON c.category_name = ANY (n.diets);

COMMIT;
