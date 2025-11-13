-- Tabela para rastrear uso de análises IA
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  analysis_type TEXT NOT NULL DEFAULT 'clinical_analysis',
  used_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_therapist_date ON public.ai_usage_logs(therapist_id, used_at);

-- Habilitar RLS
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Terapeutas podem ver seu próprio uso"
  ON public.ai_usage_logs FOR SELECT
  USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Sistema pode registrar uso"
  ON public.ai_usage_logs FOR INSERT
  WITH CHECK (therapist_id = get_user_therapist_id());

-- Função para verificar limite de análises IA
CREATE OR REPLACE FUNCTION public.check_ai_analysis_limit(
  p_therapist_id UUID,
  p_plan_type TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usage_count INTEGER;
  v_monthly_limit INTEGER;
  v_result JSON;
BEGIN
  -- Definir limites por plano
  v_monthly_limit := CASE p_plan_type
    WHEN 'free' THEN 2
    WHEN 'essentials' THEN 5
    WHEN 'professional' THEN 50
    WHEN 'enterprise' THEN -1  -- ilimitado
    ELSE 0
  END;
  
  -- Se ilimitado, retornar permitido
  IF v_monthly_limit = -1 THEN
    v_result := json_build_object(
      'allowed', true,
      'used', 0,
      'limit', -1,
      'remaining', -1
    );
    RETURN v_result;
  END IF;
  
  -- Contar uso no mês atual
  SELECT COUNT(*) INTO v_usage_count
  FROM public.ai_usage_logs
  WHERE therapist_id = p_therapist_id
    AND used_at >= date_trunc('month', CURRENT_DATE)
    AND used_at < date_trunc('month', CURRENT_DATE) + interval '1 month';
  
  -- Retornar resultado
  v_result := json_build_object(
    'allowed', v_usage_count < v_monthly_limit,
    'used', v_usage_count,
    'limit', v_monthly_limit,
    'remaining', GREATEST(0, v_monthly_limit - v_usage_count)
  );
  
  RETURN v_result;
END;
$$;

-- Função para registrar uso de análise IA
CREATE OR REPLACE FUNCTION public.log_ai_usage(
  p_therapist_id UUID,
  p_analysis_type TEXT DEFAULT 'clinical_analysis'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ai_usage_logs (therapist_id, analysis_type)
  VALUES (p_therapist_id, p_analysis_type);
END;
$$;