-- Add active status field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN active boolean NOT NULL DEFAULT true;

-- Create index for better performance when filtering by active status
CREATE INDEX idx_profiles_active ON public.profiles(active);

-- Update existing RLS policies to consider active status
-- Note: We'll keep existing policies but may want to prevent inactive users from certain actions

-- Add a policy to prevent inactive users from accessing the system (this would be enforced in the application layer)
-- For now, we'll just add the column and let the application handle the logic