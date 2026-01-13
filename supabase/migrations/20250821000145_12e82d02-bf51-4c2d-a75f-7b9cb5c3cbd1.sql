-- Update the handle_new_user function to properly handle full names
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Debug logging to understand what's being passed
  RAISE LOG 'New user signup - ID: %, Email: %, Raw metadata: %', NEW.id, NEW.email, NEW.raw_user_meta_data;
  
  INSERT INTO public.profiles (user_id, email, name, role, phone)
  VALUES (
    NEW.id,
    NEW.email,
    -- Ensure we get the full name properly, with better fallback handling
    COALESCE(
      TRIM(NEW.raw_user_meta_data->>'name'),           -- Primary: 'name' field
      TRIM(NEW.raw_user_meta_data->>'full_name'),      -- Secondary: 'full_name' field  
      TRIM(NEW.raw_user_meta_data->>'fullName'),       -- Tertiary: 'fullName' field
      TRIM(CONCAT_WS(' ', 
        NEW.raw_user_meta_data->>'first_name', 
        NEW.raw_user_meta_data->>'last_name')),        -- Quaternary: combine first + last
      SPLIT_PART(NEW.email, '@', 1)                    -- Final fallback: email prefix
    ),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    NEW.raw_user_meta_data->>'phone'
  );
  
  RAISE LOG 'Profile created for user: % with name: %', NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', NEW.email);
  
  RETURN NEW;
END;
$$;