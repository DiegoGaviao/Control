-- Add Mercado Pago integration columns to payments table
ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS external_id VARCHAR,
ADD COLUMN IF NOT EXISTS external_payload JSONB,
ADD COLUMN IF NOT EXISTS external_reference VARCHAR;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_payments_external_id ON public.payments(external_id);
CREATE INDEX IF NOT EXISTS idx_payments_external_reference ON public.payments(external_reference);