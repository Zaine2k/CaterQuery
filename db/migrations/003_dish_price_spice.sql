-- Adds dish.price_per_guest and dish.spice_level to a database that already exists,
-- WITHOUT dropping or emptying anything. Safe on the shared database, and safe to run more than once.
--   npm run db:migrate
-- A fresh install does not need this: schema.sql already has the columns.
-- Existing dishes get price_per_guest NULL (price on request) and spice_level 0.
-- search_dishes and get_public_menu return SETOF dish; they pick up the new columns by themselves,
-- so procedures.sql does not need to be re-run.

ALTER TABLE dish ADD COLUMN IF NOT EXISTS price_per_guest NUMERIC(8, 2);
ALTER TABLE dish ADD COLUMN IF NOT EXISTS spice_level SMALLINT NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dish_price_per_guest_check' AND conrelid = 'dish'::regclass) THEN
        ALTER TABLE dish ADD CONSTRAINT dish_price_per_guest_check CHECK (price_per_guest >= 0);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dish_spice_level_check' AND conrelid = 'dish'::regclass) THEN
        ALTER TABLE dish ADD CONSTRAINT dish_spice_level_check CHECK (spice_level BETWEEN 0 AND 3);
    END IF;
END $$;
