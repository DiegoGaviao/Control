import { useEffect, useState } from 'react';
import { useTherapist } from './useTherapist';

interface TrialStatus {
  isInTrial: boolean;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  daysRemaining: number;
  isExpired: boolean;
  loading: boolean;
}

export function useTrialStatus(): TrialStatus {
  const { therapist, loading: therapistLoading } = useTherapist();
  const [trialStatus, setTrialStatus] = useState<TrialStatus>({
    isInTrial: false,
    trialStartedAt: null,
    trialEndsAt: null,
    daysRemaining: 0,
    isExpired: false,
    loading: true,
  });

  useEffect(() => {
    if (therapistLoading || !therapist) {
      setTrialStatus(prev => ({ ...prev, loading: therapistLoading }));
      return;
    }

    const calculateTrialStatus = () => {
      const { trial_started_at, trial_ends_at } = therapist as any;

      if (!trial_started_at || !trial_ends_at) {
        setTrialStatus({
          isInTrial: false,
          trialStartedAt: null,
          trialEndsAt: null,
          daysRemaining: 0,
          isExpired: false,
          loading: false,
        });
        return;
      }

      const now = new Date();
      const endsAt = new Date(trial_ends_at);

      const msRemaining = endsAt.getTime() - now.getTime();
      const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));
      const isExpired = msRemaining <= 0;
      const isInTrial = msRemaining > 0;

      setTrialStatus({
        isInTrial,
        trialStartedAt: trial_started_at,
        trialEndsAt: trial_ends_at,
        daysRemaining: Math.max(0, daysRemaining),
        isExpired,
        loading: false,
      });
    };

    calculateTrialStatus();

    // Atualizar a cada hora
    const interval = setInterval(calculateTrialStatus, 1000 * 60 * 60);
    return () => clearInterval(interval);
  }, [therapist, therapistLoading]);

  return trialStatus;
}