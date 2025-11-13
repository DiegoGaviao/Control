import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';

interface Therapist {
  id: string;
  name: string;
  email: string;
}

interface DeleteTherapistModalProps {
  therapist: Therapist | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function DeleteTherapistModal({ therapist, open, onOpenChange, onSuccess }: DeleteTherapistModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [stats, setStats] = useState({ patients: 0, sessions: 0, payments: 0 });

  useEffect(() => {
    if (therapist && open) {
      fetchStats();
    }
  }, [therapist, open]);

  const fetchStats = async () => {
    if (!therapist) return;

    try {
      const [{ count: patientsCount }, { count: sessionsCount }, { count: paymentsCount }] = await Promise.all([
        supabase.from('patients').select('*', { count: 'exact', head: true }).eq('therapist_id', therapist.id),
        supabase
          .from('sessions')
          .select('*', { count: 'exact', head: true })
          .eq('therapist_id', therapist.id)
          .gte('scheduled_at', new Date().toISOString()),
        supabase.from('payments').select('*', { count: 'exact', head: true }).eq('therapist_id', therapist.id),
      ]);

      setStats({
        patients: patientsCount || 0,
        sessions: sessionsCount || 0,
        payments: paymentsCount || 0,
      });
    } catch (error) {
      console.error('Error fetching therapist stats:', error);
    }
  };

  const handleDelete = async () => {
    if (!therapist) return;

    setDeleting(true);
    try {
      // 1. Buscar profile vinculado
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('therapist_id', therapist.id)
        .maybeSingle();

      if (profileError) throw profileError;

      // 2. Excluir profile (se existir)
      if (profile) {
        const { error: deleteProfileError } = await supabase
          .from('profiles')
          .delete()
          .eq('therapist_id', therapist.id);

        if (deleteProfileError) throw deleteProfileError;
      }

      // 3. Excluir subscriptions vinculadas
      const { error: deleteSubsError } = await supabase
        .from('subscriptions')
        .delete()
        .eq('therapist_id', therapist.id);

      if (deleteSubsError) throw deleteSubsError;

      // 4. Excluir o therapist
      const { error: deleteTherapistError } = await supabase
        .from('therapists')
        .delete()
        .eq('id', therapist.id);

      if (deleteTherapistError) throw deleteTherapistError;

      // 5. Se tinha profile, excluir user_roles também
      if (profile?.user_id) {
        const { error: deleteRolesError } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', profile.user_id);

        // Não bloquear se falhar (pode não ter roles)
        if (deleteRolesError) console.warn('Warning deleting roles:', deleteRolesError);
      }

      toast.success(`Terapeuta ${therapist.name} excluído com sucesso!`);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error deleting therapist:', error);
      toast.error(error.message || 'Erro ao excluir terapeuta');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            Tem certeza que deseja excluir <strong>PERMANENTEMENTE</strong> o terapeuta <strong>"{therapist?.name}"</strong>?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-4">
          <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg space-y-2">
            <p className="text-sm font-medium text-destructive">🚨 ATENÇÃO: Exclusão Permanente</p>
            <ul className="text-sm space-y-1 ml-4 text-destructive/90">
              <li>• O perfil do terapeuta será REMOVIDO do sistema</li>
              <li>• {stats.patients} pacientes vinculados serão mantidos (histórico)</li>
              <li>• {stats.sessions} sessões futuras ficarão sem terapeuta</li>
              <li>• {stats.payments} registros financeiros serão mantidos</li>
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">
            <strong>Esta ação NÃO pode ser desfeita.</strong> O terapeuta será excluído permanentemente.
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? 'Excluindo...' : 'Excluir Terapeuta'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
