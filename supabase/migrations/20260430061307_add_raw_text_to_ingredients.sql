ALTER TABLE ingredients ADD COLUMN raw_text text;
UPDATE ingredients SET raw_text = name WHERE raw_text IS NULL;
ALTER TABLE ingredients ALTER COLUMN raw_text SET NOT NULL;
ALTER TABLE ingredients ALTER COLUMN name DROP NOT NULL;
