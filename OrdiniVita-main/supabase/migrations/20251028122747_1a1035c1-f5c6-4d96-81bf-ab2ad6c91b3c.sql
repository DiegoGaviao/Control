-- Criar função para recalcular sessions_used de um pacote
CREATE OR REPLACE FUNCTION update_package_sessions_used()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Criar trigger na tabela sessions
DROP TRIGGER IF EXISTS trigger_update_package_sessions_used ON sessions;
CREATE TRIGGER trigger_update_package_sessions_used
AFTER INSERT OR UPDATE OR DELETE ON sessions
FOR EACH ROW
EXECUTE FUNCTION update_package_sessions_used();

-- Corrigir todos os valores existentes
UPDATE packages
SET sessions_used = (
  SELECT COUNT(*)
  FROM sessions
  WHERE sessions.package_id = packages.id
);