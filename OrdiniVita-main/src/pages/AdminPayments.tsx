import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  DollarSign, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle,
  RefreshCw,
  Calendar,
  Download,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Payment {
  id: string;
  therapist_id: string;
  therapist_name: string;
  patient_id: string | null;
  patient_name: string | null;
  amount: number;
  status: string;
  payment_method: string | null;
  expected_at: string;
  confirmed_at: string | null;
  external_id: string | null;
  external_reference: string | null;
  created_at: string;
}

export default function AdminPayments() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (hasAccess) {
      fetchPayments();
    }
  }, [hasAccess]);

  const fetchPayments = async () => {
    try {
      setLoading(true);

      // Buscar payments com dados relacionados
      const { data, error } = await supabase
        .from('payments')
        .select(`
          *,
          therapists:therapist_id(name),
          patients:patient_id(name)
        `)
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw error;

      const mapped: Payment[] = (data || []).map((p: any) => ({
        id: p.id,
        therapist_id: p.therapist_id,
        therapist_name: p.therapists?.name || 'N/A',
        patient_id: p.patient_id,
        patient_name: p.patients?.name || null,
        amount: p.amount,
        status: p.status,
        payment_method: p.payment_method,
        expected_at: p.expected_at,
        confirmed_at: p.confirmed_at,
        external_id: p.external_id,
        external_reference: p.external_reference,
        created_at: p.created_at,
      }));

      setPayments(mapped);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error('Erro ao carregar pagamentos');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return (
          <Badge className="gap-1 bg-success text-white">
            <CheckCircle2 className="h-3 w-3" />
            Confirmado
          </Badge>
        );
      case 'expected':
        return (
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            Esperado
          </Badge>
        );
      case 'canceled':
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" />
            Cancelado
          </Badge>
        );
      case 'overdue':
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" />
            Atrasado
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredPayments = payments.filter((payment) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (
      payment.therapist_name.toLowerCase().includes(query) ||
      payment.patient_name?.toLowerCase().includes(query) ||
      payment.external_reference?.toLowerCase().includes(query)
    );

    if (!matchesSearch) return false;

    switch (activeTab) {
      case 'confirmed':
        return payment.status === 'confirmed';
      case 'expected':
        return payment.status === 'expected';
      case 'canceled':
        return payment.status === 'canceled';
      case 'overdue':
        return payment.status === 'overdue';
      default:
        return true;
    }
  });

  const handleExportReport = () => {
    try {
      const headers = ['Data', 'Terapeuta', 'Paciente', 'Valor', 'Status', 'Método', 'Data Confirmação'];
      const rows = payments.map(p => [
        format(new Date(p.created_at), 'dd/MM/yyyy'),
        p.therapist_name,
        p.patient_name || '-',
        `R$ ${p.amount.toFixed(2)}`,
        p.status,
        p.payment_method || '-',
        p.confirmed_at ? format(new Date(p.confirmed_at), 'dd/MM/yyyy HH:mm') : '-',
      ]);

      const csv = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `pagamentos_${format(new Date(), 'yyyy-MM-dd')}.csv`;
      link.click();

      toast.success('Relatório exportado com sucesso');
    } catch (error) {
      console.error('Error exporting:', error);
      toast.error('Erro ao exportar relatório');
    }
  };

  // Estatísticas
  const stats = {
    total: payments.length,
    confirmed: payments.filter(p => p.status === 'confirmed').length,
    expected: payments.filter(p => p.status === 'expected').length,
    canceled: payments.filter(p => p.status === 'canceled').length,
    totalAmount: payments
      .filter(p => p.status === 'confirmed')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    thisMonth: payments.filter(p => {
      const date = new Date(p.created_at);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length,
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
          <h1 className="text-3xl font-bold text-foreground">Gestão de Pagamentos</h1>
          <p className="text-muted-foreground mt-2">
            Histórico e controle de todas as transações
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
              <Calendar className="h-8 w-8 text-muted-foreground opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Confirmados</p>
                <p className="text-2xl font-bold text-success mt-1">{stats.confirmed}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-success opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Esperados</p>
                <p className="text-2xl font-bold text-warning mt-1">{stats.expected}</p>
              </div>
              <Clock className="h-8 w-8 text-warning opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Este Mês</p>
                <p className="text-2xl font-bold text-primary mt-1">{stats.thisMonth}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary opacity-30" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receita Total</p>
                <p className="text-2xl font-bold text-success mt-1">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(stats.totalAmount)}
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
          <CardTitle>Histórico de Pagamentos</CardTitle>
          <CardDescription>
            Lista completa de todas as transações do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por terapeuta, paciente ou referência..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">
                Todos ({payments.length})
              </TabsTrigger>
              <TabsTrigger value="confirmed">
                Confirmados ({stats.confirmed})
              </TabsTrigger>
              <TabsTrigger value="expected">
                Esperados ({stats.expected})
              </TabsTrigger>
              <TabsTrigger value="canceled">
                Cancelados ({stats.canceled})
              </TabsTrigger>
              <TabsTrigger value="overdue">
                Atrasados
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Terapeuta</TableHead>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>Confirmação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhum pagamento encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        <p className="font-medium">
                          {format(new Date(payment.created_at), 'dd/MM/yyyy')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(payment.created_at), 'HH:mm')}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{payment.therapist_name}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{payment.patient_name || '-'}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(payment.amount)}
                        </p>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(payment.status)}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm capitalize">{payment.payment_method || '-'}</p>
                      </TableCell>
                      <TableCell>
                        {payment.confirmed_at ? (
                          <div>
                            <p className="text-sm font-medium">
                              {format(new Date(payment.confirmed_at), 'dd/MM/yyyy')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(payment.confirmed_at), 'HH:mm')}
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">-</p>
                        )}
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
