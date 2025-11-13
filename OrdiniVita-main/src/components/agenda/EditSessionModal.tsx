import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePatientPackages } from '@/hooks/usePatientPackages';
import { Badge } from '@/components/ui/badge';
import { Package } from 'lucide-react';
import { localToUTC, utcToLocal } from '@/lib/timezone';

interface Session {
  id: string;
  patient_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  amount: number;
  notes: string | null;
  package_id: string | null;
  patients: { name: string };
}

interface Patient {
  id: string;
  name: string;
}

interface EditSessionModalProps {
  session: Session | null;
  patients: Patient[];
  onClose: () => void;
  onSuccess: () => void;
}

export function EditSessionModal({ session, patients, onClose, onSuccess }: EditSessionModalProps) {
  const [formData, setFormData] = useState({
    patient_id: '',
    scheduled_at: '',
    duration_minutes: 50,
    amount: 0,
    notes: '',
    package_id: '',
  });

  const { availablePackages, loading: packagesLoading } = usePatientPackages(formData.patient_id);
  const selectedPackage = availablePackages.find(pkg => pkg.id === formData.package_id);

  useEffect(() => {
    if (session) {
      setFormData({
        patient_id: session.patient_id,
        scheduled_at: utcToLocal(session.scheduled_at),
        duration_minutes: session.duration_minutes,
        amount: session.amount,
        notes: session.notes || '',
        package_id: session.package_id || '',
      });
    }
  }, [session]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    try {
      // Check if time is available (excluding current session)
      const { data: conflicts } = await supabase
        .from('sessions')
        .select('id')
        .eq('scheduled_at', localToUTC(formData.scheduled_at))
        .neq('id', session.id)
        .neq('status', 'canceled');

      if (conflicts && conflicts.length > 0) {
        toast.error('Já existe uma sessão agendada para este horário');
        return;
      }

      const { error } = await supabase
        .from('sessions')
        .update({
          patient_id: formData.patient_id,
          scheduled_at: localToUTC(formData.scheduled_at),
          duration_minutes: formData.duration_minutes,
          amount: formData.amount,
          notes: formData.notes || null,
          package_id: formData.package_id || null,
        })
        .eq('id', session.id);

      if (error) throw error;

      toast.success('Sessão atualizada com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error updating session:', error);
      toast.error('Erro ao atualizar sessão');
    }
  };

  const generateTimeSlots = (): string[] => {
    const slots: string[] = [];
    for (let hour = 6; hour <= 22; hour++) {
      ['00', '15', '30', '45'].forEach(minute => {
        if (hour === 22 && minute !== '00') return;
        slots.push(`${hour.toString().padStart(2, '0')}:${minute}`);
      });
    }
    return slots;
  };

  if (!session) return null;

  return (
    <Dialog open={!!session} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Sessão</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Paciente *</Label>
            <Select
              value={formData.patient_id}
              onValueChange={(value) => {
                setFormData({ ...formData, patient_id: value, package_id: '' });
              }}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o paciente" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((patient) => (
                  <SelectItem key={patient.id} value={patient.id}>
                    {patient.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Data *</Label>
              <Input
                type="date"
                value={formData.scheduled_at.split('T')[0]}
                onChange={(e) => {
                  const time = formData.scheduled_at.split('T')[1] || '09:00';
                  setFormData({ ...formData, scheduled_at: `${e.target.value}T${time}` });
                }}
                required
              />
            </div>
            <div>
              <Label>Horário *</Label>
              <Select
                value={formData.scheduled_at.split('T')[1]?.substring(0, 5) || ''}
                onValueChange={(value) => {
                  const date = formData.scheduled_at.split('T')[0];
                  setFormData({ ...formData, scheduled_at: `${date}T${value}` });
                }}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {generateTimeSlots().map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Pacote (opcional)</Label>
            <Select
              value={formData.package_id || 'none'}
              onValueChange={(value) => setFormData({ ...formData, package_id: value === 'none' ? '' : value })}
              disabled={!formData.patient_id || packagesLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  !formData.patient_id 
                    ? "Selecione um paciente primeiro" 
                    : packagesLoading 
                    ? "Carregando pacotes..."
                    : "Selecione um pacote (opcional)"
                } />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem pacote</SelectItem>
                {availablePackages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      <span>{pkg.name}</span>
                      <Badge variant="outline" className="ml-2">
                        {pkg.sessions_used}/{pkg.total_sessions}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPackage && (
              <p className="text-sm text-success mt-1">
                ✓ {selectedPackage.total_sessions - selectedPackage.sessions_used} sessões restantes
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Duração (minutos)</Label>
              <Input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                min={15}
              />
            </div>
            <div>
              <Label>Valor (R$)</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                min={0}
              />
            </div>
          </div>

          <div>
            <Label>Observações</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              placeholder="Adicione observações sobre a sessão..."
            />
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Alterações</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
