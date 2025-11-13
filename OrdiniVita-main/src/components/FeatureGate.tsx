import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Lock, Zap } from 'lucide-react';
import { canAccessFeature, PlanType } from '@/lib/features';
import { useNavigate } from 'react-router-dom';

interface FeatureGateProps {
  feature: string;
  plan: PlanType;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function FeatureGate({ feature, plan, children, fallback }: FeatureGateProps) {
  const navigate = useNavigate();
  const access = canAccessFeature(plan, feature);

  if (access.allowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <Alert className="border-amber-200 bg-amber-50">
      <Lock className="h-4 w-4 text-amber-600" />
      <AlertTitle className="text-amber-800">Feature Bloqueada</AlertTitle>
      <AlertDescription className="text-amber-700">
        <p className="mb-3">{access.message}</p>
        <Button
          size="sm"
          onClick={() => navigate('/configuracoes/pagamento')}
          className="gap-2"
        >
          <Zap className="h-4 w-4" />
          Fazer Upgrade
        </Button>
      </AlertDescription>
    </Alert>
  );
}
