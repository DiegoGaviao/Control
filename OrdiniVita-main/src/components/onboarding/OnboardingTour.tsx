import { useEffect, useState } from 'react';
import Joyride, { CallBackProps, STATUS, Step } from 'react-joyride';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const steps: Step[] = [
  {
    target: 'body',
    content: (
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Bem-vindo ao Sistema!</h2>
        <p className="text-muted-foreground">
          Vamos fazer um tour rápido para você conhecer o fluxo básico do sistema.
        </p>
      </div>
    ),
    placement: 'center',
    disableBeacon: true,
  },
  {
    target: '[data-tour="menu-pacientes"]',
    content: (
      <div>
        <h3 className="text-lg font-semibold mb-2">1. Cadastre seus Pacientes</h3>
        <p className="text-sm text-muted-foreground">
          Comece criando o cadastro dos seus pacientes. É aqui que você gerencia todas as informações deles.
        </p>
      </div>
    ),
    placement: 'right',
  },
  {
    target: '[data-tour="menu-pacotes"]',
    content: (
      <div>
        <h3 className="text-lg font-semibold mb-2">2. Crie Pacotes de Sessões</h3>
        <p className="text-sm text-muted-foreground">
          Depois de cadastrar os pacientes, crie pacotes de sessões para eles. Defina quantidade e valores.
        </p>
      </div>
    ),
    placement: 'right',
  },
  {
    target: '[data-tour="menu-agenda"]',
    content: (
      <div>
        <h3 className="text-lg font-semibold mb-2">3. Agende as Sessões</h3>
        <p className="text-sm text-muted-foreground">
          Organize sua agenda agendando sessões com seus pacientes. Você pode vincular as sessões aos pacotes.
        </p>
      </div>
    ),
    placement: 'right',
  },
  {
    target: '[data-tour="menu-pagamentos"]',
    content: (
      <div>
        <h3 className="text-lg font-semibold mb-2">4. Registre os Pagamentos</h3>
        <p className="text-sm text-muted-foreground">
          Controle os pagamentos recebidos, parcele valores e mantenha suas finanças organizadas.
        </p>
      </div>
    ),
    placement: 'right',
  },
  {
    target: 'body',
    content: (
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Pronto!</h2>
        <p className="text-muted-foreground mb-4">
          Agora você conhece o fluxo básico do sistema. Explore as outras funcionalidades no seu ritmo!
        </p>
        <p className="text-sm text-muted-foreground">
          Dica: Você sempre pode acessar a ajuda nas configurações.
        </p>
      </div>
    ),
    placement: 'center',
  },
];

export function OnboardingTour() {
  const { user } = useAuth();
  const [run, setRun] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkOnboarding();
  }, [user]);

  const checkOnboarding = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('user_id', user.id)
        .single();

      // Se não tem o campo ou é false, mostra o tour
      if (!profile?.onboarding_completed) {
        setRun(true);
      }
    } catch (error) {
      console.error('Error checking onboarding:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoyrideCallback = async (data: CallBackProps) => {
    const { status } = data;
    const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED];

    if (finishedStatuses.includes(status) && user) {
      setRun(false);
      
      try {
        // Marca o onboarding como completo
        await supabase
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('user_id', user.id);
      } catch (error) {
        console.error('Error updating onboarding status:', error);
      }
    }
  };

  if (loading) return null;

  return (
    <Joyride
      steps={steps}
      run={run}
      continuous
      showProgress
      showSkipButton
      callback={handleJoyrideCallback}
      styles={{
        options: {
          primaryColor: 'hsl(var(--primary))',
          textColor: 'hsl(var(--foreground))',
          backgroundColor: 'hsl(var(--card))',
          arrowColor: 'hsl(var(--card))',
          zIndex: 10000,
        },
        buttonNext: {
          backgroundColor: 'hsl(var(--primary))',
          color: 'hsl(var(--primary-foreground))',
          borderRadius: '0.5rem',
          padding: '0.5rem 1rem',
        },
        buttonBack: {
          color: 'hsl(var(--muted-foreground))',
          marginRight: '0.5rem',
        },
        buttonSkip: {
          color: 'hsl(var(--muted-foreground))',
        },
        tooltip: {
          borderRadius: '0.75rem',
          padding: '1.5rem',
        },
        tooltipContent: {
          padding: '0.5rem 0',
        },
      }}
      locale={{
        back: 'Voltar',
        close: 'Fechar',
        last: 'Finalizar',
        next: 'Próximo',
        skip: 'Pular tutorial',
      }}
    />
  );
}
