import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTherapist } from '@/hooks/useTherapist';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { ArrowLeft, Copy, QrCode, CreditCard, Key, Check } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';

export default function ConfiguracoesPagamento() {
  const navigate = useNavigate();
  const { therapist } = useTherapist();
  const [loading, setLoading] = useState(false);
  
  // PIX Config
  const [pixKey, setPixKey] = useState('');
  const [pixKeyType, setPixKeyType] = useState<'cpf' | 'cnpj' | 'email' | 'phone' | 'random'>('cpf');
  const [pixEnabled, setPixEnabled] = useState(false);
  
  // Mercado Pago Config
  const [mpAccessToken, setMpAccessToken] = useState('');
  const [mpSandbox, setMpSandbox] = useState(true);
  const [mpEnabled, setMpEnabled] = useState(false);

  useEffect(() => {
    if (therapist) {
      setPixKey((therapist as any).pix_key || '');
      setMpAccessToken((therapist as any).mp_access_token || '');
      setMpSandbox((therapist as any).mp_sandbox ?? true);
      setPixEnabled(!!(therapist as any).pix_key);
      setMpEnabled(!!(therapist as any).mp_access_token);
    }
  }, [therapist]);

  const handleSavePix = async () => {
    if (!pixKey.trim()) {
      toast.error('Informe sua chave PIX');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('therapists')
        .update({ pix_key: pixKey })
        .eq('id', therapist?.id);

      if (error) throw error;

      setPixEnabled(true);
      toast.success('Configuração PIX salva com sucesso!');
    } catch (error) {
      console.error('Error saving PIX config:', error);
      toast.error('Erro ao salvar configuração PIX');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMercadoPago = async () => {
    if (!mpAccessToken.trim()) {
      toast.error('Informe seu Access Token do Mercado Pago');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('therapists')
        .update({ 
          mp_access_token: mpAccessToken,
          mp_sandbox: mpSandbox 
        })
        .eq('id', therapist?.id);

      if (error) throw error;

      setMpEnabled(true);
      toast.success('Mercado Pago configurado com sucesso!');
    } catch (error) {
      console.error('Error saving Mercado Pago config:', error);
      toast.error('Erro ao configurar Mercado Pago');
    } finally {
      setLoading(false);
    }
  };

  const generatePaymentLink = () => {
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/pagamento/${therapist?.id}`;
    navigator.clipboard.writeText(link);
    toast.success('Link copiado para a área de transferência!');
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto p-6 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate('/configuracoes')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground">💰 Recebimentos</h1>
          <p className="text-muted-foreground mt-2">
            Configure como você quer receber de seus pacientes
          </p>
        </div>

        {(pixEnabled || mpEnabled) && (
          <Alert className="mb-6 border-primary/20 bg-primary/5">
            <AlertDescription className="flex items-start gap-3">
              <QrCode className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-foreground mb-2">Seu link de pagamento:</p>
                <div className="flex items-center gap-2">
                  <code className="bg-muted px-3 py-2 rounded text-sm flex-1 break-all">
                    {window.location.origin}/pagamento/{therapist?.id}
                  </code>
                  <Button size="sm" onClick={generatePaymentLink} className="flex-shrink-0">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Compartilhe este link com seus pacientes para facilitar os pagamentos
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="pix" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pix" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              PIX
              {pixEnabled && <Check className="h-3 w-3 text-success" />}
            </TabsTrigger>
            <TabsTrigger value="mercadopago" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Mercado Pago
              {mpEnabled && <Check className="h-3 w-3 text-success" />}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pix">
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-primary" />
                  Configurar PIX
                </CardTitle>
                <CardDescription>
                  Configure sua chave PIX para receber pagamentos dos pacientes de forma instantânea
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {pixEnabled && (
                  <Alert className="border-success/20 bg-success/5">
                    <Check className="h-4 w-4 text-success" />
                    <AlertDescription className="text-success">
                      PIX configurado e pronto para receber pagamentos!
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="pixKeyType">Tipo de Chave</Label>
                  <Select value={pixKeyType} onValueChange={(v: any) => setPixKeyType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpf">CPF</SelectItem>
                      <SelectItem value="cnpj">CNPJ</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="phone">Telefone</SelectItem>
                      <SelectItem value="random">Chave Aleatória</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pixKey">Chave PIX</Label>
                  <Input
                    id="pixKey"
                    placeholder={
                      pixKeyType === 'cpf' ? '000.000.000-00' :
                      pixKeyType === 'email' ? 'seu@email.com' :
                      pixKeyType === 'phone' ? '(00) 00000-0000' :
                      'Cole sua chave aqui'
                    }
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Os pacientes verão um QR Code e a chave para pagamento
                  </p>
                </div>

                <Button onClick={handleSavePix} disabled={loading} className="w-full">
                  {loading ? 'Salvando...' : pixEnabled ? 'Atualizar PIX' : 'Ativar PIX'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mercadopago">
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  Conectar Mercado Pago
                </CardTitle>
                <CardDescription>
                  Aceite PIX e Cartão automaticamente com checkout integrado
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {mpEnabled && (
                  <Alert className="border-success/20 bg-success/5">
                    <Check className="h-4 w-4 text-success" />
                    <AlertDescription className="text-success">
                      Mercado Pago conectado! Seus pacientes podem pagar com cartão e PIX.
                    </AlertDescription>
                  </Alert>
                )}

                <Alert className="border-primary/20">
                  <Key className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium mb-2">Como obter seu Access Token:</p>
                    <ol className="list-decimal list-inside space-y-1 text-sm">
                      <li>Acesse <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">Mercado Pago Developers</a></li>
                      <li>Crie uma aplicação ou selecione uma existente</li>
                      <li>Copie o Access Token de {mpSandbox ? 'teste (sandbox)' : 'produção'}</li>
                      <li>Cole aqui embaixo</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="mpSandbox">Modo Sandbox (teste)</Label>
                    <Switch
                      id="mpSandbox"
                      checked={mpSandbox}
                      onCheckedChange={setMpSandbox}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Use sandbox para testar. Desative para receber pagamentos reais.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mpToken">Access Token</Label>
                  <Input
                    id="mpToken"
                    type="password"
                    placeholder="APP_USR-XXXXXXXXXXXXXXXX"
                    value={mpAccessToken}
                    onChange={(e) => setMpAccessToken(e.target.value)}
                  />
                </div>

                <Button onClick={handleSaveMercadoPago} disabled={loading} className="w-full">
                  {loading ? 'Salvando...' : mpEnabled ? 'Atualizar Token' : 'Conectar Mercado Pago'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {!pixEnabled && !mpEnabled && (
          <Alert className="mt-6">
            <AlertDescription>
              💡 <strong>Dica:</strong> Configure pelo menos uma forma de pagamento para começar a receber de seus pacientes!
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
