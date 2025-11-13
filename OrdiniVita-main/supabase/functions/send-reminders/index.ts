import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

    // Buscar sessões agendadas nas próximas 24h
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString();
    
    const now = new Date().toISOString();

    const { data: sessions, error: sessionsError } = await supabase
      .from('sessions')
      .select(`
        *,
        patients(name, email),
        therapists(name, email, email_reminder_template)
      `)
      .eq('status', 'scheduled')
      .gte('scheduled_at', now)
      .lte('scheduled_at', tomorrowStr);

    if (sessionsError) {
      throw sessionsError;
    }

    console.log(`Found ${sessions?.length || 0} sessions to send reminders`);

    // Buscar configurações de lembretes por terapeuta
    const therapistIds = [...new Set(sessions?.map(s => s.therapist_id) || [])];
    const { data: reminderSettings } = await supabase
      .from('reminder_settings')
      .select('*')
      .in('therapist_id', therapistIds);

    const settingsMap = new Map(reminderSettings?.map(s => [s.therapist_id, s]) || []);

    let sent = 0;
    let failed = 0;

    for (const session of sessions || []) {
      const settings = settingsMap.get(session.therapist_id);
      
      // Se email está desabilitado, pular
      if (settings && !settings.email_enabled) {
        continue;
      }

      // Se não tem email do paciente, pular
      if (!session.patients.email) {
        continue;
      }

      try {
        const sessionDate = new Date(session.scheduled_at);
        const message = settings?.custom_message || `Olá ${session.patients.name}, lembramos da sua consulta amanhã às ${sessionDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`;

        const { error: emailError } = await resend.emails.send({
          from: 'Lembrete de Consulta <onboarding@resend.dev>',
          to: [session.patients.email],
          subject: 'Lembrete: Consulta Agendada',
          html: `
            <h2>Lembrete de Consulta</h2>
            <p>${message}</p>
            <p><strong>Data:</strong> ${sessionDate.toLocaleDateString('pt-BR')}</p>
            <p><strong>Horário:</strong> ${sessionDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
            <p><strong>Terapeuta:</strong> ${session.therapists.name}</p>
            <br>
            <p>Até breve!</p>
          `,
        });

        if (emailError) {
          throw emailError;
        }

        // Registrar no log
        await supabase.from('notification_log').insert({
          therapist_id: session.therapist_id,
          patient_id: session.patient_id,
          session_id: session.id,
          notification_type: 'session_reminder',
          channel: 'email',
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

        sent++;
        console.log(`Reminder sent for session ${session.id}`);
      } catch (error) {
        failed++;
        console.error(`Failed to send reminder for session ${session.id}:`, error);
        
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        // Registrar erro no log
        await supabase.from('notification_log').insert({
          therapist_id: session.therapist_id,
          patient_id: session.patient_id,
          session_id: session.id,
          notification_type: 'session_reminder',
          channel: 'email',
          status: 'failed',
          error_message: errorMessage,
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent, failed }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in send-reminders:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
