
-- Strengthen avatars bucket RLS policies by allowing name LIKE auth.uid() || '/%'
-- This complements foldername-based checks and avoids edge incompatibilities.

-- Drop existing avatars upload/update/delete policies that only rely on foldername
DROP POLICY IF EXISTS "Users can upload to their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;

-- Recreate policies with a more robust path check
CREATE POLICY "Users can upload avatar in own prefix"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars'
  AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR name LIKE (auth.uid())::text || '/%'
  )
);

CREATE POLICY "Users can update own avatar"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars'
  AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR name LIKE (auth.uid())::text || '/%'
  )
);

CREATE POLICY "Users can delete own avatar"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars'
  AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR name LIKE (auth.uid())::text || '/%'
  )
);

-- Keep public read access policy as-is:
-- CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
