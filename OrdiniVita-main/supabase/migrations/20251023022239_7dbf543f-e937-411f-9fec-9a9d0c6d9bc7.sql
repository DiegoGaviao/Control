-- Adicionar policy para superusers gerenciarem todos os pacientes
CREATE POLICY "Superusers can manage all patients"
ON public.patients
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

-- Garantir que o therapist recém-criado tem profile correto
-- Verificar se existe profile para o therapist 77e901c5-3b32-4e61-9120-178941d37c9b
DO $$
DECLARE
  v_therapist_id uuid := '77e901c5-3b32-4e61-9120-178941d37c9b';
  v_user_id uuid;
BEGIN
  -- Buscar o user_id associado ao therapist através de user_roles
  SELECT ur.user_id INTO v_user_id
  FROM user_roles ur
  JOIN therapists t ON EXISTS (
    SELECT 1 FROM invitations i 
    WHERE i.therapist_id = v_therapist_id 
    AND i.email = t.email
  )
  WHERE ur.role = 'therapist'
  LIMIT 1;
  
  -- Se encontrou user_id, garantir que existe profile
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (user_id, therapist_id)
    VALUES (v_user_id, v_therapist_id)
    ON CONFLICT (user_id) DO UPDATE
    SET therapist_id = v_therapist_id;
    
    RAISE NOTICE 'Profile criado/atualizado para user_id: %, therapist_id: %', v_user_id, v_therapist_id;
  END IF;
END $$;