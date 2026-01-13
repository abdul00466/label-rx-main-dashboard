-- Remove the overly permissive policy that allows anyone to view all profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create secure role-based policies for profile access
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Allow admins to view all profiles for user management
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (get_current_user_role() = 'admin');

-- Allow reviewers to view profiles of users whose products they are assigned to review
CREATE POLICY "Reviewers can view profiles of assigned product submitters" 
ON public.profiles 
FOR SELECT 
USING (
  get_current_user_role() = 'reviewer' AND
  user_id IN (
    SELECT p.user_id 
    FROM public.products p 
    WHERE p.assigned_reviewer_id = auth.uid()
  )
);

-- Update the admin RLS policy to allow full management of profiles
CREATE POLICY "Admins can manage all profiles" 
ON public.profiles 
FOR ALL 
USING (get_current_user_role() = 'admin')
WITH CHECK (get_current_user_role() = 'admin');