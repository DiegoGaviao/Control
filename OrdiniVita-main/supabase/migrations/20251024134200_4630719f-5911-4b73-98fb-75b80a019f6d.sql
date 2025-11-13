-- Criar trigger para decrementar sessões do pacote quando sessão é concluída
CREATE OR REPLACE FUNCTION decrement_package_sessions()
RETURNS TRIGGER AS $$
BEGIN
  -- Se a sessão foi concluída e tem package_id
  IF NEW.status = 'done' AND OLD.status != 'done' AND NEW.package_id IS NOT NULL THEN
    UPDATE packages 
    SET sessions_used = sessions_used + 1,
        updated_at = NOW()
    WHERE id = NEW.package_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Criar trigger
DROP TRIGGER IF EXISTS trigger_decrement_package_sessions ON sessions;
CREATE TRIGGER trigger_decrement_package_sessions
  AFTER UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION decrement_package_sessions();