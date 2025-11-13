import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Calendar as CalendarIcon, Clock, CheckCircle, XCircle, Ban, Calendar, Edit, Package as PackageIcon, Filter, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { usePatientPackages } from '@/hooks/usePatientPackages';
import { EditSessionModal } from '@/components/agenda/EditSessionModal';
import { CalendarView } from '@/components/agenda/CalendarView';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { localToUTC, dateKeyInAppTz, formatDateKeyInAppTz } from '@/lib/timezone';

interface Session {
  id: string;
  patient_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: 'scheduled' | 'done' | 'no_show' | 'canceled';
  amount: number;
  notes: string | null;
  package_id: string | null;
  patients: { name: string };
  packages?: { name: string } | null;
}

interface Patient {
  id: string;
  name: string;
}

const statusConfig = {
  scheduled: { label: 'Agendada', color: 'bg-primary', icon: CalendarIcon },
  done: { label: 'Concluída', color: 'bg-success', icon: CheckCircle },
  no_show: { label: 'Faltou', color: 'bg-warning', icon: Ban },
  canceled: { label: 'Cancelada', color: 'bg-destructive', icon: XCircle },
};

export default function Agenda() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week');
  const [rescheduleSession, setRescheduleSession] = useState<Session | null>(null);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [patientFilter, setPatientFilter] = useState<string>('all');
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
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
    fetchSessions();
    fetchPatients();
  }, [user]);

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          patients(name),
          packages(name)
        `)
        .order('scheduled_at', { ascending: true });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast.error('Erro ao carregar agenda');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('id, name')
        .eq('active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      setPatients(data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.therapist_id) {
        toast.error('Terapeuta não encontrado');
        return;
      }

      // Check for time conflicts
      const { data: conflicts } = await supabase
        .from('sessions')
        .select('id')
        .eq('scheduled_at', localToUTC(formData.scheduled_at))
        .neq('status', 'canceled');

      if (conflicts && conflicts.length > 0) {
        toast.error('Já existe uma sessão agendada para este horário');
        return;
      }

      const { error } = await supabase
        .from('sessions')
        .insert([{
          therapist_id: profile.therapist_id,
          patient_id: formData.patient_id,
          scheduled_at: localToUTC(formData.scheduled_at),
          duration_minutes: formData.duration_minutes,
          amount: formData.amount,
          notes: formData.notes || null,
          package_id: formData.package_id || null,
          status: 'scheduled',
        }]);

      if (error) throw error;
      toast.success('Sessão agendada com sucesso!');
      setIsDialogOpen(false);
      resetForm();
      fetchSessions();
    } catch (error) {
      console.error('Error creating session:', error);
      toast.error('Erro ao agendar sessão');
    }
  };

  const updateStatus = async (id: string, status: Session['status']) => {
    try {
      // Validação temporal para conclusão
      if (status === 'done') {
        const session = sessions.find(s => s.id === id);
        if (session && new Date(session.scheduled_at) > new Date()) {
          toast.error('Não é possível concluir uma sessão futura');
          return;
        }
      }

      const { error } = await supabase
        .from('sessions')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      toast.success('Status atualizado!');
      fetchSessions();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleSession) return;

    try {
      const { error } = await supabase
        .from('sessions')
        .update({
          scheduled_at: localToUTC(formData.scheduled_at),
          status: 'scheduled',
        })
        .eq('id', rescheduleSession.id);

      if (error) throw error;
      toast.success('Sessão remarcada!');
      setRescheduleSession(null);
      resetForm();
      fetchSessions();
    } catch (error) {
      console.error('Error rescheduling session:', error);
      toast.error('Erro ao remarcar sessão');
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      scheduled_at: '',
      duration_minutes: 50,
      amount: 0,
      notes: '',
      package_id: '',
    });
    setRescheduleSession(null);
  };

  const handleDelete = async () => {
    if (!deletingSessionId) return;
    
    try {
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('id', deletingSessionId);

      if (error) throw error;
      toast.success('Sessão deletada com sucesso!');
      setDeletingSessionId(null);
      fetchSessions();
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Erro ao deletar sessão');
    }
  };

  // Filter sessions by patient
  const filteredSessions = patientFilter === 'all' 
    ? sessions 
    : sessions.filter(s => s.patient_id === patientFilter);

  const groupedSessions = filteredSessions.reduce((acc, session) => {
    const dateKey = dateKeyInAppTz(session.scheduled_at);
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(session);
    return acc;
  }, {} as Record<string, Session[]>);

  if (loading) {
    return <div className="flex justify-center py-20">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">Agenda</h1>
          <div className="flex gap-2">
          <div className="flex gap-1 border rounded-lg p-1">
            <Button
              variant={viewMode === 'day' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('day')}
            >
              Dia
            </Button>
            <Button
              variant={viewMode === 'week' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('week')}
            >
              Semana
            </Button>
            <Button
              variant={viewMode === 'month' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('month')}
            >
              Mês
            </Button>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nova Sessão
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Agendar Sessão</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Paciente *</Label>
                  <Select
                    value={formData.patient_id}
                    onValueChange={(value) => setFormData({ ...formData, patient_id: value })}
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
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Data *</Label>
                    <Input
                      type="date"
                      value={formData.scheduled_at.split('T')[0] || ''}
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
                        const date = formData.scheduled_at.split('T')[0] || new Date().toISOString().split('T')[0];
                        setFormData({ ...formData, scheduled_at: `${date}T${value}` });
                      }}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {Array.from({ length: 65 }, (_, i) => {
                          const hour = Math.floor(i / 4) + 6;
                          const minute = (i % 4) * 15;
                          if (hour > 22 || (hour === 22 && minute > 0)) return null;
                          const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                          return (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          );
                        }).filter(Boolean)}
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
                      {availablePackages.map((pkg) => {
                        const isFinished = pkg.sessions_used >= pkg.total_sessions;
                        return (
                          <SelectItem 
                            key={pkg.id} 
                            value={pkg.id}
                            className={isFinished ? 'bg-muted/50' : 'bg-success/5'}
                          >
                            <div className="flex items-center gap-2">
                              <PackageIcon className="h-4 w-4" />
                              <span>{pkg.name}</span>
                              <Badge variant={isFinished ? 'secondary' : 'default'} className="ml-2">
                                {isFinished ? 'Finalizado' : 'Em Andamento'}
                              </Badge>
                              <Badge variant="outline" className="ml-1">
                                {pkg.sessions_used}/{pkg.total_sessions}
                              </Badge>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {selectedPackage && (
                    <p className="text-sm text-success mt-1">
                      ✓ {selectedPackage.total_sessions - selectedPackage.sessions_used} sessões restantes
                    </p>
                  )}
                </div>
                <div>
                  <Label>Duração (minutos)</Label>
                  <Input
                    type="number"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Observações</Label>
                  <Textarea
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">Agendar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        </div>

        {/* Patient Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={patientFilter} onValueChange={setPatientFilter}>
            <SelectTrigger className="w-[250px]">
              <SelectValue placeholder="Filtrar por paciente" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os pacientes</SelectItem>
              {patients.map((patient) => (
                <SelectItem key={patient.id} value={patient.id}>
                  {patient.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {patientFilter !== 'all' && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setPatientFilter('all')}
            >
              Limpar filtro
            </Button>
          )}
        </div>
      </div>

      {/* Tabs for List and Calendar View */}
      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">Lista</TabsTrigger>
          <TabsTrigger value="calendar">Calendário</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-6">
          {/* Sessions grouped by date */}

      {/* Dialog de Remarcação */}
      <Dialog open={!!rescheduleSession} onOpenChange={() => setRescheduleSession(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remarcar Sessão</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReschedule} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Nova Data *</Label>
                <Input
                  type="date"
                  value={formData.scheduled_at.split('T')[0] || ''}
                  onChange={(e) => {
                    const time = formData.scheduled_at.split('T')[1] || '09:00';
                    setFormData({ ...formData, scheduled_at: `${e.target.value}T${time}` });
                  }}
                  required
                />
              </div>
              <div>
                <Label>Novo Horário *</Label>
                <Select
                  value={formData.scheduled_at.split('T')[1]?.substring(0, 5) || ''}
                  onValueChange={(value) => {
                    const date = formData.scheduled_at.split('T')[0] || new Date().toISOString().split('T')[0];
                    setFormData({ ...formData, scheduled_at: `${date}T${value}` });
                  }}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                        {Array.from({ length: 65 }, (_, i) => {
                          const hour = Math.floor(i / 4) + 6;
                          const minute = (i % 4) * 15;
                          if (hour > 22 || (hour === 22 && minute > 0)) return null;
                          const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                          return (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          );
                        }).filter(Boolean)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setRescheduleSession(null)}>
                Cancelar
              </Button>
              <Button type="submit">Confirmar Remarcação</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Session Modal */}
      <EditSessionModal
        session={editingSession}
        patients={patients}
        onClose={() => setEditingSession(null)}
        onSuccess={fetchSessions}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingSessionId} onOpenChange={() => setDeletingSessionId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Tem certeza que deseja deletar esta sessão? Esta ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingSessionId(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Deletar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="space-y-4">
        {Object.keys(groupedSessions).length === 0 ? (
          <Card>
            <CardContent className="text-center py-12 text-muted-foreground">
              Nenhuma sessão agendada
            </CardContent>
          </Card>
        ) : (
          Object.entries(groupedSessions).map(([date, daySessions]) => (
            <Card key={date}>
              <CardHeader>
                <CardTitle className="text-lg">
                  {formatDateKeyInAppTz(date)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {daySessions.map((session) => {
                  const StatusIcon = statusConfig[session.status].icon;
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${statusConfig[session.status].color}/10`}>
                            <StatusIcon className={`h-4 w-4 ${statusConfig[session.status].color.replace('bg-', 'text-')}`} />
                          </div>
                          <div>
                            <p className="font-medium">{session.patients.name}</p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {format(new Date(session.scheduled_at), 'HH:mm')}
                              </span>
                              <span>{session.duration_minutes} min</span>
                              <span>R$ {session.amount.toFixed(2)}</span>
                            </div>
                            {session.package_id && session.packages && (
                              <div className="mt-1">
                                <Badge variant="outline" className="text-xs">
                                  <PackageIcon className="h-3 w-3 mr-1" />
                                  {session.packages.name}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                       <div className="flex items-center gap-2">
                         <Badge variant="outline">{statusConfig[session.status].label}</Badge>
                         <Button
                           size="sm"
                           variant="ghost"
                           onClick={() => setEditingSession(session)}
                           className="border border-muted hover:bg-accent"
                         >
                           <Edit className="h-4 w-4" />
                         </Button>
                         <Button
                           size="sm"
                           variant="ghost"
                           onClick={() => setDeletingSessionId(session.id)}
                           className="border border-destructive text-destructive hover:bg-destructive hover:text-white"
                         >
                           <Trash2 className="h-4 w-4" />
                         </Button>
                        {session.status === 'scheduled' && (
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(session.id, 'done')}
                              disabled={new Date(session.scheduled_at) > new Date()}
                              title={new Date(session.scheduled_at) > new Date() ? 'Só é possível concluir sessões que já ocorreram' : 'Marcar como concluída'}
                              className="bg-success/10 text-success hover:bg-success hover:text-white border-success disabled:opacity-50"
                            >
                              Concluir
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(session.id, 'canceled')}
                              className="border-destructive text-destructive hover:bg-destructive hover:text-white"
                            >
                              Cancelar
                            </Button>
                          </div>
                        )}
                        {(session.status === 'canceled' || session.status === 'no_show') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRescheduleSession(session);
                              setFormData({
                                ...formData,
                                patient_id: session.patient_id,
                                scheduled_at: '',
                              });
                            }}
                            className="border-primary text-primary hover:bg-primary hover:text-white"
                          >
                            <Calendar className="h-4 w-4 mr-1" />
                            Remarcar
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))
        )}
      </div>
        </TabsContent>

        <TabsContent value="calendar">
          <CalendarView sessions={sessions} />
        </TabsContent>
      </Tabs>
    </div>
  );
}