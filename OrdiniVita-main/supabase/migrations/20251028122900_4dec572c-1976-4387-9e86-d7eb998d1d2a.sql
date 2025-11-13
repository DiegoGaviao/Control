-- Corrigir search_path da função update_package_sessions_used
CREATE OR REPLACE FUNCTION update_package_sessions_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Atualizar o contador do pacote antigo (se existir)
  IF (TG_OP = 'DELETE' OR TG_OP = 'UPDATE') AND OLD.package_id IS NOT NULL THEN
    UPDATE packages
    SET sessions_used = (
      SELECT COUNT(*)
      FROM sessions
      WHERE package_id = OLD.package_id
    )
    WHERE id = OLD.package_id;
  END IF;
  
  -- Atualizar o contador do pacote novo (se existir)
  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') AND NEW.package_id IS NOT NULL THEN
    UPDATE packages
    SET sessions_used = (
      SELECT COUNT(*)
      FROM sessions
      WHERE package_id = NEW.package_id
    )
    WHERE id = NEW.package_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;