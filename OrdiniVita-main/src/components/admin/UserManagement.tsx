import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Shield, ShieldOff, Users, UserCheck, KeyRound, Trash, Plus } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface UserWithRoles {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string;
  roles: string[];
  therapist_name?: string;
}

export default function UserManagement() {
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, superusers: 0, therapists: 0, active: 0 });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'list' },
      });
      if (error) throw error;

      const usersWithRoles: UserWithRoles[] = (data?.users || []).map((u: any) => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        roles: u.roles || [],
        therapist_name: u.therapist_name || undefined,
      }));

      setUsers(usersWithRoles);

      setStats({
        total: usersWithRoles.length,
        superusers: usersWithRoles.filter(u => u.roles.includes('superuser')).length,
        therapists: usersWithRoles.filter(u => u.roles.includes('therapist')).length,
        active: usersWithRoles.filter(u => u.last_sign_in_at).length,
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTherapist = async () => {
    try {
      const email = window.prompt('Email do terapeuta:');
      if (!email) return;
      const name = window.prompt('Nome do terapeuta:') || 'Novo Terapeuta';
      const password = window.prompt('Senha inicial (mín. 6 chars):');
      if (!password) return;

      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'create', email, name, password },
      });
      if (error) throw error;
      
      // Show credentials to admin
      const emailStatus = data?.emailSent ? '✅ Email enviado' : '⚠️ Email não enviado';
      alert(`✅ Terapeuta criado com sucesso!\n\n📧 Email: ${email}\n🔑 Senha: ${password}\n🔗 Login: ${data?.loginUrl || '/auth'}\n\n${emailStatus}\n\n⚠️ Guarde estas credenciais! A senha pode ser redefinida a qualquer momento clicando em "Redefinir Senha" na tabela.`);
      
      toast.success('Terapeuta criado com sucesso');
      fetchUsers();
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || 'Erro ao criar terapeuta');
    }
  };

  const handleResetPassword = async (userId: string, userEmail: string) => {
    try {
      const newPassword = window.prompt(`🔐 Nova senha para ${userEmail}:\n(mínimo 6 caracteres)`);
      if (!newPassword) return;
      
      if (newPassword.length < 6) {
        toast.error('A senha deve ter no mínimo 6 caracteres');
        return;
      }

      const { error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'reset_password', userId, newPassword },
      });
      if (error) throw error;
      
      alert(`✅ Senha redefinida com sucesso!\n\n📧 Email: ${userEmail}\n🔑 Nova senha: ${newPassword}\n\n⚠️ Guarde estas credenciais e compartilhe com o usuário de forma segura.`);
      toast.success('Senha atualizada com sucesso');
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || 'Erro ao atualizar senha');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const ok = window.confirm('Tem certeza que deseja excluir este usuário?');
      if (!ok) return;
      const { error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'delete', userId },
      });
      if (error) throw error;
      toast.success('Usuário excluído');
      fetchUsers();
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || 'Erro ao excluir');
    }
  };

  const toggleSuperuser = async (userId: string, currentRoles: string[]) => {
    const hasSuperuser = currentRoles.includes('superuser');
    
    try {
      if (hasSuperuser) {
        // Remover role
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', 'superuser');
        
        if (error) throw error;
        toast.success('Permissões de admin removidas');
      } else {
        // Adicionar role
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: 'superuser' });
        
        if (error) throw error;
        toast.success('Usuário promovido a admin!');
      }
      
      fetchUsers();
    } catch (error: any) {
      console.error('Error toggling superuser:', error);
      toast.error(error.message || 'Erro ao alterar permissões');
    }
  };

  const handleActivateTherapist = async (userId: string, email: string) => {
    try {
      console.log('🔧 Ativando terapeuta:', email);
      
      const { data, error } = await supabase.functions.invoke('complete-therapist-profile', {
        body: { 
          therapist_email: email,
          user_id: userId 
        },
      });
      
      if (error) throw error;
      
      console.log('✅ Terapeuta ativado:', data);
      toast.success('Terapeuta ativado com sucesso!');
      
      // Recarregar lista
      await fetchUsers();
    } catch (error: any) {
      console.error('❌ Erro ao ativar terapeuta:', error);
      toast.error(error.message || 'Erro ao ativar terapeuta');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-2xl font-bold">{stats.total}</div>
            <Button size="sm" onClick={handleAddTherapist}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Terapeuta
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Administradores</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.superusers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Terapeutas</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.therapists}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gerenciamento de Usuários</CardTitle>
          <CardDescription>
            Controle roles e permissões de todos os usuários do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Nome (Terapeuta)</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Último Acesso</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Nenhum usuário encontrado
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.email}</TableCell>
                    <TableCell>
                      {user.therapist_name || <span className="text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {user.roles.length === 0 ? (
                          <Badge variant="outline">user</Badge>
                        ) : (
                          Array.isArray(user.roles) ? user.roles.map(role => (
                            <Badge 
                              key={role} 
                              variant={role === 'superuser' ? 'default' : 'secondary'}
                            >
                              {String(role).replace(/<[^>]*>/g, '')}
                            </Badge>
                          )) : (
                            <Badge variant="outline">
                              {String(user.roles).replace(/<[^>]*>/g, '')}
                            </Badge>
                          )
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.last_sign_in_at 
                        ? new Date(user.last_sign_in_at).toLocaleDateString('pt-BR')
                        : 'Nunca'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {user.roles.includes('therapist') && !user.therapist_name && (
                          <Button 
                            variant="default"
                            size="sm"
                            onClick={() => handleActivateTherapist(user.id, user.email)}
                          >
                            <UserCheck className="h-3 w-3 mr-1" />
                            Ativar
                          </Button>
                        )}
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant={user.roles.includes('superuser') ? 'destructive' : 'default'}
                              size="sm"
                            >
                              {user.roles.includes('superuser') ? (
                                <>
                                  <ShieldOff className="h-3 w-3 mr-1" />
                                  Remover Admin
                                </>
                              ) : (
                                <>
                                  <Shield className="h-3 w-3 mr-1" />
                                  Tornar Admin
                                </>
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                {user.roles.includes('superuser') 
                                  ? 'Remover permissões de administrador?' 
                                  : 'Promover a administrador?'
                                }
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                {user.roles.includes('superuser') 
                                  ? `${user.email} perderá acesso às funcionalidades administrativas.`
                                  : `${user.email} terá acesso completo ao painel administrativo.`
                                }
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => toggleSuperuser(user.id, user.roles)}>
                                Confirmar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleResetPassword(user.id, user.email)}
                          title="Redefinir senha manualmente"
                        >
                          <KeyRound className="h-3 w-3 mr-1" />
                          Redefinir Senha
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="destructive" 
                              size="sm"
                            >
                              <Trash className="h-3 w-3 mr-1" />
                              Excluir
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação é irreversível. {user.email} será removido do sistema.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteUser(user.id)}>
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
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