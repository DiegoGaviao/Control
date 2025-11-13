import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  notification_type: 'past_due' | 'upcoming_renewal' | 'trial_ending' | 'custom';
  therapist_ids?: string[];
  custom_subject?: string;
  custom_template?: string;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { notification_type, therapist_ids, custom_subject, custom_template }: NotificationRequest = await req.json();

    console.log(`Processing bulk notifications: ${notification_type}`);

    // Buscar configuração de notificação
    let template = custom_template;
    let subject = custom_subject || 'Atualização - Ordini';

    if (!custom_template) {
      const { data: settings } = await supabase
        .from('admin_notification_settings')
        .select('*')
        .eq('notification_type', notification_type)
        .eq('enabled', true)
        .single();

      if (!settings) {
        console.log('Notification type is disabled or not found');
        return new Response(
          JSON.stringify({ message: 'Notification type disabled' }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      template = settings.email_template;
    }

    // Buscar terapeutas para notificar
    let query = supabase
      .from('therapists')
      .select('id, name, email')
      .eq('active', true);

    if (therapist_ids && therapist_ids.length > 0) {
      query = query.in('id', therapist_ids);
    }

    const { data: therapists, error: therapistsError } = await query;

    if (therapistsError) throw therapistsError;

    if (!therapists || therapists.length === 0) {
      console.log('No therapists to notify');
      return new Response(
        JSON.stringify({ message: 'No therapists found' }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Buscar subscriptions se necessário
    let subscriptionsMap: Record<string, any> = {};
    if (notification_type !== 'custom') {
      const { data: subs } = await supabase
        .from('subscriptions')
        .select('*')
        .in('therapist_id', therapists.map(t => t.id));

      if (subs) {
        subscriptionsMap = Object.fromEntries(
          subs.map(s => [s.therapist_id, s])
        );
      }
    }

    // Enviar emails
    const results = {
      sent: 0,
      failed: 0,
      errors: [] as string[],
    };

    for (const therapist of therapists) {
      try {
        const subscription = subscriptionsMap[therapist.id];
        
        // Substituir placeholders
        let emailContent = template || '';
        emailContent = emailContent.replace(/{therapist_name}/g, therapist.name);
        
        if (subscription) {
          emailContent = emailContent.replace(/{amount}/g, subscription.amount?.toFixed(2) || '0.00');
          emailContent = emailContent.replace(/{plan_name}/g, subscription.plan_name || 'N/A');
          
          if (subscription.next_billing_at) {
            const nextBilling = new Date(subscription.next_billing_at);
            const daysUntil = Math.ceil((nextBilling.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            emailContent = emailContent.replace(/{days_until}/g, daysUntil.toString());
            emailContent = emailContent.replace(/{renewal_date}/g, nextBilling.toLocaleDateString('pt-BR'));
            emailContent = emailContent.replace(/{due_date}/g, nextBilling.toLocaleDateString('pt-BR'));
          }
        }

        // Enviar email
        await resend.emails.send({
          from: "Ordini <onboarding@resend.dev>",
          to: [therapist.email],
          subject: subject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #0A4D5C, #4FB8A8); padding: 20px; text-align: center;">
                <h1 style="color: white; margin: 0;">Ordini</h1>
              </div>
              <div style="padding: 30px; background: #f9f9f9;">
                <div style="white-space: pre-line; color: #333; line-height: 1.6;">
                  ${emailContent}
                </div>
              </div>
              <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
                <p>Este é um email automático, por favor não responda.</p>
              </div>
            </div>
          `,
        });

        console.log(`Email sent to: ${therapist.email}`);
        results.sent++;

        // Log de notificação
        await supabase.from('notification_log').insert({
          therapist_id: therapist.id,
          notification_type,
          channel: 'email',
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

      } catch (error) {
        console.error(`Failed to send email to ${therapist.email}:`, error);
        results.failed++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        results.errors.push(`${therapist.email}: ${errorMessage}`);

        // Log de erro
        await supabase.from('notification_log').insert({
          therapist_id: therapist.id,
          notification_type,
          channel: 'email',
          status: 'failed',
          error_message: errorMessage,
        });
      }
    }

    console.log(`Bulk notifications completed: ${results.sent} sent, ${results.failed} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        ...results,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("Error in send-bulk-notifications:", error);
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
