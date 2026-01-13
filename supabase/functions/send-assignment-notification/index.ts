import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AssignmentNotificationRequest {
  reviewer_email: string;
  reviewer_name: string;
  product_name: string;
  industry: string;
  product_id: string;
  reviewer_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { reviewer_email, reviewer_name, product_name, industry, product_id, reviewer_id }: AssignmentNotificationRequest = await req.json();

    console.log('Sending assignment notification to:', reviewer_email);

    // Note: Database notifications are handled automatically by triggers
    // This function focuses only on sending email notifications

    const emailResponse = await resend.emails.send({
      from: "Label Review System <onboarding@resend.dev>",
      to: [reviewer_email],
      subject: "New Label Assignment - Review Required",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333; font-size: 24px; margin-bottom: 20px;">New Label Assignment</h1>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Hello ${reviewer_name},
          </p>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            You have been assigned a new label to review. Here are the details:
          </p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Product Details</h2>
            <p style="margin: 5px 0;"><strong>Product Name:</strong> ${product_name}</p>
            <p style="margin: 5px 0;"><strong>Industry:</strong> ${industry}</p>
          </div>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Please log in to the review system to access the label and complete your review.
          </p>
          
          <div style="margin: 30px 0;">
            <a href="${Deno.env.get('SITE_URL')}/reviewer" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
              Access Review Dashboard
            </a>
          </div>
          
          <p style="color: #888; font-size: 14px; margin-top: 30px;">
            This is an automated notification from the Label Review System.
          </p>
        </div>
      `,
    });

    console.log("Assignment notification sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-assignment-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);