-- Manage package sessions count via triggers on sessions
CREATE OR REPLACE FUNCTION public.manage_package_sessions_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'done' AND NEW.package_id IS NOT NULL THEN
      UPDATE public.packages
      SET sessions_used = sessions_used + 1,
          updated_at = now()
      WHERE id = NEW.package_id;
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    -- status changed to done
    IF NEW.status = 'done' AND (OLD.status IS DISTINCT FROM 'done') AND NEW.package_id IS NOT NULL THEN
      UPDATE public.packages
      SET sessions_used = sessions_used + 1,
          updated_at = now()
      WHERE id = NEW.package_id;
    END IF;

    -- status changed from done to something else
    IF OLD.status = 'done' AND (NEW.status IS DISTINCT FROM 'done') AND OLD.package_id IS NOT NULL THEN
      UPDATE public.packages
      SET sessions_used = GREATEST(sessions_used - 1, 0),
          updated_at = now()
      WHERE id = OLD.package_id;
    END IF;

    -- package changed while session remains done
    IF NEW.status = 'done' AND (OLD.package_id IS DISTINCT FROM NEW.package_id) THEN
      IF OLD.package_id IS NOT NULL THEN
        UPDATE public.packages
        SET sessions_used = GREATEST(sessions_used - 1, 0),
            updated_at = now()
        WHERE id = OLD.package_id;
      END IF;
      IF NEW.package_id IS NOT NULL THEN
        UPDATE public.packages
        SET sessions_used = sessions_used + 1,
            updated_at = now()
        WHERE id = NEW.package_id;
      END IF;
    END IF;

  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.status = 'done' AND OLD.package_id IS NOT NULL THEN
      UPDATE public.packages
      SET sessions_used = GREATEST(sessions_used - 1, 0),
          updated_at = now()
      WHERE id = OLD.package_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create triggers if they don't already exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'sessions_package_ins') THEN
    CREATE TRIGGER sessions_package_ins
    AFTER INSERT ON public.sessions
    FOR EACH ROW EXECUTE FUNCTION public.manage_package_sessions_count();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'sessions_package_upd') THEN
    CREATE TRIGGER sessions_package_upd
    AFTER UPDATE ON public.sessions
    FOR EACH ROW EXECUTE FUNCTION public.manage_package_sessions_count();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'sessions_package_del') THEN
    CREATE TRIGGER sessions_package_del
    AFTER DELETE ON public.sessions
    FOR EACH ROW EXECUTE FUNCTION public.manage_package_sessions_count();
  END IF;
END$$;