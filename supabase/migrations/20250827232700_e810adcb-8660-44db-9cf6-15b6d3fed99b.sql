-- Fix notification duplication issue

-- 1. Remove the duplicate trigger
DROP TRIGGER IF EXISTS handle_product_status_change_trigger ON products;

-- 2. Clean up existing duplicate notifications
-- Keep the earliest notification of each duplicate set and delete the rest  
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY recipient_id, title, message, type, created_at 
      ORDER BY id
    ) as rn
  FROM notifications
),
to_delete AS (
  SELECT id 
  FROM duplicates 
  WHERE rn > 1
)
DELETE FROM notifications 
WHERE id IN (SELECT id FROM to_delete);

-- 3. Verify we still have the correct trigger in place
-- (The product_status_change_notification trigger should remain)