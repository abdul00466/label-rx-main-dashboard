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
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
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

    // Create Supabase client using the anon key for user authentication
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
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

    // Parse request body to get plan, add-ons, and product ID
    const { plan, addOns, productId } = await req.json();
    logStep("Received payment data", { plan, addOns, productId });

    if (!plan) throw new Error("Plan is required");

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // Check if a Stripe customer record exists for this user
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Found existing customer", { customerId });
    } else {
      const newCustomer = await stripe.customers.create({
        email: user.email,
        name: `${user.email}`,
      });
      customerId = newCustomer.id;
      logStep("Created customer for checkout", { customerId });
    }

    // Build line items
    const lineItems = [];

    // Add main plan
    const planAmount = parseInt(plan.price.replace('$', '')) * 100; // Convert to cents
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: { 
          name: plan.title,
          description: `${plan.title} - ${plan.features.map(f => f.text).join(', ')}`
        },
        unit_amount: planAmount,
      },
      quantity: 1,
    });

    // Add selected add-ons
    if (addOns && addOns.length > 0) {
      for (const addOn of addOns) {
        const addOnAmount = parseInt(addOn.price.replace('+$', '')) * 100; // Convert to cents
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: { 
              name: addOn.title,
              description: addOn.description
            },
            unit_amount: addOnAmount,
          },
          quantity: 1,
        });
      }
    }

    logStep("Line items prepared", { lineItems: lineItems.length });

    // Check if the customer has existing payment methods
    const existingPaymentMethods = customerId ? await stripe.paymentMethods.list({
      customer: customerId,
      type: 'card',
      limit: 10,
    }) : { data: [] };
    
    logStep("Payment methods check", { 
      customerId, 
      paymentMethodCount: existingPaymentMethods.data.length,
      paymentMethods: existingPaymentMethods.data.map(pm => ({
        id: pm.id,
        brand: pm.card?.brand,
        last4: pm.card?.last4
      }))
    });

    const origin = req.headers.get("origin") || "http://localhost:3000";
    
    // Build dynamic success/cancel URLs with session and product info when available
    const successUrl = productId
      ? `${origin}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}&product_id=${productId}`
      : `${origin}/dashboard?payment=success`;
    const cancelUrl = productId
      ? `${origin}/dashboard?payment=cancelled&product_id=${productId}`
      : `${origin}/dashboard?payment=cancelled`;
    
    // Base session configuration
    const sessionOptions: any = {
      line_items: lineItems,
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      payment_intent_data: {
        setup_future_usage: 'off_session',
      },
      metadata: {
        user_id: user.id,
        plan_id: plan.id,
        add_on_ids: addOns ? addOns.map((a: any) => a.id).join(',') : '',
        product_id: productId || ''
      }
    };

    // Configure customer - this is key for showing saved payment methods
    if (customerId) {
      logStep("Setting customer for checkout", { 
        customerId, 
        paymentMethodCount: existingPaymentMethods.data.length 
      });
      sessionOptions.customer = customerId;
      // DON'T set customer_email when customer ID is provided
    } else {
      logStep("No customer found, using email");
      sessionOptions.customer_email = user.email;
    }

    // Create a one-time payment session
    const session = await stripe.checkout.sessions.create(sessionOptions);

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    // If productId provided, update the product with the session ID
    if (productId) {
      const supabaseService = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
        { auth: { persistSession: false } }
      );

      const { error: updateError } = await supabaseService
        .from('products')
        .update({ stripe_session_id: session.id })
        .eq('id', productId)
        .eq('user_id', user.id);

      if (updateError) {
        logStep("ERROR updating product with session ID", { error: updateError });
      } else {
        logStep("Product updated with session ID", { productId, sessionId: session.id });
      }
    }

    return new Response(JSON.stringify({ 
      url: session.url, 
      sessionId: session.id,
      productId 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});