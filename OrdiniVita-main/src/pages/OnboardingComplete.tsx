import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, Loader2, CreditCard, ArrowRight, Gift } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  billing_cycle: string;
  is_free: boolean;
  features: string[];
}

export default function OnboardingComplete() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [invitationId, setInvitationId] = useState<string | null>(null);
  const [therapistId, setTherapistId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      toast.error('Token não encontrado');
      navigate('/');
      return;
    }

    if (!user) {
      console.log('⏳ Aguardando autenticação...');
      return;
    }

    completeOnboarding();
  }, [user, token]);

  const completeOnboarding = async () => {
    try {
      console.log('🔗 Vinculando usuário ao terapeuta');

      // Buscar convite e plano
      const { data: invitation, error: inviteError } = await supabase
        .from('invitations')
        .select(`
          *,
          plan:plans(*)
        `)
        .eq('token', token)
        .maybeSingle();

      if (inviteError) throw inviteError;

      if (!invitation) {
        throw new Error('Convite não encontrado');
      }

      if (invitation.accepted_at) {
        console.log('✅ Convite já foi aceito, redirecionando...');
        navigate('/dashboard');
        return;
      }

      setPlan(invitation.plan as unknown as Plan);
      setInvitationId(invitation.id);
      setTherapistId(invitation.therapist_id);

      console.log('📝 Criando profile e role');

      // Criar profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          user_id: user!.id,
          therapist_id: invitation.therapist_id,
        });

      if (profileError && profileError.code !== '23505') { // Ignora erro de duplicata
        throw profileError;
      }

      // Criar role de terapeuta
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: user!.id,
          role: 'therapist',
        });

      if (roleError && roleError.code !== '23505') { // Ignora erro de duplicata
        throw roleError;
      }

      console.log('✅ Profile e role criados');
      setLoading(false);

    } catch (error: any) {
      console.error('❌ Erro no onboarding:', error);
      toast.error(error.message || 'Erro ao completar cadastro');
      setLoading(false);
    }
  };

  const activateFreePlan = async () => {
    try {
      setProcessing(true);
      console.log('🎁 Ativando plano e criando assinatura');

      // Criar subscription (SEMPRE, mesmo se não for FREE)
      const { error: subError } = await supabase
        .from('subscriptions')
        .insert({
          therapist_id: therapistId,
          plan_id: plan?.id,
          status: 'active',
          plan_name: plan?.name || 'Starter',
          amount: plan?.price || 0,
          payment_method: plan?.is_free ? 'free' : 'mercadopago',
        });

      if (subError) throw subError;

      // Marcar convite como aceito
      const { error: updateError } = await supabase
        .from('invitations')
        .update({ accepted_at: new Date().toISOString() })
        .eq('id', invitationId);

      if (updateError) throw updateError;

      // Ativar terapeuta
      const { error: activateError } = await supabase
        .from('therapists')
        .update({ active: true })
        .eq('id', therapistId);

      if (activateError) throw activateError;

      toast.success('Acesso liberado! Bem-vindo ao Ordine 🎉');
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);

    } catch (error: any) {
      console.error('❌ Erro ao ativar plano gratuito:', error);
      toast.error(error.message || 'Erro ao ativar acesso');
      setProcessing(false);
    }
  };

  const initiateMercadoPagoPayment = async () => {
    try {
      setProcessing(true);
      console.log('💳 Iniciando pagamento Mercado Pago');

      // Chamar edge function para criar preference do MP
      const { data, error } = await supabase.functions.invoke('mp_checkout', {
        body: {
          therapist_id: therapistId,
          plan_id: plan?.id,
          invitation_id: invitationId,
        },
      });

      if (error) throw error;

      if (data.init_point) {
        // Redirecionar para página de pagamento do MP
        window.location.href = data.init_point;
      } else {
        throw new Error('URL de pagamento não foi gerada');
      }

    } catch (error: any) {
      console.error('❌ Erro ao iniciar pagamento:', error);
      toast.error(error.message || 'Erro ao processar pagamento');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Finalizando seu cadastro...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">Plano não encontrado</p>
            <Button onClick={() => navigate('/')} className="mt-4">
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
          <CardTitle className="text-3xl">Cadastro Concluído!</CardTitle>
          <CardDescription className="text-lg mt-2">
            Sua conta foi criada com sucesso. {plan.is_free ? 'Ative seu acesso gratuito' : 'Complete o pagamento para começar'}.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {plan.is_free ? (
            <Alert className="bg-green-50 border-green-200">
              <Gift className="h-5 w-5 text-green-600" />
              <AlertDescription className="text-green-800">
                <strong>🎁 Plano Gratuito!</strong> Você tem acesso liberado instantaneamente.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertDescription>
                <strong>💳 Pagamento Necessário:</strong> Complete o pagamento via Mercado Pago para ativar sua conta.
              </AlertDescription>
            </Alert>
          )}

          <div className="border rounded-lg p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-semibold">{plan.name}</h3>
                <p className="text-muted-foreground text-sm">{plan.description}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold">
                  {plan.is_free ? 'Grátis' : `R$ ${plan.price.toFixed(2)}`}
                </p>
                {!plan.is_free && (
                  <p className="text-sm text-muted-foreground">
                    /{plan.billing_cycle === 'monthly' ? 'mês' : 'ano'}
                  </p>
                )}
              </div>
            </div>

            <ul className="space-y-2 text-sm">
              {plan.features.map((feature, index) => (
                <li key={index} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <Button
            onClick={plan.is_free ? activateFreePlan : initiateMercadoPagoPayment}
            className="w-full h-12 text-lg"
            disabled={processing}
          >
            {processing ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : plan.is_free ? (
              <Gift className="h-5 w-5 mr-2" />
            ) : (
              <CreditCard className="h-5 w-5 mr-2" />
            )}
            {plan.is_free ? 'Ativar Acesso Gratuito' : 'Pagar com Mercado Pago'}
            <ArrowRight className="h-5 w-5 ml-2" />
          </Button>

          {!plan.is_free && (
            <p className="text-xs text-center text-muted-foreground">
              Pagamento seguro processado pelo Mercado Pago. Você será redirecionado para completar a compra.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
