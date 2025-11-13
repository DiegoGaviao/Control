import { useAuth } from "@/hooks/useAuth";
import { useNavigate, Outlet, NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, Users, Folder, DollarSign, BarChart3, Settings, Shield } from "lucide-react";
import { useEffect } from "react";

export default function AppLayout() {
  const { user, isAuthenticated, loading, signOut } = useAuth();
  const navigate = useNavigate();

  // Se não estiver autenticado, redireciona para /auth
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [loading, isAuthenticated, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r">
        <div className="p-6 border-b">
          <h1 className="text-xl font-semibold text-sage-700">Ordine</h1>
          <p className="text-xs text-muted-foreground">Sistema de Terapia</p>
        </div>

        <nav className="flex flex-col p-4 space-y-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Calendar className="h-4 w-4" /> Dashboard
          </NavLink>

          <NavLink
            to="/agenda"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Calendar className="h-4 w-4" /> Agenda
          </NavLink>

          <NavLink
            to="/pacientes"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Users className="h-4 w-4" /> Pacientes
          </NavLink>

          <NavLink
            to="/pacotes"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Folder className="h-4 w-4" /> Pacotes
          </NavLink>

          <NavLink
            to="/pagamentos"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <DollarSign className="h-4 w-4" /> Pagamentos
          </NavLink>

          <NavLink
            to="/relatorios"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <BarChart3 className="h-4 w-4" /> Relatórios
          </NavLink>

          <NavLink
            to="/configuracoes"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Settings className="h-4 w-4" /> Configurações
          </NavLink>

          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-2 p-2 rounded-md transition ${
                isActive ? "bg-sage-100 text-sage-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <Shield className="h-4 w-4" /> Admin
          </NavLink>
        </nav>

        <div className="mt-auto p-4 border-t">
          <p className="text-xs text-muted-foreground mb-2">Usuário atual:</p>
          <p className="text-sm font-medium text-gray-700 truncate">{user?.email}</p>
          <Button
            variant="outline"
            className="w-full mt-3"
            onClick={async () => {
              await signOut();
              navigate("/auth");
            }}
          >
            Sair
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
