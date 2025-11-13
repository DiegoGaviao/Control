-- Adicionar coluna package_id e campos de renovação na tabela payments
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS package_id UUID REFERENCES packages(id),
ADD COLUMN IF NOT EXISTS is_renewal BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS previous_package_id UUID REFERENCES packages(id),
ADD COLUMN IF NOT EXISTS payment_proof_url TEXT;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_payments_package_id ON payments(package_id);
CREATE INDEX IF NOT EXISTS idx_payments_previous_package ON payments(previous_package_id);

-- Garantir que todos os terapeutas tenham assinatura
INSERT INTO subscriptions (therapist_id, plan_name, status, amount)
SELECT 
  t.id,
  'Starter',
  'active',
  0
FROM therapists t
WHERE NOT EXISTS (
  SELECT 1 FROM subscriptions s 
  WHERE s.therapist_id = t.id
);