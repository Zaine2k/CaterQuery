-- Adds dish.course to a database that already exists, WITHOUT dropping or emptying anything.
-- Safe on the shared database, and safe to run more than once.
--   npm run db:migrate
-- A fresh install does not need this: schema.sql already has the column.

ALTER TABLE dish
    ADD COLUMN IF NOT EXISTS course VARCHAR(10) NOT NULL DEFAULT 'MAIN'
    CHECK (course IN ('APPETIZER', 'MAIN', 'SIDE', 'DESSERT', 'DRINK'));

-- Put the demo dishes in the right course. Dishes added since then keep the default (MAIN).
UPDATE dish SET course = v.course
FROM (VALUES
    ('Hummus Platter',       'APPETIZER'),
    ('Garlic Butter Shrimp', 'APPETIZER'),
    ('Garden Salad',         'APPETIZER'),
    ('Mashed Potatoes',      'SIDE'),
    ('Almond Cake',          'DESSERT')
) AS v (dish_name, course)
WHERE dish.dish_name = v.dish_name AND dish.course = 'MAIN';

CREATE INDEX IF NOT EXISTS idx_dish_course ON dish (course);
