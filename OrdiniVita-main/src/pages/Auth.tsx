import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import vitaLogo from "@/assets/vita-logo.png";

export default function Auth() {
  const navigate = useNavigate();
  const { isAuthenticated, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Preencha email e senha");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      toast.success("Login realizado!");
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      console.error("Erro ao fazer login:", error);
      toast.error(error?.message || "Email ou senha incorretos");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    console.log("🔵 Botão Google clicado");
    try {
      await signInWithGoogle();
      console.log("🔵 signInWithGoogle retornou (popup aberto ou erro)");
      // Popup opened - don't reset loading yet
    } catch (error: any) {
      console.error("🔴 Erro Google OAuth:", error);
      
      // Show specific error messages
      let errorMsg = "Erro ao conectar com Google.";
      if (error?.message?.includes("provider")) {
        errorMsg = "Google OAuth não configurado. Configure no Backend.";
      } else if (error?.message?.includes("redirect")) {
        errorMsg = "URL de redirect inválida. Verifique configurações.";
      } else if (error?.message) {
        errorMsg = error.message;
      }
      
      alert(errorMsg);
      setGoogleLoading(false);
    }
  };
  return (
    <div
      className="min-h-screen bg-gradient-hero flex items-center justify-center p-4 relative overflow-hidden"
      style={{ marginTop: "60px" }}
    >
      {/* Decorative elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-secondary/20 via-transparent to-transparent opacity-50" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-accent/20 via-transparent to-transparent opacity-50" />
      
      <Card className="w-full max-w-md shadow-card-hover border-border/50 backdrop-blur-sm bg-card/95 relative z-10">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center mb-2">
            <img src={vitaLogo} alt="Vita" className="h-20 w-20 animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
          </div>
          <CardDescription className="text-base text-muted-foreground">
            Gestão completa para terapeutas
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handlePasswordSignIn} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="login-email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="login-email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="login-password" className="text-sm font-medium">
                Senha
              </label>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full shadow-button hover:shadow-card-hover transition-all" disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground">ou continue com</span>
            </div>
          </div>

          <Button onClick={handleGoogleLogin} variant="outline" className="w-full" disabled={googleLoading}>
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {googleLoading ? "Abrindo Google…" : "Entrar com Google"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
