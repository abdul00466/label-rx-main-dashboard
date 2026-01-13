-- Remove the old openai_api_key entry from ai_config table since we now use Supabase secrets
DELETE FROM public.ai_config 
WHERE config_key = 'openai_api_key';