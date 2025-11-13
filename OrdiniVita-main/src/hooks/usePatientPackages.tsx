import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Package {
  id: string;
  name: string;
  total_sessions: number;
  sessions_used: number;
  total_amount: number;
  active: boolean;
}

export function usePatientPackages(patientId: string | null) {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!patientId) {
      setPackages([]);
      return;
    }

    const fetchPackages = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('packages')
          .select('*')
          .eq('patient_id', patientId)
          .eq('active', true)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setPackages(data || []);
      } catch (error) {
        console.error('Error fetching patient packages:', error);
        toast.error('Erro ao carregar pacotes do paciente');
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, [patientId]);

  const getAvailablePackages = () => {
    return packages.filter(pkg => pkg.sessions_used < pkg.total_sessions);
  };

  return {
    packages,
    availablePackages: getAvailablePackages(),
    loading,
  };
}
