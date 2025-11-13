import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WelcomeEmailRequest {
  email: string;
  name: string;
  tempPassword: string;
  loginUrl: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, name, tempPassword, loginUrl }: WelcomeEmailRequest = await req.json();

    // Validate environment and input
    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) {
      console.error("Missing RESEND_API_KEY secret");
      return new Response(
        JSON.stringify({ error: "Missing RESEND_API_KEY secret" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!email || !name || !tempPassword || !loginUrl) {
      console.warn("Missing required fields", { email: !!email, name: !!name, tempPassword: !!tempPassword, loginUrl: !!loginUrl });
      return new Response(
        JSON.stringify({ error: "Missing required fields: email, name, tempPassword, loginUrl" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`Sending welcome email to ${email}`);

    const emailResponse = await resend.emails.send({
      from: "Ordine <onboarding@resend.dev>",
      to: [email],
      subject: "🎉 Bem-vindo ao Ordine - Suas Credenciais de Acesso",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; }
            .credentials { background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 5px; }
            .credentials strong { color: #667eea; }
            .button { display: inline-block; background: #667eea; color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
            .button:hover { background: #5568d3; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .features { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
            .feature { padding: 15px; background: #f8f9fa; border-radius: 8px; text-align: center; }
            .feature-icon { font-size: 24px; margin-bottom: 8px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 28px;">🎉 Bem-vindo ao Ordine!</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Sua conta foi ativada com sucesso</p>
            </div>
            
            <div class="content">
              <p>Olá <strong>${name}</strong>,</p>
              
              <p>Parabéns! Seu pagamento foi confirmado e sua conta no <strong>Ordine</strong> está pronta para uso.</p>
              
              <div class="credentials">
                <h3 style="margin-top: 0; color: #667eea;">🔐 Suas Credenciais de Acesso</h3>
                <p style="margin: 10px 0;"><strong>Email:</strong> ${email}</p>
                <p style="margin: 10px 0;"><strong>Senha Temporária:</strong> <code style="background: white; padding: 5px 10px; border-radius: 4px; font-size: 16px;">${tempPassword}</code></p>
              </div>

              <div class="warning">
                <strong>⚠️ Importante:</strong> Por segurança, altere sua senha após o primeiro login em <strong>Configurações → Segurança</strong>.
              </div>

              <div style="text-align: center;">
                <a href="${loginUrl}" class="button">
                  🚀 Acessar Minha Conta
                </a>
              </div>

              <h3 style="color: #667eea; margin-top: 30px;">✨ O que você pode fazer agora:</h3>
              
              <div class="features">
                <div class="feature">
                  <div class="feature-icon">👥</div>
                  <strong>Cadastrar Pacientes</strong>
                  <p style="font-size: 12px; color: #666; margin: 5px 0 0 0;">Organize seus atendimentos</p>
                </div>
                <div class="feature">
                  <div class="feature-icon">📅</div>
                  <strong>Agenda Inteligente</strong>
                  <p style="font-size: 12px; color: #666; margin: 5px 0 0 0;">Gerencie sessões</p>
                </div>
                <div class="feature">
                  <div class="feature-icon">💰</div>
                  <strong>Controle Financeiro</strong>
                  <p style="font-size: 12px; color: #666; margin: 5px 0 0 0;">Acompanhe pagamentos</p>
                </div>
                <div class="feature">
                  <div class="feature-icon">🤖</div>
                  <strong>IA para Análise</strong>
                  <p style="font-size: 12px; color: #666; margin: 5px 0 0 0;">Insights de prontuários</p>
                </div>
              </div>

              <p style="margin-top: 30px;">Precisa de ajuda? Nossa equipe está à disposição!</p>
              
              <p style="margin-bottom: 0;">
                Boas-vindas,<br>
                <strong>Equipe Ordine</strong>
              </p>
            </div>

            <div class="footer">
              <p>Este é um email automático, por favor não responda.</p>
              <p>© 2025 Ordine - Sistema de Gestão para Terapeutas</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Welcome email sent successfully:", emailResponse);

    // ✅ Return explícito com status 200 e estrutura simplificada
    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: emailResponse.data?.id,
        email: email 
      }), 
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-welcome-email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
