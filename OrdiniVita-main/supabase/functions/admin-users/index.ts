import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Action =
  | { action: "list" }
  | { action: "create"; email: string; name: string; password: string }
  | { action: "reset_password"; userId: string; newPassword: string }
  | { action: "delete"; userId: string };

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Verify current user and superuser role
    const { data: { user }, error: getUserError } = await userClient.auth.getUser();
    if (getUserError || !user) {
      throw new Error("Não autenticado");
    }

    const { data: myRoles } = await userClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    const isSuper = !!myRoles?.some((r) => r.role === "superuser");
    if (!isSuper) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body: Action = req.method === "POST" ? await req.json() : { action: "list" } as Action;

    if (body.action === "list") {
      // List auth users
      const { data: list, error } = await serviceClient.auth.admin.listUsers();
      if (error) throw error;

      // Fetch roles and profiles with therapist names
      const [{ data: roles }, { data: profiles }] = await Promise.all([
        serviceClient.from("user_roles").select("user_id, role"),
        serviceClient.from("profiles").select("user_id, therapist_id, therapists(name)")
      ]);

      const users = (list.users || []).map((u) => {
        const uRoles = roles?.filter((r) => r.user_id === u.id).map((r) => r.role) || [];
        const prof = profiles?.find((p: any) => p.user_id === u.id);
        return {
          id: u.id,
          email: u.email ?? "",
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at ?? "",
          roles: uRoles,
          therapist_name: (prof as any)?.therapists?.name ?? null,
        };
      });

      return new Response(JSON.stringify({ users }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (body.action === "create") {
      const { email, name, password } = body;

      // 1) Create auth user
      const { data: created, error: createErr } = await serviceClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (createErr || !created.user) throw createErr || new Error("Falha ao criar usuário");

      const userId = created.user.id;

      // 2) Create therapist row
      const { data: therapist, error: tErr } = await serviceClient
        .from("therapists")
        .insert({ name, email, active: true })
        .select()
        .single();
      if (tErr) throw tErr;

      // 3) Link profile
      const { error: pErr } = await serviceClient
        .from("profiles")
        .insert({ user_id: userId, therapist_id: therapist.id });
      if (pErr) throw pErr;

      // 4) Assign therapist role
      const { error: rErr } = await serviceClient
        .from("user_roles")
        .insert({ user_id: userId, role: "therapist" });
      if (rErr) throw rErr;

      // 5) Send welcome email (non-blocking)
      let emailSent = false;
      try {
        const siteUrl = Deno.env.get("VITE_SITE_URL") || "";
        const loginUrl = siteUrl ? `${siteUrl}/auth` : `${req.headers.get("origin") || ""}/auth`;
        const { error: emailError } = await serviceClient.functions.invoke("send-welcome-email", {
          body: { email, name, tempPassword: password, loginUrl },
        });
        if (emailError) {
          console.error("❌ send-welcome-email error:", emailError);
        } else {
          emailSent = true;
          console.log("✅ Welcome email sent successfully to:", email);
        }
      } catch (e) {
        console.error("❌ send-welcome-email exception:", e);
      }

      return new Response(JSON.stringify({ 
        success: true, 
        userId, 
        therapistId: therapist.id,
        tempPassword: password,
        emailSent,
        loginUrl: `${Deno.env.get("VITE_SITE_URL") || req.headers.get("origin") || ""}/auth`
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (body.action === "reset_password") {
      const { userId, newPassword } = body;
      const { data, error } = await serviceClient.auth.admin.updateUserById(userId, { password: newPassword });
      if (error) throw error;
      return new Response(JSON.stringify({ success: true, userId }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (body.action === "delete") {
      const { userId } = body;

      // Deactivate therapist if linked
      const { data: prof } = await serviceClient
        .from("profiles")
        .select("therapist_id")
        .eq("user_id", userId)
        .single();

      if (prof?.therapist_id) {
        await serviceClient
          .from("therapists")
          .update({ active: false })
          .eq("id", prof.therapist_id);
      }

      const { error } = await serviceClient.auth.admin.deleteUser(userId);
      if (error) throw error;

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Ação inválida" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("🔴 admin-users error:", e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
