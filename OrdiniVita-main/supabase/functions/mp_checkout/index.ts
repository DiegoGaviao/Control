import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CheckoutRequest {
  type: 'session' | 'package' | 'subscription';
  session_id?: string;
  package_id?: string;
  therapist_id?: string;
  plan_id?: string;
  invitation_id?: string;
  subscription_id?: string;
  amount?: number;
  description?: string;
  payment_id?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse body first to decide auth flow
    const body: CheckoutRequest = await req.json();
    const { type, session_id, package_id, therapist_id, plan_id, invitation_id, subscription_id, amount, description, payment_id } = body;

    // Admin client for internal (server-to-server) flows
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // User-scoped client for authenticated flows
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization') ?? '' },
        },
      }
    );
    let authedUser: any = null;
    // Require auth only for non-subscription flows
    if (type !== 'subscription') {
      const { data: { user } } = await supabaseClient.auth.getUser();
      if (!user) {
        return new Response(
          JSON.stringify({ error: 'Não autenticado' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      authedUser = user;
    }

    console.log('Creating checkout for:', { type, therapist_id, plan_id, subscription_id });

    // Handle subscription checkout (internal flow, no user session required)
    if (type === 'subscription') {
      if (!plan_id || !therapist_id || !invitation_id) {
        return new Response(
          JSON.stringify({ error: 'plan_id, therapist_id e invitation_id são obrigatórios para assinaturas' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate invitation belongs to therapist and plan
      const { data: invite, error: inviteError } = await supabaseAdmin
        .from('invitations')
        .select('id, therapist_id, plan_id')
        .eq('id', invitation_id)
        .single();
      if (inviteError || !invite || invite.therapist_id !== therapist_id || invite.plan_id !== plan_id) {
        return new Response(
          JSON.stringify({ error: 'Convite inválido' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get plan details (admin bypasses RLS)
      const { data: planData, error: planError } = await supabaseAdmin
        .from('plans')
        .select('*')
        .eq('id', plan_id)
        .single();
      if (planError || !planData) {
        return new Response(
          JSON.stringify({ error: 'Plano não encontrado' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Use existing subscription if provided, otherwise create
      let subscriptionId = subscription_id;
      if (!subscriptionId) {
        const { data: newSub, error: subError } = await supabaseAdmin
          .from('subscriptions')
          .insert({
            therapist_id,
            plan_id,
            status: 'past_due',
            payment_method: 'mercadopago',
            plan_name: planData.name,
            amount: planData.price,
          })
          .select('id')
          .single();
        if (subError || !newSub) {
          console.error('Error creating subscription:', subError);
          return new Response(
            JSON.stringify({ error: 'Erro ao criar assinatura' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        subscriptionId = newSub.id;
      }

      // Get MP token (therapist-specific or global)
      const { data: therapistRow } = await supabaseAdmin
        .from('therapists')
        .select('mp_access_token, mp_sandbox')
        .eq('id', therapist_id)
        .single();

      const mpAccessToken = therapistRow?.mp_access_token || Deno.env.get('MP_ACCESS_TOKEN');
      if (!mpAccessToken) {
        return new Response(
          JSON.stringify({ error: 'Mercado Pago não configurado para este terapeuta' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/mp_webhook`;
      const siteUrl = Deno.env.get('VITE_SITE_URL') || 'http://localhost:8080';

      const preferenceData = {
        items: [
          {
            title: `${planData.name} - Ordine`,
            description: planData.description || `Assinatura ${planData.billing_cycle === 'monthly' ? 'mensal' : 'anual'}`,
            quantity: 1,
            unit_price: Number(planData.price),
          },
        ],
        payment_methods: {
          excluded_payment_types: [],
          installments: 12,
        },
        back_urls: {
          success: `${siteUrl}/dashboard`,
          failure: `${siteUrl}/onboarding/complete?token=${invitation_id}`,
          pending: `${siteUrl}/dashboard`,
        },
        auto_return: 'approved',
        external_reference: JSON.stringify({
          type: 'subscription',
          subscription_id: subscriptionId,
          therapist_id,
          invitation_id,
        }),
        notification_url: webhookUrl,
      };

      console.log('Creating MP subscription preference:', { subscription_id: subscriptionId });

      const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${mpAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferenceData),
      });

      if (!mpResponse.ok) {
        const errorText = await mpResponse.text();
        console.error('MP API Error:', errorText);
        const isPolicy = errorText.includes('PA_UNAUTHORIZED_RESULT_FROM_POLICIES') || errorText.includes('status":403');
        const status = isPolicy ? 502 : 500;
        const msg = isPolicy
          ? 'Falha ao criar link de pagamento. Verifique as credenciais e permissões do Mercado Pago (PolicyAgent).'
          : 'Erro ao criar preferência no Mercado Pago';
        return new Response(
          JSON.stringify({ error: msg, details: errorText }),
          { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const mpData = await mpResponse.json();

      // Update subscription with MP reference
      await supabaseAdmin
        .from('subscriptions')
        .update({ provider_sub_id: mpData.id })
        .eq('id', subscriptionId);

      console.log('Subscription checkout created:', { preference_id: mpData.id, subscription_id: subscriptionId });

      return new Response(
        JSON.stringify({
          init_point: mpData.init_point,
          preference_id: mpData.id,
          subscription_id: subscriptionId,
          status: 'ok',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }


    // Existing logic for session/package payments
    // Get therapist_id
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('therapist_id')
      .eq('user_id', authedUser.id)
      .single();

    if (!profile?.therapist_id) {
      return new Response(
        JSON.stringify({ error: 'Terapeuta não encontrado' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create or get payment record
    let paymentRecord;
    if (payment_id) {
      const { data } = await supabaseClient
        .from('payments')
        .select('*')
        .eq('id', payment_id)
        .eq('therapist_id', profile.therapist_id)
        .single();
      paymentRecord = data;
    } else {
      // Create new payment record
      const { data, error } = await supabaseClient
        .from('payments')
        .insert({
          therapist_id: profile.therapist_id,
          patient_id: session_id ? (await supabaseClient.from('sessions').select('patient_id').eq('id', session_id).single()).data?.patient_id : 
                      package_id ? (await supabaseClient.from('packages').select('patient_id').eq('id', package_id).single()).data?.patient_id : null,
          session_id,
          amount,
          status: 'expected',
          expected_at: new Date().toISOString(),
          notes: description,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating payment:', error);
        return new Response(
          JSON.stringify({ error: 'Erro ao criar pagamento' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      paymentRecord = data;
    }

    const { data: therapistRow } = await supabaseAdmin
      .from('therapists')
      .select('mp_access_token, mp_sandbox')
      .eq('id', profile.therapist_id)
      .single();

    const mpAccessToken = therapistRow?.mp_access_token || Deno.env.get('MP_ACCESS_TOKEN');
    if (!mpAccessToken) {
      return new Response(
        JSON.stringify({ error: 'Mercado Pago não configurado para este terapeuta' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/mp_webhook`;

    const preferenceData = {
      items: [
        {
          title: description,
          quantity: 1,
          unit_price: amount,
        },
      ],
      payment_methods: {
        excluded_payment_types: [],
        installments: 12,
      },
      back_urls: {
        success: `${Deno.env.get('VITE_SITE_URL')}/ordine/pagamentos`,
        failure: `${Deno.env.get('VITE_SITE_URL')}/ordine/pagamentos`,
        pending: `${Deno.env.get('VITE_SITE_URL')}/ordine/pagamentos`,
      },
      auto_return: 'approved',
      external_reference: paymentRecord.id,
      notification_url: webhookUrl,
    };

    console.log('Creating MP preference:', { external_reference: paymentRecord.id, webhook: webhookUrl });

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${mpAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(preferenceData),
    });

    if (!mpResponse.ok) {
      const errorText = await mpResponse.text();
      console.error('MP API Error:', errorText);
      const isPolicy = errorText.includes('PA_UNAUTHORIZED_RESULT_FROM_POLICIES') || errorText.includes('status":403');
      const status = isPolicy ? 502 : 500;
      const msg = isPolicy
        ? 'Falha ao criar link de pagamento. Verifique as credenciais e permissões do Mercado Pago (PolicyAgent).'
        : 'Erro ao criar preferência no Mercado Pago';
      return new Response(
        JSON.stringify({ error: msg, details: errorText }),
        { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const mpData = await mpResponse.json();

// Update payment with external preference id (keep external_reference sent to MP equal to our payment.id)
await supabaseClient
  .from('payments')
  .update({ external_id: mpData.id })
  .eq('id', paymentRecord.id);

    console.log('Checkout created successfully:', { preference_id: mpData.id, payment_id: paymentRecord.id });

    return new Response(
      JSON.stringify({
        init_point: mpData.init_point,
        preference_id: mpData.id,
        payment_id: paymentRecord.id,
        status: 'ok',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in mp_checkout:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
