import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("🔔 Starting session reminders job...");
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get sessions scheduled in the next 24 hours
    const tomorrow = new Date();
    tomorrow.setHours(tomorrow.getHours() + 24);
    const now = new Date();

    const { data: upcomingSessions, error: sessionsError } = await supabase
      .from("sessions")
      .select(`
        id,
        scheduled_at,
        duration_minutes,
        therapist_id,
        patient_id,
        therapists (name, email, phone),
        patients (name, email, phone)
      `)
      .eq("status", "scheduled")
      .gte("scheduled_at", now.toISOString())
      .lte("scheduled_at", tomorrow.toISOString());

    if (sessionsError) {
      console.error("❌ Error fetching sessions:", sessionsError);
      throw sessionsError;
    }

    console.log(`📋 Found ${upcomingSessions?.length || 0} upcoming sessions`);

    let successCount = 0;
    let errorCount = 0;

    for (const session of upcomingSessions || []) {
      try {
        // Check if reminder was already sent
        const { data: existingLog } = await supabase
          .from("notification_log")
          .select("id")
          .eq("session_id", session.id)
          .eq("notification_type", "session_reminder")
          .eq("status", "sent")
          .maybeSingle();

        if (existingLog) {
          console.log(`⏭️  Reminder already sent for session ${session.id}`);
          continue;
        }

        // Get reminder settings
        const { data: settings } = await supabase
          .from("reminder_settings")
          .select("*")
          .eq("therapist_id", session.therapist_id)
          .maybeSingle();

        if (!settings?.email_enabled) {
          console.log(`📧 Email reminders disabled for therapist ${session.therapist_id}`);
          continue;
        }

        const scheduledDate = new Date(session.scheduled_at);
        const formattedDate = scheduledDate.toLocaleDateString("pt-BR");
        const formattedTime = scheduledDate.toLocaleTimeString("pt-BR", { 
          hour: "2-digit", 
          minute: "2-digit" 
        });

        const therapistName = (session.therapists as any)?.[0]?.name || "Terapeuta";
        const patientEmail = (session.patients as any)?.[0]?.email;

        if (!patientEmail) {
          console.log(`⚠️  No email for patient in session ${session.id}`);
          continue;
        }

        // Send email
        const customMessage = settings.custom_message || 
          `Você tem uma sessão agendada em ${formattedDate} às ${formattedTime}.`;

        const { data: emailData, error: emailError } = await resend.emails.send({
          from: "Ordini <onboarding@resend.dev>",
          to: [patientEmail],
          subject: `Lembrete: Sessão com ${therapistName}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #4F46E5;">Lembrete de Sessão</h2>
              <p>Olá <strong>${(session.patients as any)?.[0]?.name}</strong>,</p>
              <p>${customMessage}</p>
              <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 5px 0;"><strong>Terapeuta:</strong> ${therapistName}</p>
                <p style="margin: 5px 0;"><strong>Data:</strong> ${formattedDate}</p>
                <p style="margin: 5px 0;"><strong>Horário:</strong> ${formattedTime}</p>
                <p style="margin: 5px 0;"><strong>Duração:</strong> ${session.duration_minutes} minutos</p>
              </div>
              <p>Até breve!</p>
              <p style="color: #6B7280; font-size: 12px;">Este é um lembrete automático. Não responda este email.</p>
            </div>
          `,
        });

        if (emailError) {
          console.error(`❌ Error sending email for session ${session.id}:`, emailError);
          
          await supabase.from("notification_log").insert({
            therapist_id: session.therapist_id,
            patient_id: session.patient_id,
            session_id: session.id,
            notification_type: "session_reminder",
            channel: "email",
            status: "failed",
            error_message: emailError.message,
          });
          
          errorCount++;
          continue;
        }

        // Log successful notification
        await supabase.from("notification_log").insert({
          therapist_id: session.therapist_id,
          patient_id: session.patient_id,
          session_id: session.id,
          notification_type: "session_reminder",
          channel: "email",
          status: "sent",
          sent_at: new Date().toISOString(),
        });

        console.log(`✅ Reminder sent for session ${session.id} to ${patientEmail}`);
        successCount++;

      } catch (error) {
        console.error(`❌ Error processing session ${session.id}:`, error);
        errorCount++;
      }
    }

    console.log(`✨ Reminders job completed: ${successCount} sent, ${errorCount} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        errors: errorCount,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error("❌ Fatal error in send-session-reminders:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
