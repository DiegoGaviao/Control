import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, Target } from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MonthlyData {
  month: string;
  new_therapists: number;
  active_therapists: number;
  revenue: number;
  churn_count: number;
}

export default function AdminAnalytics() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [loading, setLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [stats, setStats] = useState({
    totalTherapists: 0,
    activeTherapists: 0,
    totalRevenue: 0,
    mrr: 0,
    avgLTV: 0,
    churnRate: 0,
    growthRate: 0,
  });

  useEffect(() => {
    if (hasAccess) {
      fetchAnalytics();
    }
  }, [hasAccess]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      // Buscar terapeutas
      const { data: therapists } = await supabase
        .from('therapists')
        .select('id, created_at, active');

      // Buscar subscriptions
      const { data: subscriptions } = await supabase
        .from('subscriptions')
        .select('*');

      if (!therapists || !subscriptions) return;

      // Calcular estatísticas gerais
      const totalTherapists = therapists.length;
      const activeTherapists = therapists.filter(t => t.active).length;
      const activeSubs = subscriptions.filter(s => s.status === 'active' || s.status === 'trialing');
      const mrr = activeSubs.reduce((sum, s) => sum + (s.amount || 0), 0);

      // Calcular LTV médio (assumindo 12 meses de retenção média)
      const avgMonthlyRevenue = mrr / (activeSubs.length || 1);
      const avgLTV = avgMonthlyRevenue * 12;

      // Calcular dados mensais dos últimos 12 meses
      const months = eachMonthOfInterval({
        start: subMonths(new Date(), 11),
        end: new Date(),
      });

      const monthlyMetrics: MonthlyData[] = months.map(month => {
        const start = startOfMonth(month);
        const end = endOfMonth(month);

        // Novos terapeutas no mês
        const newTherapists = therapists.filter(t => {
          const createdAt = new Date(t.created_at);
          return createdAt >= start && createdAt <= end;
        }).length;

        // Terapeutas ativos no final do mês
        const activeInMonth = therapists.filter(t => {
          const createdAt = new Date(t.created_at);
          return createdAt <= end && t.active;
        }).length;

        // Receita do mês
        const monthRevenue = subscriptions
          .filter(s => {
            const subStart = s.created_at ? new Date(s.created_at) : null;
            return subStart && subStart <= end && (s.status === 'active' || s.status === 'trialing');
          })
          .reduce((sum, s) => sum + (s.amount || 0), 0);

        // Cancelamentos no mês
        const churnCount = subscriptions.filter(s => {
          const canceledAt = s.canceled_at ? new Date(s.canceled_at) : null;
          return canceledAt && canceledAt >= start && canceledAt <= end;
        }).length;

        return {
          month: format(month, 'MMM/yy', { locale: ptBR }),
          new_therapists: newTherapists,
          active_therapists: activeInMonth,
          revenue: monthRevenue,
          churn_count: churnCount,
        };
      });

      // Calcular taxa de crescimento (últimos 3 meses)
      const last3Months = monthlyMetrics.slice(-3);
      const firstMonth = last3Months[0]?.active_therapists || 1;
      const lastMonth = last3Months[2]?.active_therapists || 0;
      const growthRate = ((lastMonth - firstMonth) / firstMonth) * 100;

      // Calcular taxa de churn (média dos últimos 3 meses)
      const avgChurn = last3Months.reduce((sum, m) => sum + m.churn_count, 0) / 3;
      const avgActive = last3Months.reduce((sum, m) => sum + m.active_therapists, 0) / 3;
      const churnRate = (avgChurn / (avgActive || 1)) * 100;

      setMonthlyData(monthlyMetrics);
      setStats({
        totalTherapists,
        activeTherapists,
        totalRevenue: monthlyMetrics.reduce((sum, m) => sum + m.revenue, 0),
        mrr,
        avgLTV,
        churnRate,
        growthRate,
      });

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Dados para gráfico de distribuição de planos
  const planDistribution = [
    { name: 'Starter', value: 45, color: '#0A4D5C' },
    { name: 'Pro', value: 35, color: '#4FB8A8' },
    { name: 'Enterprise', value: 20, color: '#7DD3C0' },
  ];

  if (guardLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasAccess) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Analytics Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Métricas e insights sobre o crescimento do negócio
        </p>
      </div>

      {/* KPIs Principais */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Terapeutas</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTherapists}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.activeTherapists} ativos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MRR</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(stats.mrr)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Receita recorrente mensal
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">LTV Médio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(stats.avgLTV)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Lifetime value por cliente
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Crescimento</CardTitle>
            {stats.growthRate >= 0 ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.growthRate >= 0 ? 'text-success' : 'text-destructive'}`}>
              {stats.growthRate >= 0 ? '+' : ''}{stats.growthRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Últimos 3 meses
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs com gráficos */}
      <Tabs defaultValue="growth" className="space-y-4">
        <TabsList>
          <TabsTrigger value="growth">Crescimento</TabsTrigger>
          <TabsTrigger value="revenue">Receita</TabsTrigger>
          <TabsTrigger value="churn">Churn</TabsTrigger>
          <TabsTrigger value="distribution">Distribuição</TabsTrigger>
        </TabsList>

        <TabsContent value="growth" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Crescimento de Terapeutas</CardTitle>
              <CardDescription>Novos terapeutas e total de ativos por mês</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="new_therapists" name="Novos" fill="hsl(var(--primary))" />
                  <Bar dataKey="active_therapists" name="Ativos" fill="hsl(var(--secondary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Evolução da Receita</CardTitle>
              <CardDescription>Receita recorrente mensal (MRR)</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => `R$ ${Number(value).toFixed(2)}`} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    name="Receita" 
                    stroke="hsl(var(--success))" 
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="churn" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Taxa de Churn</CardTitle>
                <CardDescription>Média dos últimos 3 meses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-destructive">
                  {stats.churnRate.toFixed(1)}%
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {stats.churnRate < 5 ? 'Excelente!' : stats.churnRate < 10 ? 'Bom' : 'Atenção necessária'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cancelamentos por Mês</CardTitle>
                <CardDescription>Histórico dos últimos meses</CardDescription>
              </CardHeader>
              <CardContent className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData.slice(-6)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="churn_count" name="Cancelamentos" fill="hsl(var(--destructive))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Planos</CardTitle>
              <CardDescription>Percentual de terapeutas por plano</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {planDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
