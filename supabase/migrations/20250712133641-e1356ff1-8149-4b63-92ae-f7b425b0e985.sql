-- Add is_read column to notifications table
ALTER TABLE public.notifications 
ADD COLUMN is_read BOOLEAN NOT NULL DEFAULT false;

-- Create index for better performance on read status queries
CREATE INDEX idx_notifications_is_read ON public.notifications(recipient_id, is_read);