
-- Simplify avatars bucket RLS to remove path dependence and rely on owner

-- Drop all previously created avatars policies (cover all names used earlier)
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;

DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload to their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;

DROP POLICY IF EXISTS "Users can upload avatar in own prefix" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;

-- Recreate minimal, robust policies for avatars bucket

-- Public read of avatar images
CREATE POLICY "Avatars public read"
ON storage.objects
FOR SELECT
USING (bucket_id = 'avatars');

-- Authenticated users can upload to avatars bucket (owner is set automatically)
CREATE POLICY "Avatars authenticated upload"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars');

-- Authenticated users can update their own avatar files
CREATE POLICY "Avatars update own"
ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'avatars' AND owner = auth.uid());

-- Authenticated users can delete their own avatar files
CREATE POLICY "Avatars delete own"
ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'avatars' AND owner = auth.uid());
