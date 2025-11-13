-- Ensure trigger exists to decrement package sessions on session completion
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_sessions_decrement_package'
  ) THEN
    CREATE TRIGGER trg_sessions_decrement_package
    AFTER UPDATE ON public.sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.decrement_package_sessions();
  END IF;
END $$;