-- Step 1: Clean up existing duplicate notifications
-- Keep only the earliest notification from each duplicate group
WITH duplicate_groups AS (
  SELECT 
    recipient_id,
    type,
    title,
    message,
    COALESCE(email_data->>'product_id', '') as product_id,
    MIN(created_at) as earliest_created_at,
    COUNT(*) as duplicate_count
  FROM public.notifications
  GROUP BY recipient_id, type, title, message, COALESCE(email_data->>'product_id', '')
  HAVING COUNT(*) > 1
),
notifications_to_delete AS (
  SELECT n.id
  FROM public.notifications n
  INNER JOIN duplicate_groups dg ON (
    n.recipient_id = dg.recipient_id AND
    n.type = dg.type AND
    n.title = dg.title AND
    n.message = dg.message AND
    COALESCE(n.email_data->>'product_id', '') = dg.product_id AND
    n.created_at > dg.earliest_created_at
  )
)
DELETE FROM public.notifications 
WHERE id IN (SELECT id FROM notifications_to_delete);

-- Step 2: Add unique constraint to prevent future duplicates
-- Create a partial unique index on the combination of fields that make a notification unique
CREATE UNIQUE INDEX idx_notifications_unique_content 
ON public.notifications (
  recipient_id, 
  type, 
  title, 
  message, 
  COALESCE(email_data->>'product_id', '')
);

-- Step 3: Add comment for documentation
COMMENT ON INDEX idx_notifications_unique_content IS 
'Prevents duplicate notifications for the same recipient with identical content';