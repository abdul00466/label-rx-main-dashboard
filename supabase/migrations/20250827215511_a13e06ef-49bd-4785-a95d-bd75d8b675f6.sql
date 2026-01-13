-- Fix infinite recursion in profiles policies and protect role updates

-- 1) Replace problematic user update policy that self-selects from profiles
DROP POLICY IF EXISTS "Users can update their own profile info" ON public.profiles;

CREATE POLICY "Users can update their own profile info"
ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 2) Ensure only admins can change roles via a trigger (no recursion in policy)
CREATE OR REPLACE FUNCTION public.prevent_role_change_by_non_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      -- Allow admins to change roles; block others
      IF public.get_current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Only admins can change the role field';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Recreate trigger to avoid duplicates across migrations
DROP TRIGGER IF EXISTS trg_prevent_role_change_by_non_admin ON public.profiles;
CREATE TRIGGER trg_prevent_role_change_by_non_admin
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_role_change_by_non_admin();
