import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTherapist } from './useTherapist';
import { toast } from 'sonner';

/**
 * Hook para verificar se o terapeuta tem subscription ativa
 * Redireciona para página de pagamento se necessário
 */
export function useSubscriptionGuard() {
  const navigate = useNavigate();
  const { subscription, loading, hasActiveSubscription, isProfileComplete, missingSteps } = useTherapist();

  useEffect(() => {
    if (loading) return;

      if (!isProfileComplete) {
        console.log('⚠️ Perfil incompleto detectado');

        const details = missingSteps?.length ? ` Detalhes: ${missingSteps.join(', ')}` : '';
        toast.error(`Seu perfil está incompleto.${details}`);

        if (subscription && !hasActiveSubscription) {
          console.log('⚠️ Subscription inativa:', subscription.status);
          if (subscription.status === 'past_due') {
            toast.error('Seu pagamento está pendente. Regularize para continuar usando o sistema.');
          } else if (subscription.status === 'canceled') {
            toast.error('Sua assinatura foi cancelada. Renove para continuar.');
          }
        }

        // TODO: Redirecionar para página de pagamento ou setup
        return;
      }
  }, [subscription, loading, hasActiveSubscription, isProfileComplete, navigate]);

  return {
    hasAccess: isProfileComplete,
    subscription,
    loading,
  };
}
