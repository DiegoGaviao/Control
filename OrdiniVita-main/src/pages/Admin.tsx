import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Shield, UserPlus, Users, Search, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { EditTherapistModal } from '@/components/admin/EditTherapistModal';
import { DeleteTherapistModal } from '@/components/admin/DeleteTherapistModal';
import { TherapistActions } from '@/components/admin/TherapistActions';
import { BulkActions } from '@/components/admin/BulkActions';
import { ExportImportData } from '@/components/admin/ExportImportData';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Therapist {
  id: string;
  name: string;
  email: string;
  phone?: string;
  clinic_name?: string;
  clinic_address?: string;
  active: boolean;
  created_at: string;
  subscription?: {
    id: string;
    plan_id: string | null;
    plan_name: string | null;
    status: string;
  };
}

interface TherapistWithFinancial extends Therapist {
  subscription_status?: string;
  plan_name?: string;
  payment_status?: string;
  patients_count?: number;
}

interface Plan {
  id: string;
  name: string;
  price: number;
  billing_cycle: string;
  is_free: boolean;
  features: string[];
}

interface Profile {
  user_id: string;
  therapist_id: string;
}

interface UserRole {
  user_id: string;
  role: string;
}

// Templates padrão para emails
const DEFAULT_REMINDER_TEMPLATE = `Olá {paciente},

Este é um lembrete sobre sua consulta agendada:
Data: {data}
Horário: {hora}
Local: {clinica}

Caso precise remarcar, entre em contato conosco.

Atenciosamente,
{terapeuta}`;

const DEFAULT_PAYMENT_TEMPLATE = `Olá {paciente},

Identificamos um pagamento pendente:
Valor: R$ {valor}
Vencimento: {vencimento}

Para realizar o pagamento, acesse o link abaixo ou entre em contato conosco.

Atenciosamente,
{terapeuta}`;

export default function Admin() {
  const { isSuperuser, user } = useAuth();
  const { hasAccess } = useAdminGuard();
  const [therapists, setTherapists] = useState<TherapistWithFinancial[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (hasAccess && isSuperuser) {
      fetchData();
    }
  }, [hasAccess, isSuperuser]);

  const fetchData = async () => {
    try {
      const [profilesRes, therapistsRes, rolesRes, plansRes, subsRes, patientsRes] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('therapists').select('*'),
        supabase.from('user_roles').select('*'),
        supabase.from('plans').select('*').eq('active', true).order('price'),
        supabase.from('subscriptions').select('id, therapist_id, status, plan_name, plan_id, created_at').order('created_at', { ascending: false }),
        supabase.from('patients').select('therapist_id, active'),
      ]);

      // Enriquecer terapeutas com dados financeiros
      const enrichedTherapists: TherapistWithFinancial[] = (therapistsRes.data || []).map((t) => {
        const subscription = subsRes.data?.find(s => s.therapist_id === t.id);
        const patientsCount = patientsRes.data?.filter(p => p.therapist_id === t.id && p.active).length || 0;
        
        return {
          ...t,
          subscription: subscription ? {
            id: subscription.id,
            plan_id: subscription.plan_id,
            plan_name: subscription.plan_name,
            status: subscription.status,
          } : undefined,
          subscription_status: subscription?.status || 'none',
          plan_name: subscription?.plan_name || 'Sem plano',
          payment_status: subscription?.status === 'active' ? 'paid' : 'pending',
          patients_count: patientsCount,
        };
      });

      setProfiles(profilesRes.data || []);
      setTherapists(enrichedTherapists);
      setUserRoles(rolesRes.data || []);
      setPlans(plansRes.data || []);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast.error('Erro ao carregar dados administrativos');
    } finally {
      setLoading(false);
    }
  };

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    clinic_name: '',
    plan_id: '',
  });
  const [sendingInvite, setSendingInvite] = useState(false);

  // Controles de edição/exclusão
  const [editingTherapist, setEditingTherapist] = useState<Therapist | null>(null);
  const [deletingTherapist, setDeletingTherapist] = useState<Therapist | null>(null);

  // Filtros e busca
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'created_at'>('name');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const createTherapistForCurrentUser = async () => {
    if (!user) {
      toast.error('Usuário não encontrado');
      return;
    }

    try {
      // Criar terapeuta com templates padrão
      const { data: newTherapist, error: therapistError } = await supabase
        .from('therapists')
        .insert([{
          name: user.email?.split('@')[0] || 'Novo Terapeuta',
          email: user.email,
          active: true,
          email_reminder_template: DEFAULT_REMINDER_TEMPLATE,
          email_payment_template: DEFAULT_PAYMENT_TEMPLATE,
        }])
        .select()
        .single();

      if (therapistError) {
        console.error('Erro ao criar terapeuta:', therapistError);
        throw new Error(`Falha ao criar terapeuta: ${therapistError.message}`);
      }

      // Criar profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          user_id: user.id,
          therapist_id: newTherapist.id,
        }]);

      if (profileError) {
        console.error('Erro ao criar profile:', profileError);
        throw new Error(`Falha ao vincular perfil: ${profileError.message}`);
      }

      // Criar role de terapeuta
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert([{
          user_id: user.id,
          role: 'therapist',
        }]);

      if (roleError) {
        console.error('Erro ao criar role:', roleError);
        throw new Error(`Falha ao atribuir permissão: ${roleError.message}`);
      }

      toast.success('Terapeuta criado com sucesso! Templates de email configurados automaticamente.');
      fetchData();
    } catch (error: any) {
      console.error('Error creating therapist:', error);
      toast.error(error.message || 'Erro ao criar terapeuta');
    }
  };

  const createAndInviteTherapist = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.plan_id) {
      toast.error('Selecione um plano');
      return;
    }

    setSendingInvite(true);

    try {
      console.log('📝 Criando terapeuta:', formData);

      // Criar terapeuta
      const { data: newTherapist, error: therapistError } = await supabase
        .from('therapists')
        .insert([{
          name: formData.name,
          email: formData.email,
          clinic_name: formData.clinic_name || null,
          active: false, // Inativo até completar onboarding
          email_reminder_template: DEFAULT_REMINDER_TEMPLATE,
          email_payment_template: DEFAULT_PAYMENT_TEMPLATE,
        }])
        .select()
        .single();

      if (therapistError) throw therapistError;

      console.log('✅ Terapeuta criado:', newTherapist.id);
      console.log('📧 Enviando convite...');

      // Enviar convite via edge function
      const { data, error: inviteError } = await supabase.functions.invoke('send-invitation', {
        body: {
          therapist_id: newTherapist.id,
          therapist_name: newTherapist.name,
          therapist_email: newTherapist.email,
          plan_id: formData.plan_id,
        },
      });

      if (inviteError) throw inviteError;

      console.log('✅ Convite enviado:', data);

      const selectedPlan = plans.find(p => p.id === formData.plan_id);
      
      // Verificar se o email foi enviado com sucesso
      if (data?.email_sent === false) {
        toast.warning(
          `Terapeuta criado, mas email NÃO foi enviado. ${data.warning || 'Configure o domínio no Resend.'}`,
          { duration: 10000 }
        );
        if (data.email_error?.details) {
          toast.info(data.email_error.details, { duration: 15000 });
        }
      } else {
        toast.success(`Convite enviado para ${formData.email} com plano ${selectedPlan?.name}!`);
      }
      setShowCreateForm(false);
      setFormData({ name: '', email: '', clinic_name: '', plan_id: '' });
      fetchData();
    } catch (error: any) {
      console.error('❌ Erro ao criar e convidar:', error);
      toast.error(error.message || 'Erro ao enviar convite');
    } finally {
      setSendingInvite(false);
    }
  };

  // Filtrar e ordenar therapists
  const filteredTherapists = therapists
    .filter((t) => {
      const matchesSearch =
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && t.active) ||
        (statusFilter === 'inactive' && !t.active);
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'email') return a.email.localeCompare(b.email);
      if (sortBy === 'created_at') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return 0;
    });

  // Funções de seleção (após filteredTherapists ser declarado)
  const handleSelectAll = () => {
    if (selectedIds.length === filteredTherapists.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTherapists.map(t => t.id));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(selectedId => selectedId !== id)
        : [...prev, id]
    );
  };

  const isAllSelected = filteredTherapists.length > 0 && selectedIds.length === filteredTherapists.length;
  const isSomeSelected = selectedIds.length > 0 && selectedIds.length < filteredTherapists.length;

  if (!isSuperuser) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              Acesso restrito a administradores do sistema
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return <div className="flex justify-center py-20">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Administração</h1>
        <Badge variant="default">
          <Shield className="h-3 w-3 mr-1" />
          Superuser
        </Badge>
      </div>

      {/* Ações em massa e exportar/importar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg border border-primary/20">
          <span className="text-sm font-medium text-primary">
            {selectedIds.length} terapeuta(s) selecionado(s)
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedIds([])}
            className="ml-auto"
          >
            Limpar seleção
          </Button>
        </div>
      )}
      
      <div className="flex gap-2 flex-wrap">
        <BulkActions 
          selectedIds={selectedIds} 
          onComplete={() => {
            fetchData();
            setSelectedIds([]);
          }} 
          therapists={therapists} 
        />
        <ExportImportData />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Convidar Novo Terapeuta
            </CardTitle>
            <CardDescription>
              Criar terapeuta e enviar link de onboarding
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!showCreateForm ? (
              <Button onClick={() => setShowCreateForm(true)} className="w-full">
                <UserPlus className="h-4 w-4 mr-2" />
                Criar e Convidar Terapeuta
              </Button>
            ) : (
              <form onSubmit={createAndInviteTherapist} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome</Label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Nome do terapeuta"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="email@exemplo.com"
                  />
                </div>
                <div>
                  <Label htmlFor="clinic">Clínica (opcional)</Label>
                  <input
                    id="clinic"
                    type="text"
                    value={formData.clinic_name}
                    onChange={(e) => setFormData({ ...formData, clinic_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Nome da clínica"
                  />
                </div>
                <div>
                  <Label htmlFor="plan">Plano *</Label>
                  <select
                    id="plan"
                    required
                    value={formData.plan_id}
                    onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Selecione um plano</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} - {plan.is_free ? 'Gratuito' : `R$ ${plan.price.toFixed(2)}/${plan.billing_cycle === 'monthly' ? 'mês' : 'ano'}`}
                      </option>
                    ))}
                  </select>
                  {formData.plan_id && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {plans.find(p => p.id === formData.plan_id)?.is_free 
                        ? '✅ Acesso será liberado instantaneamente' 
                        : '💳 Therapist precisará realizar pagamento via Mercado Pago'}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={sendingInvite} className="flex-1">
                    {sendingInvite ? 'Enviando...' : 'Enviar Convite'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false);
                      setFormData({ name: '', email: '', clinic_name: '', plan_id: '' });
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Onboarding Rápido (Admin)
            </CardTitle>
            <CardDescription>
              Criar terapeuta e vínculo para o usuário atual
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={createTherapistForCurrentUser} className="w-full" variant="outline">
              Criar Meu Perfil de Terapeuta
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Vínculos Existentes
            </CardTitle>
            <CardDescription>
              {profiles.length} perfis vinculados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {profiles.slice(0, 3).map((profile) => {
                const therapist = therapists.find(t => t.id === profile.therapist_id);
                return (
                  <div key={profile.user_id} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                    <span className="text-sm">{therapist?.name}</span>
                    <Badge variant="secondary" className="text-xs">Ativo</Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Terapeutas Cadastrados</CardTitle>
              <CardDescription>Gerenciar terapeutas do sistema ({filteredTherapists.length})</CardDescription>
            </div>
          </div>

          {/* Filtros e Busca */}
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="inactive">Inativos</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Nome</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="created_at">Data de Criação</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="rounded border-input cursor-pointer"
                    style={{ 
                      accentColor: 'hsl(var(--primary))',
                      transform: isSomeSelected && !isAllSelected ? 'scale(1.1)' : 'scale(1)'
                    }}
                  />
                </TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Pacientes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTherapists.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    {searchQuery || statusFilter !== 'all'
                      ? 'Nenhum terapeuta encontrado com os filtros aplicados'
                      : 'Nenhum terapeuta cadastrado'}
                  </TableCell>
                </TableRow>
              ) : (
                filteredTherapists.map((therapist) => (
                  <TableRow key={therapist.id} className={selectedIds.includes(therapist.id) ? 'bg-primary/5' : ''}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(therapist.id)}
                        onChange={() => handleSelectOne(therapist.id)}
                        className="rounded border-input cursor-pointer"
                        style={{ accentColor: 'hsl(var(--primary))' }}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{therapist.name}</TableCell>
                    <TableCell>{therapist.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{therapist.plan_name}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={therapist.payment_status === 'paid' ? 'default' : 'secondary'}>
                        {therapist.payment_status === 'paid' ? '✅ Pago' : '⏳ Pendente'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{therapist.patients_count || 0}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={therapist.active ? 'default' : 'secondary'}>
                        {therapist.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <TherapistActions
                        therapist={therapist}
                        onEdit={() => setEditingTherapist(therapist)}
                        onDelete={() => setDeletingTherapist(therapist)}
                        onRefresh={fetchData}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modais */}
      <EditTherapistModal
        therapist={editingTherapist}
        open={!!editingTherapist}
        onOpenChange={(open) => !open && setEditingTherapist(null)}
        onSuccess={fetchData}
      />

      <DeleteTherapistModal
        therapist={deletingTherapist}
        open={!!deletingTherapist}
        onOpenChange={(open) => !open && setDeletingTherapist(null)}
        onSuccess={fetchData}
      />

      <Card>
        <CardHeader>
          <CardTitle>Papéis de Usuários</CardTitle>
          <CardDescription>Ver e gerenciar permissões</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {userRoles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground">
                    Nenhuma role atribuída
                  </TableCell>
                </TableRow>
              ) : (
                userRoles.map((role) => (
                  <TableRow key={`${role.user_id}-${role.role}`}>
                    <TableCell className="font-mono text-sm">{role.user_id.slice(0, 8)}...</TableCell>
                    <TableCell>
                      <Badge variant={role.role === 'superuser' ? 'default' : 'secondary'}>
                        {role.role}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
