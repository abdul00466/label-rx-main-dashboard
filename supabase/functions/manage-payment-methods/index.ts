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
  console.log(`[MANAGE-PAYMENT-METHODS] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    // Initialize Supabase client with the service role key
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

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });
    const { action, paymentMethodId } = await req.json();

    // Find or create Stripe customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId = customers.data[0]?.id;
    if (!customerId) {
      if (action === "list") {
        logStep("No customer found for list action, returning empty methods");
      } else {
        const newCustomer = await stripe.customers.create({
          email: user.email,
          name: `${user.email}`,
        });
        customerId = newCustomer.id;
        logStep("Created new Stripe customer", { customerId });
      }
    } else {
      logStep("Found existing Stripe customer", { customerId });
    }

    switch (action) {
      case "list":
        // List all payment methods for the customer
        if (!customerId) {
          logStep("No customer found, returning empty payment methods");
          return new Response(JSON.stringify({ paymentMethods: [] }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 200,
          });
        }
        const paymentMethods = await stripe.paymentMethods.list({
          customer: customerId,
          type: "card",
        });
        logStep("Retrieved payment methods", { count: paymentMethods.data.length });

        return new Response(JSON.stringify({ paymentMethods: paymentMethods.data }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });

      case "delete":
        if (!paymentMethodId) throw new Error("Payment method ID is required for deletion");
        
        // Detach the payment method from the customer
        await stripe.paymentMethods.detach(paymentMethodId);
        logStep("Payment method deleted", { paymentMethodId });

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });

      case "set-default":
        if (!paymentMethodId) throw new Error("Payment method ID is required to set as default");
        
        // Update customer's default payment method
        await stripe.customers.update(customerId, {
          invoice_settings: {
            default_payment_method: paymentMethodId,
          },
        });
        logStep("Set default payment method", { paymentMethodId });

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });

      case "create-setup-intent":
        // Create a setup intent for adding a new payment method
        const setupIntent = await stripe.setupIntents.create({
          customer: customerId,
          payment_method_types: ["card"],
          usage: "off_session",
        });
        logStep("Setup intent created", { setupIntentId: setupIntent.id });

        return new Response(JSON.stringify({ 
          clientSecret: setupIntent.client_secret,
          setupIntentId: setupIntent.id 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });

      default:
        throw new Error("Invalid action specified");
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in manage-payment-methods", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});