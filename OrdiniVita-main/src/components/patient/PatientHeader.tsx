import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mail, Phone, Calendar, DollarSign, CheckCircle2, AlertCircle } from 'lucide-react';

interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
}

interface PatientHeaderProps {
  patient: Patient;
  stats: {
    sessionsCompleted: number;
    sessionsScheduled: number;
    totalPaid: number;
    pendingPayments: number;
  };
}

export function PatientHeader({ patient, stats }: PatientHeaderProps) {
  const initials = patient.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className="shadow-card">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Avatar and Basic Info */}
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border-2 border-primary">
              <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-foreground">{patient.name}</h2>
                <Badge variant={patient.active ? 'default' : 'secondary'}>
                  {patient.active ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>
              
              <div className="space-y-1">
                {patient.email && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{patient.email}</span>
                  </div>
                )}
                {patient.phone && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>{patient.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 md:ml-auto">
            <div className="bg-gradient-to-br from-success/10 to-success/5 rounded-lg p-4 border border-success/20">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span className="text-xs font-medium text-muted-foreground">Realizadas</span>
              </div>
              <p className="text-2xl font-bold text-success">{stats.sessionsCompleted}</p>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-4 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="text-xs font-medium text-muted-foreground">Agendadas</span>
              </div>
              <p className="text-2xl font-bold text-primary">{stats.sessionsScheduled}</p>
            </div>

            <div className="bg-gradient-to-br from-accent/10 to-accent/5 rounded-lg p-4 border border-accent/20">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-4 w-4 text-accent" />
                <span className="text-xs font-medium text-muted-foreground">Total Pago</span>
              </div>
              <p className="text-lg font-bold text-accent">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(stats.totalPaid)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-warning/10 to-warning/5 rounded-lg p-4 border border-warning/20">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-warning" />
                <span className="text-xs font-medium text-muted-foreground">Pagamentos Pendentes</span>
              </div>
              <p className="text-2xl font-bold text-warning">{stats.pendingPayments}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
