-- Create trigger to decrement package sessions when a session is marked as done
DO $$
BEGIN
  -- Drop existing trigger if any to avoid duplicates
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_sessions_decrement_package'
  ) THEN
    DROP TRIGGER trg_sessions_decrement_package ON public.sessions;
  END IF;

  -- Create trigger using existing function public.decrement_package_sessions()
  CREATE TRIGGER trg_sessions_decrement_package
  BEFORE UPDATE ON public.sessions
  FOR EACH ROW
  WHEN (NEW.status = 'done' AND (OLD.status IS DISTINCT FROM 'done') AND NEW.package_id IS NOT NULL)
  EXECUTE FUNCTION public.decrement_package_sessions();
END $$;

-- One-time data consistency fix: sync packages.sessions_used with real completed sessions
UPDATE public.packages p
SET sessions_used = LEAST(
  COALESCE((
    SELECT COUNT(*)::int 
    FROM public.sessions s 
    WHERE s.package_id = p.id 
      AND s.status = 'done'
  ), 0),
  p.total_sessions
),
updated_at = NOW();