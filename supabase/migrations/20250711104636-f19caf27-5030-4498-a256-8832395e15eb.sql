-- Check what statuses are currently allowed
SELECT conname, pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
WHERE t.relname = 'products' AND contype = 'c';