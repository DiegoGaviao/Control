import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DebugAuth() {
  const { user, session, isAuthenticated, loading, signInWithGoogle } = useAuth();

  const handleDebugGoogle = async () => {
    console.log("=== 🐛 DEBUG GOOGLE CLICADO ===");
    console.log("Estado atual:");
    console.log("- Loading:", loading);
    console.log("- Autenticado:", isAuthenticated);
    console.log("- User:", user);
    console.log("- Session:", session);
    console.log("- Redirect URL:", `${window.location.origin}/auth/callback`);
    console.log("- Current URL:", window.location.href);
    
    try {
      console.log("🔵 Iniciando signInWithGoogle...");
      await signInWithGoogle();
      console.log("✅ signInWithGoogle completado (popup deve abrir)");
    } catch (error: any) {
      console.error("=== 🔴 ERRO CAPTURADO ===");
      console.error("Mensagem:", error?.message);
      console.error("Status:", error?.status);
      console.error("Objeto completo:", error);
      alert(`Erro ao tentar login: ${error?.message || "Desconhecido"}`);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-8">
      <CardHeader>
        <CardTitle className="text-lg">Debug Auth</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm space-y-1">
          <p><strong>Loading:</strong> {loading ? "Sim" : "Não"}</p>
          <p><strong>Autenticado:</strong> {isAuthenticated ? "Sim" : "Não"}</p>
          <p><strong>User Email:</strong> {user?.email || "N/A"}</p>
          <p><strong>Session:</strong> {session ? "Ativa" : "Inativa"}</p>
          <p className="text-xs text-muted-foreground mt-2">
            <strong>Redirect URL:</strong><br />
            {`${window.location.origin}/auth/callback`}
          </p>
        </div>
        
        <Button onClick={handleDebugGoogle} variant="outline" className="w-full">
          Testar Google Login (com Debug)
        </Button>

        <Button 
          onClick={() => {
            console.clear();
            console.log("=== 🔍 CONSOLE LIMPO ===");
          }}
          variant="outline" 
          className="w-full"
        >
          Limpar Console
        </Button>
      </CardContent>
    </Card>
  );
}
