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

interface ReviewNotificationRequest {
  user_email: string;
  user_name: string;
  product_name: string;
  decision: 'approved' | 'rejected';
  comments?: string;
  product_id: string;
  user_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_email, user_name, product_name, decision, comments, product_id, user_id }: ReviewNotificationRequest = await req.json();

    console.log('Sending review notification to:', user_email);

    const isApproved = decision === 'approved';
    
    // Note: Database notifications are handled automatically by triggers
    // This function focuses only on sending email notifications
    
    const statusColor = isApproved ? '#10b981' : '#ef4444';
    const statusText = isApproved ? 'Approved' : 'Rejected';

    const emailResponse = await resend.emails.send({
      from: "Label Review System <onboarding@resend.dev>",
      to: [user_email],
      subject: `Label Review Complete - ${statusText}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333; font-size: 24px; margin-bottom: 20px;">Label Review Complete</h1>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Hello ${user_name},
          </p>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Your submitted label has been reviewed. Here are the details:
          </p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${statusColor};">
            <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Review Results</h2>
            <p style="margin: 5px 0;"><strong>Product:</strong> ${product_name}</p>
            <p style="margin: 5px 0;"><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>
            ${comments ? `<p style="margin: 10px 0 5px 0;"><strong>Reviewer Comments:</strong></p>
            <p style="margin: 5px 0; padding: 10px; background-color: #fff; border-radius: 4px; border: 1px solid #e5e7eb;">${comments}</p>` : ''}
          </div>
          
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            ${isApproved ? 
              'Congratulations! Your label has been approved and is now compliant.' : 
              'Please review the feedback and make necessary adjustments before resubmitting.'
            }
          </p>
          
          <div style="margin: 30px 0;">
            <a href="${Deno.env.get('SITE_URL')}/dashboard" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
              View Your Dashboard
            </a>
          </div>
          
          <p style="color: #888; font-size: 14px; margin-top: 30px;">
            This is an automated notification from the Label Review System.
          </p>
        </div>
      `,
    });

    console.log("Review notification sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-review-notification function:", error);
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