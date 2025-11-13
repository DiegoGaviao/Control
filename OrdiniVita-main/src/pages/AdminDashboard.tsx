import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, DollarSign, Calendar, Shield, TrendingUp, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface AdminStats {
  totalTherapists: number;
  activeTherapists: number;
  inactiveTherapists: number;
  newTherapistsThisMonth: number;
  monthlyRecurringRevenue: number;
  totalRevenue: number;
  totalSessions: number;
  activeSubscriptions: number;
  pendingPayments: number;
  totalPatients: number;
}

interface ChartData {
  month: string;
  revenue: number;
  newTherapists: number;
}

interface PlanDistribution {
  name: string;
  value: number;
  color: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [stats, setStats] = useState<AdminStats>({
    totalTherapists: 0,
    activeTherapists: 0,
    inactiveTherapists: 0,
    newTherapistsThisMonth: 0,
    monthlyRecurringRevenue: 0,
    totalRevenue: 0,
    totalSessions: 0,
    activeSubscriptions: 0,
    pendingPayments: 0,
    totalPatients: 0,
  });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [planDistribution, setPlanDistribution] = useState<PlanDistribution[]>([]);

  useEffect(() => {
    if (hasAccess) {
      fetchAdminStats();
      fetchChartData();
    }
  }, [hasAccess]);

  const fetchAdminStats = async () => {
    try {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      // Terapeutas: total, ativos, inativos, novos este mês
      const { data: therapists, error: therapistsError } = await supabase
        .from('therapists')
        .select('id, active, created_at');

      if (therapistsError) throw therapistsError;

      const totalTherapists = therapists?.length || 0;
      const activeTherapists = therapists?.filter(t => t.active).length || 0;
      const inactiveTherapists = totalTherapists - activeTherapists;
      const newTherapistsThisMonth = therapists?.filter(t => 
        new Date(t.created_at) >= monthStart
      ).length || 0;

      // Receita: total confirmado + MRR (subscriptions ativas)
      const { data: confirmedPayments, error: paymentsError } = await supabase
        .from('payments')
        .select('amount')
        .eq('status', 'confirmed');

      if (paymentsError) throw paymentsError;

      const totalRevenue = confirmedPayments?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;

      // MRR: subscriptions ativas
      const { data: subscriptions, error: subsError } = await supabase
        .from('subscriptions')
        .select('amount, status, plan_name')
        .in('status', ['active', 'trialing']);

      if (subsError) throw subsError;

      const monthlyRecurringRevenue = subscriptions?.reduce((sum, s) => sum + Number(s.amount || 0), 0) || 0;
      const activeSubscriptions = subscriptions?.length || 0;

      // Distribuição por planos
      const planCounts: Record<string, number> = {};
      subscriptions?.forEach(s => {
        const planName = s.plan_name || 'Sem plano';
        planCounts[planName] = (planCounts[planName] || 0) + 1;
      });

      const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--success))', 'hsl(var(--accent))'];
      setPlanDistribution(
        Object.entries(planCounts).map(([name, value], idx) => ({
          name,
          value,
          color: COLORS[idx % COLORS.length],
        }))
      );

      // Pagamentos pendentes
      const { count: pendingPayments, error: pendingError } = await supabase
        .from('payments')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'expected');

      if (pendingError) throw pendingError;

      // Total de sessões concluídas
      const { count: totalSessions, error: sessionsError } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'done');

      if (sessionsError) throw sessionsError;

      // Total de pacientes no sistema
      const { count: totalPatients, error: patientsError } = await supabase
        .from('patients')
        .select('*', { count: 'exact', head: true })
        .eq('active', true);

      if (patientsError) throw patientsError;

      setStats({
        totalTherapists,
        activeTherapists,
        inactiveTherapists,
        newTherapistsThisMonth,
        monthlyRecurringRevenue,
        totalRevenue,
        totalSessions: totalSessions || 0,
        activeSubscriptions,
        pendingPayments: pendingPayments || 0,
        totalPatients: totalPatients || 0,
      });
    } catch (error) {
      console.error('Error fetching admin stats:', error);
    }
  };

  const fetchChartData = async () => {
    try {
      const now = new Date();
      const data: ChartData[] = [];

      // Últimos 6 meses
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        
        const monthName = monthDate.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });

        // Receita do mês
        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('status', 'confirmed')
          .gte('confirmed_at', monthDate.toISOString())
          .lt('confirmed_at', nextMonth.toISOString());

        const revenue = payments?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;

        // Novos terapeutas do mês
        const { data: therapists } = await supabase
          .from('therapists')
          .select('id')
          .gte('created_at', monthDate.toISOString())
          .lt('created_at', nextMonth.toISOString());

        data.push({
          month: monthName,
          revenue,
          newTherapists: therapists?.length || 0,
        });
      }

      setChartData(data);
    } catch (error) {
      console.error('Error fetching chart data:', error);
    }
  };

  const statCards = [
    {
      title: 'MRR - Receita Recorrente',
      value: new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(stats.monthlyRecurringRevenue),
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success/10',
      description: `${stats.activeSubscriptions} assinaturas ativas`,
    },
    {
      title: 'Clientes (Terapeutas)',
      value: stats.activeTherapists.toString(),
      icon: UserCheck,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      description: `+${stats.newTherapistsThisMonth} este mês`,
    },
    {
      title: 'Pagamentos Pendentes',
      value: stats.pendingPayments.toString(),
      icon: Calendar,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      description: 'Aguardando confirmação',
    },
    {
      title: 'Total de Pacientes',
      value: stats.totalPatients.toString(),
      icon: Users,
      color: 'text-secondary',
      bgColor: 'bg-secondary/10',
      description: 'No sistema',
    },
  ];

  if (guardLoading || !hasAccess) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header com identificação de Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard SaaS - Admin</h1>
          <p className="text-muted-foreground mt-1">
            Métricas de negócio e visão geral do sistema
          </p>
        </div>
        <Badge variant="default" className="flex items-center gap-2 w-fit">
          <Shield className="h-3 w-3" />
          Admin: {user?.email}
        </Badge>
      </div>

      {/* Alerta de Separação */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">
                🎯 Visão do Dono do SaaS
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Como admin, você vê todos os terapeutas como <strong>clientes do seu sistema</strong>. 
                Cada terapeuta é um assinante com seus próprios pacientes e dados.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Estatísticas Gerais */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="shadow-card hover:shadow-card-hover transition-all">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold text-foreground mt-2">
                      {stat.value}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stat.description}
                    </p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                    <Icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Resumo de Atividade */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Clientes (Terapeutas)
            </CardTitle>
            <CardDescription>
              Base de assinantes do SaaS
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-primary/5">
                <span className="text-sm font-medium text-foreground">Total</span>
                <span className="text-lg font-bold text-primary">{stats.totalTherapists}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-success/10">
                <span className="text-sm font-medium text-foreground">Ativos</span>
                <span className="text-lg font-bold text-success">{stats.activeTherapists}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-muted/30">
                <span className="text-sm font-medium text-foreground">Inativos</span>
                <span className="text-lg font-bold text-foreground">{stats.inactiveTherapists}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-blue-50">
                <span className="text-sm font-medium text-foreground">Novos este mês</span>
                <span className="text-lg font-bold text-blue-600">+{stats.newTherapistsThisMonth}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-success" />
              Financeiro SaaS
            </CardTitle>
            <CardDescription>
              Receita e pagamentos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-gradient-to-r from-success/10 to-success/5">
                <span className="text-sm font-medium text-foreground">MRR</span>
                <span className="text-lg font-bold text-success">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(stats.monthlyRecurringRevenue)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-green-50">
                <span className="text-sm font-medium text-foreground">Receita Total</span>
                <span className="text-lg font-bold text-green-700">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(stats.totalRevenue)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-amber-50">
                <span className="text-sm font-medium text-foreground">Pendentes</span>
                <span className="text-lg font-bold text-amber-600">{stats.pendingPayments}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-secondary" />
              Uso do Sistema
            </CardTitle>
            <CardDescription>
              Atividade geral
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-secondary/10">
                <span className="text-sm font-medium text-foreground">Sessões Concluídas</span>
                <span className="text-lg font-bold text-secondary">{stats.totalSessions}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-blue-50">
                <span className="text-sm font-medium text-foreground">Pacientes Ativos</span>
                <span className="text-lg font-bold text-blue-600">{stats.totalPatients}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-purple-50">
                <span className="text-sm font-medium text-foreground">Assinaturas</span>
                <span className="text-lg font-bold text-purple-600">{stats.activeSubscriptions}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos de Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Gráfico de Receita + Novos Clientes */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Crescimento - Últimos 6 Meses
            </CardTitle>
            <CardDescription>
              Receita e novos terapeutas por mês
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" />
                <YAxis yAxisId="left" stroke="hsl(var(--success))" />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--primary))" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === 'Receita (R$)') return [`R$ ${Number(value).toFixed(2)}`, name];
                    if (name === 'Novos Clientes') return [`${value} clientes`, name];
                    return [value, name];
                  }}
                />
                <Legend />
                <Bar 
                  yAxisId="left" 
                  dataKey="revenue" 
                  fill="hsl(var(--success))" 
                  name="Receita (R$)" 
                  radius={[8, 8, 0, 0]}
                />
                <Line 
                  yAxisId="right" 
                  type="monotone"
                  dataKey="newTherapists" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  name="Novos Clientes"
                  dot={{ fill: 'hsl(var(--primary))', r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfico de Pizza - Distribuição por Planos */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-secondary" />
              Distribuição por Planos
            </CardTitle>
            <CardDescription>
              Assinaturas ativas por tipo de plano
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={planDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={100}
                  fill="hsl(var(--primary))"
                  dataKey="value"
                >
                  {planDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {planDistribution.length === 0 && (
              <p className="text-center text-muted-foreground text-sm">
                Nenhum dado disponível
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Links Rápidos para Gestão */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            <a 
              href="/admin/users" 
              className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors text-primary"
            >
              <Users className="h-5 w-5" />
              <span className="font-medium">Gerenciar Usuários</span>
              <ArrowUpRight className="h-4 w-4 ml-auto" />
            </a>
            <a 
              href="/admin" 
              className="flex items-center gap-2 p-3 rounded-lg bg-secondary/5 hover:bg-secondary/10 transition-colors text-secondary"
            >
              <UserCheck className="h-5 w-5" />
              <span className="font-medium">Terapeutas</span>
              <ArrowUpRight className="h-4 w-4 ml-auto" />
            </a>
            <button 
              onClick={fetchAdminStats}
              className="flex items-center gap-2 p-3 rounded-lg bg-success/5 hover:bg-success/10 transition-colors text-success"
            >
              <TrendingUp className="h-5 w-5" />
              <span className="font-medium">Atualizar Dados</span>
            </button>
            <a 
              href="/configuracoes" 
              className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 hover:bg-amber-100 transition-colors text-amber-700"
            >
              <Shield className="h-5 w-5" />
              <span className="font-medium">Configurações</span>
              <ArrowUpRight className="h-4 w-4 ml-auto" />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
