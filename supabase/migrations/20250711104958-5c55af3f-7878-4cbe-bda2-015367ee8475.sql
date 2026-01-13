-- Add the missing valid statuses to the products table constraint
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;

-- Add constraint with all the valid statuses needed for the application
ALTER TABLE products ADD CONSTRAINT products_status_check 
CHECK (status IN ('waiting-review', 'assigned', 'under-review', 'approved', 'rejected'));