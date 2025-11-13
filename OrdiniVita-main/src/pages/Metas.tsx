import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { Target, Users, DollarSign } from 'lucide-react';
import { format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Goal {
  id?: string;
  revenue_goal: number;
  sessions_goal: number;
  new_patients_goal: number;
  month: string;
}

export default function Metas() {
  const { therapist } = useTherapist();
  const { stats } = useDashboardStats();
  const [loading, setLoading] = useState(false);
  const [currentGoal, setCurrentGoal] = useState<Goal | null>(null);
  const [formData, setFormData] = useState({
    revenue_goal: 0,
    sessions_goal: 0,
    new_patients_goal: 0,
  });

  useEffect(() => {
    if (therapist) {
      fetchCurrentGoal();
    }
  }, [therapist]);

  const fetchCurrentGoal = async () => {
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    
    const { data, error } = await supabase
      .from('therapist_goals')
      .select('*')
      .eq('therapist_id', therapist?.id)
      .eq('month', monthStart)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      toast.error('Erro ao carregar metas');
      return;
    }

    if (data) {
      setCurrentGoal(data);
      setFormData({
        revenue_goal: Number(data.revenue_goal),
        sessions_goal: data.sessions_goal,
        new_patients_goal: data.new_patients_goal,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
      
      const payload = {
        therapist_id: therapist?.id,
        month: monthStart,
        revenue_goal: formData.revenue_goal,
        sessions_goal: formData.sessions_goal,
        new_patients_goal: formData.new_patients_goal,
      };

      if (currentGoal?.id) {
        const { error } = await supabase
          .from('therapist_goals')
          .update(payload)
          .eq('id', currentGoal.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('therapist_goals').insert(payload);
        if (error) throw error;
      }

      toast.success('Metas atualizadas com sucesso!');
      fetchCurrentGoal();
    } catch (error) {
      console.error('Error saving goals:', error);
      toast.error('Erro ao salvar metas');
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = (current: number, goal: number) => {
    if (!goal || goal === 0) return 0;
    return Math.min((current / goal) * 100, 100);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Metas Mensais</h1>
        <p className="text-muted-foreground mt-2">
          {format(new Date(), "MMMM 'de' yyyy", { locale: ptBR })}
        </p>
      </div>

      {currentGoal && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Receita</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: therapist?.currency || 'BRL',
                }).format(stats.monthRevenue)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Meta:{' '}
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: therapist?.currency || 'BRL',
                }).format(currentGoal.revenue_goal)}
              </p>
              <Progress
                value={calculateProgress(stats.monthRevenue, currentGoal.revenue_goal)}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {calculateProgress(stats.monthRevenue, currentGoal.revenue_goal).toFixed(0)}% da meta
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Sessões</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedSessions}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Meta: {currentGoal.sessions_goal}
              </p>
              <Progress
                value={calculateProgress(stats.completedSessions, currentGoal.sessions_goal)}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {calculateProgress(stats.completedSessions, currentGoal.sessions_goal).toFixed(0)}% da meta
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Novos Pacientes</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.newPatientsThisMonth}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Meta: {currentGoal.new_patients_goal}
              </p>
              <Progress
                value={calculateProgress(stats.newPatientsThisMonth, currentGoal.new_patients_goal)}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {calculateProgress(stats.newPatientsThisMonth, currentGoal.new_patients_goal).toFixed(0)}% da meta
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Configurar Metas</CardTitle>
          <CardDescription>Defina suas metas para o mês atual</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="revenue_goal">Meta de Receita</Label>
                <Input
                  id="revenue_goal"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.revenue_goal}
                  onChange={(e) =>
                    setFormData({ ...formData, revenue_goal: parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="sessions_goal">Meta de Sessões</Label>
                <Input
                  id="sessions_goal"
                  type="number"
                  min="0"
                  value={formData.sessions_goal}
                  onChange={(e) =>
                    setFormData({ ...formData, sessions_goal: parseInt(e.target.value) || 0 })
                  }
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="new_patients_goal">Meta de Novos Pacientes</Label>
                <Input
                  id="new_patients_goal"
                  type="number"
                  min="0"
                  value={formData.new_patients_goal}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      new_patients_goal: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={loading}>
                {loading ? 'Salvando...' : currentGoal ? 'Atualizar Metas' : 'Criar Metas'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
