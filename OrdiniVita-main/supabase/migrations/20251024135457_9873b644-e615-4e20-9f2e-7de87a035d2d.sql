-- Enable realtime on key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.packages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;

-- Trigger to decrement package sessions when a session is marked as done
DROP TRIGGER IF EXISTS trig_decrement_package_sessions ON public.sessions;
CREATE TRIGGER trig_decrement_package_sessions
AFTER UPDATE OF status ON public.sessions
FOR EACH ROW
WHEN (NEW.package_id IS NOT NULL AND NEW.status = 'done' AND COALESCE(OLD.status, 'scheduled') <> NEW.status)
EXECUTE FUNCTION public.decrement_package_sessions();

-- Function to create a payment record automatically when a package is created
CREATE OR REPLACE FUNCTION public.create_payment_for_package()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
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
  VALUES (
    NEW.patient_id,
    NEW.therapist_id,
    NEW.total_amount,
    'expected',
    'cash',
    now(),
    'package:' || NEW.id::text,
    jsonb_build_object('package_id', NEW.id, 'name', NEW.name, 'total_sessions', NEW.total_sessions)
  );
  RETURN NEW;
END;
$$;

-- Trigger to create payment on package creation
DROP TRIGGER IF EXISTS trig_create_payment_for_package ON public.packages;
CREATE TRIGGER trig_create_payment_for_package
AFTER INSERT ON public.packages
FOR EACH ROW
EXECUTE FUNCTION public.create_payment_for_package();