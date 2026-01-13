-- Create products table for storing user uploaded labels
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  label_image_url TEXT,
  label_image_name TEXT,
  status TEXT NOT NULL DEFAULT 'waiting-review' CHECK (status IN ('waiting-review', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own products" 
ON public.products 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own products" 
ON public.products 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own products" 
ON public.products 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own products" 
ON public.products 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for label images
INSERT INTO storage.buckets (id, name, public) VALUES ('product-labels', 'product-labels', true);

-- Create storage policies for label images
CREATE POLICY "Users can view all label images" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'product-labels');

CREATE POLICY "Users can upload their own label images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'product-labels' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own label images" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'product-labels' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own label images" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'product-labels' AND auth.uid()::text = (storage.foldername(name))[1]);