import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from './useTherapist';

interface DashboardStats {
  appointmentsToday: number;
  activePatients: number;
  monthRevenue: number;
  completedSessions: number;
  newPatientsThisMonth: number;
}

export function useDashboardStats() {
  const { therapist, loading: therapistLoading } = useTherapist();
  const [stats, setStats] = useState<DashboardStats>({
    appointmentsToday: 0,
    activePatients: 0,
    monthRevenue: 0,
    completedSessions: 0,
    newPatientsThisMonth: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (therapistLoading || !therapist?.id) {
      setLoading(false);
      return;
    }

    fetchStats();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions', filter: `therapist_id=eq.${therapist.id}` }, () => fetchStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients', filter: `therapist_id=eq.${therapist.id}` }, () => fetchStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments', filter: `therapist_id=eq.${therapist.id}` }, () => fetchStats())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [therapist, therapistLoading]);

  const fetchStats = async () => {
    if (!therapist?.id) return;

    try {
      setLoading(true);
      console.log('📊 Carregando estatísticas para terapeuta:', therapist.id);

      // Get today's date range
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Get current month range
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

      console.log('📅 Período do mês:', monthStart.toISOString(), 'até', monthEnd.toISOString());

      // Fetch appointments today
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('sessions')
        .select('id', { count: 'exact' })
        .eq('therapist_id', therapist.id)
        .gte('scheduled_at', today.toISOString())
        .lt('scheduled_at', tomorrow.toISOString());

      if (appointmentsError) throw appointmentsError;
      console.log('📅 Agendamentos hoje:', appointmentsData?.length || 0);

      // Fetch active patients
      const { data: patientsData, error: patientsError } = await supabase
        .from('patients')
        .select('id, created_at', { count: 'exact' })
        .eq('therapist_id', therapist.id)
        .eq('active', true);

      if (patientsError) throw patientsError;
      console.log('👥 Pacientes ativos:', patientsData?.length || 0);

      // Calculate new patients this month
      const newPatientsThisMonth = patientsData?.filter(p => {
        const createdAt = new Date(p.created_at);
        return createdAt >= monthStart && createdAt <= monthEnd;
      }).length || 0;
      console.log('🆕 Novos pacientes este mês:', newPatientsThisMonth);

      // Fetch month revenue from confirmed payments
      const { data: confirmedPayments, error: paymentsError } = await supabase
        .from('payments')
        .select('amount, paid_amount, status, confirmed_at')
        .eq('therapist_id', therapist.id)
        .eq('status', 'confirmed')
        .gte('confirmed_at', monthStart.toISOString())
        .lte('confirmed_at', monthEnd.toISOString());

      if (paymentsError) throw paymentsError;
      console.log('💰 Pagamentos confirmados:', confirmedPayments?.length || 0, confirmedPayments);

      const monthRevenue = confirmedPayments?.reduce((sum, p: any) => sum + Number((p.paid_amount ?? p.amount) ?? 0), 0) || 0;
      console.log('💵 Receita do mês:', monthRevenue);

      // Fetch completed sessions this month
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('sessions')
        .select('id', { count: 'exact' })
        .eq('therapist_id', therapist.id)
        .eq('status', 'done')
        .gte('scheduled_at', monthStart.toISOString())
        .lte('scheduled_at', monthEnd.toISOString());

      if (sessionsError) throw sessionsError;

      setStats({
        appointmentsToday: appointmentsData?.length || 0,
        activePatients: patientsData?.length || 0,
        monthRevenue,
        completedSessions: sessionsData?.length || 0,
        newPatientsThisMonth,
      });
    } catch (error) {
      console.error('❌ Erro ao carregar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  return { stats, loading, refetch: fetchStats };
}
