import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface PlanFeatures {
  id: string;
  name: string;
  ai_enabled: boolean;
  ai_monthly_limit: number;
  ai_approaches: number;
  max_ai_chat: boolean;
  priority_support: boolean;
  white_label: boolean;
  custom_domain: boolean;
  api_access: boolean;
  max_patients: number | null;
  max_sessions_per_month: number | null;
}

export function usePlanFeatures(planId?: string) {
  const [plan, setPlan] = useState<PlanFeatures | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!planId) {
      setLoading(false);
      return;
    }

    fetchPlanFeatures();
  }, [planId]);

  const fetchPlanFeatures = async () => {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .eq('id', planId)
        .single();

      if (error) throw error;
      setPlan(data);
    } catch (error) {
      console.error('Error fetching plan features:', error);
    } finally {
      setLoading(false);
    }
  };

  return { plan, loading, refetch: fetchPlanFeatures };
}

export function useCurrentUserPlan() {
  const [planFeatures, setPlanFeatures] = useState<PlanFeatures | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentPlan();

    // Setup realtime subscription for plan changes
    const channel = supabase
      .channel('subscriptions-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscriptions',
        },
        (payload) => {
          console.log('Subscription changed:', payload);
          // Refetch plan when subscription changes
          fetchCurrentPlan();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCurrentPlan = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // 1) Tentar obter o profile do usuário
      let { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user.id)
        .maybeSingle();

      // 2) Se não houver vínculo, completar perfil automaticamente (liga user → therapist)
      if (!profile?.therapist_id && user.email) {
        try {
          await supabase.functions.invoke('complete-therapist-profile', {
            body: {
              therapist_email: user.email,
              user_id: user.id,
            },
          });
          // Rebuscar o profile após o vínculo
          const retry = await supabase
            .from('profiles')
            .select('therapist_id')
            .eq('user_id', user.id)
            .maybeSingle();
          profile = retry.data ?? profile;
        } catch (e) {
          console.warn('complete-therapist-profile falhou ou não era necessário:', e);
        }
      }

      if (!profile?.therapist_id) {
        setLoading(false);
        return;
      }

      // 3) Buscar a assinatura ativa mais recente
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan_id, plan_name')
        .eq('therapist_id', profile.therapist_id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // 4) Resolver o plano: por ID → por nome → plano gratuito
      if (subscription?.plan_id) {
        const { data: plan } = await supabase
          .from('plans')
          .select('*')
          .eq('id', subscription.plan_id)
          .single();
        setPlanFeatures(plan);
        return;
      }

      if (subscription?.plan_name) {
        const { data: planByName } = await supabase
          .from('plans')
          .select('*')
          .ilike('name', subscription.plan_name)
          .limit(1)
          .maybeSingle();
        if (planByName) {
          setPlanFeatures(planByName);
          return;
        }
      }

      const { data: freePlan } = await supabase
        .from('plans')
        .select('*')
        .eq('is_free', true)
        .limit(1)
        .maybeSingle();

      setPlanFeatures(freePlan);
    } catch (error) {
      console.error('Error fetching current plan:', error);
    } finally {
      setLoading(false);
    }
  };

  return { planFeatures, loading, refetch: fetchCurrentPlan };
}