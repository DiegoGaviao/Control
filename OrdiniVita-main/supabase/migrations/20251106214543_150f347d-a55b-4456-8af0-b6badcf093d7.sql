-- Adicionar campos de trial period na tabela therapists
ALTER TABLE public.therapists 
  ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP WITH TIME ZONE;

-- Criar tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) UNIQUE NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Políticas: apenas superusers podem gerenciar
CREATE POLICY "Superusers can manage system settings"
  ON public.system_settings
  FOR ALL
  USING (is_superuser(auth.uid()))
  WITH CHECK (is_superuser(auth.uid()));

-- Inserir configurações padrão de trial
INSERT INTO public.system_settings (key, value, description) VALUES
  ('trial_days', '{"value": 7}'::jsonb, 'Duração do trial period em dias'),
  ('trial_plan_id', '{"value": "e63e976b-e29f-4d3b-83ad-4821b9a3d8f6"}'::jsonb, 'ID do plano free usado durante o trial')
ON CONFLICT (key) DO NOTHING;

-- Função para calcular data de expiração do trial
CREATE OR REPLACE FUNCTION public.calculate_trial_end(start_date TIMESTAMP WITH TIME ZONE)
RETURNS TIMESTAMP WITH TIME ZONE
LANGUAGE SQL
STABLE
AS $$
  SELECT start_date + ((
    SELECT (value->>'value')::integer 
    FROM public.system_settings 
    WHERE key = 'trial_days'
  ) || ' days')::interval;
$$;

-- Trigger para atualizar updated_at em system_settings
CREATE OR REPLACE FUNCTION public.update_system_settings_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_system_settings_timestamp();