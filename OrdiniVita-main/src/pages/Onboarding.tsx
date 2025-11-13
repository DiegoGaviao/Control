import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, Loader2, XCircle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

interface InvitationData {
  id: string;
  therapist_id: string;
  email: string;
  expires_at: string;
  accepted_at: string | null;
  therapist?: {
    name: string;
    clinic_name: string | null;
  };
}

export default function Onboarding() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<InvitationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'validating' | 'auth' | 'payment' | 'complete'>('validating');

  useEffect(() => {
    if (!token) {
      setError('Token de convite não encontrado na URL');
      setLoading(false);
      return;
    }
    validateInvitation();
  }, [token]);

  const validateInvitation = async () => {
    try {
      console.log('🔍 Validando token:', token);

      const { data, error: fetchError } = await supabase
        .from('invitations')
        .select(`
          *,
          therapist:therapists(name, clinic_name)
        `)
        .eq('token', token)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!data) {
        setError('Convite não encontrado ou inválido');
        return;
      }

      if (data.accepted_at) {
        setError('Este convite já foi utilizado');
        return;
      }

      const expiresAt = new Date(data.expires_at);
      if (expiresAt < new Date()) {
        setError('Este convite expirou. Solicite um novo ao administrador.');
        return;
      }

      console.log('✅ Convite válido:', data);
      setInvitation(data);
      setStep('auth');
    } catch (err: any) {
      console.error('❌ Erro ao validar convite:', err);
      setError(err.message || 'Erro ao validar convite');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      setLoading(true);
      console.log('🔵 Iniciando cadastro com Google');

      const redirectTo = `${window.location.origin}/onboarding/complete?token=${token}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) throw error;
    } catch (err: any) {
      console.error('❌ Erro no cadastro:', err);
      toast.error(err.message || 'Erro ao criar conta');
      setLoading(false);
    }
  };

  const handleMagicLinkSignup = async (email: string) => {
    try {
      setLoading(true);
      console.log('📧 Enviando magic link para:', email);

      const redirectTo = `${window.location.origin}/onboarding/complete?token=${token}`;

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) throw error;

      toast.success('Email de confirmação enviado! Verifique sua caixa de entrada.');
    } catch (err: any) {
      console.error('❌ Erro ao enviar magic link:', err);
      toast.error(err.message || 'Erro ao enviar email');
    } finally {
      setLoading(false);
    }
  };

  if (loading && step === 'validating') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Validando convite...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Convite Inválido</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => navigate('/')} variant="outline">
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center">
          <div className="mb-4">
            <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />
          </div>
          <CardTitle className="text-3xl">Bem-vindo ao Ordine!</CardTitle>
          <CardDescription className="text-lg mt-2">
            Olá <strong>{invitation?.therapist?.name}</strong>, complete seu cadastro para começar
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {step === 'auth' && (
            <>
              <Alert>
                <AlertDescription>
                  Escolha como deseja acessar o sistema. Você pode usar sua conta Google ou receber um link mágico por email.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <Button
                  onClick={handleGoogleSignup}
                  className="w-full h-12 text-lg"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  )}
                  Continuar com Google
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">ou</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="flex gap-2">
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      defaultValue={invitation?.email}
                      disabled={loading}
                    />
                    <Button
                      onClick={() => {
                        const emailInput = document.getElementById('email') as HTMLInputElement;
                        handleMagicLinkSignup(emailInput.value);
                      }}
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Enviar Link
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enviaremos um link mágico para fazer login sem senha
                  </p>
                </div>
              </div>

              <Alert>
                <AlertDescription className="text-xs">
                  <strong>Próximo passo:</strong> Após criar sua conta, você será direcionado para escolher seu plano e realizar o pagamento.
                </AlertDescription>
              </Alert>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
