import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Plan {
  id: string;
  name: string;
  price: number;
}

interface Subscription {
  id: string;
  plan_id: string | null;
  plan_name: string | null;
  status: string;
}

interface Therapist {
  id: string;
  name: string;
  email: string;
  phone?: string;
  clinic_name?: string;
  clinic_address?: string;
  active: boolean;
  subscription?: Subscription;
}

interface EditTherapistModalProps {
  therapist: Therapist | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditTherapistModal({ therapist, open, onOpenChange, onSuccess }: EditTherapistModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    clinic_name: '',
    clinic_address: '',
  });
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [changePlanDate, setChangePlanDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [loadingLog, setLoadingLog] = useState(false);

  useEffect(() => {
    if (therapist) {
      setFormData({
        name: therapist.name,
        email: therapist.email,
        phone: therapist.phone || '',
        clinic_name: therapist.clinic_name || '',
        clinic_address: therapist.clinic_address || '',
      });
      setSelectedPlanId(therapist.subscription?.plan_id || '');
    }
  }, [therapist]);

  // Fetch plans and audit log when modal opens
  useEffect(() => {
    if (open && therapist) {
      fetchPlans();
      fetchAuditLog();
    }
  }, [open, therapist]);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('id, name, price')
        .eq('active', true)
        .order('price');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
    }
  };

  const fetchAuditLog = async () => {
    if (!therapist) return;
    
    setLoadingLog(true);
    try {
      const { data, error } = await supabase
        .from('therapist_audit_log')
        .select('*')
        .eq('therapist_id', therapist.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setAuditLog(data || []);
    } catch (error) {
      console.error('Error fetching audit log:', error);
    } finally {
      setLoadingLog(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!therapist) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('therapists')
        .update({
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
          clinic_name: formData.clinic_name || null,
          clinic_address: formData.clinic_address || null,
        })
        .eq('id', therapist.id);

      if (error) throw error;

      toast.success('Terapeuta atualizado com sucesso!');
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating therapist:', error);
      toast.error(error.message || 'Erro ao atualizar terapeuta');
    } finally {
      setSaving(false);
    }
  };

  const handlePlanChange = async () => {
    if (!therapist || !selectedPlanId) {
      toast.error('Selecione um plano');
      return;
    }

    setSaving(true);
    try {
      const selectedPlan = plans.find(p => p.id === selectedPlanId);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (therapist.subscription) {
        // Update existing subscription
        const { error: subError } = await supabase
          .from('subscriptions')
          .update({
            plan_id: selectedPlanId,
            plan_name: selectedPlan?.name,
            amount: selectedPlan?.price,
            status: 'active',
            next_billing_at: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
          })
          .eq('id', therapist.subscription.id);

        if (subError) throw subError;

        // Log the change
        await supabase
          .from('therapist_audit_log')
          .insert({
            therapist_id: therapist.id,
            action: 'plan_change',
            changed_by_user_id: user?.id,
            old_values: {
              plan_id: therapist.subscription.plan_id,
              plan_name: therapist.subscription.plan_name,
            },
            new_values: {
              plan_id: selectedPlanId,
              plan_name: selectedPlan?.name,
            },
            changes: {
              effective_date: changePlanDate,
              reason: 'admin_update',
            },
          });
      } else {
        // Create new subscription
        const { error: subError } = await supabase
          .from('subscriptions')
          .insert({
            therapist_id: therapist.id,
            plan_id: selectedPlanId,
            plan_name: selectedPlan?.name,
            amount: selectedPlan?.price,
            status: 'active',
            next_billing_at: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
          });

        if (subError) throw subError;

        // Log the creation
        await supabase
          .from('therapist_audit_log')
          .insert({
            therapist_id: therapist.id,
            action: 'subscription_created',
            changed_by_user_id: user?.id,
            old_values: null,
            new_values: {
              plan_id: selectedPlanId,
              plan_name: selectedPlan?.name,
            },
            changes: {
              effective_date: changePlanDate,
              reason: 'admin_creation',
            },
          });
      }

      toast.success(therapist.subscription ? 'Plano alterado com sucesso!' : 'Assinatura criada com sucesso!');
      fetchAuditLog();
      onSuccess();
    } catch (error: any) {
      console.error('Error changing plan:', error);
      toast.error(error.message || 'Erro ao processar plano');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Terapeuta</DialogTitle>
          <DialogDescription>
            Atualize as informações do terapeuta abaixo
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Plan Change Section */}
          <div className="p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold mb-3">Alterar Plano</h3>
            <div className="space-y-3">
              <div>
                <Label>Plano Atual</Label>
                <p className="text-sm font-medium text-primary">
                  {therapist?.subscription?.plan_name || 'Sem plano'}
                </p>
              </div>
              
              <div>
                <Label htmlFor="new_plan">Novo Plano</Label>
                <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                  <SelectTrigger id="new_plan">
                    <SelectValue placeholder="Selecione um plano" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} - R$ {plan.price.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="change_date">Data de Vigência</Label>
                <Input
                  id="change_date"
                  type="date"
                  value={changePlanDate}
                  onChange={(e) => setChangePlanDate(e.target.value)}
                />
              </div>

              <Button 
                type="button" 
                onClick={handlePlanChange} 
                disabled={saving || !selectedPlanId}
                className="w-full"
              >
                {saving ? 'Alterando...' : 'Confirmar Alteração de Plano'}
              </Button>
            </div>
          </div>

          {/* Audit Log */}
          <div className="p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold mb-3">Histórico de Alterações</h3>
            {loadingLog ? (
              <p className="text-sm text-muted-foreground">Carregando...</p>
            ) : auditLog.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma alteração registrada</p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {auditLog.map((log) => (
                  <div key={log.id} className="text-sm p-2 bg-background rounded border">
                    <div className="flex justify-between">
                      <span className="font-medium">{log.action}</span>
                      <span className="text-muted-foreground">
                        {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm')}
                      </span>
                    </div>
                    {log.old_values && log.new_values && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {log.old_values.plan_name} → {log.new_values.plan_name}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Therapist Info Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nome do terapeuta"
            />
          </div>

          <div>
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@exemplo.com"
            />
          </div>

          <div>
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="(00) 00000-0000"
            />
          </div>

          <div>
            <Label htmlFor="clinic_name">Nome da Clínica</Label>
            <Input
              id="clinic_name"
              value={formData.clinic_name}
              onChange={(e) => setFormData({ ...formData, clinic_name: e.target.value })}
              placeholder="Clínica Exemplo"
            />
          </div>

          <div>
            <Label htmlFor="clinic_address">Endereço da Clínica</Label>
            <Textarea
              id="clinic_address"
              value={formData.clinic_address}
              onChange={(e) => setFormData({ ...formData, clinic_address: e.target.value })}
              placeholder="Rua Exemplo, 123..."
              rows={3}
            />
          </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar Informações'}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
