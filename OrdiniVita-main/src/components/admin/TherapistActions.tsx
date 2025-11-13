import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Edit, Eye, Mail, MoreVertical, Power, Trash2, KeyRound } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

interface Therapist {
  id: string;
  name: string;
  email: string;
  phone?: string;
  clinic_name?: string;
  clinic_address?: string;
  active: boolean;
  created_at: string;
}

interface TherapistActionsProps {
  therapist: Therapist;
  onEdit: () => void;
  onDelete: () => void;
  onRefresh: () => void;
}

export function TherapistActions({ therapist, onEdit, onDelete, onRefresh }: TherapistActionsProps) {
  const [viewOpen, setViewOpen] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [resendingInvite, setResendingInvite] = useState(false);
  const [resetting, setResetting] = useState(false);

  const toggleStatus = async () => {
    setTogglingStatus(true);
    try {
      if (!therapist.active) {
        // Ativando: completar perfil via edge function
        console.log('🔧 Ativando terapeuta e completando perfil...');
        
        const { data, error: completeError } = await supabase.functions.invoke(
          'complete-therapist-profile',
          {
            body: {
              therapist_id: therapist.id,
              therapist_email: therapist.email,
            },
          }
        );

        if (completeError) throw completeError;
        
        console.log('✅ Perfil completado:', data);
        const steps = data?.steps_completed || [];
        const stepsMsg = steps.length > 0 ? ` (${steps.join(', ')})` : '';
        toast.success(`Terapeuta ativado${stepsMsg}. Quando fizer login, perfil será completado automaticamente.`);
      } else {
        // Desativando: apenas alterar flag
        const { error } = await supabase
          .from('therapists')
          .update({ active: false })
          .eq('id', therapist.id);

        if (error) throw error;
        
        toast.success('Terapeuta desativado com sucesso!');
      }

      onRefresh();
    } catch (error: any) {
      console.error('Error toggling status:', error);
      toast.error(error.message || 'Erro ao alterar status');
    } finally {
      setTogglingStatus(false);
    }
  };

  const resendInvite = async () => {
    setResendingInvite(true);
    try {
      // Buscar plano do therapist via subscription
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan_id, plans(name)')
        .eq('therapist_id', therapist.id)
        .single();

      if (!subscription?.plan_id) {
        toast.error('Terapeuta não possui plano associado');
        return;
      }

      const { data, error } = await supabase.functions.invoke('send-invitation', {
        body: {
          therapist_id: therapist.id,
          therapist_name: therapist.name,
          therapist_email: therapist.email,
          plan_id: subscription.plan_id,
        },
      });

      if (error) throw error;

      if (data?.email_sent === false) {
        toast.warning('Convite criado, mas email não foi enviado. Configure o domínio no Resend.', {
          duration: 8000,
        });
      } else {
        toast.success('Convite reenviado com sucesso!');
      }
    } catch (error: any) {
      console.error('Error resending invite:', error);
      toast.error(error.message || 'Erro ao reenviar convite');
    } finally {
      setResendingInvite(false);
    }
  };

  const resetPassword = async () => {
    setResetting(true);
    try {
      const newPassword = window.prompt(`🔐 Nova senha para ${therapist.email}:\n(mínimo 6 caracteres)`);
      if (!newPassword) return;
      if (newPassword.length < 6) {
        toast.error('A senha deve ter no mínimo 6 caracteres');
        return;
      }

      // 1) Tentar obter user_id a partir do therapist_id
      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('therapist_id', therapist.id)
        .maybeSingle();
      if (profErr) throw profErr;

      let userId: string | undefined = profile?.user_id as string | undefined;

      // 2) Fallback: buscar usuário pelo e-mail via função de admin e (se necessário) vincular perfil
      if (!userId) {
        const { data: listData, error: listErr } = await supabase.functions.invoke('admin-users', {
          body: { action: 'list' },
        });
        if (listErr) throw listErr;

        const usersArray: any[] = Array.isArray((listData as any)?.users)
          ? (listData as any).users
          : Array.isArray((listData as any)?.data)
          ? (listData as any).data
          : Array.isArray(listData as any)
          ? (listData as any)
          : [];

        const matched = usersArray.find((u: any) => {
          const email = (u.email || u.user_email || u.user?.email || '').toLowerCase?.();
          return email === therapist.email.toLowerCase();
        });

        userId = matched?.id || matched?.user_id || matched?.user?.id;

        // Vincular perfil ao usuário encontrado, se possível
        if (userId && !profile?.user_id) {
          const { error: linkErr } = await supabase
            .from('profiles')
            .insert({ user_id: userId, therapist_id: therapist.id })
            .select()
            .single();
          // Ignora violação de chave única caso já exista
          if (linkErr && (linkErr as any).code !== '23505') {
            console.warn('Falha ao vincular perfil ao usuário:', linkErr);
          }
        }
      }

      if (!userId) {
        // Tentar garantir usuário e vínculo automaticamente
        const { data: linkData, error: linkErr } = await supabase.functions.invoke('admin-link-user', {
          body: { therapist_id: therapist.id, email: therapist.email, name: therapist.name },
        });
        if (linkErr || !linkData?.userId) {
          toast.error('Não foi possível localizar/criar usuário para este terapeuta');
          return;
        }
        userId = linkData.userId as string;
      }

      // 3) Redefinir a senha via função de admin
      const { error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'reset_password', userId, newPassword },
      });
      if (error) throw error;

      alert(`✅ Senha redefinida!\n\n📧 Email: ${therapist.email}\n🔑 Nova senha: ${newPassword}\n\nCompartilhe com o usuário de forma segura.`);
      toast.success('Senha atualizada com sucesso');
    } catch (e: any) {
      console.error('Reset password error:', e);
      toast.error(e?.message || 'Erro ao redefinir senha');
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Ações</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setViewOpen(true)}>
            <Eye className="h-4 w-4 mr-2" />
            Ver Detalhes
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={resetPassword} disabled={resetting}>
            <KeyRound className="h-4 w-4 mr-2" />
            Redefinir Senha
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleStatus} disabled={togglingStatus}>
            <Power className="h-4 w-4 mr-2" />
            {therapist.active ? 'Desativar' : 'Ativar'}
          </DropdownMenuItem>
          {!therapist.active && (
            <DropdownMenuItem onClick={resendInvite} disabled={resendingInvite}>
              <Mail className="h-4 w-4 mr-2" />
              {resendingInvite ? 'Enviando...' : 'Reenviar Convite'}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Detalhes do Terapeuta</DialogTitle>
            <DialogDescription>Informações completas do terapeuta</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Nome</p>
              <p className="text-base">{therapist.name}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base">{therapist.email}</p>
            </div>

            {therapist.phone && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Telefone</p>
                <p className="text-base">{therapist.phone}</p>
              </div>
            )}

            {therapist.clinic_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Clínica</p>
                <p className="text-base">{therapist.clinic_name}</p>
              </div>
            )}

            {therapist.clinic_address && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Endereço</p>
                <p className="text-base">{therapist.clinic_address}</p>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <Badge variant={therapist.active ? 'default' : 'secondary'}>
                {therapist.active ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground">Data de Criação</p>
              <p className="text-base">{new Date(therapist.created_at).toLocaleDateString('pt-BR')}</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
