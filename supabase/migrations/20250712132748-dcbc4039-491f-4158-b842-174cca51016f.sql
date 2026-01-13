-- Update the notification trigger to be more robust
-- It should only create notifications if the recipient profile exists

CREATE OR REPLACE FUNCTION public.handle_product_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  notification_type text;
  notification_title text;
  notification_message text;
  recipient_user_id uuid;
  recipient_exists boolean;
BEGIN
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
      -- Notify admin when new product is submitted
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

  -- Notify all admins for new submissions (only for existing profiles)
  IF NEW.status = 'waiting-review' AND OLD.status IS DISTINCT FROM NEW.status THEN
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
$$;