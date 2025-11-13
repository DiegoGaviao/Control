-- Criar função helper is_superuser
CREATE OR REPLACE FUNCTION public.is_superuser(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = $1 AND user_roles.role = 'superuser'
  )
$$;

-- ============================================
-- THERAPISTS: Superusers podem tudo, Therapists apenas leem/atualizam próprios dados
-- ============================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Superusers can view all therapists" ON public.therapists;
DROP POLICY IF EXISTS "Therapists can view themselves" ON public.therapists;
DROP POLICY IF EXISTS "Therapists can update themselves" ON public.therapists;

-- Criar novas policies
CREATE POLICY "Superusers can manage all therapists"
ON public.therapists
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

CREATE POLICY "Therapists can view their own data"
ON public.therapists
FOR SELECT
USING (id = public.get_user_therapist_id());

CREATE POLICY "Therapists can update their own data"
ON public.therapists
FOR UPDATE
USING (id = public.get_user_therapist_id())
WITH CHECK (id = public.get_user_therapist_id());

-- ============================================
-- PROFILES: Superusers podem tudo
-- ============================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Superusers can view all profiles" ON public.profiles;

-- Criar novas policies
CREATE POLICY "Superusers can manage all profiles"
ON public.profiles
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (user_id = auth.uid());

-- ============================================
-- INVITATIONS: Superusers podem tudo
-- ============================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Superusers can view all invitations" ON public.invitations;
DROP POLICY IF EXISTS "Superusers can create invitations" ON public.invitations;
DROP POLICY IF EXISTS "Superusers can update invitations" ON public.invitations;

-- Criar nova policy única
CREATE POLICY "Superusers can manage all invitations"
ON public.invitations
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

-- ============================================
-- SUBSCRIPTIONS: Superusers podem tudo
-- ============================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Therapists can view own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Superusers can view all subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Superusers can update all subscriptions" ON public.subscriptions;

-- Criar novas policies
CREATE POLICY "Superusers can manage all subscriptions"
ON public.subscriptions
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

CREATE POLICY "Therapists can view own subscription"
ON public.subscriptions
FOR SELECT
USING (therapist_id = public.get_user_therapist_id());

-- ============================================
-- USER_ROLES: Superusers podem gerenciar roles
-- ============================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Superusers can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

-- Criar novas policies
CREATE POLICY "Superusers can manage all roles"
ON public.user_roles
FOR ALL
USING (public.is_superuser(auth.uid()))
WITH CHECK (public.is_superuser(auth.uid()));

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid());