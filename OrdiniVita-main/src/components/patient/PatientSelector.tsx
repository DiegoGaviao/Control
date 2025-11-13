import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { User } from 'lucide-react';

interface Patient {
  id: string;
  name: string;
  email: string | null;
}

interface PatientSelectorProps {
  patients: Patient[];
  selectedPatientId: string | null;
  onPatientChange: (patientId: string) => void;
  disabled?: boolean;
}

export function PatientSelector({ 
  patients, 
  selectedPatientId, 
  onPatientChange,
  disabled = false 
}: PatientSelectorProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="patient-selector" className="flex items-center gap-2">
        <User className="h-4 w-4" />
        Selecionar Paciente
      </Label>
      <Select
        value={selectedPatientId || ''}
        onValueChange={onPatientChange}
        disabled={disabled}
      >
        <SelectTrigger id="patient-selector" className="w-full">
          <SelectValue placeholder="Selecione um paciente..." />
        </SelectTrigger>
        <SelectContent>
          {patients.length === 0 ? (
            <div className="p-2 text-sm text-muted-foreground text-center">
              Nenhum paciente encontrado
            </div>
          ) : (
            patients.map((patient) => (
              <SelectItem key={patient.id} value={patient.id}>
                <div className="flex flex-col">
                  <span className="font-medium">{patient.name}</span>
                  {patient.email && (
                    <span className="text-xs text-muted-foreground">{patient.email}</span>
                  )}
                </div>
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
