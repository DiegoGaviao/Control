import { useState, useEffect } from 'react';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Settings, Save, Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SystemSetting {
  id: string;
  key: string;
  value: any;
  description: string;
}

interface Plan {
  id: string;
  name: string;
  is_free: boolean;
  price: number;
}

export default function AdminTrialSettings() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [trialDays, setTrialDays] = useState('7');
  const [trialPlanId, setTrialPlanId] = useState('');
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    if (hasAccess) {
      fetchSettings();
      fetchPlans();
    }
  }, [hasAccess]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .in('key', ['trial_days', 'trial_plan_id']);

      if (error) throw error;

      data?.forEach((setting: SystemSetting) => {
        if (setting.key === 'trial_days') {
          setTrialDays(setting.value.value.toString());
        } else if (setting.key === 'trial_plan_id') {
          setTrialPlanId(setting.value.value);
        }
      });
    } catch (error: any) {
      console.error('Erro ao buscar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('id, name, is_free, price')
        .eq('active', true)
        .order('price');

      if (error) throw error;
      setPlans(data || []);
    } catch (error: any) {
      console.error('Erro ao buscar planos:', error);
    }
  };

  const handleSave = async () => {
    if (!trialDays || parseInt(trialDays) < 1) {
      toast.error('Duração do trial deve ser no mínimo 1 dia');
      return;
    }

    if (!trialPlanId) {
      toast.error('Selecione um plano para o trial');
      return;
    }

    setSaving(true);

    try {
      // Atualizar trial_days
      const { error: daysError } = await supabase
        .from('system_settings')
        .update({ value: { value: parseInt(trialDays) } })
        .eq('key', 'trial_days');

      if (daysError) throw daysError;

      // Atualizar trial_plan_id
      const { error: planError } = await supabase
        .from('system_settings')
        .update({ value: { value: trialPlanId } })
        .eq('key', 'trial_plan_id');

      if (planError) throw planError;

      toast.success('Configurações de trial atualizadas com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar configurações:', error);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (guardLoading || !hasAccess) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
          <Settings className="h-8 w-8" />
          Configurações de Trial Period
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure a duração do período de teste e o plano associado
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Período de Teste
          </CardTitle>
          <CardDescription>
            Defina quanto tempo novos usuários podem testar o sistema gratuitamente
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="trial_days">Duração do Trial (dias)</Label>
            <Input
              id="trial_days"
              type="number"
              min="1"
              max="365"
              value={trialDays}
              onChange={(e) => setTrialDays(e.target.value)}
              placeholder="7"
            />
            <p className="text-xs text-muted-foreground">
              Número de dias que novos usuários terão acesso gratuito ao sistema
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="trial_plan">Plano do Trial</Label>
            <Select value={trialPlanId} onValueChange={setTrialPlanId}>
              <SelectTrigger id="trial_plan">
                <SelectValue placeholder="Selecione um plano" />
              </SelectTrigger>
              <SelectContent>
                {plans.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.name} {plan.is_free ? '(Grátis)' : `- R$ ${plan.price.toFixed(2)}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Plano que será usado durante o período de teste (recomendado: plano Free)
            </p>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg border border-border">
            <h4 className="font-semibold mb-2 text-sm">📋 Como funciona</h4>
            <ul className="text-xs space-y-1 text-muted-foreground">
              <li>• Novos usuários recebem {trialDays} dias de teste gratuito</li>
              <li>• O contador aparece no dashboard durante o trial</li>
              <li>• Notificações são enviadas 3 dias antes da expiração</li>
              <li>• Após expirar, o usuário deve assinar um plano pago</li>
            </ul>
          </div>

          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="w-full shadow-button hover:shadow-card-hover"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Salvar Configurações
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Estatísticas de Trial</CardTitle>
          <CardDescription>
            Métricas sobre o uso do período de teste (em desenvolvimento)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Em breve você poderá visualizar:
          </p>
          <ul className="text-sm text-muted-foreground mt-2 space-y-1">
            <li>• Quantos usuários estão em trial</li>
            <li>• Taxa de conversão trial → pago</li>
            <li>• Média de dias até conversão</li>
            <li>• Trials expirando nos próximos 3 dias</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}