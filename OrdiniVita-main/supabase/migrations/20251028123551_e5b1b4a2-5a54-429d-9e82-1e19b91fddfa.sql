-- Ajustar contagem para considerar apenas sessões concluídas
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
      SELECT COUNT(*) FROM sessions WHERE package_id = OLD.package_id AND status = 'done'
    )
    WHERE id = OLD.package_id;
  END IF;

  -- Atualizar o contador do pacote novo (se existir)
  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') AND NEW.package_id IS NOT NULL THEN
    UPDATE packages
    SET sessions_used = (
      SELECT COUNT(*) FROM sessions WHERE package_id = NEW.package_id AND status = 'done'
    )
    WHERE id = NEW.package_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recalcular valores existentes considerando apenas concluídas
UPDATE packages p
SET sessions_used = sub.c
FROM (
  SELECT package_id, COUNT(*)::int AS c
  FROM sessions
  WHERE package_id IS NOT NULL AND status = 'done'
  GROUP BY package_id
) sub
WHERE p.id = sub.package_id;

-- Garantir que pacotes sem sessões concluídas fiquem com 0
UPDATE packages
SET sessions_used = 0
WHERE id NOT IN (SELECT DISTINCT package_id FROM sessions WHERE package_id IS NOT NULL AND status = 'done');