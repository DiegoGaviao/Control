-- Drop ALL existing policies on these tables
DROP POLICY IF EXISTS "Therapists can manage own patients" ON public.patients;
DROP POLICY IF EXISTS "Therapists can view own patients" ON public.patients;
DROP POLICY IF EXISTS "Therapists can insert own patients" ON public.patients;
DROP POLICY IF EXISTS "Therapists can update own patients" ON public.patients;
DROP POLICY IF EXISTS "Therapists can delete own patients" ON public.patients;

DROP POLICY IF EXISTS "Therapists can manage own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Therapists can view own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Therapists can insert own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Therapists can update own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Therapists can delete own sessions" ON public.sessions;

DROP POLICY IF EXISTS "Therapists can manage own payments" ON public.payments;
DROP POLICY IF EXISTS "Therapists can view own payments" ON public.payments;
DROP POLICY IF EXISTS "Therapists can insert own payments" ON public.payments;
DROP POLICY IF EXISTS "Therapists can update own payments" ON public.payments;
DROP POLICY IF EXISTS "Therapists can delete own payments" ON public.payments;

DROP POLICY IF EXISTS "Therapists can manage own packages" ON public.packages;
DROP POLICY IF EXISTS "Therapists can view own packages" ON public.packages;
DROP POLICY IF EXISTS "Therapists can insert own packages" ON public.packages;
DROP POLICY IF EXISTS "Therapists can update own packages" ON public.packages;
DROP POLICY IF EXISTS "Therapists can delete own packages" ON public.packages;

-- Create explicit policies for patients
CREATE POLICY "Therapists can view own patients"
ON public.patients FOR SELECT TO authenticated
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can insert own patients"
ON public.patients FOR INSERT TO authenticated
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can update own patients"
ON public.patients FOR UPDATE TO authenticated
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can delete own patients"
ON public.patients FOR DELETE TO authenticated
USING (therapist_id = get_user_therapist_id());

-- Create explicit policies for sessions
CREATE POLICY "Therapists can view own sessions"
ON public.sessions FOR SELECT TO authenticated
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can insert own sessions"
ON public.sessions FOR INSERT TO authenticated
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can update own sessions"
ON public.sessions FOR UPDATE TO authenticated
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can delete own sessions"
ON public.sessions FOR DELETE TO authenticated
USING (therapist_id = get_user_therapist_id());

-- Create explicit policies for payments
CREATE POLICY "Therapists can view own payments"
ON public.payments FOR SELECT TO authenticated
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can insert own payments"
ON public.payments FOR INSERT TO authenticated
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can update own payments"
ON public.payments FOR UPDATE TO authenticated
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can delete own payments"
ON public.payments FOR DELETE TO authenticated
USING (therapist_id = get_user_therapist_id());

-- Create explicit policies for packages
CREATE POLICY "Therapists can view own packages"
ON public.packages FOR SELECT TO authenticated
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can insert own packages"
ON public.packages FOR INSERT TO authenticated
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can update own packages"
ON public.packages FOR UPDATE TO authenticated
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can delete own packages"
ON public.packages FOR DELETE TO authenticated
USING (therapist_id = get_user_therapist_id());