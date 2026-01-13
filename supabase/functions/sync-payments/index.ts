import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper logging function for debugging
const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SYNC-PAYMENTS] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep('Function started');

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) throw new Error('STRIPE_SECRET_KEY is not set');
    logStep('Stripe key verified');

    // Service role client for DB writes
    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    // Use anon client to validate the user token
    const supabaseAnon = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header provided');
    const token = authHeader.replace('Bearer ', '');

    const { data: userData, error: userError } = await supabaseAnon.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error('User not authenticated or email not available');
    logStep('User authenticated', { userId: user.id, email: user.email });

    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' });

    // Find Stripe customer by email
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    if (customers.data.length === 0) {
      logStep('No Stripe customer found for user');
      return new Response(JSON.stringify({ updated: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep('Found Stripe customer', { customerId });

    // Fetch recent checkout sessions for the customer
    const sessions = await stripe.checkout.sessions.list({ customer: customerId, limit: 20 });
    logStep('Fetched sessions', { count: sessions.data.length });

    let updated = 0;

    for (const session of sessions.data) {
      const isPaid = session.payment_status === 'paid' && session.status === 'complete';
      const productId = session.metadata?.product_id;

      if (!isPaid || !productId) continue;

      logStep('Reconciling session', { sessionId: session.id, productId });

      const { data: product, error: fetchError } = await supabaseService
        .from('products')
        .select('id, user_id, payment_status, status, stripe_session_id')
        .eq('id', productId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchError) {
        logStep('ERROR fetching product', { message: fetchError.message });
        continue;
      }

      if (!product) {
        logStep('Product not found for reconciliation', { productId });
        continue;
      }

      if (product.payment_status !== 'completed' || !product.stripe_session_id) {
        const { error: updateError } = await supabaseService
          .from('products')
          .update({
            payment_status: 'completed',
            status: 'waiting-review',
            stripe_session_id: session.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', productId)
          .eq('user_id', user.id);

        if (updateError) {
          logStep('ERROR updating product during sync', { message: updateError.message });
        } else {
          updated += 1;
          logStep('Product updated to completed', { productId });
        }
      }
    }

    return new Response(JSON.stringify({ updated }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logStep('ERROR in sync-payments', { message });
    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
