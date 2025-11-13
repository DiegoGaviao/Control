import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTherapist } from '@/hooks/useTherapist';
import { usePreventDoubleClick } from '@/hooks/usePreventDoubleClick';
import { Button } from '@/components/ui/button';
import vitaLogo from '@/assets/vita-logo.png';
import {
  Calendar,
  LayoutDashboard,
  Users,
  Package,
  DollarSign,
  FileText,
  Settings,
  LogOut,
  Shield,
  FilePlus,
  Target,
  Receipt,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, isSuperuser } = useAuth();
  const { therapist } = useTherapist();
  const preventDoubleClick = usePreventDoubleClick();

  // Menu para terapeutas (Prontuário sempre visível, AI bloqueada por FeatureGate)
  const therapistMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Users, label: 'Pacientes', path: '/pacientes' },
    { icon: Package, label: 'Pacotes', path: '/pacotes' },
    { icon: Calendar, label: 'Agenda', path: '/agenda' },
    { icon: DollarSign, label: 'Pagamentos', path: '/pagamentos' },
    { icon: FilePlus, label: 'Prontuário', path: '/prontuario' },
    { icon: FileText, label: 'Relatórios', path: '/relatorios' },
    { icon: Target, label: 'Metas', path: '/metas' },
  ];

  // Menu para admins
  const adminMenuItems = [
    { icon: Shield, label: 'Admin', path: '/admin' },
    { icon: DollarSign, label: 'Assinaturas', path: '/admin/subscriptions' },
    { icon: Receipt, label: 'Pagamentos', path: '/admin/payments' },
    { icon: Package, label: 'Planos', path: '/admin/plans' },
    { icon: Clock, label: 'Trial Settings', path: '/admin/trial' },
    { icon: LayoutDashboard, label: 'Analytics', path: '/admin/analytics' },
  ];

  // Determinar menu a exibir
  const menuItems = isSuperuser ? adminMenuItems : therapistMenuItems;

  const handleLogout = async () => {
    preventDoubleClick(async () => {
      await signOut();
      navigate('/auth');
    });
  };

  return (
    <aside className="w-full md:w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
        <div className="flex items-center justify-center">
          <img src={vitaLogo} alt="Vita" className="h-12 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <NavLink
              key={item.path}
              to={item.path}
              data-tour={`menu-${item.label.toLowerCase()}`}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
                onNavigate?.();
              }}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Configurações sempre visível no final */}
        {!isSuperuser && (
          <NavLink
            to="/configuracoes"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors mt-4",
              location.pathname === '/configuracoes'
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
            onClick={(e) => {
              e.preventDefault();
              navigate('/configuracoes');
              onNavigate?.();
            }}
          >
            <Settings className="h-5 w-5" />
            <span>Configurações</span>
          </NavLink>
        )}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="mb-3">
          <p className="text-sm font-medium text-sidebar-foreground">
            {therapist?.name || 'Usuário'}
          </p>
          <p className="text-xs text-sidebar-foreground/60">
            {therapist?.email || ''}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full bg-white border border-border hover:bg-accent"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 mr-2 text-foreground" />
          <span className="font-bold text-foreground">Sair</span>
        </Button>
      </div>
    </aside>
  );
}
