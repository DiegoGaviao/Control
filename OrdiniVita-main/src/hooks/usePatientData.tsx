import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
  notes: string | null;
}

interface Session {
  id: string;
  scheduled_at: string;
  status: string;
  duration_minutes: number | null;
  amount: number;
  package_id: string | null;
}

interface Payment {
  id: string;
  amount: number;
  paid_amount: number | null;
  status: string;
  payment_method: string | null;
  expected_at: string;
  confirmed_at: string | null;
}

interface ClinicalNote {
  id: string;
  title: string | null;
  content: string;
  note_type: string | null;
  created_at: string;
}

interface Package {
  id: string;
  name: string;
  total_sessions: number;
  sessions_used: number;
  total_amount: number;
  active: boolean;
}

export function usePatientData(patientId: string) {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }

    const fetchPatientData = async () => {
      try {
        setLoading(true);

        // Fetch patient
        const { data: patientData, error: patientError } = await supabase
          .from('patients')
          .select('*')
          .eq('id', patientId)
          .single();

        if (patientError) throw patientError;
        setPatient(patientData);

        // Fetch sessions
        const { data: sessionsData, error: sessionsError } = await supabase
          .from('sessions')
          .select('*')
          .eq('patient_id', patientId)
          .order('scheduled_at', { ascending: false });

        if (sessionsError) throw sessionsError;
        setSessions(sessionsData || []);

        // Fetch payments
        const { data: paymentsData, error: paymentsError } = await supabase
          .from('payments')
          .select('*')
          .eq('patient_id', patientId)
          .order('expected_at', { ascending: false });

        if (paymentsError) throw paymentsError;
        setPayments(paymentsData || []);

        // Fetch clinical notes
        const { data: notesData, error: notesError } = await supabase
          .from('clinical_notes')
          .select('*')
          .eq('patient_id', patientId)
          .order('created_at', { ascending: false });

        if (notesError) throw notesError;
        setNotes(notesData || []);

        // Fetch packages
        const { data: packagesData, error: packagesError } = await supabase
          .from('packages')
          .select('*')
          .eq('patient_id', patientId)
          .order('created_at', { ascending: false });

        if (packagesError) throw packagesError;
        setPackages(packagesData || []);
      } catch (error) {
        console.error('Error fetching patient data:', error);
        toast.error('Erro ao carregar dados do paciente');
      } finally {
        setLoading(false);
      }
    };

    fetchPatientData();
  }, [patientId]);

  return {
    patient,
    sessions,
    payments,
    notes,
    packages,
    loading,
  };
}
