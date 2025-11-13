-- Criar tabela de planos
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  billing_cycle VARCHAR NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly', 'lifetime')),
  is_free BOOLEAN NOT NULL DEFAULT false,
  features JSONB DEFAULT '[]'::jsonb,
  max_patients INTEGER,
  max_sessions_per_month INTEGER,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Inserir planos padrão
INSERT INTO public.plans (name, description, price, billing_cycle, is_free, features, max_patients, max_sessions_per_month) VALUES
('Gratuito', 'Plano gratuito para testes e uso básico', 0, 'lifetime', true, 
  '["5 pacientes", "20 sessões/mês", "Relatórios básicos"]'::jsonb, 5, 20),
('Starter', 'Perfeito para iniciar sua prática', 99.90, 'monthly', false,
  '["Pacientes ilimitados", "Sessões ilimitadas", "Agenda completa", "Controle financeiro", "Relatórios básicos"]'::jsonb, NULL, NULL),
('Professional', 'Para profissionais estabelecidos', 179.90, 'monthly', false,
  '["Tudo do Starter", "Relatórios avançados", "Templates personalizados", "Múltiplas clínicas", "Suporte prioritário"]'::jsonb, NULL, NULL),
('Starter Anual', 'Economize com plano anual', 999.00, 'yearly', false,
  '["Pacientes ilimitados", "Sessões ilimitadas", "Agenda completa", "Controle financeiro", "Relatórios básicos", "2 meses grátis"]'::jsonb, NULL, NULL);

-- Adicionar campo plan_id na tabela subscriptions
ALTER TABLE public.subscriptions ADD COLUMN plan_id UUID REFERENCES public.plans(id);

-- Adicionar campo payment_method na subscriptions
ALTER TABLE public.subscriptions ADD COLUMN payment_method VARCHAR CHECK (payment_method IN ('mercadopago', 'free', 'manual'));

-- Indexes
CREATE INDEX idx_plans_active ON public.plans(active);
CREATE INDEX idx_plans_is_free ON public.plans(is_free);
CREATE INDEX idx_subscriptions_plan_id ON public.subscriptions(plan_id);

-- RLS policies para plans
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

-- Todos podem ver planos ativos
CREATE POLICY "Anyone can view active plans"
ON public.plans
FOR SELECT
USING (active = true);

-- Apenas superusers podem gerenciar planos
CREATE POLICY "Superusers can manage plans"
ON public.plans
FOR ALL
USING (has_role(auth.uid(), 'superuser'::app_role));

-- Trigger para atualizar updated_at
CREATE TRIGGER update_plans_updated_at
BEFORE UPDATE ON public.plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Adicionar campo plan_type no convite para escolher tipo de plano
ALTER TABLE public.invitations ADD COLUMN plan_id UUID REFERENCES public.plans(id);

-- Comentários
COMMENT ON TABLE public.plans IS 'Planos de assinatura disponíveis (gratuitos e pagos)';
COMMENT ON COLUMN public.plans.is_free IS 'Se true, não requer pagamento';
COMMENT ON COLUMN public.plans.features IS 'Lista de recursos/benefícios do plano em JSON';
COMMENT ON COLUMN public.plans.max_patients IS 'Limite de pacientes (NULL = ilimitado)';
COMMENT ON COLUMN public.plans.max_sessions_per_month IS 'Limite de sessões por mês (NULL = ilimitado)';