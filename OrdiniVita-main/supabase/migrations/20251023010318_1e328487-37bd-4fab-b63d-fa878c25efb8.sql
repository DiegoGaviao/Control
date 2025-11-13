-- Criar tabela de convites
CREATE TABLE public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id UUID REFERENCES public.therapists(id) ON DELETE CASCADE,
  email VARCHAR NOT NULL,
  token VARCHAR NOT NULL UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at TIMESTAMP WITH TIME ZONE,
  created_by_user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes para performance
CREATE INDEX idx_invitations_token ON public.invitations(token);
CREATE INDEX idx_invitations_email ON public.invitations(email);
CREATE INDEX idx_invitations_therapist_id ON public.invitations(therapist_id);

-- RLS policies
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Superusers podem ver todos os convites
CREATE POLICY "Superusers can view all invitations"
ON public.invitations
FOR SELECT
USING (has_role(auth.uid(), 'superuser'::app_role));

-- Superusers podem criar convites
CREATE POLICY "Superusers can create invitations"
ON public.invitations
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'superuser'::app_role));

-- Superusers podem atualizar convites
CREATE POLICY "Superusers can update invitations"
ON public.invitations
FOR UPDATE
USING (has_role(auth.uid(), 'superuser'::app_role));

-- Trigger para atualizar updated_at
CREATE TRIGGER update_invitations_updated_at
BEFORE UPDATE ON public.invitations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Adicionar comentários para documentação
COMMENT ON TABLE public.invitations IS 'Sistema de convites para onboarding de therapists';
COMMENT ON COLUMN public.invitations.token IS 'Token único para validação do link de convite';
COMMENT ON COLUMN public.invitations.expires_at IS 'Data de expiração do convite (padrão: 7 dias)';
COMMENT ON COLUMN public.invitations.accepted_at IS 'Data em que o therapist aceitou o convite e completou o onboarding';