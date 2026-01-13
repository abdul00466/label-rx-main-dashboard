-- Create notification trigger function for product status changes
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

  -- Insert notification for specific recipient
  IF recipient_user_id IS NOT NULL THEN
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
  END IF;

  -- Notify all admins for new submissions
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

-- Create trigger for product status changes
DROP TRIGGER IF EXISTS product_status_change_notification ON public.products;
CREATE TRIGGER product_status_change_notification
  AFTER UPDATE ON public.products
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.handle_product_status_change();

-- Create notification trigger function for new product submissions
CREATE OR REPLACE FUNCTION public.handle_new_product_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Notify all admins about new product submission
  INSERT INTO public.notifications (recipient_id, type, title, message, email_data)
  SELECT 
    p.user_id,
    'info',
    'New Product Submitted',
    'A new product "' || NEW.product_name || '" has been submitted for review',
    jsonb_build_object(
      'product_id', NEW.id,
      'product_name', NEW.product_name,
      'status', NEW.status,
      'industry', NEW.industry
    )
  FROM public.profiles p
  WHERE p.role = 'admin';

  RETURN NEW;
END;
$$;

-- Create trigger for new product submissions
DROP TRIGGER IF EXISTS new_product_submission_notification ON public.products;
CREATE TRIGGER new_product_submission_notification
  AFTER INSERT ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_product_submission();

-- Add RLS policy to allow users to update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = recipient_id);

-- Enable realtime for notifications table
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
INSERT INTO supabase_realtime.objects (object_type, object_id) 
VALUES ('table', 'notifications')
ON CONFLICT DO NOTHING;