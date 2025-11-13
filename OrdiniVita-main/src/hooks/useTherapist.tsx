import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface Therapist {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  timezone: string;
  currency: string;
  clinic_name: string | null;
  clinic_address: string | null;
  active: boolean;
}

interface Subscription {
  id: string;
  therapist_id: string;
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  plan_name: string;
  amount: number | null;
  next_billing_at: string | null;
  grace_period_ends_at: string | null;
}

export function useTherapist() {
  const { user } = useAuth();
  const [therapist, setTherapist] = useState<Therapist | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasTherapistRole, setHasTherapistRole] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchTherapistData();
  }, [user?.id]);

  const fetchTherapistData = async () => {
    try {
      let therapistId: string | null = null;

      // Tentar obter via profile do usuário
      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (profile?.therapist_id) {
        therapistId = profile.therapist_id as string;
      }

      // Se não houver profile vinculado ainda, tentar vincular via função (usa email para localizar terapeuta no backend)
      if (!therapistId && user?.email) {
        try {
          await supabase.functions.invoke('complete-therapist-profile', {
            body: {
              therapist_email: user.email,
              user_id: user.id,
            },
          });

          // Recarregar profile para obter o therapist_id após o vínculo
          const { data: profileAfter } = await supabase
            .from('profiles')
            .select('therapist_id')
            .eq('user_id', user!.id)
            .maybeSingle();

          if (profileAfter?.therapist_id) {
            therapistId = profileAfter.therapist_id as string;
          }
        } catch (completeErr) {
          console.error('❌ Falha ao completar perfil automaticamente:', completeErr);
        }
      }

      if (!therapistId) {
        setTherapist(null);
        setSubscription(null);
        setHasTherapistRole(false);
        return;
      }

      // Dados do terapeuta
      const { data: therapistData, error: therapistError } = await supabase
        .from('therapists')
        .select('*')
        .eq('id', therapistId)
        .single();
      if (therapistError) throw therapistError;
      setTherapist(therapistData);

      // Assinatura (mais recente)
      const { data: subscriptionData, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('therapist_id', therapistId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (subscriptionError) throw subscriptionError;
      setSubscription(subscriptionData);

      // Role de terapeuta
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id)
        .eq('role', 'therapist')
        .maybeSingle();
      if (roleError) throw roleError;
      setHasTherapistRole(!!roleData);
    } catch (error) {
      console.error('Error fetching therapist data:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasActiveSubscription = () => {
    if (!subscription) return false;
    
    if (subscription.status === 'active' || subscription.status === 'trialing') {
      return true;
    }

    // Check grace period
    if (subscription.status === 'past_due' && subscription.grace_period_ends_at) {
      return new Date(subscription.grace_period_ends_at) > new Date();
    }

    return false;
  };

  const isProfileComplete = () => {
    // Perfil completo requer:
    // 1. Therapist record exists and active
    // 2. Subscription exists e ativa (ou trial/grace)
    // 3. Profile linked to therapist_id (já verificado no fetch)
    // 4. Role 'therapist' atribuída ao usuário
    return !!therapist && therapist.active && hasActiveSubscription() && hasTherapistRole;
  };

  const missingSteps = () => {
    const missing: string[] = [];
    if (!therapist) missing.push('faltando registro de terapeuta');
    else if (!therapist.active) missing.push('terapeuta inativo');
    if (!subscription) missing.push('faltando assinatura');
    else if (!hasActiveSubscription()) missing.push('assinatura inativa');
    if (!hasTherapistRole) missing.push('faltando role therapist');
    return missing;
  };

  return {
    therapist,
    subscription,
    loading,
    hasActiveSubscription: hasActiveSubscription(),
    isProfileComplete: isProfileComplete(),
    hasTherapistRole,
    missingSteps: missingSteps(),
    refetch: fetchTherapistData,
  };
}
