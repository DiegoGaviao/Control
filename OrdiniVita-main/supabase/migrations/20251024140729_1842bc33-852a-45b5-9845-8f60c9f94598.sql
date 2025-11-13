-- 1) Ensure triggers exist and are correct, with safe drop-if-exists
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trig_decrement_package_sessions') THEN
    DROP TRIGGER trig_decrement_package_sessions ON public.sessions;
  END IF;
EXCEPTION WHEN undefined_table THEN
  -- table may not exist or not visible, ignore
  NULL;
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trig_create_payment_for_package') THEN
    DROP TRIGGER trig_create_payment_for_package ON public.packages;
  END IF;
EXCEPTION WHEN undefined_table THEN
  NULL;
END $$;

-- 2) Re-create triggers using existing secured functions
CREATE TRIGGER trig_decrement_package_sessions
AFTER UPDATE OF status ON public.sessions
FOR EACH ROW
WHEN (NEW.status = 'done' AND (OLD.status IS DISTINCT FROM 'done') AND NEW.package_id IS NOT NULL)
EXECUTE FUNCTION public.decrement_package_sessions();

CREATE TRIGGER trig_create_payment_for_package
AFTER INSERT ON public.packages
FOR EACH ROW
EXECUTE FUNCTION public.create_payment_for_package();

-- 3) Backfill: create expected payments for packages without a corresponding payment
-- We rely on the convention used by the function (external_reference = 'package:{id}')
INSERT INTO public.payments (
  patient_id,
  therapist_id,
  amount,
  status,
  payment_method,
  expected_at,
  external_reference,
  external_payload
)
SELECT p.patient_id,
       p.therapist_id,
       p.total_amount,
       'expected',
       'cash',
       NOW(),
       'package:' || p.id::text,
       jsonb_build_object('package_id', p.id, 'name', p.name, 'total_sessions', p.total_sessions)
FROM public.packages p
LEFT JOIN public.payments pay
  ON pay.external_reference = ('package:' || p.id::text)
WHERE pay.id IS NULL;

-- 4) Backfill: sync packages.sessions_used with count of done sessions per package
WITH counts AS (
  SELECT package_id, COUNT(*) AS used
  FROM public.sessions
  WHERE status = 'done' AND package_id IS NOT NULL
  GROUP BY package_id
)
UPDATE public.packages pkg
SET sessions_used = counts.used,
    updated_at = NOW()
FROM counts
WHERE pkg.id = counts.package_id;

-- 5) Optional: ensure tables are part of realtime publication (harmless if already added)
DO $$ BEGIN
  BEGIN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions';
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
  BEGIN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.packages';
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
  BEGIN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.payments';
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;
