-- Gives the demo dishes a photo, WITHOUT dropping or emptying anything.
-- Safe on the shared database, and safe to run more than once: a dish that already
-- has a photo keeps it.
--   npm run db:migrate
-- A fresh install does not need this: seed.sql already sets the photos.
--
-- The photos are freely licensed images from Wikimedia Commons, found by searching
-- Wikipedia for each dish name.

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
WHERE dish.dish_name = v.dish_name AND COALESCE(dish.photo, '') = '';
