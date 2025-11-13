import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

/**
 * Hook para proteger rotas administrativas
 * Redireciona para dashboard se não for superuser
 */
export function useAdminGuard() {
  const navigate = useNavigate();
  const { isSuperuser, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!isSuperuser) {
      console.log('⚠️ Acesso admin negado - redirecionando');
      toast.error('Acesso restrito a administradores');
      navigate('/dashboard');
    }
  }, [isSuperuser, loading, navigate]);

  return { hasAccess: isSuperuser, loading };
}
