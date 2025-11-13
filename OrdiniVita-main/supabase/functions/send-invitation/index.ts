import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.0";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InvitationRequest {
  therapist_id: string;
  therapist_name: string;
  therapist_email: string;
  plan_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("🔐 Iniciando envio de convite");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    // Verificar se usuário é superuser
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      throw new Error("Usuário não autenticado");
    }

    const { data: roles } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    if (!roles?.some((r) => r.role === "superuser")) {
      throw new Error("Acesso negado: apenas superusers podem enviar convites");
    }

    const { therapist_id, therapist_name, therapist_email, plan_id }: InvitationRequest = await req.json();

    console.log(`📧 Criando convite para: ${therapist_email} com plano: ${plan_id}`);

    // Buscar informações do plano
    const { data: planData, error: planError } = await supabaseClient
      .from("plans")
      .select("*")
      .eq("id", plan_id)
      .single();

    if (planError || !planData) {
      throw new Error("Plano não encontrado");
    }

    // Gerar token único
    const token = crypto.randomUUID();
    const siteUrl = Deno.env.get("VITE_SITE_URL") || "http://localhost:8080";
    const inviteLink = `${siteUrl}/onboarding?token=${token}`;

    // Criar registro de convite
    const { data: invitation, error: invitationError } = await supabaseClient
      .from("invitations")
      .insert({
        therapist_id,
        email: therapist_email,
        token,
        plan_id,
        created_by_user_id: user.id,
      })
      .select()
      .single();

    if (invitationError) {
      console.error("❌ Erro ao criar convite:", invitationError);
      throw invitationError;
    }

    console.log(`✅ Convite criado: ${invitation.id}`);

    // Enviar email
    console.log(`📧 Tentando enviar email para: ${therapist_email}`);
    
    let emailSent = false;
    let emailError = null;
    
    try {
      const emailResponse = await resend.emails.send({
        from: "Ordine <onboarding@resend.dev>",
        to: [therapist_email],
        subject: "Bem-vindo ao Ordine - Complete seu cadastro",
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
              .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 Bem-vindo ao Ordine!</h1>
              </div>
              <div class="content">
                <p>Olá, <strong>${therapist_name}</strong>!</p>
                
                <p>Você foi convidado a fazer parte do Ordine, a plataforma completa de gerenciamento clínico.</p>
                
                <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="margin: 0 0 10px 0; color: #0369a1;">📦 Seu Plano: ${planData.name}</h3>
                  <p style="margin: 0; font-size: 24px; font-weight: bold; color: #0c4a6e;">
                    ${planData.is_free ? 'Gratuito' : `R$ ${planData.price}`}
                    ${!planData.is_free ? `<span style="font-size: 14px; font-weight: normal;">/${planData.billing_cycle === 'monthly' ? 'mês' : 'ano'}</span>` : ''}
                  </p>
                </div>
                
                <p>Para começar, complete seu cadastro ${planData.is_free ? '' : 'e realize o pagamento'}:</p>
                
                <div style="text-align: center;">
                  <a href="${inviteLink}" class="button">
                    Completar Cadastro
                  </a>
                </div>
                
                <p style="margin-top: 30px; padding: 15px; background: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px;">
                  <strong>⏰ Importante:</strong> Este link é válido por 7 dias.
                </p>
                
                <p>Se você não solicitou este convite, pode ignorar este email com segurança.</p>
              </div>
              <div class="footer">
                <p>Ordine - Sistema de Gerenciamento Clínico</p>
                <p>Este é um email automático, por favor não responda.</p>
              </div>
            </div>
          </body>
          </html>
        `,
      });

      if (emailResponse.error) {
        console.error("❌ Erro ao enviar email:", emailResponse.error);
        emailError = emailResponse.error;
      } else {
        console.log("✅ Email enviado com sucesso:", emailResponse.data?.id);
        emailSent = true;
      }
    } catch (error: any) {
      console.error("❌ Exceção ao enviar email:", error);
      emailError = error;
    }

    return new Response(
      JSON.stringify({
        success: true,
        invitation_id: invitation.id,
        invite_link: inviteLink,
        email_sent: emailSent,
        email_error: emailError ? {
          message: emailError.message || "Erro desconhecido ao enviar email",
          details: emailError.statusCode === 403 
            ? "⚠️ RESEND EM MODO TESTE: Verifique um domínio em https://resend.com/domains para enviar emails para outros destinatários."
            : null
        } : null,
        warning: !emailSent ? "Convite criado mas email não foi enviado. Configure o domínio no Resend." : null
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("🔴 Erro no send-invitation:", error);
    return new Response(
      JSON.stringify({
        error: error.message,
        details: error.toString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
};

serve(handler);
