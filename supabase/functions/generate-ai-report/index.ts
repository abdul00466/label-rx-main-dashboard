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

  console.log('=== AI Report Generation Started ===');

  try {
    const { productId } = await req.json();
    console.log('Product ID received:', productId);

    if (!productId) {
      throw new Error('Product ID is required');
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    console.log('Supabase client initialized');

    // Get the product and AI configuration
    const [productResult, configResult] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single(),
      supabase
        .from('ai_config')
        .select('config_value')
        .eq('config_key', 'label_analysis_prompt')
        .single()
    ]);

    console.log('Database queries completed');
    console.log('Product found:', !!productResult.data);
    console.log('Config found:', !!configResult.data);

    if (productResult.error) {
      console.error('Product fetch error:', productResult.error);
      throw new Error(`Failed to fetch product: ${productResult.error.message}`);
    }

    if (configResult.error) {
      console.error('Config fetch error:', configResult.error);
      throw new Error(`Failed to fetch AI config: ${configResult.error.message}`);
    }

    const product = productResult.data;
    const prompt = configResult.data.config_value;
    
    // Get OpenAI API key from Supabase secrets
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

    console.log('Product name:', product.product_name);
    console.log('Has label image:', !!product.label_image_url);
    console.log('Has API key:', !!openAIApiKey);
    console.log('API key length:', openAIApiKey?.length || 0);
    console.log('Prompt length:', prompt?.length || 0);

    if (!product.label_image_url) {
      throw new Error('No label image found for this product');
    }

    // Validate API key
    if (!openAIApiKey || openAIApiKey.trim() === '') {
      throw new Error('OpenAI API key not configured. Please set up your API key in Admin → Gen AI Configuration, then update the OPENAI_API_KEY secret in your Supabase dashboard.');
    }

    console.log('Generating AI report for product:', product.product_name);

    // Call OpenAI Vision API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Product: ${product.product_name}\nIndustry: ${product.industry}\n\n${prompt}`
              },
              {
                type: 'image_url',
                image_url: {
                  url: product.label_image_url
                }
              }
            ]
          }
        ],
        max_tokens: 1500
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const aiReport = data.choices[0].message.content;

    console.log('AI report generated successfully');

    // Update the product with the AI report
    const { error: updateError } = await supabase
      .from('products')
      .update({
        ai_report: aiReport,
        ai_generated_at: new Date().toISOString()
      })
      .eq('id', productId);

    if (updateError) {
      console.error('Error updating product with AI report:', updateError);
      throw new Error(`Failed to save AI report: ${updateError.message}`);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      report: aiReport 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-ai-report function:', error);
    return new Response(JSON.stringify({ 
      error: error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});