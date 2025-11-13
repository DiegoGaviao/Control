-- Tabela de auditoria para histórico de modificações
CREATE TABLE IF NOT EXISTS public.therapist_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  changed_by_user_id UUID NOT NULL,
  action VARCHAR(50) NOT NULL, -- 'created', 'updated', 'deleted', 'plan_changed', 'status_changed'
  changes JSONB NOT NULL, -- detalhes das mudanças
  old_values JSONB, -- valores anteriores
  new_values JSONB, -- novos valores
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_therapist_audit_log_therapist_id ON public.therapist_audit_log(therapist_id);
CREATE INDEX idx_therapist_audit_log_created_at ON public.therapist_audit_log(created_at DESC);

-- RLS para auditoria (apenas superusers podem ver)
ALTER TABLE public.therapist_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Superusers can view all audit logs"
ON public.therapist_audit_log
FOR SELECT
USING (is_superuser(auth.uid()));

CREATE POLICY "System can insert audit logs"
ON public.therapist_audit_log
FOR INSERT
WITH CHECK (true);

-- Tabela de configurações de notificações automáticas
CREATE TABLE IF NOT EXISTS public.admin_notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type VARCHAR(50) NOT NULL, -- 'past_due', 'upcoming_renewal', 'trial_ending'
  enabled BOOLEAN NOT NULL DEFAULT true,
  days_before INTEGER, -- dias antes do evento para enviar notificação
  email_template TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS para configurações de notificações
ALTER TABLE public.admin_notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Superusers can manage notification settings"
ON public.admin_notification_settings
FOR ALL
USING (is_superuser(auth.uid()))
WITH CHECK (is_superuser(auth.uid()));

-- Trigger para updated_at
CREATE TRIGGER update_admin_notification_settings_updated_at
BEFORE UPDATE ON public.admin_notification_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Inserir configurações padrão
INSERT INTO public.admin_notification_settings (notification_type, enabled, days_before, email_template) VALUES
('past_due', true, 0, 'Olá {therapist_name},

Identificamos que seu pagamento está pendente. Por favor, regularize sua situação para continuar usando o sistema.

Valor: R$ {amount}
Vencimento: {due_date}

Atenciosamente,
Equipe Ordini'),
('upcoming_renewal', true, 7, 'Olá {therapist_name},

Sua assinatura será renovada em {days_until} dias.

Plano: {plan_name}
Valor: R$ {amount}
Data de renovação: {renewal_date}

Atenciosamente,
Equipe Ordini'),
('trial_ending', true, 3, 'Olá {therapist_name},

Seu período de teste termina em {days_until} dias.

Para continuar usando o sistema, escolha um plano de assinatura.

Atenciosamente,
Equipe Ordini')
ON CONFLICT DO NOTHING;