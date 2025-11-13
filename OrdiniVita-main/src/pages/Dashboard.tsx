import { Calendar, Users, DollarSign, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTherapist } from '@/hooks/useTherapist';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { TherapistBadge } from '@/components/TherapistBadge';
import { TrialBanner } from '@/components/dashboard/TrialBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { Navigate } from 'react-router-dom';
import { FinancialChart } from '@/components/dashboard/FinancialChart';
import { PatientGrowthChart } from '@/components/dashboard/PatientGrowthChart';
import { SessionsChart } from '@/components/dashboard/SessionsChart';

export default function Dashboard() {
  const { isSuperuser, isTherapist } = useAuth();
  const { therapist, loading: therapistLoading, isProfileComplete, missingSteps } = useTherapist();
  const { stats, loading: statsLoading } = useDashboardStats();

  // Redirect admin to admin dashboard
  if (isSuperuser && !isTherapist) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const statCards = [
    {
      title: 'Agendamentos Hoje',
      value: stats.appointmentsToday.toString(),
      icon: Calendar,
      color: 'text-primary',
      bgColor: 'bg-primary-light',
    },
    {
      title: 'Pacientes Ativos',
      value: stats.activePatients.toString(),
      icon: Users,
      color: 'text-secondary',
      bgColor: 'bg-secondary-light',
    },
    {
      title: 'Receita do Mês',
      value: new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(stats.monthRevenue),
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: 'Sessões Concluídas',
      value: stats.completedSessions.toString(),
      icon: CheckCircle2,
      color: 'text-accent',
      bgColor: 'bg-accent-light',
    },
  ];

  if (therapistLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Therapist Badge */}
      <TherapistBadge />

      {/* Trial Banner */}
      <TrialBanner />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Bem-vindo, {therapist?.name || 'Usuário'}!
        </h1>
        <p className="text-muted-foreground mt-1">
          Visão geral das suas atividades
        </p>
      </div>

      {/* Alert if profile incomplete */}
      {!isProfileComplete && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Seu perfil de terapeuta não está configurado.
            {missingSteps && missingSteps.length > 0 && (
              <> Etapas faltantes: {missingSteps.join(', ')}.</>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Cards de Estatísticas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="shadow-card hover:shadow-card-hover transition-all">
              <CardContent className="p-6">
                {statsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-16" />
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold text-foreground mt-2">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Grid com informações */}
      <div className="grid gap-6">
        {/* Financial Chart - Full Width */}
        <FinancialChart />

        {/* Sessions and Patient Growth Charts */}
        <div className="grid gap-6 md:grid-cols-2">
          <SessionsChart />
          <PatientGrowthChart />
        </div>

        {/* Próximos Agendamentos e Resumo Financeiro */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Próximos Agendamentos */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Próximos Agendamentos
              </CardTitle>
              <CardDescription>
                Suas próximas sessões agendadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                Nenhum agendamento encontrado
              </div>
            </CardContent>
          </Card>

          {/* Resumo Financeiro */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-success" />
                Resumo Financeiro
              </CardTitle>
              <CardDescription>
                Performance do mês atual
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {statsLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-lg bg-gradient-to-r from-success/10 to-success/5">
                    <span className="text-sm font-medium text-foreground">Receita Total</span>
                    <span className="text-lg font-bold text-success">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(stats.monthRevenue)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-lg bg-muted/30">
                    <span className="text-sm font-medium text-foreground">Sessões Realizadas</span>
                    <span className="text-lg font-bold text-foreground">{stats.completedSessions}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-lg bg-primary-light">
                    <span className="text-sm font-medium text-foreground">Ticket Médio</span>
                    <span className="text-lg font-bold text-primary">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(stats.completedSessions > 0 ? stats.monthRevenue / stats.completedSessions : 0)}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
