-- Prontuário/Anamnese
CREATE TABLE IF NOT EXISTS public.clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL,
  patient_id UUID NOT NULL,
  session_id UUID,
  note_type VARCHAR(50) DEFAULT 'session_note',
  title VARCHAR(255),
  content TEXT NOT NULL,
  is_private BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Metas mensais do terapeuta
CREATE TABLE IF NOT EXISTS public.therapist_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL,
  month DATE NOT NULL,
  revenue_goal NUMERIC(10,2),
  sessions_goal INTEGER,
  new_patients_goal INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(therapist_id, month)
);

-- Documentos/Contratos
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL,
  patient_id UUID,
  document_type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  file_url TEXT,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lembretes automáticos
CREATE TABLE IF NOT EXISTS public.reminder_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL UNIQUE,
  email_enabled BOOLEAN DEFAULT true,
  whatsapp_enabled BOOLEAN DEFAULT false,
  hours_before INTEGER DEFAULT 24,
  custom_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log de notificações enviadas
CREATE TABLE IF NOT EXISTS public.notification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID NOT NULL,
  patient_id UUID,
  session_id UUID,
  notification_type VARCHAR(50) NOT NULL,
  channel VARCHAR(20) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.therapist_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies para clinical_notes
CREATE POLICY "Therapists can manage own clinical notes"
ON public.clinical_notes FOR ALL
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

-- RLS Policies para therapist_goals
CREATE POLICY "Therapists can manage own goals"
ON public.therapist_goals FOR ALL
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

-- RLS Policies para documents
CREATE POLICY "Therapists can manage own documents"
ON public.documents FOR ALL
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

-- RLS Policies para reminder_settings
CREATE POLICY "Therapists can manage own reminder settings"
ON public.reminder_settings FOR ALL
USING (therapist_id = get_user_therapist_id())
WITH CHECK (therapist_id = get_user_therapist_id());

-- RLS Policies para notification_log
CREATE POLICY "Therapists can view own notification log"
ON public.notification_log FOR SELECT
USING (therapist_id = get_user_therapist_id());

-- Triggers para updated_at
CREATE TRIGGER update_clinical_notes_updated_at
BEFORE UPDATE ON public.clinical_notes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_therapist_goals_updated_at
BEFORE UPDATE ON public.therapist_goals
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reminder_settings_updated_at
BEFORE UPDATE ON public.reminder_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Índices para performance
CREATE INDEX idx_clinical_notes_therapist ON public.clinical_notes(therapist_id);
CREATE INDEX idx_clinical_notes_patient ON public.clinical_notes(patient_id);
CREATE INDEX idx_clinical_notes_session ON public.clinical_notes(session_id);
CREATE INDEX idx_therapist_goals_therapist_month ON public.therapist_goals(therapist_id, month);
CREATE INDEX idx_documents_therapist ON public.documents(therapist_id);
CREATE INDEX idx_documents_patient ON public.documents(patient_id);
CREATE INDEX idx_notification_log_therapist ON public.notification_log(therapist_id);
CREATE INDEX idx_notification_log_session ON public.notification_log(session_id);