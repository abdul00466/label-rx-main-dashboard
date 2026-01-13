-- Update the status check constraint to allow payment-pending status
ALTER TABLE public.products 
DROP CONSTRAINT IF EXISTS products_status_check;

-- Add updated constraint that includes payment-pending status
ALTER TABLE public.products 
ADD CONSTRAINT products_status_check 
CHECK (status IN ('waiting-review', 'approved', 'rejected', 'assigned', 'payment-pending'));