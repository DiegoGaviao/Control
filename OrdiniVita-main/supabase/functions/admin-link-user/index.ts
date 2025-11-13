import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
  const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "missing authorization" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { therapist_id, email, name } = await req.json();
    if (!therapist_id || !email) {
      return new Response(JSON.stringify({ error: "therapist_id and email are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Client to read current user from token
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData?.user) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Service-role client for admin ops
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Check superuser using RPC (security definer)
    const { data: isSuper, error: roleErr } = await admin.rpc("is_superuser", {
      user_id: authData.user.id,
    });
    if (roleErr) {
      console.error("role check error:", roleErr);
      return new Response(JSON.stringify({ error: "role check failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!isSuper) {
      return new Response(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) Try to find user by email (case-insensitive) via admin list
    let foundUserId: string | null = null;
    let page = 1;
    const perPage = 1000; // scan generously but bounded

    for (let i = 0; i < 10 && !foundUserId; i++) {
      const { data: pageData, error: listErr } = await admin.auth.admin.listUsers({
        page,
        perPage,
      });
      if (listErr) {
        console.error("list users error:", listErr);
        break;
      }
      const users = pageData?.users || [];
      const lower = String(email).toLowerCase();
      for (const u of users) {
        const ue = (u.email || "").toLowerCase();
        if (ue === lower) {
          foundUserId = u.id;
          break;
        }
      }
      if (!foundUserId && (pageData?.users?.length || 0) === perPage) {
        page += 1;
      } else {
        break;
      }
    }

    // 2) If not found, create user (email confirmed to avoid email flow)
    if (!foundUserId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { name: name || null },
      });
      if (createErr || !created?.user) {
        console.error("create user error:", createErr);
        return new Response(JSON.stringify({ error: "failed to create user" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      foundUserId = created.user.id;
    }

    // 3) Ensure profiles link (link existing profile or create one)
    const { data: existingProfile, error: profErr } = await admin
      .from("profiles")
      .select("id, user_id")
      .eq("therapist_id", therapist_id)
      .maybeSingle();
    if (profErr) {
      console.error("profiles select error:", profErr);
    }

    if (existingProfile?.id) {
      if (existingProfile.user_id !== foundUserId) {
        const { error: updErr } = await admin
          .from("profiles")
          .update({ user_id: foundUserId })
          .eq("id", existingProfile.id);
        if (updErr) {
          console.error("profiles update error:", updErr);
        }
      }
    } else {
      const { error: insErr } = await admin
        .from("profiles")
        .insert({ user_id: foundUserId, therapist_id });
      if (insErr && (insErr as any).code !== "23505") {
        console.error("profiles insert error:", insErr);
      }
    }

    // 4) Ensure therapist role is assigned
    const { data: existingRole } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", foundUserId)
      .eq("role", "therapist")
      .maybeSingle();

    if (!existingRole) {
      const { error: roleErr } = await admin
        .from("user_roles")
        .insert({ user_id: foundUserId, role: "therapist" });
      if (roleErr && (roleErr as any).code !== "23505") {
        console.error("user_roles insert error:", roleErr);
      }
    }

    return new Response(
      JSON.stringify({ userId: foundUserId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("admin-link-user error:", err);
    return new Response(JSON.stringify({ error: err?.message || "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
