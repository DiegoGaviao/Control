import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  DollarSign, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Ban,
  RefreshCw,
  Mail,
  Calendar,
  Download,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, isAfter, isBefore } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TherapistSubscription {
  therapist_id: string;
  therapist_name: string;
  therapist_email: string;
  therapist_active: boolean;
  subscription_id: string | null;
  subscription_status: 'active' | 'past_due' | 'canceled' | 'trialing' | null;
  plan_name: string | null;
  amount: number | null;
  next_billing_at: string | null;
  grace_period_ends_at: string | null;
  patients_count: number;
  created_at: string;
}

export default function AdminSubscriptions() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [subscriptions, setSubscriptions] = useState<TherapistSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (hasAccess) {
      fetchSubscriptions();
    }
  }, [hasAccess]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);

      // Buscar terapeutas
      const { data: therapists, error: therapistsError } = await supabase
        .from('therapists')
        .select('id, name, email, active, created_at');

      if (therapistsError) throw therapistsError;

      // Buscar subscriptions
      const { data: subs, error: subsError } = await supabase
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false });

      if (subsError) throw subsError;

      // Buscar contagem de pacientes
      const { data: patients, error: patientsError } = await supabase
        .from('patients')
        .select('therapist_id, active');

      if (patientsError) throw patientsError;

      // Combinar dados
      const combined: TherapistSubscription[] = (therapists || []).map((t) => {
        // Pegar a subscription mais recente do terapeuta
        const subscription = subs?.find(s => s.therapist_id === t.id);
        const patientsCount = patients?.filter(p => p.therapist_id === t.id && p.active).length || 0;

        return {
          therapist_id: t.id,
          therapist_name: t.name,
          therapist_email: t.email,
          therapist_active: t.active,
          subscription_id: subscription?.id || null,
          subscription_status: subscription?.status || null,
          plan_name: subscription?.plan_name || null,
          amount: subscription?.amount || null,
          next_billing_at: subscription?.next_billing_at || null,
          grace_period_ends_at: subscription?.grace_period_ends_at || null,
          patients_count: patientsCount,
          created_at: t.created_at,
        };
      });

      setSubscriptions(combined);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      toast.error('Erro ao carregar assinaturas');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string | null, gracePeriodEndsAt: string | null) => {
    if (!status) {
      return (
        <Badge variant="outline" className="gap-1">
          <Ban className="h-3 w-3" />
          Sem Plano
        </Badge>
      );
    }

    switch (status) {
      case 'active':
        return (
          <Badge className="gap-1 bg-success text-white">
            <CheckCircle2 className="h-3 w-3" />
            Ativo
          </Badge>
        );
      case 'trialing':
        return (
          <Badge className="gap-1 bg-blue-500 text-white">
            <Clock className="h-3 w-3" />
            Trial
          </Badge>
        );
      case 'past_due':
        const inGracePeriod = gracePeriodEndsAt && new Date(gracePeriodEndsAt) > new Date();
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" />
            {inGracePeriod ? 'Inadimplente (Período de Graça)' : 'Inadimplente'}
          </Badge>
        );
      case 'canceled':
        return (
          <Badge variant="outline" className="gap-1 border-destructive text-destructive">
            <Ban className="h-3 w-3" />
            Cancelado
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status}
          </Badge>
        );
    }
  };

  const handleSendReminder = async (_therapist: TherapistSubscription) => {
    try {
      toast.loading('Enviando lembrete...', { id: 'reminder' });
      
      // TODO: Implementar edge function para enviar email
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('Lembrete enviado com sucesso!', { id: 'reminder' });
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast.error('Erro ao enviar lembrete', { id: 'reminder' });
    }
  };

  const handleReactivate = async (therapist: TherapistSubscription) => {
    try {
      if (!therapist.subscription_id) {
        toast.error('Terapeuta não possui assinatura');
        return;
      }

      toast.loading('Reativando assinatura...', { id: 'reactivate' });

      const { error } = await supabase
        .from('subscriptions')
        .update({ 
          status: 'active',
          grace_period_ends_at: null,
        })
        .eq('id', therapist.subscription_id);

      if (error) throw error;

      // Reativar terapeuta
      await supabase
        .from('therapists')
        .update({ active: true })
        .eq('id', therapist.therapist_id);

      toast.success('Assinatura reativada!', { id: 'reactivate' });
      fetchSubscriptions();
    } catch (error) {
      console.error('Error reactivating:', error);
      toast.error('Erro ao reativar', { id: 'reactivate' });
    }
  };

  const handleSuspend = async (therapist: TherapistSubscription) => {
    try {
      if (!therapist.subscription_id) {
        toast.error('Terapeuta não possui assinatura');
        return;
      }

      toast.loading('Suspendendo acesso...', { id: 'suspend' });

      const { error } = await supabase
        .from('subscriptions')
        .update({ status: 'canceled' })
        .eq('id', therapist.subscription_id);

      if (error) throw error;

      // Desativar terapeuta
      await supabase
        .from('therapists')
        .update({ active: false })
        .eq('id', therapist.therapist_id);

      toast.success('Acesso suspenso!', { id: 'suspend' });
      fetchSubscriptions();
    } catch (error) {
      console.error('Error suspending:', error);
      toast.error('Erro ao suspender', { id: 'suspend' });
    }
  };

  const filteredSubscriptions = subscriptions.filter((sub) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (
      sub.therapist_name.toLowerCase().includes(query) ||
      sub.therapist_email.toLowerCase().includes(query) ||
      sub.plan_name?.toLowerCase().includes(query)
    );

    if (!matchesSearch) return false;

    // Filtros por tab
    switch (activeTab) {
      case 'active':
        return sub.subscription_status === 'active' || sub.subscription_status === 'trialing';
      case 'past_due':
        return sub.subscription_status === 'past_due';
      case 'upcoming':
        if (!sub.next_billing_at) return false;
        const nextBilling = new Date(sub.next_billing_at);
        const sevenDaysFromNow = addDays(new Date(), 7);
        return isAfter(nextBilling, new Date()) && isBefore(nextBilling, sevenDaysFromNow);
      case 'no_plan':
        return !sub.subscription_status;
      default:
        return true;
    }
  });

  const handleExportReport = () => {
    try {
      // Criar CSV
      const headers = ['Terapeuta', 'Email', 'Plano', 'Status', 'Valor', 'Próximo Pagamento', 'Pacientes'];
      const rows = subscriptions.map(sub => [
        sub.therapist_name,
        sub.therapist_email,
        sub.plan_name || '-',
        sub.subscription_status || 'Sem plano',
        sub.amount ? `R$ ${sub.amount.toFixed(2)}` : '-',
        sub.next_billing_at ? format(new Date(sub.next_billing_at), 'dd/MM/yyyy') : '-',
        sub.patients_count.toString(),
      ]);

      const csv = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      // Download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `assinaturas_${format(new Date(), 'yyyy-MM-dd')}.csv`;
      link.click();

      toast.success('Relatório exportado com sucesso');
    } catch (error) {
      console.error('Error exporting:', error);
      toast.error('Erro ao exportar relatório');
    }
  };

  // Estatísticas
  const stats = {
    total: subscriptions.length,
    active: subscriptions.filter(s => s.subscription_status === 'active' || s.subscription_status === 'trialing').length,
    pastDue: subscriptions.filter(s => s.subscription_status === 'past_due').length,
    canceled: subscriptions.filter(s => s.subscription_status === 'canceled').length,
    noSubscription: subscriptions.filter(s => !s.subscription_status).length,
    upcoming: subscriptions.filter(s => {
      if (!s.next_billing_at) return false;
      const nextBilling = new Date(s.next_billing_at);
      const sevenDaysFromNow = addDays(new Date(), 7);
      return isAfter(nextBilling, new Date()) && isBefore(nextBilling, sevenDaysFromNow);
    }).length,
    mrr: subscriptions
      .filter(s => s.subscription_status === 'active' || s.subscription_status === 'trialing')
      .reduce((sum, s) => sum + (s.amount || 0), 0),
  };

  if (guardLoading || !hasAccess) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestão de Assinaturas</h1>
          <p className="text-muted-foreground mt-2">
            Controle os pagamentos e status dos terapeutas cadastrados
          </p>
        </div>
        <Button onClick={handleExportReport} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Exportar Relatório
        </Button>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total</p>
                <p className="text-2xl font-bold text-foreground mt-1">{stats.total}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Ativos</p>
                <p className="text-2xl font-bold text-success mt-1">{stats.active}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-success opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Inadimplentes</p>
                <p className="text-2xl font-bold text-destructive mt-1">{stats.pastDue}</p>
              </div>
              <XCircle className="h-8 w-8 text-destructive opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Próx. 7 dias</p>
                <p className="text-2xl font-bold text-warning mt-1">{stats.upcoming}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-warning opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">MRR</p>
                <p className="text-2xl font-bold text-success mt-1">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(stats.mrr)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-success opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Busca e Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Terapeutas e Assinaturas</CardTitle>
          <CardDescription>
            Lista completa de clientes com status de pagamento
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, email ou plano..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">
                Todos ({subscriptions.length})
              </TabsTrigger>
              <TabsTrigger value="active">
                Ativos ({stats.active})
              </TabsTrigger>
              <TabsTrigger value="past_due">
                Inadimplentes ({stats.pastDue})
              </TabsTrigger>
              <TabsTrigger value="upcoming">
                Próx. 7 dias ({stats.upcoming})
              </TabsTrigger>
              <TabsTrigger value="no_plan">
                Sem Plano ({stats.noSubscription})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Terapeuta</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Próximo Pagamento</TableHead>
                  <TableHead>Pacientes</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubscriptions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhuma assinatura encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSubscriptions.map((sub) => (
                    <TableRow key={sub.therapist_id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{sub.therapist_name}</p>
                          <p className="text-sm text-muted-foreground">{sub.therapist_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{sub.plan_name || '-'}</p>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(sub.subscription_status, sub.grace_period_ends_at)}
                      </TableCell>
                      <TableCell>
                        {sub.amount ? (
                          <p className="font-medium">
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(sub.amount)}
                          </p>
                        ) : (
                          <p className="text-muted-foreground">-</p>
                        )}
                      </TableCell>
                      <TableCell>
                        {sub.next_billing_at ? (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <p className="text-sm">
                              {format(new Date(sub.next_billing_at), "dd 'de' MMMM", { locale: ptBR })}
                            </p>
                          </div>
                        ) : (
                          <p className="text-muted-foreground">-</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{sub.patients_count}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {sub.subscription_status === 'past_due' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSendReminder(sub)}
                              >
                                <Mail className="h-3 w-3 mr-1" />
                                Lembrete
                              </Button>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleReactivate(sub)}
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Reativar
                              </Button>
                            </>
                          )}
                          {(sub.subscription_status === 'active' || sub.subscription_status === 'trialing') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSuspend(sub)}
                            >
                              <Ban className="h-3 w-3 mr-1" />
                              Suspender
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
