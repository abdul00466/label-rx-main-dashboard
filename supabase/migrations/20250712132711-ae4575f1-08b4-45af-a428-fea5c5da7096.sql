-- First, let's check what user_ids exist in products but not in profiles
-- and fix the foreign key constraint issue

-- Add missing profiles for users who have products but no profile
INSERT INTO public.profiles (user_id, email, name, role)
SELECT DISTINCT 
  p.user_id,
  COALESCE(au.email, 'user@example.com') as email,
  COALESCE(au.raw_user_meta_data->>'name', 'User') as name,
  'user' as role
FROM public.products p
LEFT JOIN public.profiles pr ON p.user_id = pr.user_id
LEFT JOIN auth.users au ON p.user_id = au.id
WHERE pr.user_id IS NULL;

-- Also add profiles for any assigned reviewers who might not have profiles
INSERT INTO public.profiles (user_id, email, name, role)
SELECT DISTINCT 
  p.assigned_reviewer_id,
  COALESCE(au.email, 'reviewer@example.com') as email,
  COALESCE(au.raw_user_meta_data->>'name', 'Reviewer') as name,
  'reviewer' as role
FROM public.products p
LEFT JOIN public.profiles pr ON p.assigned_reviewer_id = pr.user_id
LEFT JOIN auth.users au ON p.assigned_reviewer_id = au.id
WHERE p.assigned_reviewer_id IS NOT NULL 
  AND pr.user_id IS NULL;