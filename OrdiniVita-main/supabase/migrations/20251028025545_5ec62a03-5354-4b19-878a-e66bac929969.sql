-- Limpar todos os dados de pacientes e relacionamentos
-- Ordem: notas clínicas, documentos, pagamentos, sessões, pacotes, pacientes

DELETE FROM public.clinical_notes;
DELETE FROM public.documents WHERE patient_id IS NOT NULL;
DELETE FROM public.payments;
DELETE FROM public.sessions;
DELETE FROM public.packages;
DELETE FROM public.patients;