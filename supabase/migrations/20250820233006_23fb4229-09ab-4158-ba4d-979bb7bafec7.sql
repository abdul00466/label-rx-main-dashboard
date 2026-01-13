-- Update the handle_new_user function to ensure proper name handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Debug logging to understand what's being passed
  RAISE LOG 'New user signup - ID: %, Email: %, Raw metadata: %', NEW.id, NEW.email, NEW.raw_user_meta_data;
  
  INSERT INTO public.profiles (user_id, email, name, role, phone)
  VALUES (
    NEW.id,
    NEW.email,
    -- Ensure we get the full name properly
    COALESCE(
      TRIM(NEW.raw_user_meta_data->>'name'), 
      TRIM(NEW.raw_user_meta_data->>'full_name'),
      TRIM(NEW.raw_user_meta_data->>'fullName'),
      SPLIT_PART(NEW.email, '@', 1)
    ),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    NEW.raw_user_meta_data->>'phone'
  );
  
  RAISE LOG 'Profile created for user: % with name: %', NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', NEW.email);
  
  RETURN NEW;
END;
$function$;