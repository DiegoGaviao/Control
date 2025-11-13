-- Add foreign key relationships for clinical_notes table
ALTER TABLE public.clinical_notes
ADD CONSTRAINT clinical_notes_patient_id_fkey 
FOREIGN KEY (patient_id) 
REFERENCES public.patients(id) 
ON DELETE CASCADE;

ALTER TABLE public.clinical_notes
ADD CONSTRAINT clinical_notes_therapist_id_fkey 
FOREIGN KEY (therapist_id) 
REFERENCES public.therapists(id) 
ON DELETE CASCADE;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_clinical_notes_patient_id ON public.clinical_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_therapist_id ON public.clinical_notes(therapist_id);