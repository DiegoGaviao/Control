import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate webhook secret (aceita secret global ou por terapeuta)
    const authHeader = req.headers.get('Authorization') || '';
    const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const globalSecret = Deno.env.get('MP_WEBHOOK_SECRET');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let therapistForWebhook: { id: string; mp_access_token?: string } | null = null;

    if (provided && globalSecret && provided !== globalSecret) {
      const { data: t } = await supabaseAdmin
        .from('therapists')
        .select('id, mp_access_token')
        .eq('mp_webhook_secret', provided)
        .maybeSingle();
      therapistForWebhook = t as any;

      if (!therapistForWebhook) {
        console.warn('Invalid webhook secret');
        return new Response('OK', { status: 200 });
      }
    } else if (!provided || (globalSecret && provided !== globalSecret)) {
      console.warn('Missing or invalid webhook secret');
      return new Response('OK', { status: 200 });
    }

    const payload = await req.json();
    console.log('Webhook received:', JSON.stringify(payload, null, 2));

    // Extract payment ID from webhook
    const mpPaymentIdFromWebhook = payload.data?.id || payload.id;
    if (!mpPaymentIdFromWebhook) {
      console.warn('No payment ID in webhook');
      return new Response('OK', { status: 200 });
    }

    // Query Mercado Pago API for payment details
    const mpAccessToken = therapistForWebhook?.mp_access_token || Deno.env.get('MP_ACCESS_TOKEN');
    if (!mpAccessToken) {
      console.error('MP access token not configured');
      return new Response('OK', { status: 200 });
    }

    console.log(`Querying MP API for payment ${mpPaymentIdFromWebhook}`);
    const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${mpPaymentIdFromWebhook}`, {
      headers: {
        'Authorization': `Bearer ${mpAccessToken}`,
      },
    });

    if (!mpResponse.ok) {
      console.error('MP API Error:', await mpResponse.text());
      return new Response('OK', { status: 200 });
    }

    const paymentData = await mpResponse.json();
    console.log('Payment data from MP:', JSON.stringify(paymentData, null, 2));

    const externalReference = paymentData.external_reference;
    const status = paymentData.status;
    const mpPaymentId = paymentData.id?.toString();

    if (!externalReference) {
      console.warn('No external_reference in payment data');
      return new Response('OK', { status: 200 });
    }

    // Parse external reference (pode ser JSON para subscriptions ou string para payments)
    let referenceData: any;
    try {
      referenceData = JSON.parse(externalReference);
    } catch {
      referenceData = { type: 'payment', payment_id: externalReference };
    }

    console.log('Processing webhook for:', referenceData);

    // Create Supabase client (moved here to be available for both subscription and payment logic)
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Handle subscription payment
    if (referenceData.type === 'subscription') {
      const { subscription_id, therapist_id, invitation_id } = referenceData;

      if (!subscription_id) {
        console.warn('No subscription_id in external_reference');
        return new Response('OK', { status: 200 });
      }

      // Check if subscription already processed
      const { data: existingSub } = await supabaseClient
        .from('subscriptions')
        .select('status')
        .eq('id', subscription_id)
        .maybeSingle();

      if (existingSub?.status === 'active') {
        console.log('Subscription already active, skipping');
        return new Response('OK', { status: 200 });
      }

      // Update subscription based on payment status
      if (status === 'approved') {
        console.log(`Subscription ${subscription_id} payment approved, activating`);

        const nextBillingAt = new Date();
        const { data: subscriptionData } = await supabaseClient
          .from('subscriptions')
          .select('plan_id, therapist_id')
          .eq('id', subscription_id)
          .single();

        if (subscriptionData?.plan_id) {
          const { data: planData } = await supabaseClient
            .from('plans')
            .select('billing_cycle')
            .eq('id', subscriptionData.plan_id)
            .single();

          const billingCycle = planData?.billing_cycle;
          if (billingCycle === 'monthly') {
            nextBillingAt.setMonth(nextBillingAt.getMonth() + 1);
          } else if (billingCycle === 'yearly') {
            nextBillingAt.setFullYear(nextBillingAt.getFullYear() + 1);
          }
        }

        // Activate subscription
        const { error: subError } = await supabaseClient
          .from('subscriptions')
          .update({
            status: 'active',
            next_billing_at: nextBillingAt.toISOString(),
          })
          .eq('id', subscription_id);

        if (subError) {
          console.error('Error activating subscription:', subError);
        } else {
          console.log('Subscription activated successfully');
        }

        // Mark invitation as accepted
        if (invitation_id) {
          await supabaseClient
            .from('invitations')
            .update({ accepted_at: new Date().toISOString() })
            .eq('id', invitation_id);
        }

        // AUTO-ACTIVATION: Create user account if not exists
        if (therapist_id || subscriptionData?.therapist_id) {
          const actualTherapistId = therapist_id || (subscriptionData?.therapist_id as string);
          
          // Get therapist data
          const { data: therapist } = await supabaseClient
            .from('therapists')
            .select('*')
            .eq('id', actualTherapistId)
            .single();

          if (therapist) {
            console.log(`Processing auto-activation for therapist: ${therapist.email}`);

            // Check if profile already exists
            const { data: existingProfile } = await supabaseClient
              .from('profiles')
              .select('user_id')
              .eq('therapist_id', actualTherapistId)
              .maybeSingle();

            if (!existingProfile) {
              // Generate temporary password
              const tempPassword = Array.from({ length: 12 }, () => 
                'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%'.charAt(
                  Math.floor(Math.random() * 68)
                )
              ).join('');

              console.log('Creating user account...');

              // Create Supabase Auth user
              const { data: authData, error: authError } = await supabaseClient.auth.admin.createUser({
                email: therapist.email,
                password: tempPassword,
                email_confirm: true,
                user_metadata: {
                  name: therapist.name,
                  therapist_id: actualTherapistId,
                }
              });

              if (authError) {
                console.error('Error creating auth user:', authError);
              } else if (authData.user) {
                console.log('User created successfully:', authData.user.id);

                // Create profile
                await supabaseClient
                  .from('profiles')
                  .insert({
                    user_id: authData.user.id,
                    therapist_id: actualTherapistId,
                  });

                // Create therapist role
                await supabaseClient
                  .from('user_roles')
                  .insert({
                    user_id: authData.user.id,
                    role: 'therapist',
                  });

                console.log('Profile and role created');

                // Determine redirect URL based on payment_id
                const siteUrl = Deno.env.get('VITE_SITE_URL') || 'https://tempo-clinica-gerenciador.lovable.app';
                const redirectUrl = `${siteUrl}/checkout/success?payment_id=${mpPaymentId}&status=approved`;

                // Send welcome email with credentials and redirect URL
                try {
                  await supabaseClient.functions.invoke('send-welcome-email', {
                    body: {
                      email: therapist.email,
                      name: therapist.name,
                      tempPassword,
                      loginUrl: `${siteUrl}/auth`,
                      redirectUrl,
                    },
                  });
                  console.log('Welcome email sent with redirect URL:', redirectUrl);
                } catch (emailError) {
                  console.error('Error sending welcome email:', emailError);
                }
              }
            } else {
              console.log('User account already exists');
            }

            // Activate therapist
            await supabaseClient
              .from('therapists')
              .update({ active: true })
              .eq('id', actualTherapistId);
            console.log('Therapist activated');
          }
        }

      } else if (status === 'rejected' || status === 'cancelled') {
        console.log(`Subscription ${subscription_id} payment ${status}, marking as canceled`);
        await supabaseClient
          .from('subscriptions')
          .update({ status: 'canceled', canceled_at: new Date().toISOString() })
          .eq('id', subscription_id);
      }

      return new Response('OK', { status: 200 });
    }

    // Handle regular payment (existing logic)
    const paymentId = referenceData.payment_id || externalReference;

    // Check if payment already processed (idempotency)
    const { data: existingPayment } = await supabaseClient
      .from('payments')
      .select('status, external_id')
      .eq('id', paymentId)
      .maybeSingle();

    if (existingPayment?.external_id === mpPaymentId && existingPayment?.status === 'confirmed') {
      console.log('Payment already processed, skipping');
      return new Response('OK', { status: 200 });
    }

    if (!existingPayment) {
      console.warn(`Payment ${paymentId} not found in database`);
      return new Response('OK', { status: 200 });
    }

    // Map MP status to our status
    let newStatus = 'expected';
    let confirmedAt = null;

    if (status === 'approved') {
      newStatus = 'confirmed';
      confirmedAt = new Date().toISOString();
      console.log(`Payment ${paymentId} approved, setting status to confirmed`);
    } else if (status === 'rejected' || status === 'cancelled') {
      newStatus = 'canceled';
      console.log(`Payment ${paymentId} ${status}, setting status to canceled`);
    } else {
      console.log(`Payment ${paymentId} status: ${status}, keeping as expected`);
    }

    const updateData: any = {
      status: newStatus,
      external_id: mpPaymentId,
      external_payload: paymentData,
    };

    if (confirmedAt) {
      updateData.confirmed_at = confirmedAt;
    }

    const { error } = await supabaseClient
      .from('payments')
      .update(updateData)
      .eq('id', paymentId);

    if (error) {
      console.error('Error updating payment:', error);
    } else {
      console.log(`Payment ${paymentId} updated successfully to status: ${newStatus}`);
    }

    return new Response('OK', { status: 200 });
  } catch (error) {
    console.error('Error in mp_webhook:', error);
    return new Response('OK', { status: 200 }); // Always return 200 to MP
  }
});
