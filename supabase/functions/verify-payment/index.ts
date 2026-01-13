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
  console.log(`[VERIFY-PAYMENT] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    // Create Supabase client using service role key for writes
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Parse request body to get session ID
    const { sessionId, productId } = await req.json();
    logStep("Received verification request", { sessionId, productId });

    if (!sessionId) throw new Error("Session ID is required");

    // Initialize Stripe and retrieve session
    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    logStep("Retrieved Stripe session", { 
      sessionId: session.id, 
      paymentStatus: session.payment_status,
      status: session.status 
    });

    // Determine payment status based on Stripe session
    let paymentStatus = 'pending';
    if (session.payment_status === 'paid' && session.status === 'complete') {
      paymentStatus = 'completed';
    } else if (session.status === 'expired') {
      paymentStatus = 'failed';
    }

    logStep("Determined payment status", { paymentStatus });

    // Update product with payment status
    let updateData: any = {
      payment_status: paymentStatus,
      stripe_session_id: sessionId,
      updated_at: new Date().toISOString()
    };

    // If payment is completed, also update status to waiting-review
    if (paymentStatus === 'completed') {
      updateData.status = 'waiting-review';
    }

    const { data: updatedProduct, error: updateError } = await supabaseClient
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .eq('user_id', user.id) // Ensure user can only update their own products
      .select()
      .single();

    if (updateError) {
      logStep("ERROR updating product", { error: updateError });
      throw new Error(`Failed to update product: ${updateError.message}`);
    }

    logStep("Product updated successfully", { 
      productId, 
      paymentStatus, 
      status: updatedProduct.status 
    });

    return new Response(JSON.stringify({ 
      success: true,
      paymentStatus,
      productStatus: updatedProduct.status,
      productId 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in verify-payment", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});