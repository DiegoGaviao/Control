import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Check, Loader2, CreditCard, ArrowLeft, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import vitaLogo from '@/assets/vita-logo.png';
import { validateCPF, formatCPF } from '@/lib/cpfValidator';
import { useSystemSettings } from '@/hooks/useSystemSettings';

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  billing_cycle: string;
  is_free: boolean;
  features: string[];
}

export default function Checkout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planIdFromUrl = searchParams.get('plan');

  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const { trial_days, loading: settingsLoading } = useSystemSettings();

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [cpfError, setCpfError] = useState('');

  useEffect(() => {
    fetchPlans();
  }, []);

  useEffect(() => {
    if (planIdFromUrl && plans.length > 0) {
      const plan = plans.find(p => p.id === planIdFromUrl);
      if (plan) {
        setSelectedPlan(plan);
      }
    }
  }, [planIdFromUrl, plans]);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .eq('active', true)
        .order('price', { ascending: true });

      if (error) throw error;

      setPlans(data as Plan[]);
    } catch (error: any) {
      console.error('Erro ao buscar planos:', error);
      toast.error('Erro ao carregar planos');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!selectedPlan) {
      toast.error('Selecione um plano');
      return;
    }

    if (!name.trim() || !email.trim()) {
      toast.error('Preencha nome e email');
      return;
    }

    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      toast.error('Email inválido');
      return;
    }

    // Validar CPF apenas para planos pagos
    if (!selectedPlan.is_free) {
      if (!cpf.trim()) {
        toast.error('CPF é obrigatório para planos pagos');
        return;
      }

      if (!validateCPF(cpf)) {
        setCpfError('CPF inválido. Verifique os dígitos.');
        toast.error('CPF inválido');
        return;
      }

      setCpfError('');
    }

    setProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke('create-subscription', {
        body: {
          name,
          email,
          cpf: selectedPlan.is_free ? null : cpf,
          planId: selectedPlan.id,
        },
      });

      // Tratamento específico para email já cadastrado
      if (error) {
        const errorBody = error.context?.body;
        if (errorBody?.code === 'EMAIL_ALREADY_EXISTS' || error.message?.includes('EMAIL_ALREADY_EXISTS')) {
          toast.error('Email já cadastrado', {
            description: 'Use outro email ou faça login na sua conta existente',
            duration: 5000,
          });
          setProcessing(false);
          return;
        }
        throw error;
      }

      if (selectedPlan.is_free) {
        toast.success(data.message);
        navigate('/');
      } else {
        if (data?.init_point) {
          window.location.href = data.init_point;
        } else {
          throw new Error('URL de checkout não gerada');
        }
      }

    } catch (error: any) {
      console.error('Erro no checkout:', error);
      toast.error(error.message || 'Erro ao processar checkout');
      setProcessing(false);
    }
  };

  if (loading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={vitaLogo} alt="Vita" className="h-8 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
          </div>
          <Button variant="ghost" onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">
              {planIdFromUrl && selectedPlan ? 'Complete seu cadastro' : 'Escolha seu plano'}
            </h1>
            {selectedPlan && planIdFromUrl ? (
              <div className="flex items-center justify-center gap-3 text-lg">
                <span className="text-muted-foreground">Plano selecionado:</span>
                <Badge className="text-lg px-4 py-1" variant="default">
                  {selectedPlan.name} - {selectedPlan.is_free ? 'Grátis' : `R$ ${selectedPlan.price}/${selectedPlan.billing_cycle === 'monthly' ? 'mês' : 'ano'}`}
                </Badge>
              </div>
            ) : (
              <p className="text-muted-foreground text-lg">
                Escolha seu plano e comece a transformar sua prática
              </p>
            )}
          </div>

          {!planIdFromUrl && (
            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {plans.map((plan) => (
                <Card
                  key={plan.id}
                  className={`cursor-pointer transition-all hover:shadow-card-hover ${
                    selectedPlan?.id === plan.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => setSelectedPlan(plan)}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {plan.name}
                      {selectedPlan?.id === plan.id && (
                        <Badge className="bg-primary">Selecionado</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-6">
                      <span className="text-4xl font-bold text-primary">
                        {plan.is_free ? 'Grátis' : `R$ ${plan.price}`}
                      </span>
                      {!plan.is_free && (
                        <span className="text-muted-foreground">
                          /{plan.billing_cycle === 'monthly' ? 'mês' : 'ano'}
                        </span>
                      )}
                    </div>
                    <ul className="space-y-2">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {selectedPlan && (
            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle>Informações de Cadastro</CardTitle>
                <CardDescription>
                  {selectedPlan.is_free 
                    ? `Teste grátis por ${trial_days} dias. Sem cartão de crédito necessário.` 
                    : 'Preencha seus dados para finalizar a compra'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input
                    id="name"
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={processing}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={processing}
                  />
                </div>

                {!selectedPlan.is_free && (
                  <div className="space-y-2">
                    <Label htmlFor="cpf">CPF *</Label>
                    <Input
                      id="cpf"
                      placeholder="000.000.000-00"
                      value={cpf}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '');
                        setCpf(cleaned);
                        if (cpfError && cleaned.length === 11) {
                          setCpfError('');
                        }
                      }}
                      onBlur={() => {
                        if (cpf.length === 11) {
                          if (!validateCPF(cpf)) {
                            setCpfError('CPF inválido');
                          } else {
                            setCpfError('');
                          }
                        }
                      }}
                      maxLength={11}
                      disabled={processing}
                      className={cpfError ? 'border-destructive' : ''}
                    />
                    {cpfError && (
                      <div className="flex items-center gap-2 text-sm text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        {cpfError}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Apenas números. Exemplo: {formatCPF('12345678901')}
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleCheckout}
                  className="w-full h-12 text-lg shadow-button hover:shadow-card-hover transition-all"
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      {selectedPlan.is_free ? 'Enviando convite...' : 'Processando pagamento...'}
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5 mr-2" />
                      {selectedPlan.is_free ? 'Receber Convite' : 'Pagar com Mercado Pago'}
                    </>
                  )}
                </Button>

                {!selectedPlan.is_free && (
                  <p className="text-xs text-center text-muted-foreground">
                    Pagamento seguro via Mercado Pago. Após aprovação, você receberá um email com as credenciais de acesso.
                  </p>
                )}

                {selectedPlan.is_free && (
                  <p className="text-xs text-center text-muted-foreground">
                    Você terá {trial_days} dias de teste grátis para explorar todas as funcionalidades. 
                    Sem cartão de crédito necessário.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
