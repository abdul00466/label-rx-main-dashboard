-- Fix security warning: Set search_path for the log_role_change function
CREATE OR REPLACE FUNCTION public.log_role_change()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = 'public'
AS $$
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
$$;

-- Create trigger to automatically log role changes
CREATE TRIGGER role_change_audit_trigger
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_role_change();