-- Create user profiles table for persistent user data
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles
FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
FOR UPDATE USING (auth.uid() = user_id);

-- Create function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Create label assignments table
CREATE TABLE public.label_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'assigned',
  reviewer_comments TEXT,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on label_assignments
ALTER TABLE public.label_assignments ENABLE ROW LEVEL SECURITY;

-- RLS policies for label_assignments
CREATE POLICY "Admins can manage all assignments" ON public.label_assignments
FOR ALL USING (public.get_current_user_role() = 'admin');

CREATE POLICY "Reviewers can view their assignments" ON public.label_assignments
FOR SELECT USING (
  public.get_current_user_role() = 'reviewer' AND 
  reviewer_id = auth.uid()
);

CREATE POLICY "Reviewers can update their assignments" ON public.label_assignments
FOR UPDATE USING (
  public.get_current_user_role() = 'reviewer' AND 
  reviewer_id = auth.uid()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  email_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS policies for notifications
CREATE POLICY "Users can view their notifications" ON public.notifications
FOR SELECT USING (auth.uid() = recipient_id);

CREATE POLICY "Admins can create notifications" ON public.notifications
FOR INSERT WITH CHECK (public.get_current_user_role() = 'admin');

-- Add assignment fields to products table
ALTER TABLE public.products 
ADD COLUMN assigned_reviewer_id UUID REFERENCES public.profiles(user_id),
ADD COLUMN assigned_by UUID REFERENCES public.profiles(user_id),
ADD COLUMN assigned_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN reviewer_comments TEXT;

-- Update products RLS policies to allow admin access
CREATE POLICY "Admins can view all products" ON public.products
FOR SELECT USING (public.get_current_user_role() = 'admin');

CREATE POLICY "Admins can update all products" ON public.products
FOR UPDATE USING (public.get_current_user_role() = 'admin');

CREATE POLICY "Reviewers can view assigned products" ON public.products
FOR SELECT USING (
  public.get_current_user_role() = 'reviewer' AND 
  assigned_reviewer_id = auth.uid()
);

CREATE POLICY "Reviewers can update assigned products" ON public.products
FOR UPDATE USING (
  public.get_current_user_role() = 'reviewer' AND 
  assigned_reviewer_id = auth.uid()
);

-- Create trigger for updating timestamps
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_label_assignments_updated_at
BEFORE UPDATE ON public.label_assignments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();