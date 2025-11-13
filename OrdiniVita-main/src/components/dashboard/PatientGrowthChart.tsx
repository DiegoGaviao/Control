import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { Skeleton } from '@/components/ui/skeleton';
import { Users } from 'lucide-react';

interface ChartData {
  month: string;
  patients: number;
}

export function PatientGrowthChart() {
  const { therapist } = useTherapist();
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!therapist?.id) return;

      try {
        // Get patients created in the last 6 months
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const { data: patients, error } = await supabase
          .from('patients')
          .select('created_at')
          .eq('therapist_id', therapist.id)
          .gte('created_at', sixMonthsAgo.toISOString())
          .order('created_at', { ascending: true });

        if (error) throw error;

        // Group by month
        const monthlyData: Record<string, number> = {};
        const months = [];
        
        // Generate last 6 months
        for (let i = 5; i >= 0; i--) {
          const date = new Date();
          date.setMonth(date.getMonth() - i);
          const key = date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
          monthlyData[key] = 0;
          months.push(key);
        }

        // Count patients per month
        patients?.forEach((patient) => {
          const date = new Date(patient.created_at);
          const key = date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
          if (key in monthlyData) {
            monthlyData[key]++;
          }
        });

        // Calculate cumulative
        let cumulative = 0;
        const chartData = months.map((month) => {
          cumulative += monthlyData[month];
          return {
            month,
            patients: cumulative,
          };
        });

        setData(chartData);
      } catch (error) {
        console.error('Error fetching patient growth:', error);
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
          <Users className="h-5 w-5 text-secondary" />
          Crescimento de Pacientes
        </CardTitle>
        <CardDescription>
          Evolução do número de pacientes nos últimos 6 meses
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0} />
              </linearGradient>
            </defs>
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
            <Area
              type="monotone"
              dataKey="patients"
              stroke="hsl(var(--secondary))"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorPatients)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
