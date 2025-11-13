-- Remove financial_level column from plans table
ALTER TABLE public.plans DROP COLUMN IF EXISTS financial_level;