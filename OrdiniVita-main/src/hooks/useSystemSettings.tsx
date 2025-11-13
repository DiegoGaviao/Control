import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SystemSettings {
  trial_days: number;
  trial_plan_id: string;
  loading: boolean;
}

export function useSystemSettings(): SystemSettings {
  const [settings, setSettings] = useState<SystemSettings>({
    trial_days: 7, // default
    trial_plan_id: '',
    loading: true,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .in('key', ['trial_days', 'trial_plan_id']);

      if (error) throw error;

      const settingsMap: any = {
        trial_days: 7,
        trial_plan_id: '',
      };

      data?.forEach((setting: any) => {
        if (setting.key === 'trial_days') {
          settingsMap.trial_days = parseInt(setting.value?.value || '7');
        } else if (setting.key === 'trial_plan_id') {
          settingsMap.trial_plan_id = setting.value?.value || '';
        }
      });

      setSettings({
        ...settingsMap,
        loading: false,
      });
    } catch (error: any) {
      console.error('Erro ao buscar configurações do sistema:', error);
      setSettings(prev => ({ ...prev, loading: false }));
    }
  };

  return settings;
}
