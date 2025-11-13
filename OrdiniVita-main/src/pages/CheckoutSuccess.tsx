import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Loader2, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import vitaLogo from '@/assets/vita-logo.png';

interface Subscription {
  id: string;
  status: string;
  plan_name: string;
  amount: number;
  next_billing_at: string | null;
}

export default function CheckoutSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = searchParams.get('payment_id');
  const status = searchParams.get('status');

  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [email, setEmail] = useState('');

  useEffect(() => {
    // Se não tiver payment_id, redirecionar para home
    if (!paymentId) {
      navigate('/');
      return;
    }

    fetchSubscriptionData();
  }, [paymentId]);

  const fetchSubscriptionData = async () => {
    try {
      // Buscar dados do payment pelo external_id
      const { data: payment, error: paymentError } = await supabase
        .from('payments')
        .select('therapist_id')
        .eq('external_id', paymentId)
        .single();

      if (paymentError) throw paymentError;

      // Buscar subscription
      const { data: sub, error: subError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('therapist_id', payment.therapist_id)
        .single();

      if (subError) throw subError;

      setSubscription(sub as Subscription);

      // Buscar email do terapeuta
      const { data: therapist, error: therapistError } = await supabase
        .from('therapists')
        .select('email')
        .eq('id', payment.therapist_id)
        .single();

      if (therapistError) throw therapistError;
      setEmail(therapist.email);

    } catch (error: any) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  // Status de pagamento aprovado
  const isApproved = status === 'approved' || subscription?.status === 'active';

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <img src={vitaLogo} alt="Vita" className="h-8 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          {isApproved ? (
            <Card className="shadow-card-hover">
              <CardHeader className="text-center pb-6">
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-success/10 p-4">
                    <CheckCircle2 className="h-16 w-16 text-success" />
                  </div>
                </div>
                <CardTitle className="text-3xl mb-2">Pagamento Aprovado!</CardTitle>
                <CardDescription className="text-lg">
                  Bem-vindo ao Ordini
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Status da assinatura */}
                <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Plano</span>
                    <span className="text-lg font-bold">{subscription?.plan_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Status</span>
                    <Badge className="bg-success">
                      <Check className="h-3 w-3 mr-1" />
                      Ativo
                    </Badge>
                  </div>
                  {subscription?.amount && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">Valor</span>
                      <span className="text-lg font-semibold text-primary">
                        R$ {subscription.amount}
                      </span>
                    </div>
                  )}
                </div>

                {/* Próximos passos */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Próximos Passos</h3>
                  
                  <div className="space-y-3">
                    <div className="flex gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                      <Mail className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium mb-1">Verifique seu email</p>
                        <p className="text-sm text-muted-foreground">
                          Enviamos suas credenciais de acesso para <span className="font-medium text-foreground">{email}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-4 rounded-lg bg-muted/50">
                      <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium mb-1">Faça login na plataforma</p>
                        <p className="text-sm text-muted-foreground">
                          Use as credenciais enviadas por email para acessar sua conta
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-4 rounded-lg bg-muted/50">
                      <ArrowRight className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium mb-1">Configure seu perfil</p>
                        <p className="text-sm text-muted-foreground">
                          Complete seu cadastro e comece a usar todas as funcionalidades
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botão de ação */}
                <div className="pt-4">
                  <Button 
                    onClick={() => navigate('/auth')}
                    className="w-full h-12 text-lg shadow-button hover:shadow-card-hover transition-all"
                  >
                    Ir para Login
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Button>
                </div>

                {/* Informação adicional */}
                <div className="text-center pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Dúvidas? Entre em contato com nosso suporte
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="shadow-card-hover">
              <CardHeader className="text-center pb-6">
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-warning/10 p-4">
                    <Loader2 className="h-16 w-16 text-warning animate-spin" />
                  </div>
                </div>
                <CardTitle className="text-3xl mb-2">Pagamento Pendente</CardTitle>
                <CardDescription className="text-lg">
                  Aguardando confirmação do pagamento
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="bg-warning/5 border border-warning/20 rounded-lg p-6 text-center">
                  <p className="text-sm text-muted-foreground mb-4">
                    Seu pagamento está sendo processado. Você receberá um email assim que for aprovado.
                  </p>
                  <Button variant="outline" onClick={() => navigate('/')}>
                    Voltar para Home
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
