-- CORREÇÃO CRÍTICA: Remover vinculação incorreta do admin ao perfil de terapeuta
-- O admin NÃO deve estar vinculado a nenhum therapist_id

DELETE FROM profiles 
WHERE user_id = '11b1a1b6-024d-45b6-b5ba-fa5427a0d68c' 
AND therapist_id IS NOT NULL;

-- Remover role 'therapist' do admin (ele deve ser APENAS superuser)
DELETE FROM user_roles 
WHERE user_id = '11b1a1b6-024d-45b6-b5ba-fa5427a0d68c' 
AND role = 'therapist';

-- Garantir que admin tenha apenas profile genérico (sem therapist_id)
INSERT INTO profiles (user_id, therapist_id) 
VALUES ('11b1a1b6-024d-45b6-b5ba-fa5427a0d68c', NULL)
ON CONFLICT (user_id) DO UPDATE SET therapist_id = NULL;