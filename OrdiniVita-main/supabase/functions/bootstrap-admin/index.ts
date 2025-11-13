import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BootstrapRequest {
  email: string;
  password: string;
  name: string;
  bootstrapToken: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password, name, bootstrapToken }: BootstrapRequest = await req.json();

    console.log('[bootstrap-admin] Request received for email:', email);

    // Validate bootstrap token
    const validToken = Deno.env.get('ADMIN_BOOTSTRAP_TOKEN');
    if (!validToken || bootstrapToken !== validToken) {
      console.error('[bootstrap-admin] Invalid bootstrap token');
      return new Response(
        JSON.stringify({ error: 'Invalid bootstrap token' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase admin client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user already exists
    const { data: existingUser } = await supabaseAdmin.auth.admin.listUsers();
    const userExists = existingUser?.users?.some(u => u.email === email);

    if (userExists) {
      console.log('[bootstrap-admin] User already exists:', email);
      return new Response(
        JSON.stringify({ error: 'User already exists. Use the login page.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create user with admin client (bypasses signup restrictions)
    console.log('[bootstrap-admin] Creating user...');
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: { name }
    });

    if (userError) {
      console.error('[bootstrap-admin] Error creating user:', userError);
      throw userError;
    }

    const userId = userData.user.id;
    console.log('[bootstrap-admin] User created:', userId);

    // Create therapist record
    console.log('[bootstrap-admin] Creating therapist...');
    const { data: therapistData, error: therapistError } = await supabaseAdmin
      .from('therapists')
      .insert({
        name,
        email,
        active: true,
        timezone: 'America/Sao_Paulo',
        currency: 'BRL',
        email_reminder_template: 'Olá {paciente},\n\nEste é um lembrete sobre sua consulta agendada:\nData: {data}\nHorário: {hora}\n\nAtenciosamente,\n{terapeuta}',
        email_payment_template: 'Olá {paciente},\n\nIdentificamos um pagamento pendente:\nValor: R$ {valor}\n\nAtenciosamente,\n{terapeuta}'
      })
      .select()
      .single();

    if (therapistError) {
      console.error('[bootstrap-admin] Error creating therapist:', therapistError);
      throw therapistError;
    }

    const therapistId = therapistData.id;
    console.log('[bootstrap-admin] Therapist created:', therapistId);

    // Create profile
    console.log('[bootstrap-admin] Creating profile...');
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        user_id: userId,
        therapist_id: therapistId
      });

    if (profileError) {
      console.error('[bootstrap-admin] Error creating profile:', profileError);
      throw profileError;
    }

    // Assign roles: superuser and therapist
    console.log('[bootstrap-admin] Assigning roles...');
    const { error: rolesError } = await supabaseAdmin
      .from('user_roles')
      .insert([
        { user_id: userId, role: 'superuser' },
        { user_id: userId, role: 'therapist' }
      ]);

    if (rolesError) {
      console.error('[bootstrap-admin] Error assigning roles:', rolesError);
      throw rolesError;
    }

    // Create free subscription
    console.log('[bootstrap-admin] Creating subscription...');
    const { data: freePlan } = await supabaseAdmin
      .from('plans')
      .select('id')
      .eq('is_free', true)
      .single();

    if (freePlan) {
      await supabaseAdmin
        .from('subscriptions')
        .insert({
          therapist_id: therapistId,
          plan_id: freePlan.id,
          status: 'active',
          payment_method: 'free'
        });
    }

    console.log('[bootstrap-admin] ✅ Admin user created successfully!');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Admin user created successfully. You can now login.',
        user: { email, id: userId }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[bootstrap-admin] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
