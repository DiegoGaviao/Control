import React from 'react';
import { Button } from '@/components/ui/button';
import { Lock, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUserPlan } from '@/hooks/usePlanFeatures';

interface FeatureGateDynamicProps {
  feature: 'ai' | 'ai_analysis' | 'ai_chat' | 'white_label' | 'api_access';
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showUpgradePrompt?: boolean;
}

export function FeatureGateDynamic({ 
  feature, 
  children, 
  fallback,
  showUpgradePrompt = true 
}: FeatureGateDynamicProps) {
  const navigate = useNavigate();
  const { planFeatures, loading } = useCurrentUserPlan();

  if (loading) {
    return <div className="animate-pulse h-20 bg-muted rounded"></div>;
  }

  if (!planFeatures) {
    if (fallback) return <>{fallback}</>;
    return null;
  }

  const checkAccess = (): { allowed: boolean; message?: string } => {
    // Robust AI access detection: allow if explicit flag, positive monthly limit, or known pro/enterprise plan names
    const aiAllowed = Boolean(planFeatures.ai_enabled) 
      || (typeof planFeatures.ai_monthly_limit === 'number' && (planFeatures.ai_monthly_limit ?? 0) > 0)
      || (/professional|enterprise/i.test((planFeatures as any).name ?? ''));

    switch (feature) {
      case 'ai':
      case 'ai_analysis':
        return {
          allowed: aiAllowed,
          message: 'Upgrade para um plano com IA habilitada para acessar análises clínicas',
        };
      case 'ai_chat':
        return {
          allowed: Boolean(planFeatures.max_ai_chat),
          message: 'Upgrade para Professional ou Enterprise para acessar o chat de IA',
        };
      case 'white_label':
        return {
          allowed: planFeatures.white_label,
          message: 'Upgrade para Enterprise para personalização white label',
        };
      case 'api_access':
        return {
          allowed: planFeatures.api_access,
          message: 'Upgrade para Enterprise para acesso à API',
        };
      default:
        return { allowed: true };
    }
  };

  const access = checkAccess();

  if (access.allowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showUpgradePrompt) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5" />
          <div>
            <p className="font-semibold">Recurso Premium Bloqueado</p>
            <p className="text-sm text-white/90">{access.message}</p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => navigate('/configuracoes/pagamento')}
          className="gap-2 bg-white text-orange-600 hover:bg-white/90"
        >
          <Zap className="h-4 w-4" />
          Fazer Upgrade Agora
        </Button>
      </div>
    </div>
  );
}