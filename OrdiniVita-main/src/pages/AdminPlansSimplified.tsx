import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  price: number;
  description: string | null;
  ai_enabled: boolean;
  ai_monthly_limit: number;
  ai_approaches: number;
  max_ai_chat: boolean;
  priority_support: boolean;
  white_label: boolean;
  custom_domain: boolean;
  api_access: boolean;
  max_patients: number | null;
  max_sessions_per_month: number | null;
}

export default function AdminPlansSimplified() {
  const { hasAccess, loading: guardLoading } = useAdminGuard();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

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
        .eq('active', true)
        .order('price', { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error('Erro ao carregar planos');
    } finally {
      setLoading(false);
    }
  };

  const updatePlan = async (planId: string, updates: Partial<Plan>) => {
    try {
      setSaving(planId);
      const { error } = await supabase
        .from('plans')
        .update(updates)
        .eq('id', planId);

      if (error) throw error;
      
      toast.success('Plano atualizado com sucesso!');
      await fetchPlans();
    } catch (error: any) {
      console.error('Error updating plan:', error);
      toast.error(`Erro ao atualizar: ${error.message}`);
    } finally {
      setSaving(null);
    }
  };

  const handlePlanUpdate = (planId: string, field: keyof Plan, value: any) => {
    setPlans(prev => prev.map(plan => 
      plan.id === planId ? { ...plan, [field]: value } : plan
    ));
  };

  if (guardLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!hasAccess) return null;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Gerenciamento de Planos</h1>
        <p className="text-muted-foreground mt-2">
          Configure as funcionalidades de cada plano. As mudanças refletem automaticamente na landing page.
        </p>
      </div>

      <div className="grid gap-6">
        {plans.map((plan) => (
          <Card key={plan.id} className="relative">
            {saving === plan.id && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center rounded-lg z-10">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}
            
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{plan.name} - R$ {plan.price.toFixed(2)}/mês</span>
                <Button
                  size="sm"
                  onClick={() => updatePlan(plan.id, {
                    ai_enabled: plan.ai_enabled,
                    ai_monthly_limit: plan.ai_monthly_limit,
                    ai_approaches: plan.ai_approaches,
                    max_ai_chat: plan.max_ai_chat,
                    priority_support: plan.priority_support,
                    white_label: plan.white_label,
                    custom_domain: plan.custom_domain,
                    api_access: plan.api_access,
                  })}
                  disabled={saving === plan.id}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Alterações
                </Button>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* IA Features */}
              <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-semibold text-lg">Recursos de IA</h3>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor={`ai-${plan.id}`}>IA Habilitada</Label>
                    <p className="text-sm text-muted-foreground">
                      Permite análises clínicas com IA
                    </p>
                  </div>
                  <Switch
                    id={`ai-${plan.id}`}
                    checked={plan.ai_enabled}
                    onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'ai_enabled', checked)}
                  />
                </div>

                {plan.ai_enabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor={`ai-limit-${plan.id}`}>
                        Limite Mensal de Análises (-1 = ilimitado)
                      </Label>
                      <Input
                        id={`ai-limit-${plan.id}`}
                        type="number"
                        value={plan.ai_monthly_limit}
                        onChange={(e) => handlePlanUpdate(plan.id, 'ai_monthly_limit', parseInt(e.target.value))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`ai-approaches-${plan.id}`}>
                        Abordagens Permitidas (-1 = todas)
                      </Label>
                      <Input
                        id={`ai-approaches-${plan.id}`}
                        type="number"
                        value={plan.ai_approaches}
                        onChange={(e) => handlePlanUpdate(plan.id, 'ai_approaches', parseInt(e.target.value))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor={`ai-chat-${plan.id}`}>Chat com IA</Label>
                        <p className="text-sm text-muted-foreground">
                          Permite conversas com assistente de IA
                        </p>
                      </div>
                      <Switch
                        id={`ai-chat-${plan.id}`}
                        checked={plan.max_ai_chat}
                        onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'max_ai_chat', checked)}
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Premium Features */}
              <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-semibold text-lg">Recursos Premium</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`support-${plan.id}`}>Suporte Prioritário</Label>
                    <Switch
                      id={`support-${plan.id}`}
                      checked={plan.priority_support}
                      onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'priority_support', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor={`white-label-${plan.id}`}>White Label</Label>
                    <Switch
                      id={`white-label-${plan.id}`}
                      checked={plan.white_label}
                      onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'white_label', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor={`domain-${plan.id}`}>Domínio Customizado</Label>
                    <Switch
                      id={`domain-${plan.id}`}
                      checked={plan.custom_domain}
                      onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'custom_domain', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor={`api-${plan.id}`}>Acesso à API</Label>
                    <Switch
                      id={`api-${plan.id}`}
                      checked={plan.api_access}
                      onCheckedChange={(checked) => handlePlanUpdate(plan.id, 'api_access', checked)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}