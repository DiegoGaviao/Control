import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Plus, Edit, Trash2, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  billing_cycle: string;
  active: boolean;
  is_free: boolean;
  max_patients: number | null;
  max_sessions_per_month: number | null;
  features: string[];
  ai_enabled: boolean;
  ai_monthly_limit: number;
  ai_approaches: number;
  financial_level: string;
  max_ai_chat: boolean;
  priority_support: boolean;
  white_label: boolean;
  custom_domain: boolean;
  api_access: boolean;
  created_at: string;
}

export default function AdminPlans() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    billing_cycle: 'monthly',
    max_patients: '',
    max_sessions_per_month: '',
    features: '',
    is_free: false,
    active: true,
    ai_enabled: false,
    ai_monthly_limit: '0',
    ai_approaches: '3',
    financial_level: 'basic',
    max_ai_chat: false,
    priority_support: false,
    white_label: false,
    custom_domain: false,
    api_access: false,
  });

  useEffect(() => {
    if (hasAccess) {
      fetchPlans();
    }
  }, [hasAccess]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error('Erro ao carregar planos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const features = formData.features
        .split('\n')
        .map(f => f.trim())
        .filter(f => f.length > 0);

      const planData = {
        name: formData.name,
        description: formData.description || null,
        price: parseFloat(formData.price),
        billing_cycle: formData.billing_cycle,
        max_patients: formData.max_patients ? parseInt(formData.max_patients) : null,
        max_sessions_per_month: formData.max_sessions_per_month ? parseInt(formData.max_sessions_per_month) : null,
        features,
        is_free: formData.is_free,
        active: formData.active,
        ai_enabled: formData.ai_enabled,
        ai_monthly_limit: parseInt(formData.ai_monthly_limit),
        ai_approaches: parseInt(formData.ai_approaches),
        financial_level: formData.financial_level,
        max_ai_chat: formData.max_ai_chat,
        priority_support: formData.priority_support,
        white_label: formData.white_label,
        custom_domain: formData.custom_domain,
        api_access: formData.api_access,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from('plans')
          .update(planData)
          .eq('id', editingPlan.id);

        if (error) throw error;
        toast.success('Plano atualizado com sucesso');
      } else {
        const { error } = await supabase
          .from('plans')
          .insert([planData]);

        if (error) throw error;
        toast.success('Plano criado com sucesso');
      }

      setShowDialog(false);
      setEditingPlan(null);
      resetForm();
      fetchPlans();
    } catch (error) {
      console.error('Error saving plan:', error);
      toast.error('Erro ao salvar plano');
    }
  };

  const handleEdit = (plan: Plan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description || '',
      price: plan.price.toString(),
      billing_cycle: plan.billing_cycle,
      max_patients: plan.max_patients?.toString() || '',
      max_sessions_per_month: plan.max_sessions_per_month?.toString() || '',
      features: plan.features.join('\n'),
      is_free: plan.is_free,
      active: plan.active,
      ai_enabled: plan.ai_enabled,
      ai_monthly_limit: plan.ai_monthly_limit.toString(),
      ai_approaches: plan.ai_approaches.toString(),
      financial_level: plan.financial_level,
      max_ai_chat: plan.max_ai_chat,
      priority_support: plan.priority_support,
      white_label: plan.white_label,
      custom_domain: plan.custom_domain,
      api_access: plan.api_access,
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este plano?')) return;

    try {
      const { error } = await supabase
        .from('plans')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Plano excluído com sucesso');
      fetchPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      toast.error('Erro ao excluir plano');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      billing_cycle: 'monthly',
      max_patients: '',
      max_sessions_per_month: '',
      features: '',
      is_free: false,
      active: true,
      ai_enabled: false,
      ai_monthly_limit: '0',
      ai_approaches: '3',
      financial_level: 'basic',
      max_ai_chat: false,
      priority_support: false,
      white_label: false,
      custom_domain: false,
      api_access: false,
    });
  };

  const copyCheckoutUrl = async (planId: string) => {
    const checkoutUrl = `${window.location.origin}/checkout/${planId}`;
    await navigator.clipboard.writeText(checkoutUrl);
    setCopiedId(planId);
    toast.success('Link de checkout copiado');
    setTimeout(() => setCopiedId(null), 2000);
  };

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
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestão de Planos</h1>
          <p className="text-muted-foreground mt-2">
            Configure planos de assinatura e gere links de checkout
          </p>
        </div>
        <Button onClick={() => { resetForm(); setShowDialog(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Plano
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Planos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{plans.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Planos Ativos</CardTitle>
            <Package className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{plans.filter(p => p.active).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Mensal Potencial</CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {plans.filter(p => p.active && p.billing_cycle === 'monthly').reduce((sum, p) => sum + p.price, 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plans Table */}
      <Card>
        <CardHeader>
          <CardTitle>Planos Cadastrados</CardTitle>
          <CardDescription>Gerencie os planos de assinatura do sistema</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Pacientes</TableHead>
                <TableHead>Sessões/Mês</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Checkout</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-medium">{plan.name}</TableCell>
                  <TableCell>
                    {plan.is_free ? (
                      <Badge variant="outline">Gratuito</Badge>
                    ) : (
                      `R$ ${plan.price.toFixed(2)}`
                    )}
                  </TableCell>
                  <TableCell className="capitalize">{plan.billing_cycle === 'monthly' ? 'Mensal' : 'Anual'}</TableCell>
                  <TableCell>{plan.max_patients || 'Ilimitado'}</TableCell>
                  <TableCell>{plan.max_sessions_per_month || 'Ilimitado'}</TableCell>
                  <TableCell>
                    {plan.active ? (
                      <Badge className="bg-success">Ativo</Badge>
                    ) : (
                      <Badge variant="outline">Inativo</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyCheckoutUrl(plan.id)}
                    >
                      {copiedId === plan.id ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(plan)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(plan.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPlan ? 'Editar Plano' : 'Novo Plano'}</DialogTitle>
            <DialogDescription>
              Configure os detalhes do plano de assinatura
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Preço *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                  disabled={formData.is_free}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="billing_cycle">Ciclo de Cobrança *</Label>
                <Select
                  value={formData.billing_cycle}
                  onValueChange={(value) => setFormData({ ...formData, billing_cycle: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Mensal</SelectItem>
                    <SelectItem value="annual">Anual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_patients">Máx. Pacientes</Label>
                <Input
                  id="max_patients"
                  type="number"
                  value={formData.max_patients}
                  onChange={(e) => setFormData({ ...formData, max_patients: e.target.value })}
                  placeholder="Vazio = Ilimitado"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_sessions">Máx. Sessões/Mês</Label>
              <Input
                id="max_sessions"
                type="number"
                value={formData.max_sessions_per_month}
                onChange={(e) => setFormData({ ...formData, max_sessions_per_month: e.target.value })}
                placeholder="Vazio = Ilimitado"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="features">Recursos (um por linha)</Label>
              <textarea
                id="features"
                className="w-full min-h-[120px] px-3 py-2 text-sm border rounded-md"
                value={formData.features}
                onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                placeholder="Pacientes ilimitados&#10;Agendamento online&#10;Relatórios avançados"
              />
            </div>

            {/* Controle de Features - AI */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-semibold">Recursos de IA</h4>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="ai_enabled"
                  checked={formData.ai_enabled}
                  onChange={(e) => setFormData({ ...formData, ai_enabled: e.target.checked })}
                  className="rounded border-input"
                />
                <Label htmlFor="ai_enabled" className="cursor-pointer">IA Habilitada</Label>
              </div>
              {formData.ai_enabled && (
                <div className="grid grid-cols-2 gap-4 ml-6">
                  <div className="space-y-2">
                    <Label htmlFor="ai_monthly_limit">Limite Mensal de Análises (-1 = ilimitado)</Label>
                    <Input
                      id="ai_monthly_limit"
                      type="number"
                      value={formData.ai_monthly_limit}
                      onChange={(e) => setFormData({ ...formData, ai_monthly_limit: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ai_approaches">Abordagens Permitidas (-1 = todas)</Label>
                    <Input
                      id="ai_approaches"
                      type="number"
                      value={formData.ai_approaches}
                      onChange={(e) => setFormData({ ...formData, ai_approaches: e.target.value })}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="max_ai_chat"
                  checked={formData.max_ai_chat}
                  onChange={(e) => setFormData({ ...formData, max_ai_chat: e.target.checked })}
                  className="rounded border-input"
                />
                <Label htmlFor="max_ai_chat" className="cursor-pointer">Chat com IA</Label>
              </div>
            </div>

            {/* Controle de Features - Financeiro */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-semibold">Nível Financeiro</h4>
              <Select
                value={formData.financial_level}
                onValueChange={(value) => setFormData({ ...formData, financial_level: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  <SelectItem value="basic">Básico</SelectItem>
                  <SelectItem value="full">Completo</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Outras Features */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-semibold">Outras Funcionalidades</h4>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="priority_support"
                    checked={formData.priority_support}
                    onChange={(e) => setFormData({ ...formData, priority_support: e.target.checked })}
                    className="rounded border-input"
                  />
                  <Label htmlFor="priority_support" className="cursor-pointer">Suporte Prioritário</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="white_label"
                    checked={formData.white_label}
                    onChange={(e) => setFormData({ ...formData, white_label: e.target.checked })}
                    className="rounded border-input"
                  />
                  <Label htmlFor="white_label" className="cursor-pointer">White Label</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="custom_domain"
                    checked={formData.custom_domain}
                    onChange={(e) => setFormData({ ...formData, custom_domain: e.target.checked })}
                    className="rounded border-input"
                  />
                  <Label htmlFor="custom_domain" className="cursor-pointer">Domínio Customizado</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="api_access"
                    checked={formData.api_access}
                    onChange={(e) => setFormData({ ...formData, api_access: e.target.checked })}
                    className="rounded border-input"
                  />
                  <Label htmlFor="api_access" className="cursor-pointer">Acesso à API</Label>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_free"
                  checked={formData.is_free}
                  onChange={(e) => setFormData({ ...formData, is_free: e.target.checked, price: e.target.checked ? '0' : formData.price })}
                  className="rounded border-input"
                />
                <Label htmlFor="is_free" className="cursor-pointer">Plano Gratuito</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="rounded border-input"
                />
                <Label htmlFor="active" className="cursor-pointer">Ativo</Label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                {editingPlan ? 'Atualizar' : 'Criar'} Plano
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
