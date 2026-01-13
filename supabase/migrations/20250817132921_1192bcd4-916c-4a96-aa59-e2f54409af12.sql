-- Fix the handle_new_user function to properly extract phone and handle name correctly
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, email, name, role, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    NEW.raw_user_meta_data->>'phone'
  );
  RETURN NEW;
END;
$function$;

-- Update the existing user's profile with the phone number from auth metadata
UPDATE public.profiles 
SET phone = '+11234567890'
WHERE user_id = 'e20c8b20-6c68-486c-949a-8b01443470fc' AND phone IS NULL;