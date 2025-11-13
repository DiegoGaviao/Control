import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.0";
import { Resend } from "npm:resend@4.0.0";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import React from "npm:react@18.3.1";
import { SubscriptionReminderEmail } from "./_templates/subscription-reminder.tsx";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const now = new Date();
    const threeDaysBefore = new Date(now);
    threeDaysBefore.setDate(now.getDate() + 3);
    
    const threeDaysAfter = new Date(now);
    threeDaysAfter.setDate(now.getDate() - 3);

    console.log("Checking subscriptions for reminders...", {
      now: now.toISOString(),
      threeDaysBefore: threeDaysBefore.toISOString(),
      threeDaysAfter: threeDaysAfter.toISOString(),
    });

    // Get subscriptions that need reminders
    const { data: subscriptions, error: subsError } = await supabase
      .from("subscriptions")
      .select(`
        *,
        therapists (
          name,
          email
        ),
        plans (
          name,
          price
        )
      `)
      .in("status", ["active", "past_due"])
      .not("next_billing_at", "is", null);

    if (subsError) {
      console.error("Error fetching subscriptions:", subsError);
      throw subsError;
    }

    console.log(`Found ${subscriptions?.length || 0} subscriptions to check`);

    const emailsSent = [];
    const errors = [];

    for (const subscription of subscriptions || []) {
      try {
        const nextBilling = new Date(subscription.next_billing_at);
        const therapist = subscription.therapists;
        const plan = subscription.plans;

        if (!therapist?.email) {
          console.log(`Skipping subscription ${subscription.id} - no therapist email`);
          continue;
        }

        let reminderType: "before" | "due" | "overdue" | null = null;
        let daysUntilDue = 0;

        // Check if it's 3 days before (within a 12-hour window)
        const daysDiff = Math.floor((nextBilling.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysDiff === 3) {
          reminderType = "before";
          daysUntilDue = 3;
        } else if (daysDiff === 0) {
          reminderType = "due";
          daysUntilDue = 0;
        } else if (daysDiff === -3 && subscription.status === "past_due") {
          reminderType = "overdue";
          daysUntilDue = -3;
        }

        if (!reminderType) {
          continue;
        }

        console.log(`Sending ${reminderType} reminder to ${therapist.email} for subscription ${subscription.id}`);

        // Check if we already sent this type of reminder recently (last 12 hours)
        const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);
        const { data: recentLog } = await supabase
          .from("notification_log")
          .select("*")
          .eq("therapist_id", subscription.therapist_id)
          .eq("notification_type", `subscription_${reminderType}`)
          .gte("created_at", twelveHoursAgo.toISOString())
          .maybeSingle();

        if (recentLog) {
          console.log(`Already sent ${reminderType} reminder recently, skipping`);
          continue;
        }

        // Render email template
        const html = await renderAsync(
          React.createElement(SubscriptionReminderEmail, {
            therapistName: therapist.name,
            planName: plan?.name || "Plano",
            amount: plan?.price || subscription.amount || 0,
            dueDate: nextBilling,
            reminderType,
            daysUntilDue,
          })
        );

        const subject = 
          reminderType === "before" ? "⏰ Sua assinatura vence em 3 dias" :
          reminderType === "due" ? "💳 Sua assinatura vence hoje" :
          "⚠️ Sua assinatura está vencida - Acesso será suspenso";

        // Send email
        const { data: emailData, error: emailError } = await resend.emails.send({
          from: "Ordini <onboarding@resend.dev>",
          to: [therapist.email],
          subject,
          html,
        });

        if (emailError) {
          console.error("Error sending email:", emailError);
          errors.push({ subscription: subscription.id, error: emailError });
          
          // Log error
          await supabase.from("notification_log").insert({
            therapist_id: subscription.therapist_id,
            notification_type: `subscription_${reminderType}`,
            channel: "email",
            status: "failed",
            error_message: emailError.message,
          });
        } else {
          console.log("Email sent successfully:", emailData);
          emailsSent.push({ subscription: subscription.id, type: reminderType, email: therapist.email });
          
          // Log success
          await supabase.from("notification_log").insert({
            therapist_id: subscription.therapist_id,
            notification_type: `subscription_${reminderType}`,
            channel: "email",
            status: "sent",
            sent_at: now.toISOString(),
          });
        }

        // Update subscription status if overdue
        if (reminderType === "overdue") {
          console.log(`Suspending subscription ${subscription.id}`);
          await supabase
            .from("subscriptions")
            .update({ status: "canceled" })
            .eq("id", subscription.id);
        }

      } catch (error) {
        console.error(`Error processing subscription ${subscription.id}:`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        errors.push({ subscription: subscription.id, error: errorMessage });
      }
    }

    const response = {
      success: true,
      checked: subscriptions?.length || 0,
      sent: emailsSent.length,
      errors: errors.length,
      details: {
        sent: emailsSent,
        errors,
      },
    };

    console.log("Reminder job completed:", response);

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Fatal error in send-subscription-reminders:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
