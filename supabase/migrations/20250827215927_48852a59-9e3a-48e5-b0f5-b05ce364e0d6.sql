-- Fix security issues by denying anonymous access and targeting authenticated users

-- 1. Fix Profiles Table Security
-- Add explicit deny policy for anonymous users
CREATE POLICY "Deny anonymous access to profiles"
ON public.profiles
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update existing policies to target authenticated role instead of public
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (get_current_user_role() = 'admin');

DROP POLICY IF EXISTS "Reviewers can view profiles of assigned product submitters" ON public.profiles;
CREATE POLICY "Reviewers can view profiles of assigned product submitters"
ON public.profiles
FOR SELECT
TO authenticated
USING ((get_current_user_role() = 'reviewer') AND (user_id IN (
  SELECT p.user_id FROM products p WHERE p.assigned_reviewer_id = auth.uid()
)));

DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Admins can manage all profiles"
ON public.profiles
FOR ALL
TO authenticated
USING (get_current_user_role() = 'admin')
WITH CHECK (get_current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update any profile role" ON public.profiles;
CREATE POLICY "Admins can update any profile role"
ON public.profiles
FOR UPDATE
TO authenticated
USING (get_current_user_role() = 'admin')
WITH CHECK (get_current_user_role() = 'admin');

-- Keep the updated profile info policy that was already fixed
DROP POLICY IF EXISTS "Users can update their own profile info" ON public.profiles;
CREATE POLICY "Users can update their own profile info"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 2. Fix Products Table Security
-- Add explicit deny policy for anonymous users
CREATE POLICY "Deny anonymous access to products"
ON public.products
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update existing policies to target authenticated role
DROP POLICY IF EXISTS "Users can create their own products" ON public.products;
CREATE POLICY "Users can create their own products"
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own products" ON public.products;
CREATE POLICY "Users can view their own products"
ON public.products
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own products" ON public.products;
CREATE POLICY "Users can update their own products"
ON public.products
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own products" ON public.products;
CREATE POLICY "Users can delete their own products"
ON public.products
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Reviewers can view assigned products" ON public.products;
CREATE POLICY "Reviewers can view assigned products"
ON public.products
FOR SELECT
TO authenticated
USING ((get_current_user_role() = 'reviewer') AND (assigned_reviewer_id = auth.uid()) AND (payment_status = 'completed'));

DROP POLICY IF EXISTS "Admins can view all products" ON public.products;
CREATE POLICY "Admins can view all products"
ON public.products
FOR SELECT
TO authenticated
USING (get_current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update all products" ON public.products;
CREATE POLICY "Admins can update all products"
ON public.products
FOR UPDATE
TO authenticated
USING (get_current_user_role() = 'admin');

DROP POLICY IF EXISTS "Reviewers can update assigned products" ON public.products;
CREATE POLICY "Reviewers can update assigned products"
ON public.products
FOR UPDATE
TO authenticated
USING ((get_current_user_role() = 'reviewer') AND (assigned_reviewer_id = auth.uid()));

-- 3. Fix Role Change Audit Security
-- Add explicit deny policy for anonymous users
CREATE POLICY "Deny anonymous access to role audit"
ON public.role_change_audit
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update existing policy to target authenticated role
DROP POLICY IF EXISTS "Admins can manage role audit" ON public.role_change_audit;
CREATE POLICY "Admins can manage role audit"
ON public.role_change_audit
FOR ALL
TO authenticated
USING (get_current_user_role() = 'admin')
WITH CHECK (get_current_user_role() = 'admin');

-- 4. Fix other tables for consistency
-- Notifications
CREATE POLICY "Deny anonymous access to notifications"
ON public.notifications
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update notifications policies to target authenticated
DROP POLICY IF EXISTS "Users can view their notifications" ON public.notifications;
CREATE POLICY "Users can view their notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
TO authenticated
USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Admins can create notifications" ON public.notifications;
CREATE POLICY "Admins can create notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (get_current_user_role() = 'admin');

-- Label Assignments
CREATE POLICY "Deny anonymous access to label assignments"
ON public.label_assignments
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update label assignments policies to target authenticated
DROP POLICY IF EXISTS "Admins can manage all assignments" ON public.label_assignments;
CREATE POLICY "Admins can manage all assignments"
ON public.label_assignments
FOR ALL
TO authenticated
USING (get_current_user_role() = 'admin');

DROP POLICY IF EXISTS "Reviewers can view their assignments" ON public.label_assignments;
CREATE POLICY "Reviewers can view their assignments"
ON public.label_assignments
FOR SELECT
TO authenticated
USING ((get_current_user_role() = 'reviewer') AND (reviewer_id = auth.uid()));

DROP POLICY IF EXISTS "Reviewers can update their assignments" ON public.label_assignments;
CREATE POLICY "Reviewers can update their assignments"
ON public.label_assignments
FOR UPDATE
TO authenticated
USING ((get_current_user_role() = 'reviewer') AND (reviewer_id = auth.uid()));

-- AI Config
CREATE POLICY "Deny anonymous access to ai config"
ON public.ai_config
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

-- Update ai_config policy to target authenticated
DROP POLICY IF EXISTS "Admins can manage AI config" ON public.ai_config;
CREATE POLICY "Admins can manage AI config"
ON public.ai_config
FOR ALL
TO authenticated
USING (get_current_user_role() = 'admin');