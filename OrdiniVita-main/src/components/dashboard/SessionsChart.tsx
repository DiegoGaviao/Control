import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar } from 'lucide-react';

interface ChartData {
  month: string;
  concluidas: number;
  agendadas: number;
  canceladas: number;
}

export function SessionsChart() {
  const { therapist } = useTherapist();
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!therapist?.id) return;

      try {
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const { data: sessions, error } = await supabase
          .from('sessions')
          .select('scheduled_at, status')
          .eq('therapist_id', therapist.id)
          .gte('scheduled_at', sixMonthsAgo.toISOString())
          .order('scheduled_at', { ascending: true });

        if (error) throw error;

        // Group by month and status
        const monthlyData: Record<string, { concluidas: number; agendadas: number; canceladas: number }> = {};
        const months = [];
        
        for (let i = 5; i >= 0; i--) {
          const date = new Date();
          date.setMonth(date.getMonth() - i);
          const key = date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
          monthlyData[key] = { concluidas: 0, agendadas: 0, canceladas: 0 };
          months.push(key);
        }

        sessions?.forEach((session) => {
          const date = new Date(session.scheduled_at);
          const key = date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
          if (key in monthlyData) {
            if (session.status === 'done') {
              monthlyData[key].concluidas++;
            } else if (session.status === 'scheduled') {
              monthlyData[key].agendadas++;
            } else if (session.status === 'cancelled') {
              monthlyData[key].canceladas++;
            }
          }
        });

        const chartData = months.map((month) => ({
          month,
          ...monthlyData[month],
        }));

        setData(chartData);
      } catch (error) {
        console.error('Error fetching sessions chart:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [therapist?.id]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Visão Geral de Sessões
        </CardTitle>
        <CardDescription>
          Comparativo de sessões por status nos últimos 6 meses
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="month" 
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
            />
            <Legend />
            <Bar dataKey="concluidas" fill="hsl(var(--success))" name="Concluídas" radius={[4, 4, 0, 0]} />
            <Bar dataKey="agendadas" fill="hsl(var(--primary))" name="Agendadas" radius={[4, 4, 0, 0]} />
            <Bar dataKey="canceladas" fill="hsl(var(--destructive))" name="Canceladas" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
