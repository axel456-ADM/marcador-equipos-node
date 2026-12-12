ALTER TABLE activities
  DROP CONSTRAINT IF EXISTS activities_quarter_number_check;

ALTER TABLE activities
  ADD CONSTRAINT activities_quarter_number_check CHECK (quarter_number BETWEEN 0 AND 4);