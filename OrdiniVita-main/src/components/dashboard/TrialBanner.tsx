import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Clock, AlertTriangle, Zap } from 'lucide-react';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function TrialBanner() {
  const { isInTrial, daysRemaining, isExpired, loading } = useTrialStatus();
  const navigate = useNavigate();

  if (loading || (!isInTrial && !isExpired)) {
    return null;
  }

  if (isExpired) {
    return (
      <Alert variant="destructive" className="shadow-lg">
        <AlertTriangle className="h-5 w-5" />
        <AlertTitle className="text-lg font-semibold">
          Período de teste expirado
        </AlertTitle>
        <AlertDescription className="mt-2">
          <p className="mb-4">
            Seu período de teste terminou. Assine agora para continuar usando todos os recursos do sistema.
          </p>
          <Button 
            variant="default" 
            onClick={() => navigate('/checkout')}
            className="shadow-button hover:shadow-card-hover"
          >
            <Zap className="h-4 w-4 mr-2" />
            Assinar Agora
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  // Trial ativo
  const isCloseToExpiry = daysRemaining <= 3;

  return (
    <Alert 
      variant={isCloseToExpiry ? "destructive" : "default"}
      className={cn(
        "shadow-lg border-2",
        isCloseToExpiry ? "border-destructive" : "border-primary"
      )}
    >
      <Clock className="h-5 w-5" />
      <AlertTitle className="text-lg font-semibold">
        {isCloseToExpiry ? '⚠️ Trial expirando em breve!' : '✨ Período de teste ativo'}
      </AlertTitle>
      <AlertDescription className="mt-2">
        <div className="space-y-3">
          <p>
            {daysRemaining === 1 ? (
              <span className="font-bold">Último dia de teste!</span>
            ) : daysRemaining === 0 ? (
              <span className="font-bold">Trial expira hoje!</span>
            ) : (
              <>
                Você tem <span className="font-bold text-2xl">{daysRemaining}</span> {daysRemaining === 1 ? 'dia' : 'dias'} de teste restante{daysRemaining !== 1 ? 's' : ''}.
              </>
            )}
          </p>
          
          {isCloseToExpiry && (
            <p className="text-sm">
              Assine agora para não perder o acesso aos seus dados e continuar aproveitando todos os recursos!
            </p>
          )}

          <div className="flex gap-2 flex-wrap">
            <Button 
              variant={isCloseToExpiry ? "default" : "outline"}
              size="sm"
              onClick={() => navigate('/checkout')}
              className="shadow-button"
            >
              <Zap className="h-4 w-4 mr-2" />
              {isCloseToExpiry ? 'Assinar Agora' : 'Ver Planos'}
            </Button>
            
            {!isCloseToExpiry && (
              <Button 
                variant="ghost"
                size="sm"
                onClick={() => navigate('/checkout')}
              >
                Saiba Mais
              </Button>
            )}
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
}