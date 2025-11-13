import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CompleteProfileRequest {
  therapist_id?: string;
  user_id?: string;
  therapist_email?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Não autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { therapist_id: bodyTherapistId, user_id, therapist_email }: CompleteProfileRequest = await req.json();

    // Prefer explicit user_id. If absent, do not infer from caller (evita vincular admin por engano)
    let targetUserId: string | null = user_id ?? null;

    // Resolve therapistId from multiple possible sources
    let therapistId: string | null = bodyTherapistId ?? null;

    // 1) Try body therapist_email
    if (!therapistId && therapist_email) {
      const { data: tByEmail, error: tEmailErr } = await supabase
        .from("therapists")
        .select("id, email")
        .ilike("email", therapist_email)
        .maybeSingle();
      if (tEmailErr) console.error("❌ Erro ao buscar terapeuta por email:", tEmailErr);
      therapistId = tByEmail?.id ?? therapistId;
    }

    // 2) Try existing profile link (when user_id is known)
    if (!therapistId && targetUserId) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("therapist_id")
        .eq("user_id", targetUserId)
        .maybeSingle();
      therapistId = (prof?.therapist_id as string) ?? therapistId;
    }

    // 3) Fallback: try authenticated user's email
    if (!therapistId && user?.email) {
      const { data: tByAuthEmail } = await supabase
        .from("therapists")
        .select("id, email")
        .ilike("email", user.email)
        .maybeSingle();
      therapistId = tByAuthEmail?.id ?? therapistId;
    }

    if (!therapistId) {
      console.error("❌ therapistId não resolvido. Payload:", { bodyTherapistId, therapist_email, user_id: targetUserId, user_email: user.email });
      return new Response(
        JSON.stringify({ error: "Terapeuta não encontrado para completar perfil. Certifique-se de que o terapeuta existe com o e-mail informado." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (targetUserId) {
      console.log(`🔧 Completando perfil do terapeuta ${therapistId} para usuário ${targetUserId}`);
    } else {
      console.log(`🔧 Preparando terapeuta ${therapistId} (usuário fará login depois)`);
    }

    const stepsCompleted: string[] = [];

    // 1. Vincular profile ao usuário (se user_id conhecido)
    if (targetUserId) {
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (!existingProfile) {
        const { error: profileError } = await supabase
          .from("profiles")
          .insert({
            user_id: targetUserId,
            therapist_id: therapistId,
          });

        if (profileError && profileError.code !== "23505") {
          console.error("❌ Erro ao criar profile:", profileError);
          throw new Error(`Erro ao criar profile: ${profileError.message}`);
        }
        console.log("✅ Profile criado e vinculado");
        stepsCompleted.push("profile_created");
      } else if (!existingProfile.therapist_id) {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ therapist_id: therapistId })
          .eq("user_id", targetUserId);

        if (updateError) {
          console.error("❌ Erro ao vincular profile:", updateError);
          throw new Error(`Erro ao vincular profile: ${updateError.message}`);
        }
        console.log("✅ Profile vinculado ao terapeuta");
        stepsCompleted.push("profile_linked");
      } else {
        console.log("✅ Profile já vinculado");
        stepsCompleted.push("profile_already_linked");
      }
    } else {
      console.log("⏭️ Pulando criação de profile (usuário fará login depois)");
      stepsCompleted.push("profile_pending_login");
    }

    // 2. Verificar/criar role 'therapist' (se user_id conhecido)
    if (targetUserId) {
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_id", targetUserId)
        .eq("role", "therapist")
        .maybeSingle();

      if (!existingRole) {
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({
            user_id: targetUserId,
            role: "therapist",
          });

        if (roleError && roleError.code !== "23505") {
          console.error("❌ Erro ao criar role:", roleError);
          throw new Error(`Erro ao criar role: ${roleError.message}`);
        }
        console.log("✅ Role 'therapist' atribuída");
        stepsCompleted.push("role_created");
      } else {
        console.log("✅ Role 'therapist' já existe");
        stepsCompleted.push("role_already_exists");
      }
    } else {
      console.log("⏭️ Pulando criação de role (usuário fará login depois)");
      stepsCompleted.push("role_pending_login");
    }

    // 3. Verificar/criar subscription (plano free por padrão)
    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("therapist_id", therapistId)
      .maybeSingle();

    if (!existingSub) {
      // Buscar plano free
      const { data: freePlan } = await supabase
        .from("plans")
        .select("id")
        .eq("is_free", true)
        .eq("active", true)
        .maybeSingle();

      if (freePlan) {
        const { error: subError } = await supabase
          .from("subscriptions")
          .insert({
            therapist_id: therapistId,
            plan_id: freePlan.id,
            status: "active",
            payment_method: "free",
          });

        if (subError && subError.code !== "23505") {
          console.error("❌ Erro ao criar subscription:", subError);
          throw new Error(`Erro ao criar subscription: ${subError.message}`);
        }
        console.log("✅ Subscription criada com plano free");
        stepsCompleted.push("subscription_created");
      } else {
        console.warn("⚠️ Nenhum plano free encontrado");
        stepsCompleted.push("subscription_skipped_no_free_plan");
      }
    } else {
      console.log("✅ Subscription já existe");
      stepsCompleted.push("subscription_already_exists");
    }

    // 4. Ativar terapeuta
    const { data: therapist } = await supabase
      .from("therapists")
      .select("active")
      .eq("id", therapistId)
      .single();

    if (therapist && !therapist.active) {
      const { error: activateError } = await supabase
        .from("therapists")
        .update({ active: true })
        .eq("id", therapistId);

      if (activateError) {
        console.error("❌ Erro ao ativar terapeuta:", activateError);
        throw new Error(`Erro ao ativar terapeuta: ${activateError.message}`);
      }
      console.log("✅ Terapeuta ativado");
      stepsCompleted.push("therapist_activated");
    } else {
      console.log("✅ Terapeuta já está ativo");
      stepsCompleted.push("therapist_already_active");
    }

    console.log(`✅ Perfil completado. Steps: ${stepsCompleted.join(", ")}`);

    return new Response(
      JSON.stringify({
        success: true,
        steps_completed: stepsCompleted,
        message: "Perfil do terapeuta completado com sucesso",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error: any) {
    console.error("❌ Erro ao completar perfil:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Erro ao completar perfil" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
};

serve(handler);
