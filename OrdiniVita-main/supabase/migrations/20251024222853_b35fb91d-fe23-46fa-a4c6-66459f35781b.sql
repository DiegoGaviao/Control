-- Create payment gateway configuration table
CREATE TABLE IF NOT EXISTS public.payment_gateway_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  default_gateway VARCHAR(50) DEFAULT 'manual',
  mercadopago_enabled BOOLEAN DEFAULT false,
  mercadopago_access_token TEXT,
  stripe_enabled BOOLEAN DEFAULT false,
  stripe_secret_key TEXT,
  manual_pix_enabled BOOLEAN DEFAULT true,
  pix_key TEXT,
  pix_key_type VARCHAR(20),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(therapist_id)
);

-- Enable RLS
ALTER TABLE public.payment_gateway_config ENABLE ROW LEVEL SECURITY;

-- Policy for therapists to manage their own config
CREATE POLICY "Therapists can manage own payment config"
ON public.payment_gateway_config
FOR ALL
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

-- Create index
CREATE INDEX idx_payment_gateway_config_therapist ON public.payment_gateway_config(therapist_id);

-- Trigger for updated_at
CREATE TRIGGER update_payment_gateway_config_updated_at
BEFORE UPDATE ON public.payment_gateway_config
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();