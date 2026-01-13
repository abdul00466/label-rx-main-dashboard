-- Fix critical privilege escalation vulnerability by updating RLS policies

-- Drop the existing broad update policy that allows users to change their own role
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

-- Create separate policies for different fields
-- Users can update their profile info but NOT their role
CREATE POLICY "Users can update their own profile info" 
  ON public.profiles 
  FOR UPDATE 
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id AND 
    -- Prevent users from changing their own role - role must remain the same
    role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())
  );

-- Create admin-only policy for role changes
CREATE POLICY "Admins can update any profile role" 
  ON public.profiles 
  FOR UPDATE 
  USING (get_current_user_role() = 'admin')
  WITH CHECK (get_current_user_role() = 'admin');

-- Create audit table for role changes to track all role modifications
CREATE TABLE public.role_change_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  old_role TEXT NOT NULL,
  new_role TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) NOT NULL,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on audit table
ALTER TABLE public.role_change_audit ENABLE ROW LEVEL SECURITY;

-- Admin-only access policy for audit table
CREATE POLICY "Admins can manage role audit" 
  ON public.role_change_audit 
  FOR ALL 
  USING (get_current_user_role() = 'admin')
  WITH CHECK (get_current_user_role() = 'admin');

-- Create trigger function to automatically log role changes
CREATE OR REPLACE FUNCTION public.log_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if role actually changed
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO public.role_change_audit (
      user_id, 
      old_role, 
      new_role, 
      changed_by,
      reason
    ) VALUES (
      NEW.user_id,
      OLD.role,
      NEW.role,
      auth.uid(),
      'Role changed via admin panel'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;