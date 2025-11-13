import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from './useTherapist';

export interface AILimitStatus {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  loading: boolean;
}

export function useAIAnalysisLimit() {
  const { therapist } = useTherapist();
  const [limitStatus, setLimitStatus] = useState<AILimitStatus>({
    allowed: false,
    used: 0,
    limit: 0,
    remaining: 0,
    loading: true,
  });

  const checkLimit = async () => {
    if (!therapist?.id) {
      setLimitStatus(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      // Buscar subscription do terapeuta
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan_name, status')
        .eq('therapist_id', therapist.id)
        .eq('status', 'active')
        .maybeSingle();

      const planName = subscription?.plan_name?.toLowerCase() || 'free';

      // Chamar função que verifica limite
      const { data, error } = await supabase.rpc('check_ai_analysis_limit', {
        p_therapist_id: therapist.id,
        p_plan_type: planName,
      });

      if (error) {
        console.error('Error checking AI limit:', error);
        setLimitStatus(prev => ({ ...prev, loading: false }));
        return;
      }

      setLimitStatus({
        allowed: data.allowed,
        used: data.used,
        limit: data.limit,
        remaining: data.remaining,
        loading: false,
      });
    } catch (error) {
      console.error('Error checking AI limit:', error);
      setLimitStatus(prev => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    checkLimit();
  }, [therapist?.id]);

  return {
    ...limitStatus,
    refresh: checkLimit,
  };
}