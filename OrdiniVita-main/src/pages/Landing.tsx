import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar, DollarSign, Users, Brain, Lock, FileText, BarChart3, Sparkles, Zap, Shield, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import vitaLogo from '@/assets/vita-logo.png';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { useSystemSettings } from '@/hooks/useSystemSettings';

interface Plan {
  id: string;
  name: string;
  price: number;
  billing_cycle: string;
  description: string | null;
  features: string[];
  is_free: boolean;
  ai_enabled: boolean;
  ai_monthly_limit: number;
  max_ai_chat: boolean;
}

export default function Landing() {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const { trial_days, loading: settingsLoading } = useSystemSettings();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, loading, navigate]);

  useEffect(() => {
    fetchPlans();
    
    // Recarregar planos a cada 30 segundos para refletir mudanças do admin
    const interval = setInterval(fetchPlans, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .eq('active', true)
        .eq('billing_cycle', 'monthly')
        .order('price', { ascending: true });

      if (error) throw error;
      setPlans(data as Plan[]);
    } catch (error) {
      console.error('Erro ao buscar planos:', error);
    } finally {
      setPlansLoading(false);
    }
  };

  if (loading || plansLoading || settingsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={vitaLogo} alt="Vita" className="h-8 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
          </div>
          <div className="flex items-center gap-4">
            <Link to="/auth">
              <Button variant="ghost">Entrar</Button>
            </Link>
            <Link to="/auth">
              <Button>Teste grátis por {trial_days} dias</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <Badge variant="secondary" className="mb-4">
            <Sparkles className="h-3 w-3 mr-1" />
            Plataforma completa de gestão para terapeutas
          </Badge>
          <h2 className="text-5xl md:text-6xl font-bold text-foreground mb-6">
            Gerencie seu consultório com
            <span className="text-primary"> inteligência artificial</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Agenda, pagamentos, prontuários e análises clínicas com IA. 
            Tudo que você precisa em uma plataforma moderna e segura.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/auth">
              <Button size="lg" className="text-lg px-8">
                <Zap className="h-5 w-5 mr-2" />
                Teste grátis por {trial_days} dias
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-lg px-8" asChild>
              <a href="#planos">Ver Planos</a>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            ✓ {trial_days} dias de teste grátis · ✓ Sem cartão de crédito · ✓ Cancele quando quiser
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4">Tudo que você precisa</h3>
          <p className="text-muted-foreground">Funcionalidades profissionais para otimizar seu trabalho</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-primary/10 p-3 rounded-lg w-fit mb-4">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Agenda Inteligente</h3>
              <p className="text-muted-foreground text-sm">
                Visualize suas consultas com calendário semanal/mensal. Organize e gerencie horários facilmente.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-success/10 p-3 rounded-lg w-fit mb-4">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Controle Financeiro</h3>
              <p className="text-muted-foreground text-sm">
                Acompanhe receitas, pagamentos confirmados, relatórios e exportação em Excel.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-accent/10 p-3 rounded-lg w-fit mb-4">
                <Brain className="h-6 w-6 text-accent" />
              </div>
              <h3 className="text-xl font-semibold mb-2">IA Clínica</h3>
              <p className="text-muted-foreground text-sm">
                Análises de prontuários com IA, sugestões de intervenções e chat inteligente.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-secondary/10 p-3 rounded-lg w-fit mb-4">
                <FileText className="h-6 w-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Prontuários</h3>
              <p className="text-muted-foreground text-sm">
                Registre anotações clínicas, evolução dos pacientes e histórico completo.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-primary/10 p-3 rounded-lg w-fit mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Gestão de Pacientes</h3>
              <p className="text-muted-foreground text-sm">
                Cadastro completo, pacotes de sessões e histórico de atendimentos.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-success/10 p-3 rounded-lg w-fit mb-4">
                <BarChart3 className="h-6 w-6 text-success" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Relatórios</h3>
              <p className="text-muted-foreground text-sm">
                Análises financeiras, gráficos e exportação de dados em Excel.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-accent/10 p-3 rounded-lg w-fit mb-4">
                <Shield className="h-6 w-6 text-accent" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Segurança Total</h3>
              <p className="text-muted-foreground text-sm">
                Seus dados são criptografados e isolados. LGPD compliant.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-hover transition-all">
            <CardContent className="pt-6">
              <div className="bg-secondary/10 p-3 rounded-lg w-fit mb-4">
                <Lock className="h-6 w-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Multi-tenant</h3>
              <p className="text-muted-foreground text-sm">
                Cada terapeuta tem seus dados isolados e protegidos.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Pricing */}
      <section id="planos" className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h3 className="text-4xl font-bold mb-4">Escolha seu plano</h3>
          <p className="text-xl text-muted-foreground">
            Teste grátis por {trial_days} dias e escolha seu plano depois
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
          {plans.map((plan, index) => (
            <Card 
              key={plan.id}
              className={`shadow-card hover:shadow-card-hover transition-all relative flex flex-col ${
                index === 1 ? 'border-2 border-primary scale-105' : ''
              }`}
            >
              {index === 1 && (
                <div className="absolute -top-4 left-0 right-0 flex justify-center">
                  <Badge className="bg-primary text-primary-foreground px-4 py-1">
                    Mais Popular
                  </Badge>
                </div>
              )}
              <CardContent className="pt-6 flex flex-col flex-1">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <div className="flex items-baseline justify-center gap-1 mb-2">
                    <span className="text-4xl font-bold text-primary">
                      {plan.is_free ? 'Grátis' : `R$ ${plan.price.toFixed(2).replace('.', ',')}`}
                    </span>
                    {!plan.is_free && (
                      <span className="text-muted-foreground">/mês</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground min-h-[2.5rem]">{plan.description}</p>
                </div>

                <div className="space-y-3 mb-6 flex-1">
                  {plan.features.map((feature: string, idx: number) => {
                    const isAIFeature = feature.toLowerCase().includes('ia') || 
                                       feature.toLowerCase().includes('análise') ||
                                       feature.toLowerCase().includes('chat com ia');
                    const isRestricted = isAIFeature && !plan.ai_enabled;
                    
                    return (
                      <div key={idx} className="flex items-start gap-2">
                        {isRestricted ? (
                          <>
                            <Sparkles className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-muted-foreground">
                              {feature} <Badge variant="outline" className="ml-1 text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">PRO</Badge>
                            </span>
                          </>
                        ) : (
                          <>
                            <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-foreground">{feature}</span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <Link to={`/checkout?plan=${plan.id}`} className="mt-auto">
                  <Button 
                    size="lg" 
                    className="w-full"
                    variant={index === 1 ? 'default' : 'outline'}
                  >
                    {plan.is_free ? `Testar ${trial_days} dias grátis` : 'Assinar Agora'}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">
            Todos os planos incluem: Segurança LGPD · Backups diários · Atualizações automáticas
          </p>
          <p className="text-sm text-muted-foreground">
            Pagamentos processados com segurança pelo Mercado Pago
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto px-4 py-16 bg-card/50 rounded-lg">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4">Como funciona?</h3>
          <p className="text-muted-foreground">Simples, rápido e intuitivo</p>
        </div>

        <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-primary">1</span>
            </div>
            <h4 className="font-semibold mb-2">Teste grátis por {trial_days} dias</h4>
            <p className="text-sm text-muted-foreground">
              Sem cartão de crédito, sem compromisso
            </p>
          </div>

          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-primary">2</span>
            </div>
            <h4 className="font-semibold mb-2">Faça seu cadastro</h4>
            <p className="text-sm text-muted-foreground">
              Preencha nome, email e CPF no checkout
            </p>
          </div>

          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-primary">3</span>
            </div>
            <h4 className="font-semibold mb-2">Receba o acesso</h4>
            <p className="text-sm text-muted-foreground">
              Criamos seu usuário e enviamos por email
            </p>
          </div>

          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-primary">4</span>
            </div>
            <h4 className="font-semibold mb-2">Comece a usar</h4>
            <p className="text-sm text-muted-foreground">
              Cadastre pacientes e organize sua agenda
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4">Perguntas frequentes</h3>
        </div>

        <div className="max-w-3xl mx-auto space-y-6">
          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-2">Como funciona o pagamento?</h4>
              <p className="text-sm text-muted-foreground">
                Pagamentos processados via Mercado Pago. Você preenche nome, email e CPF no checkout e recebe o acesso por email após confirmação.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-2">O que são análises com IA?</h4>
              <p className="text-sm text-muted-foreground">
                Nossa IA analisa seus prontuários e sugere intervenções terapêuticas baseadas na abordagem escolhida (TCC, Psicanálise, etc). Cada análise conta para o limite mensal do seu plano.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-2">Posso mudar de plano depois?</h4>
              <p className="text-sm text-muted-foreground">
                Sim! Você pode fazer upgrade ou downgrade a qualquer momento. Entre em contato para ajustar seu plano.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-2">Meus dados estão seguros?</h4>
              <p className="text-sm text-muted-foreground">
                Sim. Usamos criptografia de ponta a ponta, seus dados são isolados (multi-tenant) e seguimos todas as normas da LGPD.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Final */}
      <section className="container mx-auto px-4 py-20">
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 rounded-lg p-12 text-center">
          <h3 className="text-4xl font-bold mb-4">
            Pronto para organizar seu consultório?
          </h3>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Junte-se a centenas de terapeutas que já otimizaram sua gestão com o Ordini
          </p>
          <Link to="/auth">
            <Button size="lg" className="text-lg px-8">
              <Zap className="h-5 w-5 mr-2" />
              Testar {trial_days} dias grátis
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/80 backdrop-blur-sm mt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-bold">Ordini</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Plataforma completa de gestão para terapeutas com inteligência artificial.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Produto</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Funcionalidades</p>
                <p>Planos e Preços</p>
                <p>Segurança</p>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Suporte</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Central de Ajuda</p>
                <p>Contato</p>
                <p>Termos de Uso</p>
              </div>
            </div>
          </div>
          <div className="text-center text-sm text-muted-foreground border-t border-border pt-8">
            <p>© 2025 Ordini. Sistema de gestão para terapeutas com IA.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
