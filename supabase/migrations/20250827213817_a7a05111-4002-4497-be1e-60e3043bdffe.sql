-- Add explicit policy to deny public access to profiles table
-- This ensures no anonymous users can access sensitive personal information

CREATE POLICY "Deny public access to profiles"
ON public.profiles
FOR ALL
TO anon
USING (false)
WITH CHECK (false);