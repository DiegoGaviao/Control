-- Criar tabela para histórico de pagamentos parciais
CREATE TABLE IF NOT EXISTS public.partial_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_method VARCHAR,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  notes TEXT,
  payment_proof_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar índice para melhor performance
CREATE INDEX idx_partial_payments_payment_id ON public.partial_payments(payment_id);
CREATE INDEX idx_partial_payments_payment_date ON public.partial_payments(payment_date);

-- Habilitar RLS
ALTER TABLE public.partial_payments ENABLE ROW LEVEL SECURITY;

-- Política: Terapeutas podem ver histórico de pagamentos dos seus pacientes
CREATE POLICY "Therapists can view own partial payments"
ON public.partial_payments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.payments
    WHERE payments.id = partial_payments.payment_id
    AND payments.therapist_id = get_user_therapist_id()
  )
);

-- Política: Terapeutas podem inserir pagamentos parciais
CREATE POLICY "Therapists can insert own partial payments"
ON public.partial_payments
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.payments
    WHERE payments.id = partial_payments.payment_id
    AND payments.therapist_id = get_user_therapist_id()
  )
);

-- Política: Terapeutas podem atualizar pagamentos parciais
CREATE POLICY "Therapists can update own partial payments"
ON public.partial_payments
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.payments
    WHERE payments.id = partial_payments.payment_id
    AND payments.therapist_id = get_user_therapist_id()
  )
);

-- Política: Terapeutas podem deletar pagamentos parciais
CREATE POLICY "Therapists can delete own partial payments"
ON public.partial_payments
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.payments
    WHERE payments.id = partial_payments.payment_id
    AND payments.therapist_id = get_user_therapist_id()
  )
);

-- Atualizar tipo payment_status para incluir 'partial'
ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'partial';

-- Adicionar trigger para updated_at em partial_payments
CREATE TRIGGER update_partial_payments_updated_at
BEFORE UPDATE ON public.partial_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();