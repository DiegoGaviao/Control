import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mail, Package, Power, PowerOff } from 'lucide-react';
import { toast } from 'sonner';

interface BulkActionsProps {
  selectedIds: string[];
  onComplete: () => void;
  therapists: any[];
}

export function BulkActions({ selectedIds, onComplete, therapists }: BulkActionsProps) {
  const [showDialog, setShowDialog] = useState(false);
  const [action, setAction] = useState<'activate' | 'deactivate' | 'change_plan' | 'send_email'>('activate');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailTemplate, setEmailTemplate] = useState('');
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedCount = selectedIds.length;
  const selectedTherapists = therapists.filter(t => selectedIds.includes(t.id));

  const loadPlans = async () => {
    const { data } = await supabase
      .from('plans')
      .select('*')
      .eq('active', true)
      .order('price');
    
    setPlans(data || []);
  };

  const handleOpenDialog = (actionType: typeof action) => {
    setAction(actionType);
    if (actionType === 'change_plan') {
      loadPlans();
    }
    setShowDialog(true);
  };

  const handleExecute = async () => {
    if (selectedIds.length === 0) {
      toast.error('Nenhum terapeuta selecionado');
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      switch (action) {
        case 'activate':
          await bulkUpdateStatus(true, user.id);
          break;
        case 'deactivate':
          await bulkUpdateStatus(false, user.id);
          break;
        case 'change_plan':
          if (!selectedPlanId) {
            toast.error('Selecione um plano');
            return;
          }
          await bulkChangePlan(user.id);
          break;
        case 'send_email':
          if (!emailSubject || !emailTemplate) {
            toast.error('Preencha assunto e mensagem');
            return;
          }
          await bulkSendEmail();
          break;
      }

      toast.success('Ação executada com sucesso');
      setShowDialog(false);
      onComplete();

    } catch (error) {
      console.error('Bulk action error:', error);
      toast.error('Erro ao executar ação em massa');
    } finally {
      setLoading(false);
    }
  };

  const bulkUpdateStatus = async (active: boolean, userId: string) => {
    const { error } = await supabase
      .from('therapists')
      .update({ active })
      .in('id', selectedIds);

    if (error) throw error;

    // Log de auditoria
    for (const id of selectedIds) {
      await supabase.from('therapist_audit_log').insert({
        therapist_id: id,
        changed_by_user_id: userId,
        action: 'status_changed',
        changes: { active },
        old_values: { active: !active },
        new_values: { active },
      });
    }
  };

  const bulkChangePlan = async (userId: string) => {
    const selectedPlan = plans.find(p => p.id === selectedPlanId);
    if (!selectedPlan) return;

    for (const therapistId of selectedIds) {
      // Buscar subscription atual
      const { data: currentSub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('therapist_id', therapistId)
        .single();

      if (currentSub) {
        // Atualizar subscription existente
        const { error } = await supabase
          .from('subscriptions')
          .update({
            plan_id: selectedPlan.id,
            plan_name: selectedPlan.name,
            amount: selectedPlan.price,
          })
          .eq('id', currentSub.id);

        if (error) throw error;

        // Log de auditoria
        await supabase.from('therapist_audit_log').insert({
          therapist_id: therapistId,
          changed_by_user_id: userId,
          action: 'plan_changed',
          changes: {
            plan_id: selectedPlan.id,
            plan_name: selectedPlan.name,
            price: selectedPlan.price,
          },
          old_values: {
            plan_id: currentSub.plan_id,
            plan_name: currentSub.plan_name,
            price: currentSub.amount,
          },
          new_values: {
            plan_id: selectedPlan.id,
            plan_name: selectedPlan.name,
            price: selectedPlan.price,
          },
        });
      }
    }
  };

  const bulkSendEmail = async () => {
    const { error } = await supabase.functions.invoke('send-bulk-notifications', {
      body: {
        notification_type: 'custom',
        therapist_ids: selectedIds,
        custom_subject: emailSubject,
        custom_template: emailTemplate,
      },
    });

    if (error) throw error;
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleOpenDialog('activate')}
        disabled={selectedCount === 0}
      >
        <Power className="h-4 w-4 mr-2" />
        Ativar ({selectedCount})
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleOpenDialog('deactivate')}
        disabled={selectedCount === 0}
      >
        <PowerOff className="h-4 w-4 mr-2" />
        Desativar ({selectedCount})
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleOpenDialog('change_plan')}
        disabled={selectedCount === 0}
      >
        <Package className="h-4 w-4 mr-2" />
        Alterar Plano ({selectedCount})
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleOpenDialog('send_email')}
        disabled={selectedCount === 0}
      >
        <Mail className="h-4 w-4 mr-2" />
        Enviar Email ({selectedCount})
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {action === 'activate' && 'Ativar Terapeutas'}
              {action === 'deactivate' && 'Desativar Terapeutas'}
              {action === 'change_plan' && 'Alterar Plano'}
              {action === 'send_email' && 'Enviar Email em Massa'}
            </DialogTitle>
            <DialogDescription>
              Ação será aplicada a {selectedCount} terapeuta(s) selecionado(s)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Lista de terapeutas selecionados */}
            <div className="max-h-40 overflow-y-auto border rounded-md p-3 bg-muted/20">
              {selectedTherapists.map(t => (
                <div key={t.id} className="text-sm py-1">
                  • {t.name} ({t.email})
                </div>
              ))}
            </div>

            {action === 'change_plan' && (
              <div className="space-y-2">
                <Label>Novo Plano</Label>
                <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um plano" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map(plan => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} - R$ {plan.price.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {action === 'send_email' && (
              <>
                <div className="space-y-2">
                  <Label>Assunto</Label>
                  <Input
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Assunto do email"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea
                    value={emailTemplate}
                    onChange={(e) => setEmailTemplate(e.target.value)}
                    className="min-h-[200px]"
                    placeholder="Use {therapist_name} para personalizar o nome do terapeuta"
                  />
                  <p className="text-xs text-muted-foreground">
                    Variáveis disponíveis: {'{therapist_name}'}
                  </p>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button onClick={handleExecute} disabled={loading}>
              {loading ? 'Executando...' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
