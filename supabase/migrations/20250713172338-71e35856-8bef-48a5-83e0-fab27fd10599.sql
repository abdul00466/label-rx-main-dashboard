-- Create ai_config table to store configurable prompts and settings
CREATE TABLE public.ai_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  config_key TEXT NOT NULL UNIQUE,
  config_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_config ENABLE ROW LEVEL SECURITY;

-- Create policies for ai_config table
CREATE POLICY "Admins can manage AI config" 
ON public.ai_config 
FOR ALL 
USING (get_current_user_role() = 'admin');

-- Insert default prompt for label analysis
INSERT INTO public.ai_config (config_key, config_value, description) VALUES (
  'label_analysis_prompt',
  'Analyze this product label image and provide a detailed compliance report. Consider the following aspects:

1. **Label Legibility**: Assess if all text is clearly readable and properly sized
2. **Required Information**: Check if mandatory product information is present (ingredients, nutritional facts, warnings, etc.)
3. **Regulatory Compliance**: Evaluate compliance with food/product labeling regulations
4. **Claims Verification**: Review any health, nutritional, or marketing claims for accuracy
5. **Safety Warnings**: Ensure appropriate allergen warnings and safety information are included
6. **Branding Elements**: Check if branding elements are appropriate and not misleading

Please provide:
- An overall compliance score (1-10)
- Specific areas of concern or non-compliance
- Recommendations for improvement
- Summary of findings

Be thorough and specific in your analysis.',
  'Default prompt for AI-powered label analysis and compliance reporting'
);

-- Create trigger for updating timestamp
CREATE TRIGGER update_ai_config_updated_at
BEFORE UPDATE ON public.ai_config
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add ai_report column to products table to store AI-generated reports
ALTER TABLE public.products 
ADD COLUMN ai_report TEXT,
ADD COLUMN ai_generated_at TIMESTAMP WITH TIME ZONE;