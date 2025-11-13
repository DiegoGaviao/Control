import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { CreditCard, ChevronRight, Brain, Download } from 'lucide-react';
import { ApproachesSelector } from '@/components/therapy/ApproachesSelector';
import { THERAPEUTIC_APPROACHES } from '@/types/therapeutic-approaches';
import { PublicProfileSettings } from '@/components/settings/PublicProfileSettings';
import { ExportImportData } from '@/components/admin/ExportImportData';

export default function Configuracoes() {
  const navigate = useNavigate();
  const { therapist, refetch } = useTherapist();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    clinic_name: '',
    clinic_address: '',
    timezone: 'America/Sao_Paulo',
    currency: 'BRL',
    email_reminder_template: '',
    email_payment_template: '',
    mp_access_token: '',
    mp_webhook_secret: '',
    pix_key: '',
    mp_sandbox: true,
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedApproaches, setSelectedApproaches] = useState<string[]>([]);

  useEffect(() => {
    if (therapist) {
      setFormData({
        name: therapist.name || '',
        email: therapist.email || '',
        phone: therapist.phone || '',
        clinic_name: therapist.clinic_name || '',
        clinic_address: therapist.clinic_address || '',
        timezone: therapist.timezone || 'America/Sao_Paulo',
        currency: therapist.currency || 'BRL',
        email_reminder_template: (therapist as any).email_reminder_template || '',
        email_payment_template: (therapist as any).email_payment_template || '',
        mp_access_token: (therapist as any).mp_access_token || '',
        mp_webhook_secret: (therapist as any).mp_webhook_secret || '',
        pix_key: (therapist as any).pix_key || '',
        mp_sandbox: (therapist as any).mp_sandbox ?? true,
      });
    }
  }, [therapist]);

  // Load saved approaches
  useEffect(() => {
    const saved = localStorage.getItem('therapy-approaches');
    if (saved) {
      try {
        setSelectedApproaches(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading approaches:', e);
      }
    } else {
      // Select defaults
      const defaults = THERAPEUTIC_APPROACHES
        .filter(a => a.defaultSelected)
        .map(a => a.id);
      setSelectedApproaches(defaults);
    }
  }, []);

  // Save approaches when they change
  useEffect(() => {
    if (selectedApproaches.length > 0) {
      localStorage.setItem('therapy-approaches', JSON.stringify(selectedApproaches));
    }
  }, [selectedApproaches]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('therapists')
        .update({
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
          clinic_name: formData.clinic_name || null,
          clinic_address: formData.clinic_address || null,
          timezone: formData.timezone,
          currency: formData.currency,
          email_reminder_template: formData.email_reminder_template || null,
          email_payment_template: formData.email_payment_template || null,
          mp_access_token: formData.mp_access_token || null,
          mp_webhook_secret: formData.mp_webhook_secret || null,
          pix_key: formData.pix_key || null,
          mp_sandbox: formData.mp_sandbox,
        })
        .eq('id', therapist?.id);

      if (error) throw error;

      toast.success('Configurações salvas!');
      refetch();
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Erro ao salvar configurações');
  } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('A senha deve ter no mínimo 6 caracteres');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('As senhas não conferem');
      return;
    }
    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Senha atualizada com sucesso!');
    } catch (err) {
      console.error('Erro ao atualizar senha:', err);
      toast.error('Não foi possível atualizar a senha');
    } finally {
      setLoading(false);
    }
  };


  if (!therapist) {
    return (
      <div className="flex justify-center py-20">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <h1 className="text-3xl font-bold text-foreground">Configurações</h1>

      <Card 
        className="cursor-pointer hover:bg-accent transition-colors"
        onClick={() => navigate('/configuracoes/pagamento')}
      >
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>Configurações de Pagamento</CardTitle>
                <CardDescription>Configure métodos de pagamento (Mercado Pago, Stripe e PIX)</CardDescription>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
      </Card>

      {/* Export/Import Data Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Download className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>Exportar e Importar Dados</CardTitle>
              <CardDescription>
                Exporte seus pacientes para backup ou importe de outros sistemas
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {therapist?.id && <ExportImportData therapistId={therapist.id} />}
        </CardContent>
      </Card>

      {/* Therapeutic Approaches Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Brain className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>Abordagens de Análise de IA</CardTitle>
              <CardDescription>
                Selecione as abordagens terapêuticas que a IA usará para analisar prontuários
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ApproachesSelector
            selectedApproaches={selectedApproaches}
            onApproachesChange={setSelectedApproaches}
          />
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg">
            <h4 className="font-semibold text-sm mb-2 text-blue-900 dark:text-blue-100">
              💡 Como usar:
            </h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• Selecione as abordagens que melhor se adequam ao seu estilo terapêutico</li>
              <li>• Use os filtros para encontrar abordagens específicas por época ou categoria</li>
              <li>• A IA considerará todas as abordagens selecionadas em cada análise</li>
              <li>• Você pode ajustar essas configurações a qualquer momento</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Public Profile Settings */}
      <PublicProfileSettings />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Dados Pessoais</CardTitle>
            <CardDescription>Informações do terapeuta</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dados da Clínica</CardTitle>
            <CardDescription>Informações do consultório</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="clinic_name">Nome da Clínica</Label>
              <Input
                id="clinic_name"
                value={formData.clinic_name}
                onChange={(e) => setFormData({ ...formData, clinic_name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="clinic_address">Endereço</Label>
              <Textarea
                id="clinic_address"
                value={formData.clinic_address}
                onChange={(e) => setFormData({ ...formData, clinic_address: e.target.value })}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferências</CardTitle>
            <CardDescription>Configurações regionais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="timezone">Fuso Horário</Label>
              <Select
                value={formData.timezone}
                onValueChange={(value) => setFormData({ ...formData, timezone: value })}
              >
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="America/Sao_Paulo">São Paulo (BRT)</SelectItem>
                  <SelectItem value="America/Manaus">Manaus (AMT)</SelectItem>
                  <SelectItem value="America/Rio_Branco">Rio Branco (ACT)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="currency">Moeda</Label>
              <Select
                value={formData.currency}
                onValueChange={(value) => setFormData({ ...formData, currency: value })}
              >
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BRL">Real (BRL)</SelectItem>
                  <SelectItem value="USD">Dólar (USD)</SelectItem>
                  <SelectItem value="EUR">Euro (EUR)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Templates de Email</CardTitle>
            <CardDescription>Personalize os emails automáticos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email_reminder">Template de Lembrete</Label>
              <Textarea
                id="email_reminder"
                value={formData.email_reminder_template}
                onChange={(e) => setFormData({ ...formData, email_reminder_template: e.target.value })}
                rows={4}
                placeholder="Olá {paciente}, lembramos da sua consulta em {data} às {hora}..."
              />
            </div>
            <div>
              <Label htmlFor="email_payment">Template de Cobrança</Label>
              <Textarea
                id="email_payment"
                value={formData.email_payment_template}
                onChange={(e) => setFormData({ ...formData, email_payment_template: e.target.value })}
                rows={4}
                placeholder="Olá {paciente}, o pagamento de R$ {valor} está pendente..."
              />
            </div>
          </CardContent>
        </Card>


        {/* Segurança - Alterar Senha */}
        <Card>
          <CardHeader>
            <CardTitle>Segurança</CardTitle>
            <CardDescription>Defina ou altere sua senha de acesso</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="new_password">Nova Senha</Label>
                <Input
                  id="new_password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••"
                />
              </div>
              <div>
                <Label htmlFor="confirm_password">Confirmar Senha</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" onClick={handlePasswordUpdate} disabled={loading}>
                {loading ? 'Atualizando...' : 'Atualizar Senha'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </form>
    </div>
  );
}
