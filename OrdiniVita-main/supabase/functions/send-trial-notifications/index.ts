import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { Resend } from "npm:resend@4.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const resend = new Resend(Deno.env.get('RESEND_API_KEY') as string);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Buscar terapeutas com trial expirando nos próximos 3 dias
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    
    const { data: therapists, error: queryError } = await supabaseAdmin
      .from('therapists')
      .select('id, name, email, trial_ends_at')
      .not('trial_ends_at', 'is', null)
      .gte('trial_ends_at', new Date().toISOString())
      .lte('trial_ends_at', threeDaysFromNow.toISOString())
      .eq('active', true);

    if (queryError) throw queryError;

    if (!therapists || therapists.length === 0) {
      console.log('Nenhum trial expirando nos próximos 3 dias');
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'Nenhuma notificação necessária' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Encontrados ${therapists.length} trials expirando em breve`);

    const emailPromises = therapists.map(async (therapist) => {
      const trialEndsAt = new Date(therapist.trial_ends_at!);
      const daysRemaining = Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

      try {
        const { error: emailError } = await resend.emails.send({
          from: 'Ordini <onboarding@resend.dev>',
          to: [therapist.email],
          subject: `⏰ Seu trial expira em ${daysRemaining} dia${daysRemaining !== 1 ? 's' : ''}!`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h1 style="color: #2563eb;">Olá, ${therapist.name}!</h1>
              
              <p style="font-size: 16px; line-height: 1.6;">
                Seu período de teste do <strong>Ordini</strong> está chegando ao fim.
              </p>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 20px 0;">
                <p style="margin: 0; font-size: 18px;">
                  ⏰ <strong>${daysRemaining} dia${daysRemaining !== 1 ? 's' : ''} restante${daysRemaining !== 1 ? 's' : ''}</strong> de trial
                </p>
              </div>

              <p style="font-size: 16px; line-height: 1.6;">
                Para continuar aproveitando todos os recursos do sistema, assine um de nossos planos:
              </p>

              <ul style="font-size: 15px; line-height: 1.8;">
                <li>✅ Gestão completa de pacientes</li>
                <li>✅ Agenda inteligente</li>
                <li>✅ Controle financeiro</li>
                <li>✅ Análises clínicas com IA</li>
                <li>✅ Prontuários seguros</li>
              </ul>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${Deno.env.get('VITE_SITE_URL')}/checkout" 
                   style="background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: bold; display: inline-block;">
                  Ver Planos e Assinar
                </a>
              </div>

              <p style="font-size: 14px; color: #6b7280; margin-top: 40px;">
                Caso não assine, seu acesso será bloqueado após o término do trial.
              </p>

              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />

              <p style="font-size: 12px; color: #9ca3af;">
                Ordini - Gestão completa para terapeutas<br>
                Este é um email automático, não responda.
              </p>
            </div>
          `,
        });

        if (emailError) {
          console.error(`Erro ao enviar email para ${therapist.email}:`, emailError);
          return { success: false, email: therapist.email, error: emailError };
        }

        console.log(`✅ Email enviado para ${therapist.email}`);
        return { success: true, email: therapist.email };
      } catch (error) {
        console.error(`Erro ao processar ${therapist.email}:`, error);
        return { success: false, email: therapist.email, error };
      }
    });

    const results = await Promise.all(emailPromises);
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    console.log(`📧 Emails enviados: ${successCount}/${therapists.length}`);
    if (failCount > 0) {
      console.error(`❌ Falhas: ${failCount}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failCount,
        total: therapists.length,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Erro na função de notificações de trial:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});