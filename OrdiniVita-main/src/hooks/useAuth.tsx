import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";

// Auth context com Supabase OAuth (Google) e Magic Link por email
// Mantemos estados de user + session para evitar problemas de refresh
// e adicionamos flags de papel para telas que dependem disso.
type AuthContextType = {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  loading: boolean;
  isTherapist: boolean;
  isSuperuser: boolean;
  signInWithOtp: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTherapist, setIsTherapist] = useState(false);
  const [isSuperuser, setIsSuperuser] = useState(false);

  useEffect(() => {
    console.log("🔐 AuthProvider iniciado (Supabase)");

    // Listener primeiro
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("🔐 onAuthStateChange:", event, session?.user?.email);
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        // Evitar deadlock: buscar dados extras depois
        setTimeout(() => {
          void refreshRoleFlags(session.user.id);
        }, 0);
      } else {
        setIsTherapist(false);
        setIsSuperuser(false);
      }

      setLoading(false);
    });

    // Depois, sessão existente
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) void refreshRoleFlags(session.user.id);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const refreshRoleFlags = async (uid: string) => {
    try {
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("therapist_id").eq("user_id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);

      setIsTherapist(!!profile?.therapist_id);
      setIsSuperuser(!!roles?.some((r) => r.role === "superuser"));
      console.log("🔐 Flags atualizadas:", { isTherapist: !!profile?.therapist_id, isSuperuser: !!roles?.some((r) => r.role === "superuser") });
    } catch (error) {
      console.warn("⚠️ Erro ao atualizar flags:", error);
      setIsTherapist(false);
      setIsSuperuser(false);
    }
  };

  const signInWithOtp = async (email: string) => {
    console.log("📧 Iniciando Magic Link para:", email);
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) {
      console.error("📧 Erro no Magic Link:", error);
      throw error;
    }
    console.log("📧 Magic Link enviado com sucesso");
  };

  const signInWithGoogle = async () => {
    console.log("🔵 Iniciando Google OAuth (Supabase)");
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "consent", access_type: "offline" },
        },
      });
      if (error) throw error;
      console.log("🔵 OAuth iniciado:", data?.url);
    } catch (error: any) {
      console.error("🔴 Google OAuth error:", error?.message || error);
      throw error;
    }
  };

  const signOut = async () => {
    console.log("🚪 Sign out (Supabase)");
    await supabase.auth.signOut();
  };

  const value: AuthContextType = {
    user,
    session,
    isAuthenticated: !!session?.user,
    loading,
    isTherapist,
    isSuperuser,
    signInWithOtp,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
