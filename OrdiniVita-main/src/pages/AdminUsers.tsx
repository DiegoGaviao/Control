import UserManagement from '@/components/admin/UserManagement';
import { useAdminGuard } from '@/hooks/useAdminGuard';

export default function AdminUsers() {
  const { hasAccess, loading } = useAdminGuard();

  if (loading || !hasAccess) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Gerenciamento de Usuários</h1>
        <p className="text-muted-foreground mt-2">
          Controle de acessos, roles e permissões do sistema
        </p>
      </div>
      <UserManagement />
    </div>
  );
}