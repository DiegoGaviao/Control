import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TrendingUp, DollarSign, Calendar, Percent, Download } from 'lucide-react';
import { toast } from 'sonner';

interface Stats {
  revenue: number;
  sessions: number;
  cancellations: number;
  avgTicket: number;
}

export default function Relatorios() {
  const [stats, setStats] = useState<Stats>({
    revenue: 0,
    sessions: 0,
    cancellations: 0,
    avgTicket: 0,
  });
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(today.toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      fetchStats();
    }
  }, [startDate, endDate]);

  const fetchStats = async () => {
    try {
      setLoading(true);

      // Buscar pagamentos confirmados (receita real)
      const { data: payments, error: paymentsError } = await supabase
        .from('payments')
        .select('amount, confirmed_at, status')
        .eq('status', 'confirmed')
        .gte('confirmed_at', startDate)
        .lte('confirmed_at', endDate);

      if (paymentsError) throw paymentsError;

      // Buscar sessões concluídas (para contagem e ticket médio)
      const { data: doneSessions, error: doneSessionsError } = await supabase
        .from('sessions')
        .select('amount, status')
        .eq('status', 'done')
        .gte('scheduled_at', startDate)
        .lte('scheduled_at', endDate);

      if (doneSessionsError) throw doneSessionsError;

      // Buscar todas as sessões para cálculos
      const { data: allSessions, error: allSessionsError } = await supabase
        .from('sessions')
        .select('status')
        .gte('scheduled_at', startDate)
        .lte('scheduled_at', endDate);

      if (allSessionsError) throw allSessionsError;

      const revenue = payments?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;
      const totalSessions = doneSessions?.length || 0;
      const cancellations = allSessions?.filter(s => s.status === 'canceled' || s.status === 'no_show').length || 0;
      const totalSessionsCount = allSessions?.length || 0;
      const cancellationRate = totalSessionsCount > 0 ? (cancellations / totalSessionsCount) * 100 : 0;
      const avgTicket = totalSessions > 0 ? revenue / totalSessions : 0;

      setStats({
        revenue,
        sessions: totalSessions,
        cancellations: cancellationRate,
        avgTicket,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast.error('Erro ao carregar relatórios');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = async () => {
    try {
      const { data: payments } = await supabase
        .from('payments')
        .select('*, patients(name)')
        .gte('expected_at', startDate)
        .lte('expected_at', endDate);

      if (!payments) return;

      const csv = [
        ['Data', 'Paciente', 'Valor', 'Status', 'Método'].join(','),
        ...payments.map(p => [
          p.expected_at,
          p.patients.name,
          p.amount,
          p.status,
          p.payment_method || '-',
        ].join(',')),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-${startDate}-${endDate}.csv`;
      a.click();

      toast.success('Relatório exportado!');
    } catch (error) {
      console.error('Error exporting CSV:', error);
      toast.error('Erro ao exportar relatório');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Relatórios Financeiros</h1>
        <Button onClick={exportCSV}>
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="start">Data Inicial</Label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="end">Data Final</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20">Carregando...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
              <DollarSign className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">
                R$ {stats.revenue.toFixed(2)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sessões Realizadas</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.sessions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">% Cancelamento</CardTitle>
              <Percent className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">
                {stats.cancellations.toFixed(1)}%
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
              <TrendingUp className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                R$ {stats.avgTicket.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
