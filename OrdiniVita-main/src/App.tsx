import { Toaster } from "sonner";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import { Loader2, Menu } from "lucide-react";
import { AuthProvider } from "@/hooks/useAuth";
import { useState, useMemo } from "react";

import Landing from "./pages/Landing";
import Checkout from "./pages/Checkout";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import Onboarding from "./pages/Onboarding";
import OnboardingComplete from "./pages/OnboardingComplete";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Pacientes from "./pages/Pacientes";
import Agenda from "./pages/Agenda";
import Pacotes from "./pages/Pacotes";
import Pagamentos from "./pages/Pagamentos";
import Relatorios from "./pages/Relatorios";
import Configuracoes from "./pages/Configuracoes";
import ConfiguracoesPagamento from "./pages/ConfiguracoesPagamento";
import Prontuario from "./pages/Prontuario";
import Metas from "./pages/Metas";
import Admin from "./pages/Admin";
import AdminUsers from "./pages/AdminUsers";
import AdminPlansSimplified from "./pages/AdminPlansSimplified";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminSubscriptions from "./pages/AdminSubscriptions";
import AdminPayments from "./pages/AdminPayments";
import AdminTrialSettings from "./pages/AdminTrialSettings";
import NotFound from "./pages/NotFound";
import Health from "./pages/Health";
import PatientDashboard from "./pages/PatientDashboard";
import PerfilPublico from "./pages/PerfilPublico";

import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import Sidebar from "@/components/layout/Sidebar";
import { useAuth } from "@/hooks/useAuth";
import { OnboardingTour } from "@/components/onboarding/OnboardingTour";

function Shell() {
  const { isAuthenticated, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <OnboardingTour />
      
      {/* Mobile header with Drawer */}
      <header className="sticky top-0 z-40 bg-background border-b md:hidden">
        <div className="flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-2">
            <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
              <DrawerTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Abrir menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </DrawerTrigger>
              <DrawerContent className="h-[85vh] p-0">
                <Sidebar onNavigate={() => setMobileOpen(false)} />
              </DrawerContent>
            </Drawer>
            <span className="text-base font-semibold text-foreground">Ordini</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await signOut();
              navigate("/auth");
            }}
          >
            Sair
          </Button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <div className="hidden md:block">
          <Sidebar />
        </div>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}


export default function App() {
  // Sempre usar BrowserRouter (funciona nativamente no Lovable)
  const Router = BrowserRouter;
  
  // Criar QueryClient de forma segura dentro do componente
  const queryClient = useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutos
        refetchOnWindowFocus: false,
      },
    },
  }), []);
  
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/health" element={<Health />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/checkout/success" element={<CheckoutSuccess />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/onboarding/complete" element={<OnboardingComplete />} />
              <Route path="/perfil/:slug" element={<PerfilPublico />} />

              <Route element={<Shell />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/agenda" element={<Agenda />} />
                <Route path="/pacientes" element={<Pacientes />} />
                <Route path="/pacientes/:patientId/dashboard" element={<PatientDashboard />} />
                <Route path="/pacotes" element={<Pacotes />} />
                <Route path="/pagamentos" element={<Pagamentos />} />
                <Route path="/relatorios" element={<Relatorios />} />
                <Route path="/prontuario" element={<Prontuario />} />
                <Route path="/prontuario/:patientId" element={<Prontuario />} />
                <Route path="/metas" element={<Metas />} />
                <Route path="/configuracoes" element={<Configuracoes />} />
                <Route path="/configuracoes/pagamento" element={<ConfiguracoesPagamento />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/subscriptions" element={<AdminSubscriptions />} />
                <Route path="/admin/payments" element={<AdminPayments />} />
                <Route path="/admin/plans" element={<AdminPlansSimplified />} />
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
                <Route path="/admin/trial" element={<AdminTrialSettings />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Router>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
