-- Ordine Database Schema - Multi-tenant com RLS

-- 1. Criar enum para roles
CREATE TYPE public.app_role AS ENUM ('superuser', 'therapist');

-- 2. Criar enum para status de sessões
CREATE TYPE public.session_status AS ENUM ('scheduled', 'done', 'no_show', 'canceled');

-- 3. Criar enum para status de pagamento
CREATE TYPE public.payment_status AS ENUM ('expected', 'confirmed', 'canceled');

-- 4. Criar enum para formas de pagamento
CREATE TYPE public.payment_method AS ENUM ('pix', 'credit_card', 'debit_card', 'cash', 'transfer');

-- 5. Criar enum para status de assinatura
CREATE TYPE public.subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing');

-- 6. Tabela de roles de usuários (separada por segurança)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role app_role NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 7. Função security definer para verificar roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 8. Tabela de terapeutas
CREATE TABLE public.therapists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    timezone VARCHAR(50) DEFAULT 'America/Sao_Paulo',
    currency VARCHAR(3) DEFAULT 'BRL',
    clinic_name VARCHAR(255),
    clinic_address TEXT,
    email_reminder_template TEXT,
    email_payment_template TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.therapists ENABLE ROW LEVEL SECURITY;

-- 9. Tabela de profiles (mapeia auth.users → therapists)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    therapist_id UUID NOT NULL UNIQUE REFERENCES public.therapists(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 10. Função para obter therapist_id do usuário logado
CREATE OR REPLACE FUNCTION public.get_user_therapist_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid()
$$;

-- 11. Tabela de assinaturas (Mercado Pago)
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
    provider_sub_id VARCHAR(255),
    status subscription_status DEFAULT 'trialing',
    plan_name VARCHAR(100) DEFAULT 'Starter',
    amount DECIMAL(10,2),
    next_billing_at TIMESTAMPTZ,
    grace_period_ends_at TIMESTAMPTZ,
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- 12. Tabela de pacientes
CREATE TABLE public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    notes TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- 13. Tabela de pacotes
CREATE TABLE public.packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    total_sessions INTEGER NOT NULL CHECK (total_sessions > 0),
    total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
    sessions_used INTEGER DEFAULT 0 CHECK (sessions_used >= 0),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;

-- 14. Tabela de sessões/agendamentos
CREATE TABLE public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
    session_number INTEGER,
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 50 CHECK (duration_minutes > 0),
    status session_status DEFAULT 'scheduled',
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- 15. Tabela de pagamentos
CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    therapist_id UUID NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    status payment_status DEFAULT 'expected',
    payment_method payment_method,
    expected_at TIMESTAMPTZ NOT NULL,
    confirmed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- 16. Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_therapists_updated_at
    BEFORE UPDATE ON public.therapists
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_patients_updated_at
    BEFORE UPDATE ON public.patients
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_packages_updated_at
    BEFORE UPDATE ON public.packages
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON public.sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
    BEFORE UPDATE ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- 17. RLS Policies

-- user_roles: superuser pode ver todos, therapist vê apenas o próprio
CREATE POLICY "Superusers can view all roles"
    ON public.user_roles FOR SELECT
    USING (public.has_role(auth.uid(), 'superuser'));

CREATE POLICY "Users can view their own roles"
    ON public.user_roles FOR SELECT
    USING (user_id = auth.uid());

-- therapists: superuser vê todos, therapist vê apenas a si mesmo
CREATE POLICY "Superusers can view all therapists"
    ON public.therapists FOR SELECT
    USING (public.has_role(auth.uid(), 'superuser'));

CREATE POLICY "Therapists can view themselves"
    ON public.therapists FOR SELECT
    USING (id = public.get_user_therapist_id());

CREATE POLICY "Therapists can update themselves"
    ON public.therapists FOR UPDATE
    USING (id = public.get_user_therapist_id());

-- profiles: users veem próprio profile, superuser vê todos
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Superusers can view all profiles"
    ON public.profiles FOR SELECT
    USING (public.has_role(auth.uid(), 'superuser'));

-- subscriptions: therapist vê própria, superuser vê todas
CREATE POLICY "Therapists can view own subscription"
    ON public.subscriptions FOR SELECT
    USING (therapist_id = public.get_user_therapist_id());

CREATE POLICY "Superusers can view all subscriptions"
    ON public.subscriptions FOR SELECT
    USING (public.has_role(auth.uid(), 'superuser'));

CREATE POLICY "Superusers can update all subscriptions"
    ON public.subscriptions FOR UPDATE
    USING (public.has_role(auth.uid(), 'superuser'));

-- patients: therapist vê apenas seus pacientes
CREATE POLICY "Therapists can manage own patients"
    ON public.patients FOR ALL
    USING (therapist_id = public.get_user_therapist_id());

-- packages: therapist vê apenas seus pacotes
CREATE POLICY "Therapists can manage own packages"
    ON public.packages FOR ALL
    USING (therapist_id = public.get_user_therapist_id());

-- sessions: therapist vê apenas suas sessões
CREATE POLICY "Therapists can manage own sessions"
    ON public.sessions FOR ALL
    USING (therapist_id = public.get_user_therapist_id());

-- payments: therapist vê apenas seus pagamentos
CREATE POLICY "Therapists can manage own payments"
    ON public.payments FOR ALL
    USING (therapist_id = public.get_user_therapist_id());

-- 18. Índices para performance
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_therapist_id ON public.profiles(therapist_id);
CREATE INDEX idx_patients_therapist_id ON public.patients(therapist_id);
CREATE INDEX idx_packages_therapist_id ON public.packages(therapist_id);
CREATE INDEX idx_packages_patient_id ON public.packages(patient_id);
CREATE INDEX idx_sessions_therapist_id ON public.sessions(therapist_id);
CREATE INDEX idx_sessions_patient_id ON public.sessions(patient_id);
CREATE INDEX idx_sessions_scheduled_at ON public.sessions(scheduled_at);
CREATE INDEX idx_payments_therapist_id ON public.payments(therapist_id);
CREATE INDEX idx_payments_expected_at ON public.payments(expected_at);
CREATE INDEX idx_subscriptions_therapist_id ON public.subscriptions(therapist_id);