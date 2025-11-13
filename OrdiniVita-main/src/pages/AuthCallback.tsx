import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      console.log("🔄 AuthCallback: Processando callback...");
      console.log("URL atual:", window.location.href);
      
      try {
        // Trata OAuth (PKCE) e magic link
        const { data, error } = await supabase.auth.exchangeCodeForSession(window.location.href);
        
        if (error) {
          console.error("🔴 Erro ao trocar código por sessão:", error);
          throw error;
        }
        
        console.log("✅ Sessão obtida:", data?.session?.user?.email);

        // SEMPRE tentar completar perfil de terapeuta no primeiro login
        if (data?.session?.user) {
          const userId = data.session.user.id;
          const userEmail = data.session.user.email;
          
          console.log("🔍 Verificando se usuário é terapeuta:", userEmail);
          
          // Buscar profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('therapist_id')
            .eq('user_id', userId)
            .maybeSingle();

          if (profile?.therapist_id) {
            // Já tem profile vinculado, verificar se está completo
            console.log("✅ Profile encontrado, verificando completude...");
            
            const { data: subscription } = await supabase
              .from('subscriptions')
              .select('status')
              .eq('therapist_id', profile.therapist_id)
              .maybeSingle();

            const { data: role } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', userId)
              .eq('role', 'therapist')
              .maybeSingle();

            if (!subscription || subscription.status !== 'active' || !role) {
              console.log("🔧 Perfil incompleto, completando...");
              
              try {
                const { data: completeData, error: completeError } = await supabase.functions.invoke(
                  'complete-therapist-profile',
                  {
                    body: {
                      therapist_id: profile.therapist_id,
                      user_id: userId,
                    },
                  }
                );

                if (completeError) throw completeError;
                console.log("✅ Perfil completado:", completeData);
              } catch (completeErr: any) {
                console.error("❌ Erro ao completar perfil:", completeErr);
              }
            }
          } else {
            // Sem profile ainda, procurar terapeuta por email
            console.log('🔎 Procurando terapeuta por email:', userEmail);
            const { data: therapistByEmail } = await supabase
              .from('therapists')
              .select('id, active')
              .eq('email', userEmail)
              .maybeSingle();

            if (therapistByEmail?.id) {
              console.log('🔧 Terapeuta encontrado! Completando perfil...');
              try {
                const { data: completeData, error: completeError } = await supabase.functions.invoke(
                  'complete-therapist-profile',
                  {
                    body: {
                      therapist_id: therapistByEmail.id,
                      user_id: userId,
                    },
                  }
                );
                if (completeError) throw completeError;
                console.log('✅ Perfil completado para novo login:', completeData);
              } catch (err) {
                console.error('❌ Falha ao completar perfil:', err);
              }
            } else {
              console.log('ℹ️ Usuário não é terapeuta cadastrado');
            }
          }
        }
      } catch (e: any) {
        console.warn("⚠️ Erro no callback (pode ser normal se já autenticado):", e?.message);
      } finally {
        console.log("🔄 Redirecionando para dashboard...");
        navigate("/dashboard", { replace: true });
      }
    };
    void run();
  }, [navigate]);

  return <div style={{ padding: 24 }}>Finalizando login…</div>;
}
