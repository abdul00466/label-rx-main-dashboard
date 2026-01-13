import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authenticated user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      throw new Error('Admin access required');
    }

    if (req.method === 'GET') {
      // Check if API key exists (without returning the actual key)
      const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
      
      return new Response(JSON.stringify({ 
        hasApiKey: !!openAIApiKey,
        keyLength: openAIApiKey ? openAIApiKey.length : 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'POST') {
      const { apiKey } = await req.json();
      
      if (!apiKey || !apiKey.trim()) {
        throw new Error('API key is required');
      }

      // Validate API key format
      if (!apiKey.startsWith('sk-') || apiKey.length < 20) {
        throw new Error('Invalid API key format. OpenAI API keys should start with "sk-" and be at least 20 characters long.');
      }

      // Test the API key by making a simple request to OpenAI
      try {
        const testResponse = await fetch('https://api.openai.com/v1/models', {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          },
        });

        if (!testResponse.ok) {
          const errorData = await testResponse.json().catch(() => ({}));
          throw new Error(`Invalid API key: ${errorData.error?.message || 'Authentication failed'}`);
        }

        console.log('API key validated successfully');
      } catch (validationError) {
        console.error('API key validation failed:', validationError);
        throw new Error(`API key validation failed: ${validationError.message}`);
      }
      
      // Note: In a production environment, you would update the secret through
      // Supabase's Management API. For now, we validate the key and provide instructions.
      return new Response(JSON.stringify({ 
        success: true,
        message: 'API key validated successfully! Now please update the OPENAI_API_KEY secret in your Supabase dashboard (Project Settings → Edge Functions → Manage secrets) with this validated key.',
        validated: true
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error('Method not allowed');

  } catch (error) {
    console.error('Error in manage-openai-key function:', error);
    return new Response(JSON.stringify({ 
      error: error.message 
    }), {
      status: error.message === 'Unauthorized' || error.message === 'Admin access required' ? 403 : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});