import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse and validate payload with detailed feedback
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      console.error('create-subscription: JSON inválido ou vazio');
      return new Response(
        JSON.stringify({ error: 'JSON inválido no corpo da requisição' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { name, email, cpf, planId } = body as { name?: string; email?: string; cpf?: string | null; planId?: string };

    console.log('create-subscription payload:', {
      hasName: !!(typeof name === 'string' && name.trim()),
      hasEmail: !!(typeof email === 'string' && email.trim()),
      hasPlanId: !!(typeof planId === 'string' && planId.trim()),
      bodyKeys: Object.keys(body || {})
    });

    const missing: string[] = [];
    if (!name || typeof name !== 'string' || !name.trim()) missing.push('name');
    if (!email || typeof email !== 'string' || !email.trim()) missing.push('email');
    if (!planId || typeof planId !== 'string' || !planId.trim()) missing.push('planId');

    if (missing.length > 0) {
      throw new Error(`Campos obrigatórios faltando: ${missing.join(', ')}`);
    }

    // Usar service_role para ter permissões de admin
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Validar formato do UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(planId!)) {
      throw new Error(`ID do plano inválido. Use um UUID válido ao invés de "${planId}"`);
    }

    // Buscar o plano (maybeSingle não falha se não encontrar)
    const { data: plan, error: planError } = await supabaseAdmin
      .from('plans')
      .select('*')
      .eq('id', planId)
      .maybeSingle();

    if (planError) throw planError;
    
    if (!plan) {
      throw new Error(`Plano não encontrado com ID: ${planId}. Verifique se o plano existe e está ativo.`);
    }

    // Verificar se terapeuta já existe pelo email
    const { data: existingTherapist, error: findTherapistError } = await supabaseAdmin
      .from('therapists')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (findTherapistError) throw findTherapistError;

    let therapist = existingTherapist as any;

    // Se email já existe E já está ativo, retornar erro específico
    if (therapist && therapist.active) {
      return new Response(
        JSON.stringify({ 
          error: 'Email já cadastrado',
          code: 'EMAIL_ALREADY_EXISTS',
          suggestion: 'Use outro email ou faça login na sua conta existente'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Se terapeuta não existe, criar novo
    if (!therapist) {
      const trialDays = 7; // Padrão: 7 dias (depois pode buscar de system_settings)
      const now = new Date();
      const trialEnds = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

      const { data: newTherapist, error: therapistError } = await supabaseAdmin
        .from('therapists')
        .insert({
          name,
          email,
          active: false,
          trial_started_at: now.toISOString(),
          trial_ends_at: trialEnds.toISOString(),
        })
        .select()
        .single();
      if (therapistError) throw therapistError;
      therapist = newTherapist;
    }

    // Criar token de convite
    const token = crypto.randomUUID();

    // Se for plano gratuito
    if (plan.is_free) {
      // Criar convite
      const { error: inviteError } = await supabaseAdmin
        .from('invitations')
        .insert({
          email,
          token,
          plan_id: planId,
          therapist_id: therapist.id,
          created_by_user_id: therapist.id,
        });

      if (inviteError) throw inviteError;

      // Enviar email com convite
      await supabaseAdmin.functions.invoke('send-invitation', {
        body: {
          email,
          token,
          planName: plan.name,
        },
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Convite enviado para seu email',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Para planos pagos
    if (!cpf) {
      throw new Error('CPF é obrigatório para planos pagos');
    }

    // Criar subscription
    const { data: subscription, error: subError } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        therapist_id: therapist.id,
        plan_id: planId,
        status: 'past_due',
        plan_name: plan.name,
        amount: plan.price,
        payment_method: 'mercadopago',
      })
      .select()
      .single();

    if (subError) throw subError;

    // Criar convite
    const { data: invitation, error: inviteError } = await supabaseAdmin
      .from('invitations')
      .insert({
        email,
        token,
        plan_id: planId,
        therapist_id: therapist.id,
        created_by_user_id: therapist.id,
      })
      .select()
      .single();

    if (inviteError) throw inviteError;

    // Chamar mp_checkout
    const { data: checkoutData, error: checkoutError } = await supabaseAdmin.functions.invoke(
      'mp_checkout',
      {
        body: {
          type: 'subscription',
          therapist_id: therapist.id,
          plan_id: planId,
          subscription_id: subscription.id,
          invitation_id: invitation.id,
          payer: {
            name,
            email,
            identification: {
              type: 'CPF',
              number: cpf,
            },
          },
        },
      }
    );

    if (checkoutError) throw checkoutError;

    return new Response(
      JSON.stringify({
        success: true,
        init_point: checkoutData.init_point,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Erro no checkout:', error);
    const rawMsg = error?.message || (error instanceof Error ? error.message : 'Erro desconhecido');
    const isFnError = typeof rawMsg === 'string' && rawMsg.includes('FunctionsHttpError');
    const msg = isFnError
      ? 'Falha ao criar link de pagamento. Verifique as credenciais do Mercado Pago.'
      : rawMsg;
    const status = isFnError ? 502 : 400;
    return new Response(
      JSON.stringify({ error: msg }),
      {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
