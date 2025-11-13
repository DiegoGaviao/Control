import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, DollarSign, CreditCard, Check, RefreshCw, CheckCircle, Pencil, Trash2, History, DollarSignIcon } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MarkAsPaidModal } from '@/components/payments/MarkAsPaidModal';
import { PartialPaymentModal } from '@/components/payments/PartialPaymentModal';
import { PaymentHistoryDialog } from '@/components/payments/PaymentHistoryDialog';
import { CheckoutButton } from '@/components/payments/CheckoutButton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { localToUTC } from '@/lib/timezone';

interface Payment {
  id: string;
  patient_id: string;
  amount: number;
  paid_amount?: number | null;
  status: 'expected' | 'confirmed' | 'canceled' | 'partial';
  payment_method: 'pix' | 'credit_card' | 'debit_card' | 'cash' | 'transfer' | null;
  expected_at: string;
  confirmed_at: string | null;
  notes: string | null;
  patients: { name: string };
  session_id?: string | null;
  external_id?: string | null;
  external_reference?: string | null;
  external_payload?: any;
  is_renewal?: boolean;
  package_id?: string | null;
}

interface Patient {
  id: string;
  name: string;
}

interface Package {
  id: string;
  name: string;
  patient_id: string;
  total_sessions: number;
  sessions_used: number;
}

const statusConfig = {
  expected: { label: 'Em Aberto', variant: 'secondary' as const },
  partial: { label: 'Parcial', variant: 'outline' as const },
  confirmed: { label: 'Quitado', variant: 'default' as const },
  canceled: { label: 'Cancelado', variant: 'destructive' as const },
};

const methodLabels = {
  pix: 'PIX',
  credit_card: 'Cartão Crédito',
  debit_card: 'Cartão Débito',
  cash: 'Dinheiro',
  transfer: 'Transferência',
};

export default function Pagamentos() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [markPaidModalOpen, setMarkPaidModalOpen] = useState(false);
  const [partialPaymentModalOpen, setPartialPaymentModalOpen] = useState(false);
  const [paymentHistoryOpen, setPaymentHistoryOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    amount: 0,
    payment_method: 'pix' as Payment['payment_method'],
    expected_at: '',
    notes: '',
    package_id: '',
  });

  useEffect(() => {
    if (user?.id) {
      fetchPayments();
      fetchPatients();
      fetchPackages();
    }
  }, [user?.id]);

  const fetchPayments = async () => {
    try {
      console.log('🔍 Buscando pagamentos...');
      
      // Primeiro, obter o therapist_id do usuário
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user?.id)
        .single();

      if (profileError || !profile?.therapist_id) {
        console.error('❌ Erro ao buscar therapist_id:', profileError);
        toast.error('Perfil de terapeuta não encontrado');
        setLoading(false);
        return;
      }

      console.log('✅ Therapist ID:', profile.therapist_id);

      // Buscar pagamentos com filtro por therapist_id
      const { data, error } = await supabase
        .from('payments')
        .select('*, patients(name), packages(name)')
        .eq('therapist_id', profile.therapist_id)
        .order('expected_at', { ascending: false });

      if (error) {
        console.error('❌ Erro ao buscar pagamentos:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        
        // Se o erro for relacionado a packages, tentar sem o join
        if (error.message?.includes('packages')) {
          console.log('🔄 Tentando buscar sem packages...');
          const { data: paymentsWithoutPackages, error: error2 } = await supabase
            .from('payments')
            .select('*, patients(name)')
            .eq('therapist_id', profile.therapist_id)
            .order('expected_at', { ascending: false });
          
          if (error2) throw error2;
          setPayments(paymentsWithoutPackages || []);
          console.log('✅ Pagamentos carregados (sem packages):', paymentsWithoutPackages?.length);
          return;
        }
        
        throw error;
      }

      console.log('✅ Pagamentos carregados:', data?.length);
      setPayments(data || []);
    } catch (error: any) {
      console.error('💥 Erro crítico ao carregar pagamentos:', error);
      toast.error('Erro ao carregar pagamentos. Verifique o console para detalhes.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      console.log('🔍 Buscando pacientes...');
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.therapist_id) {
        console.warn('⚠️ Therapist ID não encontrado para buscar pacientes');
        return;
      }

      const { data, error } = await supabase
        .from('patients')
        .select('id, name')
        .eq('therapist_id', profile.therapist_id)
        .eq('active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      console.log('✅ Pacientes carregados:', data?.length);
      setPatients(data || []);
    } catch (error) {
      console.error('❌ Erro ao buscar pacientes:', error);
      toast.error('Erro ao carregar pacientes');
    }
  };

  const fetchPackages = async () => {
    try {
      console.log('🔍 Buscando pacotes...');
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.therapist_id) {
        console.warn('⚠️ Therapist ID não encontrado para buscar pacotes');
        return;
      }

      const { data, error } = await supabase
        .from('packages')
        .select('id, name, patient_id, total_sessions, sessions_used')
        .eq('therapist_id', profile.therapist_id)
        .eq('active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('✅ Pacotes carregados:', data?.length);
      setPackages(data || []);
    } catch (error) {
      console.error('❌ Erro ao buscar pacotes:', error);
      toast.error('Erro ao carregar pacotes');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.therapist_id) {
        toast.error('Terapeuta não encontrado');
        return;
      }

      // Converte a data local para UTC corretamente
      const expectedAtUTC = localToUTC(`${formData.expected_at}T12:00`);

      const { error } = await supabase
        .from('payments')
        .insert([{
          ...formData,
          expected_at: expectedAtUTC,
          therapist_id: profile.therapist_id,
          status: 'expected',
        }]);

      if (error) throw error;
      toast.success('Pagamento registrado!');
      setIsDialogOpen(false);
      resetForm();
      fetchPayments();
    } catch (error) {
      console.error('Error creating payment:', error);
      toast.error('Erro ao registrar pagamento');
    }
  };

  const syncWithMercadoPago = async (paymentId: string, externalId: string) => {
    try {
      toast.loading('Sincronizando...', { id: 'mp-sync' });

      const mpAccessToken = 'MP_ACCESS_TOKEN'; // This would come from settings
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${externalId}`, {
        headers: {
          'Authorization': `Bearer ${mpAccessToken}`,
        },
      });

      if (!response.ok) throw new Error('Erro ao consultar Mercado Pago');

      const paymentData = await response.json();
      
      let newStatus: 'expected' | 'confirmed' | 'canceled' = 'expected';
      let confirmedAt: string | null = null;

      if (paymentData.status === 'approved') {
        newStatus = 'confirmed';
        confirmedAt = new Date().toISOString();
      } else if (paymentData.status === 'rejected' || paymentData.status === 'cancelled') {
        newStatus = 'canceled';
      }

      const { error } = await supabase
        .from('payments')
        .update({
          status: newStatus,
          confirmed_at: confirmedAt,
          external_payload: paymentData,
        })
        .eq('id', paymentId);

      toast.dismiss('mp-sync');

      if (error) throw error;

      toast.success('Sincronizado com sucesso!');
      fetchPayments();
    } catch (error) {
      console.error('Error syncing:', error);
      toast.dismiss('mp-sync');
      toast.error('Erro ao sincronizar');
    }
  };

  const handleEdit = (payment: Payment) => {
    setSelectedPayment(payment);
    setFormData({
      patient_id: payment.patient_id,
      amount: payment.amount,
      payment_method: payment.payment_method || 'pix',
      expected_at: payment.expected_at.split('T')[0],
      notes: payment.notes || '',
      package_id: payment.package_id || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayment) return;

    try {
      // Converte a data local para UTC corretamente
      const expectedAtUTC = localToUTC(`${formData.expected_at}T12:00`);

      const { error } = await supabase
        .from('payments')
        .update({
          patient_id: formData.patient_id,
          amount: formData.amount,
          payment_method: formData.payment_method,
          expected_at: expectedAtUTC,
          notes: formData.notes,
          package_id: formData.package_id || null,
        })
        .eq('id', selectedPayment.id);

      if (error) throw error;
      toast.success('Pagamento atualizado!');
      setIsEditDialogOpen(false);
      setSelectedPayment(null);
      resetForm();
      fetchPayments();
    } catch (error) {
      console.error('Error updating payment:', error);
      toast.error('Erro ao atualizar pagamento');
    }
  };

  const handleDeleteClick = (payment: Payment) => {
    setSelectedPayment(payment);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!selectedPayment) return;

    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', selectedPayment.id);

      if (error) throw error;
      toast.success('Pagamento excluído!');
      setIsDeleteDialogOpen(false);
      setSelectedPayment(null);
      fetchPayments();
    } catch (error) {
      console.error('Error deleting payment:', error);
      toast.error('Erro ao excluir pagamento');
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      amount: 0,
      payment_method: 'pix',
      expected_at: '',
      notes: '',
      package_id: '',
    });
  };

  const getAvailablePackages = (patientId: string) => {
    return packages.filter(pkg => pkg.patient_id === patientId);
  };

  const filteredPayments = payments.filter(p =>
    filterStatus === 'all' || p.status === filterStatus
  );

  const totalExpected = payments
    .filter(p => p.status === 'expected')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalConfirmed = payments
    .filter(p => p.status === 'confirmed')
    .reduce((sum, p) => sum + p.amount, 0);

  if (loading) {
    return <div className="flex justify-center py-20">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Pagamentos</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Pagamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Pagamento</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Paciente *</Label>
                <Select
                  value={formData.patient_id}
                  onValueChange={(value) => setFormData({ ...formData, patient_id: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o paciente" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Valor (R$) *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                  required
                />
              </div>
              <div>
                <Label>Método de Pagamento</Label>
                <Select
                  value={formData.payment_method || ''}
                  onValueChange={(value) => setFormData({ ...formData, payment_method: value as Payment['payment_method'] })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o método" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(methodLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="expected_at">Data Prevista *</Label>
                <Input
                  id="expected_at"
                  type="date"
                  value={formData.expected_at}
                  onChange={(e) => setFormData({ ...formData, expected_at: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Pacote Vinculado</Label>
                <Select
                  value={formData.package_id || 'none'}
                  onValueChange={(value) => setFormData({ ...formData, package_id: value === 'none' ? '' : value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o pacote (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {getAvailablePackages(formData.patient_id).map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.sessions_used}/{pkg.total_sessions} sessões)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Registrar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Payment Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Pagamento</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <Label>Paciente *</Label>
              <Select
                value={formData.patient_id}
                onValueChange={(value) => setFormData({ ...formData, patient_id: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-amount">Valor (R$) *</Label>
              <Input
                id="edit-amount"
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                required
              />
            </div>
            <div>
              <Label>Método de Pagamento</Label>
              <Select
                value={formData.payment_method || ''}
                onValueChange={(value) => setFormData({ ...formData, payment_method: value as Payment['payment_method'] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o método" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(methodLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-expected_at">Data Prevista *</Label>
              <Input
                id="edit-expected_at"
                type="date"
                value={formData.expected_at}
                onChange={(e) => setFormData({ ...formData, expected_at: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Pacote Vinculado</Label>
              <Select
                value={formData.package_id || 'none'}
                onValueChange={(value) => setFormData({ ...formData, package_id: value === 'none' ? '' : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o pacote (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {getAvailablePackages(formData.patient_id).map((pkg) => (
                    <SelectItem key={pkg.id} value={pkg.id}>
                      {pkg.name} ({pkg.sessions_used}/{pkg.total_sessions} sessões)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-notes">Observações</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={2}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Atualizar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza que deseja excluir?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O pagamento será permanentemente removido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Esperado</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">R$ {totalExpected.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confirmado</CardTitle>
            <Check className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">R$ {totalConfirmed.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {(totalExpected + totalConfirmed).toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="expected">Em Aberto</SelectItem>
                  <SelectItem value="partial">Parcial</SelectItem>
                  <SelectItem value="confirmed">Quitado</SelectItem>
                  <SelectItem value="canceled">Cancelados</SelectItem>
                </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Pacote</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Nenhum pagamento encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredPayments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium">{payment.patients.name}</TableCell>
                    <TableCell>
                      {payment.packages?.name ? (
                        <Badge variant="outline">{payment.packages.name}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-bold text-success">
                        R$ {payment.amount.toFixed(2)}
                      </div>
                      {payment.status === 'partial' && payment.paid_amount && (
                        <div className="text-xs text-muted-foreground">
                          Pago: R$ {payment.paid_amount.toFixed(2)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {payment.payment_method && payment.payment_method in methodLabels 
                        ? methodLabels[payment.payment_method as keyof typeof methodLabels] 
                        : '-'}
                    </TableCell>
                    <TableCell>
                      {format(new Date(payment.expected_at), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusConfig[payment.status as keyof typeof statusConfig].variant}>
                          {statusConfig[payment.status as keyof typeof statusConfig].label}
                        </Badge>
                        {payment.is_renewal && (
                          <Badge variant="outline" className="text-xs">Renovação</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end flex-wrap">
                        {(payment.status === 'expected' || payment.status === 'partial') && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedPayment(payment);
                                setMarkPaidModalOpen(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Marcar como Pago
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setSelectedPayment(payment);
                                setPartialPaymentModalOpen(true);
                              }}
                            >
                              <DollarSignIcon className="h-4 w-4 mr-1" />
                              Pagar Parcial
                            </Button>
                            <CheckoutButton payment={payment} />
                          </>
                        )}
                        {payment.status === 'partial' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setPaymentHistoryOpen(true);
                            }}
                          >
                            <History className="h-4 w-4 mr-1" />
                            Histórico
                          </Button>
                        )}
                        {payment.external_id && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => syncWithMercadoPago(payment.id, payment.external_id || '')}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(payment)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteClick(payment)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedPayment && (
        <>
          <MarkAsPaidModal
            payment={selectedPayment}
            open={markPaidModalOpen}
            onOpenChange={setMarkPaidModalOpen}
            onSuccess={() => {
              fetchPayments();
              setSelectedPayment(null);
            }}
          />
          <PartialPaymentModal
            payment={selectedPayment}
            open={partialPaymentModalOpen}
            onOpenChange={setPartialPaymentModalOpen}
            onSuccess={() => {
              fetchPayments();
              setSelectedPayment(null);
            }}
          />
          <PaymentHistoryDialog
            paymentId={selectedPayment.id}
            totalAmount={selectedPayment.amount}
            paidAmount={selectedPayment.paid_amount || 0}
            open={paymentHistoryOpen}
            onOpenChange={setPaymentHistoryOpen}
          />
        </>
      )}
    </div>
  );
}
