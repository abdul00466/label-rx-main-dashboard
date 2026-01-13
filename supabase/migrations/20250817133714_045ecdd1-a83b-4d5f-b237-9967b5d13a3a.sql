-- Update all existing user profiles with phone numbers from auth metadata
UPDATE public.profiles 
SET phone = auth_users.raw_user_meta_data->>'phone'
FROM auth.users auth_users
WHERE profiles.user_id = auth_users.id 
  AND profiles.phone IS NULL 
  AND auth_users.raw_user_meta_data->>'phone' IS NOT NULL;