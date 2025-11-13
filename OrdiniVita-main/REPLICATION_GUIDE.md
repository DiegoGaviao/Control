# Sistema de Gestão para Terapeutas - Guia de Replicação Completo

## Visão Geral do Sistema

**Nome do Sistema Original**: Vita (anteriormente Ordini)
**Novo Nome**: Control
**Tipo**: Plataforma SaaS de gestão clínica para terapeutas
**Stack**: React + TypeScript + Tailwind CSS + Supabase (via Lovable Cloud)

---

## 1. MODELO DE NEGÓCIO

### Sistema 100% Pago com Trial
- **Não existe registro público gratuito**
- Acesso via período de teste (padrão: 7 dias, configurável)
- Trial → Pagamento → Acesso completo
- Duração do trial vem de `system_settings.trial_days`
- Notificações automáticas 3 dias antes do fim do trial
- Banner com countdown no dashboard durante trial

### Fluxo de Onboarding
1. Landing page → Checkout (seleção de plano + dados)
2. Pagamento via Mercado Pago
3. Webhook confirma pagamento → Cria conta automaticamente
4. Redirect para página de sucesso com credenciais
5. Email de boas-vindas com instruções

---

## 2. ARQUITETURA DE PLANOS E FEATURES

### Feature Flags por Plano
Cada plano tem controle granular de funcionalidades via flags booleanas:

```typescript
interface PlanFeatures {
  // Funcionalidades de IA
  ai_enabled: boolean;
  ai_monthly_limit: number; // -1 = ilimitado
  ai_approaches: number; // Número de abordagens terapêuticas
  max_ai_chat: boolean;
  
  // Limites operacionais
  max_patients: number | null; // null = ilimitado
  max_sessions_per_month: number | null;
  
  // Features avançadas
  white_label: boolean;
  custom_domain: boolean;
  api_access: boolean;
  priority_support: boolean;
}
```

### Planos Típicos
1. **Free/Starter**: 2 análises IA/mês, pacientes ilimitados, sem white-label
2. **Essentials**: 5 análises IA/mês
3. **Professional**: 50 análises IA/mês, todas features
4. **Enterprise**: Tudo ilimitado

### Diferenciação Crítica
- **Prontuário (clinical_notes) é acessível em TODOS os planos**
- **Apenas recursos de IA são bloqueados por plano**
- Quando plano muda, Prontuário permanece visível
- Apenas componentes de análise IA dentro do Prontuário são bloqueados

---

## 3. SCHEMA DO BANCO DE DADOS

### Tabelas Principais

#### `therapists`
```sql
CREATE TABLE public.therapists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  phone VARCHAR,
  active BOOLEAN DEFAULT true,
  
  -- Configurações clínicas
  clinic_name VARCHAR,
  clinic_address TEXT,
  bio TEXT,
  specialties TEXT[],
  timezone VARCHAR DEFAULT 'America/Sao_Paulo',
  currency VARCHAR DEFAULT 'BRL',
  
  -- Trial
  trial_started_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,
  
  -- Perfil público
  public_profile_enabled BOOLEAN DEFAULT false,
  profile_slug VARCHAR UNIQUE,
  
  -- Integração Mercado Pago
  mp_access_token TEXT,
  mp_webhook_secret TEXT,
  mp_sandbox BOOLEAN DEFAULT true,
  pix_key TEXT,
  
  -- Templates de email
  email_reminder_template TEXT,
  email_payment_template TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `profiles`
```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id),
  therapist_id UUID REFERENCES therapists(id),
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### `user_roles`
```sql
CREATE TYPE public.app_role AS ENUM ('superuser', 'therapist');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);
```

#### `plans`
```sql
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL DEFAULT 0,
  billing_cycle VARCHAR NOT NULL, -- 'monthly', 'yearly'
  is_free BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  
  -- Features
  ai_enabled BOOLEAN DEFAULT false,
  ai_monthly_limit INTEGER DEFAULT 0,
  ai_approaches INTEGER DEFAULT 3,
  max_ai_chat BOOLEAN DEFAULT false,
  max_patients INTEGER,
  max_sessions_per_month INTEGER,
  white_label BOOLEAN DEFAULT false,
  custom_domain BOOLEAN DEFAULT false,
  api_access BOOLEAN DEFAULT false,
  priority_support BOOLEAN DEFAULT false,
  
  features JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `subscriptions`
```sql
CREATE TYPE subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'expired');

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  plan_id UUID REFERENCES plans(id),
  plan_name VARCHAR DEFAULT 'Starter',
  status subscription_status DEFAULT 'trialing',
  amount NUMERIC,
  payment_method VARCHAR,
  provider_sub_id VARCHAR,
  next_billing_at TIMESTAMPTZ,
  grace_period_ends_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `patients`
```sql
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  name VARCHAR NOT NULL,
  email VARCHAR,
  phone VARCHAR,
  notes TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `sessions`
```sql
CREATE TYPE session_status AS ENUM ('scheduled', 'done', 'canceled', 'no_show');

CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  package_id UUID REFERENCES packages(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  session_number INTEGER,
  duration_minutes INTEGER DEFAULT 50,
  status session_status DEFAULT 'scheduled',
  amount NUMERIC NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `packages`
```sql
CREATE TABLE public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  name VARCHAR NOT NULL,
  total_sessions INTEGER NOT NULL,
  sessions_used INTEGER DEFAULT 0,
  total_amount NUMERIC NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `payments`
```sql
CREATE TYPE payment_status AS ENUM ('expected', 'partial', 'paid', 'overdue', 'canceled');
CREATE TYPE payment_method AS ENUM ('cash', 'pix', 'credit_card', 'debit_card', 'bank_transfer', 'other');

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  session_id UUID REFERENCES sessions(id),
  package_id UUID REFERENCES packages(id),
  amount NUMERIC NOT NULL,
  paid_amount NUMERIC,
  status payment_status DEFAULT 'expected',
  payment_method payment_method,
  expected_at TIMESTAMPTZ NOT NULL,
  confirmed_at TIMESTAMPTZ,
  external_id VARCHAR,
  external_reference VARCHAR,
  external_payload JSONB,
  payment_proof_url TEXT,
  notes TEXT,
  is_renewal BOOLEAN DEFAULT false,
  previous_package_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `partial_payments`
```sql
CREATE TABLE public.partial_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id),
  amount NUMERIC NOT NULL,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  payment_method VARCHAR,
  payment_proof_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `clinical_notes`
```sql
CREATE TABLE public.clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  session_id UUID REFERENCES sessions(id),
  note_type VARCHAR DEFAULT 'session_note',
  title VARCHAR,
  content TEXT NOT NULL,
  is_private BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### `ai_usage_logs`
```sql
CREATE TABLE public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL REFERENCES therapists(id),
  analysis_type TEXT NOT NULL DEFAULT 'clinical_analysis',
  used_at TIMESTAMPTZ DEFAULT now()
);
```

#### `system_settings`
```sql
CREATE TABLE public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inserir configuração padrão de trial
INSERT INTO system_settings (key, value, description)
VALUES ('trial_days', '{"value": 7}'::jsonb, 'Duração do período de teste em dias');
```

#### Outras tabelas necessárias
- `documents`: Documentos e termos assinados
- `therapist_goals`: Metas mensais (receita, sessões, novos pacientes)
- `notification_log`: Log de notificações enviadas
- `reminder_settings`: Configurações de lembretes por terapeuta
- `payment_gateway_config`: Config de gateways de pagamento
- `invitations`: Convites para novos terapeutas
- `therapist_audit_log`: Log de auditoria de mudanças
- `admin_notification_settings`: Config de notificações do admin

---

## 4. RLS POLICIES (Row Level Security)

### Funções Helper

```sql
-- Verifica se usuário tem role específico
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Retorna therapist_id do usuário autenticado
CREATE OR REPLACE FUNCTION public.get_user_therapist_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid()
$$;

-- Verifica se é superuser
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
```

### Políticas RLS Padrão

Para todas as tabelas de dados do terapeuta (patients, sessions, packages, payments, clinical_notes, etc.):

```sql
-- Exemplo para patients
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Therapists can view own patients"
ON patients FOR SELECT
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can insert own patients"
ON patients FOR INSERT
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can update own patients"
ON patients FOR UPDATE
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

CREATE POLICY "Therapists can delete own patients"
ON patients FOR DELETE
USING (therapist_id = get_user_therapist_id());

CREATE POLICY "Superusers can manage all patients"
ON patients FOR ALL
USING (is_superuser(auth.uid()))
WITH CHECK (is_superuser(auth.uid()));
```

Replicar padrão similar para: sessions, packages, payments, clinical_notes, documents, therapist_goals, reminder_settings, payment_gateway_config.

### Políticas Especiais

**therapists**: Superusers gerenciam todos, terapeutas veem/editam apenas próprio perfil
**subscriptions**: Superusers gerenciam todos, terapeutas apenas visualizam própria assinatura
**plans**: Todos podem ver planos ativos, apenas superusers gerenciam
**user_roles**: Superusers gerenciam todos, usuários veem apenas próprias roles
**ai_usage_logs**: Terapeutas veem próprio uso, sistema pode inserir
**invitations**: Apenas superusers gerenciam

---

## 5. FUNÇÕES E TRIGGERS DO BANCO

### Gestão de Sessões de Pacotes

```sql
-- Trigger para gerenciar contagem de sessões usadas
CREATE OR REPLACE FUNCTION public.manage_package_sessions_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'done' AND NEW.package_id IS NOT NULL THEN
      UPDATE packages
      SET sessions_used = sessions_used + 1, updated_at = now()
      WHERE id = NEW.package_id;
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'done' AND (OLD.status IS DISTINCT FROM 'done') AND NEW.package_id IS NOT NULL THEN
      UPDATE packages
      SET sessions_used = sessions_used + 1, updated_at = now()
      WHERE id = NEW.package_id;
    END IF;

    IF OLD.status = 'done' AND (NEW.status IS DISTINCT FROM 'done') AND OLD.package_id IS NOT NULL THEN
      UPDATE packages
      SET sessions_used = GREATEST(sessions_used - 1, 0), updated_at = now()
      WHERE id = OLD.package_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER manage_sessions_count
AFTER INSERT OR UPDATE ON sessions
FOR EACH ROW
EXECUTE FUNCTION manage_package_sessions_count();
```

### Criação Automática de Pagamento para Pacote

```sql
CREATE OR REPLACE FUNCTION public.create_payment_for_package()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO payments (
    patient_id, therapist_id, amount, status, payment_method,
    expected_at, external_reference, external_payload
  )
  VALUES (
    NEW.patient_id, NEW.therapist_id, NEW.total_amount, 'expected', 'cash',
    now(), 'package:' || NEW.id::text,
    jsonb_build_object('package_id', NEW.id, 'name', NEW.name, 'total_sessions', NEW.total_sessions)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER create_package_payment
AFTER INSERT ON packages
FOR EACH ROW
EXECUTE FUNCTION create_payment_for_package();
```

### Verificação de Limite de IA

```sql
CREATE OR REPLACE FUNCTION public.check_ai_analysis_limit(
  p_therapist_id uuid,
  p_plan_type text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usage_count INTEGER;
  v_monthly_limit INTEGER;
  v_result JSON;
BEGIN
  v_monthly_limit := CASE p_plan_type
    WHEN 'free' THEN 2
    WHEN 'essentials' THEN 5
    WHEN 'professional' THEN 50
    WHEN 'enterprise' THEN -1
    ELSE 0
  END;
  
  IF v_monthly_limit = -1 THEN
    RETURN json_build_object('allowed', true, 'used', 0, 'limit', -1, 'remaining', -1);
  END IF;
  
  SELECT COUNT(*) INTO v_usage_count
  FROM ai_usage_logs
  WHERE therapist_id = p_therapist_id
    AND used_at >= date_trunc('month', CURRENT_DATE)
    AND used_at < date_trunc('month', CURRENT_DATE) + interval '1 month';
  
  RETURN json_build_object(
    'allowed', v_usage_count < v_monthly_limit,
    'used', v_usage_count,
    'limit', v_monthly_limit,
    'remaining', GREATEST(0, v_monthly_limit - v_usage_count)
  );
END;
$$;
```

### Log de Uso de IA

```sql
CREATE OR REPLACE FUNCTION public.log_ai_usage(
  p_therapist_id uuid,
  p_analysis_type text DEFAULT 'clinical_analysis'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO ai_usage_logs (therapist_id, analysis_type)
  VALUES (p_therapist_id, p_analysis_type);
END;
$$;
```

### Geração de Slug de Perfil

```sql
CREATE OR REPLACE FUNCTION public.generate_profile_slug(therapist_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_slug text;
  final_slug text;
  counter integer := 0;
BEGIN
  base_slug := lower(regexp_replace(therapist_name, '[^a-zA-Z0-9\s-]', '', 'g'));
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  final_slug := base_slug;
  
  WHILE EXISTS (SELECT 1 FROM therapists WHERE profile_slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$$;
```

### Triggers de Updated_at

```sql
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Aplicar em todas as tabelas com updated_at
CREATE TRIGGER update_therapists_updated_at
BEFORE UPDATE ON therapists
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- Repetir para outras tabelas...
```

---

## 6. EDGE FUNCTIONS

### `bootstrap-admin`
**Caminho**: `supabase/functions/bootstrap-admin/index.ts`
**verify_jwt**: false
**Função**: Criar primeiro admin do sistema

```typescript
interface BootstrapRequest {
  email: string;
  password: string;
  name: string;
  bootstrapToken: string;
}

// Valida token especial ADMIN_BOOTSTRAP_TOKEN
// Cria usuário no auth
// Cria therapist
// Vincula profile
// Adiciona role 'superuser'
// Cria subscription free
```

### `admin-users`
**verify_jwt**: true (padrão)
**Função**: API de gerenciamento de usuários pelo admin

Ações:
- `list`: Lista todos usuários com roles e nomes
- `create`: Cria novo terapeuta (auth + therapist + profile + role + subscription)
- `reset_password`: Atualiza senha de usuário
- `delete`: Desativa terapeuta e deleta usuário

### `mp_webhook`
**Caminho**: `supabase/functions/mp_webhook/index.ts`
**verify_jwt**: false
**Função**: Processa webhooks do Mercado Pago

Fluxo:
1. Valida assinatura do webhook via `MP_WEBHOOK_SECRET`
2. Busca detalhes do pagamento via MP API
3. Se pagamento aprovado:
   - Cria therapist
   - Cria usuário no auth com senha temporária
   - Vincula profile
   - Adiciona role 'therapist'
   - Cria subscription com plan_id do metadata
   - Envia email de boas-vindas

### `mp_checkout`
**verify_jwt**: false
**Função**: Cria preferência de pagamento no Mercado Pago

### `send-welcome-email`
**verify_jwt**: false
**Função**: Envia email de boas-vindas usando Resend
**Requer**: `RESEND_API_KEY`

### `send-invitation`
**verify_jwt**: false
**Função**: Envia convite para novo terapeuta

### `send-session-reminders`
**verify_jwt**: false
**Função**: Envia lembretes de sessões agendadas

### `send-subscription-reminders`
**verify_jwt**: false
**Função**: Envia lembretes de renovação de assinatura

### `send-trial-notifications`
**verify_jwt**: false
**Função**: Notifica fim de trial (3 dias antes)

### `analyze-clinical-notes`
**verify_jwt**: true
**Função**: Análise IA de notas clínicas usando Lovable AI

```typescript
// Verifica limite de IA via check_ai_analysis_limit
// Chama modelo IA (Gemini ou GPT)
// Registra uso via log_ai_usage
// Retorna análise
```

### `complete-therapist-profile`
**verify_jwt**: true (padrão)
**Função**: Finaliza perfil do terapeuta após onboarding

### `create-subscription`
**verify_jwt**: false
**Função**: Cria nova subscription para terapeuta

### `generate-receipt`
**verify_jwt**: true (padrão)
**Função**: Gera recibo de pagamento

### `admin-link-user`
**verify_jwt**: true (padrão)
**Função**: Vincula usuário existente a terapeuta

---

## 7. AUTENTICAÇÃO E AUTORIZAÇÃO

### Sistema de Auth

```typescript
// useAuth.tsx
interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  loading: boolean;
  isTherapist: boolean;
  isSuperuser: boolean;
  signInWithOtp: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}
```

### Fluxo de Auth
1. `onAuthStateChange` listener primeiro
2. `getSession()` para sessão existente
3. Quando user logado, buscar roles e therapist_id
4. Usar `setTimeout(0)` para evitar deadlock em callbacks

### Guards

**useAdminGuard**:
```typescript
// Redireciona para /dashboard se não for superuser
const { hasAccess, loading } = useAdminGuard();
```

**useSubscriptionGuard**:
```typescript
// Verifica subscription ativa e perfil completo
const { hasAccess, subscription, loading } = useSubscriptionGuard();
```

### Redirect Rules
- Usuários autenticados em `/` ou `/auth` → `/dashboard`
- Não-autenticados em rotas protegidas → `/auth`
- Superusers têm acesso a rotas `/admin/*`

---

## 8. ESTRUTURA DE ROTAS

```
/ - Landing page (redirect se autenticado)
/auth - Login/Signup (redirect se autenticado)
/auth/callback - Callback OAuth

/dashboard - Dashboard principal (protegido)
/agenda - Calendário de sessões
/pacientes - Lista de pacientes
/prontuario - Prontuários clínicos
/pacotes - Pacotes de sessões
/pagamentos - Gestão financeira
/metas - Metas e objetivos
/relatorios - Relatórios

/configuracoes - Configurações do perfil
/configuracoes/pagamento - Plano e pagamentos
/perfil-publico - Perfil público do terapeuta

/checkout - Página de checkout (público)
/checkout/success - Sucesso do pagamento

/admin - Dashboard admin (superuser only)
/admin/users - Gestão de usuários
/admin/plans - Gestão de planos
/admin/subscriptions - Gestão de assinaturas
/admin/analytics - Análises
/admin/trial-settings - Config de trial
/admin/payments - Gestão de pagamentos

/onboarding - Tour inicial
/onboarding/complete - Conclusão do onboarding

/:profileSlug - Perfil público por slug
```

---

## 9. COMPONENTES PRINCIPAIS

### Layout
- `AppLayout`: Layout principal com sidebar
- `Sidebar`: Menu lateral com navegação

### Dashboard
- `TrialBanner`: Banner de trial com countdown
- `SessionsChart`: Gráfico de sessões
- `FinancialChart`: Gráfico financeiro
- `PatientGrowthChart`: Crescimento de pacientes

### Agenda
- `CalendarView`: Visualização de calendário
- `EditSessionModal`: Modal de edição de sessão

### Pacientes
- `PatientSelector`: Seletor de paciente
- `PatientHeader`: Cabeçalho do paciente

### Prontuário
- `ClinicalAnalysisDialog`: Modal de análise IA (com gate de plano)

### Pagamentos
- `CheckoutButton`: Botão de checkout Mercado Pago
- `MarkAsPaidModal`: Marcar como pago
- `PartialPaymentModal`: Pagamento parcial
- `PaymentHistoryDialog`: Histórico de pagamentos
- `RenewPackageModal`: Renovação de pacote

### Admin
- `UserManagement`: Gerenciamento de usuários
- `EditTherapistModal`: Edição de terapeuta
- `DeleteTherapistModal`: Deleção de terapeuta
- `BulkActions`: Ações em massa
- `ExportImportData`: Export/import de dados

### Feature Gating
- `FeatureGate`: Bloqueia features por plano (uso estático)
- `FeatureGateDynamic`: Bloqueia features dinamicamente (busca plano do usuário)

### Onboarding
- `OnboardingTour`: Tour guiado com react-joyride

---

## 10. HOOKS CUSTOMIZADOS

### `useAuth`
Estado de autenticação global

### `useTherapist`
```typescript
const {
  therapist,
  subscription,
  loading,
  hasActiveSubscription,
  isProfileComplete,
  hasTherapistRole,
  missingSteps,
  refetch
} = useTherapist();
```

### `usePlanFeatures`
```typescript
const { plan, loading, refetch } = usePlanFeatures(planId);
```

### `useCurrentUserPlan`
```typescript
const { planFeatures, loading, refetch } = useCurrentUserPlan();
// Subscreve a mudanças em subscriptions via realtime
```

### `useAdminGuard`
Proteção de rotas admin

### `useSubscriptionGuard`
Verificação de subscription ativa

### `useTrialStatus`
```typescript
const {
  isInTrial,
  trialDaysRemaining,
  trialEndsAt,
  showTrialBanner,
  loading
} = useTrialStatus();
```

### `useAIAnalysisLimit`
```typescript
const {
  canUseAI,
  usage,
  limit,
  remaining,
  loading,
  refetch
} = useAIAnalysisLimit();
```

### `useDashboardStats`
Estatísticas do dashboard

### `usePatientData`
Dados de um paciente específico

### `usePatientPackages`
Pacotes de um paciente

### `useSystemSettings`
```typescript
const { settings, loading } = useSystemSettings();
// Busca trial_days e outras configs
```

---

## 11. SISTEMA DE DESIGN

### Cores Semânticas (index.css)
```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  
  --primary: 221.2 83.2% 53.3%;
  --primary-foreground: 210 40% 98%;
  
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;
  
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;
  
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 221.2 83.2% 53.3%;
  
  /* Gradientes personalizados */
  --gradient-hero: linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.8) 100%);
  --gradient-primary: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)));
}

.dark {
  /* Variações dark mode */
}
```

### Tailwind Config
```javascript
extend: {
  colors: {
    primary: 'hsl(var(--primary))',
    'primary-foreground': 'hsl(var(--primary-foreground))',
    // ... usar variáveis CSS
  },
  backgroundImage: {
    'gradient-hero': 'var(--gradient-hero)',
    'gradient-primary': 'var(--gradient-primary)',
  }
}
```

### Princípios
- **Sempre** usar variáveis semânticas, nunca cores diretas
- Todas as cores em HSL
- Suporte dark mode via classes .dark
- Componentes shadcn customizados com variantes

---

## 12. INTEGRAÇÃO MERCADO PAGO

### Configuração
**Secrets necessários**:
- `MP_ACCESS_TOKEN`: Token de acesso (sandbox ou prod)
- `MP_WEBHOOK_SECRET`: Secret para validar webhooks

### Fluxo de Pagamento
1. Landing → Checkout page
2. Usuário seleciona plano e preenche dados (nome, email, CPF)
3. Botão "Checkout" chama edge function `mp_checkout`
4. Edge function cria `preference` com metadata: `{plan_id, email, name, cpf}`
5. Redirect para Mercado Pago
6. Usuário paga
7. MP envia webhook para `mp_webhook` edge function
8. Webhook valida, cria conta, envia email
9. Redirect para `/checkout/success?external_reference=XXX`

### Webhook Signature
```typescript
// Validar usando x-signature e x-request-id headers
const isValid = verifyWebhookSignature(
  body,
  headers['x-signature'],
  headers['x-request-id'],
  MP_WEBHOOK_SECRET
);
```

### Sandbox vs Prod
- Campo `mp_sandbox` em therapists
- Admin pode alternar por terapeuta
- URLs diferentes: sandbox.mercadopago / mercadopago.com.br

---

## 13. NOTIFICAÇÕES E EMAILS

### Resend Integration
**Secret**: `RESEND_API_KEY`

**Templates**:
- Welcome email (novo terapeuta)
- Trial expiring (3 dias antes)
- Subscription reminder
- Session reminder (X horas antes)
- Payment confirmation

### Configurações por Terapeuta
Tabela `reminder_settings`:
- Email habilitado/desabilitado
- WhatsApp habilitado/desabilitado
- Horas antes da sessão
- Template customizado

### Admin Notification Settings
Tabela `admin_notification_settings`:
- Tipo de notificação
- Habilitado/desabilitado
- Dias antes
- Template de email

---

## 14. REGRAS DE NEGÓCIO CRÍTICAS

### 1. Trial Management
- Trial inicia quando therapist é criado
- `trial_started_at` = now()
- `trial_ends_at` = trial_started_at + trial_days
- Função: `calculate_trial_end(start_date)`

### 2. Subscription Status
- `trialing`: Em período de teste
- `active`: Pagamento confirmado, acesso completo
- `past_due`: Pagamento atrasado, ainda tem acesso (grace period)
- `canceled`: Cancelado, sem acesso
- `expired`: Trial expirado, sem pagamento

### 3. Feature Access
```typescript
// Verificar acesso a feature
const access = canAccessFeature(planFeatures, 'ai_analysis');
if (!access.allowed) {
  // Mostrar banner de upgrade
  // Link para /configuracoes/pagamento
}
```

### 4. AI Analysis Limits
- Verificar limite ANTES de análise
- Registrar uso APÓS análise bem-sucedida
- Limites são mensais (resetam no dia 1)
- -1 = ilimitado

### 5. Package Sessions
- Sessões marcadas como 'done' incrementam `sessions_used`
- Trigger automático gerencia contagem
- Validar se pacote ainda tem sessões disponíveis antes de agendar

### 6. Partial Payments
- Payment pode ter múltiplos partial_payments
- `paid_amount` = soma de partial_payments
- Status 'partial' quando paid_amount < amount
- Status 'paid' quando paid_amount >= amount

### 7. Profile Completion
Perfil completo requer:
- Nome preenchido
- Email preenchido
- Therapist ativo
- Subscription ativa (não expired/canceled)

---

## 15. ADMIN PANEL

### Funcionalidades
- **Users**: CRUD completo de terapeutas
- **Plans**: Criar/editar planos com feature flags
- **Subscriptions**: Atribuir/modificar planos de terapeutas
- **Trial Settings**: Configurar duração do trial globalmente
- **Analytics**: Métricas do sistema
- **Payments**: Visualizar todos os pagamentos

### Operações Críticas
- Criar terapeuta: Gera senha temporária, envia email
- Reset password: Admin pode definir nova senha manualmente
- Link user: Vincular auth.user existente a therapist
- Bulk operations: Ações em massa (ex: mudar plano de múltiplos users)

### Audit Log
Tabela `therapist_audit_log` registra:
- Quem fez a mudança (changed_by_user_id)
- O que mudou (changes JSONB)
- Valores antigos e novos
- Timestamp

---

## 16. VALIDAÇÕES E SEGURANÇA

### Input Validation
- CPF: Validação de dígitos verificadores (`lib/cpfValidator.ts`)
- Email: Formato válido
- Phone: Formato brasileiro
- Valores monetários: Sempre Numeric/Decimal no DB

### RLS Security
- NUNCA fazer queries sem RLS habilitado
- Usar `get_user_therapist_id()` para filtrar por terapeuta
- Usar `is_superuser()` para rotas admin
- Security Definer functions para evitar recursão

### Edge Function Security
- Validar JWT quando necessário (verify_jwt: true)
- CORS headers em funções públicas
- Validar payloads de entrada
- Não expor dados sensíveis em responses
- Rate limiting via Supabase

### Secrets Management
Nunca expor:
- Senhas de usuários
- Tokens de API (MP, Resend)
- Service role keys
- Webhook secrets

---

## 17. PERFORMANCE E OTIMIZAÇÃO

### Database Indexes
Criar índices em:
- `therapist_id` em todas as tabelas relacionadas
- `patient_id` em sessions, payments, clinical_notes
- `status` em sessions, payments, subscriptions
- `scheduled_at` em sessions
- `created_at` em tabelas de log
- `profile_slug` em therapists (UNIQUE)
- `email` em therapists

### Query Optimization
- Usar `select('*')` com parcimônia, buscar apenas campos necessários
- Joins eficientes: `select('*, therapists(*), patients(*)')`
- Filtrar no DB, não no frontend
- Pagination para listas grandes

### Realtime
- Habilitar realtime apenas em tabelas necessárias
- Frontend: Subscribe apenas a dados do próprio terapeuta
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE subscriptions;
```
```typescript
const channel = supabase
  .channel('subscriptions')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'subscriptions',
    filter: `therapist_id=eq.${therapistId}`
  }, handleChange)
  .subscribe();
```

### Frontend Performance
- React Query para cache de queries
- Debounce em inputs de busca
- Lazy loading de componentes pesados
- Memoização de cálculos complexos

---

## 18. TESTES E VALIDAÇÃO

### Checklist de Implementação

**Database**:
- [ ] Todas as tabelas criadas
- [ ] RLS habilitado em todas
- [ ] Policies corretas (therapist_id, superuser)
- [ ] Functions e triggers funcionando
- [ ] Indexes criados

**Auth**:
- [ ] Login com email/password funciona
- [ ] Login com Google funciona (se configurado)
- [ ] Redirect rules funcionam
- [ ] useAuth retorna roles corretos
- [ ] Guards impedem acesso não autorizado

**Trial**:
- [ ] Trial inicia ao criar conta
- [ ] Duração vem de system_settings
- [ ] Banner aparece no dashboard
- [ ] Notificação 3 dias antes

**Planos**:
- [ ] Planos aparecem na landing page (dados do DB)
- [ ] Feature gates funcionam
- [ ] AI limit é respeitado
- [ ] Upgrade prompt aparece quando necessário

**Pagamentos**:
- [ ] Checkout cria preferência MP
- [ ] Webhook cria conta automaticamente
- [ ] Email de boas-vindas é enviado
- [ ] Success page mostra dados corretos

**Admin**:
- [ ] Apenas superusers acessam /admin
- [ ] CRUD de usuários funciona
- [ ] Edição de planos funciona
- [ ] Atribuição de planos funciona
- [ ] Trial settings global funciona

**Features Core**:
- [ ] Dashboard mostra métricas corretas
- [ ] Agenda cria/edita sessões
- [ ] Pacientes CRUD completo
- [ ] Prontuário salva notas
- [ ] AI analysis funciona (com limit)
- [ ] Pacotes gerenciam sessões corretamente
- [ ] Pagamentos parciais funcionam

---

## 19. CONFIGURAÇÃO INICIAL

### 1. Criar Projeto Lovable
```
Nome: Control
Enable Cloud: Sim
```

### 2. Adicionar Secrets
Via Cloud UI ou tool:
- `ADMIN_BOOTSTRAP_TOKEN`: Token para criar primeiro admin
- `MP_ACCESS_TOKEN`: Token Mercado Pago
- `MP_WEBHOOK_SECRET`: Secret para webhooks
- `RESEND_API_KEY`: API key do Resend

### 3. Executar Migrations
Criar migration com todo o schema acima (tabelas, functions, triggers, RLS).

### 4. Popular Dados Iniciais

```sql
-- Planos padrão
INSERT INTO plans (name, description, price, billing_cycle, is_free, 
  ai_enabled, ai_monthly_limit, max_patients, active)
VALUES 
  ('Free', 'Plano gratuito', 0, 'monthly', true, true, 2, null, true),
  ('Essentials', 'Plano essencial', 29.90, 'monthly', false, true, 5, null, true),
  ('Professional', 'Plano profissional', 79.90, 'monthly', false, true, 50, null, true),
  ('Enterprise', 'Plano empresarial', 199.90, 'monthly', false, true, -1, null, true);

-- System settings
INSERT INTO system_settings (key, value, description)
VALUES ('trial_days', '{"value": 7}'::jsonb, 'Duração do trial em dias');
```

### 5. Criar Primeiro Admin
```bash
# Via edge function bootstrap-admin
POST /functions/v1/bootstrap-admin
{
  "email": "admin@control.app",
  "password": "senha_segura",
  "name": "Admin",
  "bootstrapToken": "<ADMIN_BOOTSTRAP_TOKEN>"
}
```

### 6. Configurar Mercado Pago
- Criar conta: https://www.mercadopago.com.br/developers
- Obter credenciais (sandbox para testes)
- Configurar webhook URL: `https://[seu-projeto].supabase.co/functions/v1/mp_webhook`
- Adicionar header `Authorization: Bearer <MP_WEBHOOK_SECRET>`

### 7. Configurar Resend
- Criar conta: https://resend.com
- Verificar domínio
- Criar API key
- Adicionar secret `RESEND_API_KEY`

---

## 20. PROMPT DE REPLICAÇÃO

Use este prompt em um novo chat Lovable:

```
Crie um sistema completo de gestão para terapeutas chamado "Control" com as seguintes especificações:

**MODELO DE NEGÓCIO**:
- Sistema 100% pago, sem registro público gratuito
- Acesso via trial de 7 dias (configurável via system_settings)
- Após trial, requer pagamento para continuar
- Landing page → Checkout → Mercado Pago → Criação automática de conta

**ARQUITETURA TÉCNICA**:
- React + TypeScript + Tailwind CSS + Supabase (via Lovable Cloud)
- Sistema de roles: 'superuser' e 'therapist' (tabela separada user_roles)
- Feature flags por plano (ai_enabled, ai_monthly_limit, max_patients, etc.)
- Planos: Free (2 IA/mês), Essentials (5), Professional (50), Enterprise (ilimitado)

**DIFERENCIAÇÃO DE PLANOS**:
CRÍTICO: Prontuário (clinical_notes) é acessível em TODOS os planos.
Apenas funcionalidades de IA são bloqueadas por plano.

**BANCO DE DADOS** (criar via migration):
Tabelas principais: therapists, profiles, user_roles, plans, subscriptions, patients, sessions, packages, payments, partial_payments, clinical_notes, ai_usage_logs, system_settings, documents, therapist_goals, notification_log, reminder_settings, payment_gateway_config, invitations, therapist_audit_log, admin_notification_settings.

Funções: has_role(), get_user_therapist_id(), is_superuser(), check_ai_analysis_limit(), log_ai_usage(), generate_profile_slug(), calculate_trial_end(), update_updated_at_column().

Triggers: manage_package_sessions_count, create_payment_for_package, update triggers para updated_at.

RLS Policies: Terapeutas acessam apenas próprios dados (via get_user_therapist_id()), superusers acessam tudo.

**EDGE FUNCTIONS**:
1. bootstrap-admin (verify_jwt: false): Criar primeiro admin
2. admin-users (verify_jwt: true): API admin de gestão de usuários
3. mp_webhook (verify_jwt: false): Processa webhooks Mercado Pago, cria contas automaticamente
4. mp_checkout (verify_jwt: false): Cria preferência de pagamento
5. send-welcome-email (verify_jwt: false): Envia email com Resend
6. send-trial-notifications (verify_jwt: false): Notifica 3 dias antes do fim do trial
7. analyze-clinical-notes (verify_jwt: true): Análise IA usando Lovable AI (verificar limite primeiro)
8. Outras: send-invitation, send-session-reminders, send-subscription-reminders, complete-therapist-profile, create-subscription, generate-receipt, admin-link-user

**AUTENTICAÇÃO**:
- useAuth context com session + user
- onAuthStateChange listener (sem async, usar setTimeout para chamadas adicionais)
- Roles e therapist_id carregados após login
- Guards: useAdminGuard, useSubscriptionGuard
- Redirects: autenticados em / ou /auth → /dashboard

**ROTAS**:
Públicas: /, /auth, /checkout, /checkout/success, /:profileSlug
Protegidas: /dashboard, /agenda, /pacientes, /prontuario, /pacotes, /pagamentos, /metas, /relatorios, /configuracoes, /onboarding
Admin only: /admin/*, requer superuser

**COMPONENTES CHAVE**:
- TrialBanner: Banner com countdown no dashboard
- FeatureGate/FeatureGateDynamic: Bloqueia features por plano
- ClinicalAnalysisDialog: Análise IA (com gate)
- CheckoutButton: Integração Mercado Pago
- UserManagement: Admin CRUD de usuários
- OnboardingTour: Tour com react-joyride

**HOOKS**:
- useAuth, useTherapist, usePlanFeatures, useCurrentUserPlan (com realtime), useTrialStatus, useAIAnalysisLimit, useAdminGuard, useSubscriptionGuard, useSystemSettings

**DESIGN SYSTEM**:
- Cores semânticas em index.css (primary, secondary, accent, etc.)
- Todas as cores HSL
- Usar variáveis, nunca cores diretas
- Gradientes: gradient-hero, gradient-primary
- Dark mode via .dark class
- Componentes shadcn customizados

**INTEGRAÇÃO MERCADO PAGO**:
Secrets: MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET
Fluxo: Checkout → mp_checkout cria preference com metadata (plan_id, email, name, cpf) → Pagamento → Webhook valida e cria conta → Email boas-vindas → Redirect success

**NOTIFICAÇÕES**:
Secret: RESEND_API_KEY
Templates: Welcome, trial expiring, subscription reminder, session reminder
Configurável por terapeuta (reminder_settings)

**REGRAS DE NEGÓCIO CRÍTICAS**:
1. Trial: trial_ends_at = trial_started_at + trial_days (de system_settings)
2. AI Limits: Verificar check_ai_analysis_limit() ANTES de análise, log_ai_usage() DEPOIS
3. Feature Access: canAccessFeature(plan, feature) → mostrar upgrade prompt se negado
4. Package Sessions: Trigger automático gerencia sessions_used ao marcar sessão como 'done'
5. Partial Payments: Múltiplos partial_payments, status 'partial' ou 'paid' baseado em soma

**LANDING PAGE**:
- Buscar planos do DB (não hardcode)
- Mostrar "Teste grátis por X dias" (X de system_settings.trial_days)
- Features dos planos de plans.features
- CTA → /checkout

**ADMIN PANEL** (superuser only):
- Users: CRUD terapeutas, reset password, link auth users
- Plans: Criar/editar com feature flags
- Subscriptions: Atribuir planos
- Trial Settings: Editar trial_days global
- Analytics: Métricas
- Audit log de mudanças

**SEGURANÇA**:
- RLS em todas as tabelas
- NUNCA queries diretas a auth.users
- Security Definer functions para evitar recursão RLS
- Validar CPF, email, phone
- Rate limiting via Supabase
- Secrets nunca expostos

**CONFIGURAÇÃO INICIAL**:
1. Criar secrets: ADMIN_BOOTSTRAP_TOKEN, MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET, RESEND_API_KEY
2. Executar migration completa
3. Popular plans e system_settings
4. Criar primeiro admin via bootstrap-admin
5. Configurar webhook no Mercado Pago

**DADOS INICIAIS**:
INSERT INTO plans: Free (2 IA), Essentials (5 IA), Professional (50 IA), Enterprise (ilimitado)
INSERT INTO system_settings: trial_days = 7

Implemente TODOS os recursos acima, com atenção especial para:
- Feature gating correto (Prontuário sempre acessível, só IA bloqueada)
- Trial system completo com banner e notificações
- Integração Mercado Pago end-to-end
- Admin panel funcional
- RLS security perfeito
- Design system consistente com variáveis semânticas

Use este documento como referência completa: [colar REPLICATION_GUIDE.md]
```

---

## 21. TROUBLESHOOTING COMUM

### "Cannot read therapist_id"
- Verificar se profile está vinculado corretamente
- Checar função get_user_therapist_id()
- Validar que user_id em profiles aponta para auth.uid()

### "AI limit not working"
- Verificar se check_ai_analysis_limit está sendo chamado
- Conferir plan_name correto passado para função
- Validar que log_ai_usage é chamado APÓS análise

### "Feature gate not blocking"
- Verificar se useCurrentUserPlan está retornando planFeatures correto
- Checar subscription.plan_id vinculado a plan correto
- Validar lógica de checkAccess() em FeatureGateDynamic

### "Webhook not creating account"
- Validar signature do webhook (MP_WEBHOOK_SECRET)
- Checar logs da edge function mp_webhook
- Confirmar metadata está vindo no payment

### "Trial not showing correctly"
- Verificar trial_started_at e trial_ends_at em therapists
- Checar system_settings.trial_days existe
- Validar useTrialStatus hook

### "RLS blocking legitimate access"
- Confirmar policies usam get_user_therapist_id() ou is_superuser()
- Verificar roles em user_roles
- Testar com service_role key (deve funcionar)

---

## RESUMO EXECUTIVO

Este documento descreve um **sistema SaaS completo de gestão clínica** com:
- **Modelo 100% pago** com trial configurável
- **Feature flags** granulares por plano
- **Integração Mercado Pago** com criação automática de contas
- **AI analysis** com limites por plano usando Lovable AI
- **Admin panel** robusto para gestão
- **Security-first**: RLS, roles separados, validation

**Complexidade**: Alta
**Tabelas**: 20+
**Edge Functions**: 12+
**Features**: Gestão de pacientes, sessões, pacotes, pagamentos, prontuários, análise IA, notificações, admin panel

**Tempo estimado de replicação**: 4-8 horas com assistência IA, dependendo de familiaridade com stack.

Este guia serve como especificação técnica completa para replicar o sistema em novo projeto Lovable.
