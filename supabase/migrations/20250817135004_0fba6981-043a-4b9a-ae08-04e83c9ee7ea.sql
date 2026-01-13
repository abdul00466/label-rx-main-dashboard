-- Add payment status tracking columns to products table
ALTER TABLE public.products 
ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN stripe_session_id TEXT;

-- Add check constraint for payment_status values
ALTER TABLE public.products 
ADD CONSTRAINT products_payment_status_check 
CHECK (payment_status IN ('pending', 'completed', 'failed', 'cancelled'));

-- Update RLS policies to exclude unpaid products from reviewer views
DROP POLICY IF EXISTS "Reviewers can view assigned products" ON public.products;
CREATE POLICY "Reviewers can view assigned products" ON public.products
FOR SELECT 
USING (
  (get_current_user_role() = 'reviewer'::text) 
  AND (assigned_reviewer_id = auth.uid()) 
  AND (payment_status = 'completed')
);

-- Update RLS policy for admins to see payment status
DROP POLICY IF EXISTS "Admins can view all products" ON public.products;
CREATE POLICY "Admins can view all products" ON public.products
FOR SELECT 
USING (get_current_user_role() = 'admin'::text);

-- Update the status trigger to only notify when payment is completed
DROP TRIGGER IF EXISTS handle_product_status_change_trigger ON public.products;

CREATE OR REPLACE FUNCTION public.handle_product_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  notification_type text;
  notification_title text;
  notification_message text;
  recipient_user_id uuid;
  recipient_exists boolean;
BEGIN
  -- Only process notifications for products with completed payments
  IF NEW.payment_status != 'completed' THEN
    RETURN NEW;
  END IF;

  -- Handle different status changes
  CASE NEW.status
    WHEN 'approved' THEN
      notification_type := 'success';
      notification_title := 'Product Approved';
      notification_message := 'Your product "' || NEW.product_name || '" has been approved';
      recipient_user_id := NEW.user_id;
    WHEN 'rejected' THEN
      notification_type := 'error';
      notification_title := 'Product Rejected';
      notification_message := 'Your product "' || NEW.product_name || '" has been rejected';
      recipient_user_id := NEW.user_id;
    WHEN 'assigned' THEN
      notification_type := 'info';
      notification_title := 'Product Assigned for Review';
      notification_message := 'Product "' || NEW.product_name || '" has been assigned to you for review';
      recipient_user_id := NEW.assigned_reviewer_id;
    WHEN 'waiting-review' THEN
      -- Notify admin when new product is submitted with completed payment
      notification_type := 'info';
      notification_title := 'New Product Submitted';
      notification_message := 'A new product "' || NEW.product_name || '" has been submitted for review';
      -- We'll insert notifications for all admins in a separate query
    ELSE
      RETURN NEW;
  END CASE;

  -- Insert notification for specific recipient (only if recipient profile exists)
  IF recipient_user_id IS NOT NULL THEN
    -- Check if recipient profile exists
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE user_id = recipient_user_id) INTO recipient_exists;
    
    IF recipient_exists THEN
      INSERT INTO public.notifications (
        recipient_id,
        type,
        title,
        message,
        email_data
      ) VALUES (
        recipient_user_id,
        notification_type,
        notification_title,
        notification_message,
        jsonb_build_object(
          'product_id', NEW.id,
          'product_name', NEW.product_name,
          'status', NEW.status
        )
      );
    ELSE
      -- Log that we skipped notification due to missing profile
      RAISE NOTICE 'Skipped notification for user % - profile does not exist', recipient_user_id;
    END IF;
  END IF;

  -- Notify all admins for new submissions (only for existing profiles and completed payments)
  IF NEW.status = 'waiting-review' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.payment_status = 'completed' THEN
    INSERT INTO public.notifications (recipient_id, type, title, message, email_data)
    SELECT 
      p.user_id,
      'info',
      'New Product Submitted',
      'A new product "' || NEW.product_name || '" has been submitted for review',
      jsonb_build_object(
        'product_id', NEW.id,
        'product_name', NEW.product_name,
        'status', NEW.status
      )
    FROM public.profiles p
    WHERE p.role = 'admin';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER handle_product_status_change_trigger
AFTER UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.handle_product_status_change();