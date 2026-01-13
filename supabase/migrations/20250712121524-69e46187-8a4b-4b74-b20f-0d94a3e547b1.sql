-- Update existing assignments from 'under-review' to 'assigned' status to fix the status mismatch
UPDATE products 
SET status = 'assigned' 
WHERE status = 'under-review' 
AND assigned_reviewer_id IS NOT NULL;

-- Also update the label_assignments table for consistency
UPDATE label_assignments 
SET status = 'assigned' 
WHERE status = 'under-review';