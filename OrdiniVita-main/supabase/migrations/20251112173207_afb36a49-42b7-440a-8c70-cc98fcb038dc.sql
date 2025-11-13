-- Adicionar campos estruturados para controle de features por plano
ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS ai_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_monthly_limit integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_approaches integer DEFAULT 3,
  ADD COLUMN IF NOT EXISTS financial_level text DEFAULT 'basic' CHECK (financial_level IN ('none', 'basic', 'full', 'enterprise')),
  ADD COLUMN IF NOT EXISTS max_ai_chat boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS priority_support boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS white_label boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS custom_domain boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS api_access boolean DEFAULT false;

-- Atualizar planos existentes com valores padrão baseados no nome
UPDATE public.plans
SET 
  ai_enabled = CASE 
    WHEN LOWER(name) LIKE '%starter%' THEN false
    WHEN LOWER(name) LIKE '%essentials%' THEN true
    WHEN LOWER(name) LIKE '%professional%' THEN true
    WHEN LOWER(name) LIKE '%enterprise%' THEN true
    ELSE false
  END,
  ai_monthly_limit = CASE 
    WHEN LOWER(name) LIKE '%starter%' THEN 0
    WHEN LOWER(name) LIKE '%essentials%' THEN 5
    WHEN LOWER(name) LIKE '%professional%' THEN 50
    WHEN LOWER(name) LIKE '%enterprise%' THEN -1
    ELSE 0
  END,
  ai_approaches = CASE 
    WHEN LOWER(name) LIKE '%starter%' THEN 0
    WHEN LOWER(name) LIKE '%essentials%' THEN 5
    WHEN LOWER(name) LIKE '%professional%' THEN -1
    WHEN LOWER(name) LIKE '%enterprise%' THEN -1
    ELSE 3
  END,
  financial_level = CASE 
    WHEN LOWER(name) LIKE '%starter%' THEN 'basic'
    WHEN LOWER(name) LIKE '%essentials%' THEN 'basic'
    WHEN LOWER(name) LIKE '%professional%' THEN 'full'
    WHEN LOWER(name) LIKE '%enterprise%' THEN 'enterprise'
    ELSE 'basic'
  END,
  max_ai_chat = CASE 
    WHEN LOWER(name) LIKE '%professional%' THEN true
    WHEN LOWER(name) LIKE '%enterprise%' THEN true
    ELSE false
  END,
  priority_support = CASE 
    WHEN LOWER(name) LIKE '%professional%' THEN true
    WHEN LOWER(name) LIKE '%enterprise%' THEN true
    ELSE false
  END,
  white_label = CASE 
    WHEN LOWER(name) LIKE '%enterprise%' THEN true
    ELSE false
  END,
  api_access = CASE 
    WHEN LOWER(name) LIKE '%enterprise%' THEN true
    ELSE false
  END
WHERE ai_enabled IS NULL;