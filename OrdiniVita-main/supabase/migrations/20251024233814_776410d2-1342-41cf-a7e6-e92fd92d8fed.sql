-- Add paid_amount column to payments table
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10,2);

-- Add comment to explain the column
COMMENT ON COLUMN payments.paid_amount IS 'Valor efetivamente pago, pode ser diferente do valor esperado';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_payments_confirmed_at ON payments(confirmed_at) WHERE confirmed_at IS NOT NULL;