import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from './useTherapist';
import { toast } from 'sonner';
import { startOfMonth, subMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MonthlyRevenue {
  month: string;
  revenue: number;
  paymentsCount: number;
  sessionsCount: number;
  monthDate: Date;
}

export function useFinancialChart() {
  const { therapist } = useTherapist();
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!therapist?.id) return;

    const fetchMonthlyRevenue = async () => {
      try {
        setLoading(true);

        // Get last 12 months of payments
        const twelveMonthsAgo = startOfMonth(subMonths(new Date(), 11));

        // Fetch payments
        const { data: paymentsData, error: paymentsError } = await supabase
          .from('payments')
          .select('confirmed_at, paid_amount, amount, status')
          .eq('therapist_id', therapist.id)
          .eq('status', 'confirmed')
          .gte('confirmed_at', twelveMonthsAgo.toISOString())
          .order('confirmed_at', { ascending: true });

        if (paymentsError) throw paymentsError;

        // Fetch sessions
        const { data: sessionsData, error: sessionsError } = await supabase
          .from('sessions')
          .select('scheduled_at, status')
          .eq('therapist_id', therapist.id)
          .eq('status', 'done')
          .gte('scheduled_at', twelveMonthsAgo.toISOString())
          .order('scheduled_at', { ascending: true });

        if (sessionsError) throw sessionsError;

        // Group payments by month
        const revenueByMonth = new Map<string, { revenue: number; count: number; date: Date }>();

        paymentsData?.forEach((payment) => {
          const paymentDate = new Date(payment.confirmed_at);
          const monthKey = format(paymentDate, 'yyyy-MM');

          const current = revenueByMonth.get(monthKey) || { 
            revenue: 0, 
            count: 0,
            date: startOfMonth(paymentDate)
          };

          revenueByMonth.set(monthKey, {
            revenue: current.revenue + Number(payment.paid_amount || payment.amount),
            count: current.count + 1,
            date: current.date
          });
        });

        // Group sessions by month
        const sessionsByMonth = new Map<string, number>();

        sessionsData?.forEach((session) => {
          const sessionDate = new Date(session.scheduled_at);
          const monthKey = format(sessionDate, 'yyyy-MM');
          
          sessionsByMonth.set(monthKey, (sessionsByMonth.get(monthKey) || 0) + 1);
        });

        // Convert to array and fill missing months with zero
        const result: MonthlyRevenue[] = [];
        
        for (let i = 11; i >= 0; i--) {
          const monthDate = startOfMonth(subMonths(new Date(), i));
          const monthKey = format(monthDate, 'yyyy-MM');
          const monthLabel = format(monthDate, 'MMM yyyy', { locale: ptBR });

          const monthData = revenueByMonth.get(monthKey);
          const sessionsCount = sessionsByMonth.get(monthKey) || 0;

          result.push({
            month: monthLabel,
            revenue: monthData?.revenue || 0,
            paymentsCount: monthData?.count || 0,
            sessionsCount,
            monthDate
          });
        }

        setMonthlyRevenue(result);
      } catch (error) {
        console.error('Error fetching monthly revenue:', error);
        toast.error('Erro ao carregar dados financeiros');
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlyRevenue();
  }, [therapist?.id]);

  return {
    monthlyRevenue,
    loading,
  };
}
