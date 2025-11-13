import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, DollarSign, FileText, Package, ClipboardList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { PatientHeader } from '@/components/patient/PatientHeader';
import { usePatientData } from '@/hooks/usePatientData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarView } from '@/components/agenda/CalendarView';

export default function PatientDashboard() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { patient, sessions, payments, notes, packages, loading } = usePatientData(patientId || '');

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Paciente não encontrado</p>
        <Button className="mt-4" onClick={() => navigate('/pacientes')}>
          Voltar para Pacientes
        </Button>
      </div>
    );
  }

  const completedSessions = sessions.filter(s => s.status === 'done').length;
  const scheduledSessions = sessions.filter(s => s.status === 'scheduled').length;
  const totalPaid = payments
    .filter(p => p.status === 'confirmed')
    .reduce((sum, p) => sum + Number(p.paid_amount || p.amount), 0);
  const pendingPayments = payments.filter(p => p.status === 'expected').length;

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" onClick={() => navigate('/pacientes')}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Voltar para Pacientes
      </Button>

      {/* Patient Header with Quick Stats */}
      <PatientHeader
        patient={patient}
        stats={{
          sessionsCompleted: completedSessions,
          sessionsScheduled: scheduledSessions,
          totalPaid,
          pendingPayments,
        }}
      />

      {/* Tabs Navigation */}
      <Tabs defaultValue="prontuario" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="prontuario">
            <FileText className="h-4 w-4 mr-2" />
            Prontuário
          </TabsTrigger>
          <TabsTrigger value="sessoes">
            <ClipboardList className="h-4 w-4 mr-2" />
            Sessões
          </TabsTrigger>
          <TabsTrigger value="pagamentos">
            <DollarSign className="h-4 w-4 mr-2" />
            Pagamentos
          </TabsTrigger>
          <TabsTrigger value="pacotes">
            <Package className="h-4 w-4 mr-2" />
            Pacotes
          </TabsTrigger>
          <TabsTrigger value="calendario">
            <Calendar className="h-4 w-4 mr-2" />
            Calendário
          </TabsTrigger>
        </TabsList>

        {/* Prontuário Tab - Timeline */}
        <TabsContent value="prontuario" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold">Prontuário Cronológico</h2>
            <Link to={`/prontuario/${patientId}`}>
              <Button>Nova Anotação</Button>
            </Link>
          </div>
          
          {notes.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                Nenhuma anotação encontrada
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {notes.map((note) => (
                <Card key={note.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-lg">{note.title || 'Sem título'}</h3>
                        <Badge variant="outline" className="mt-1">
                          {note.note_type || 'session_note'}
                        </Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(note.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                      </span>
                    </div>
                    <p className="text-muted-foreground whitespace-pre-wrap mt-4">
                      {note.content}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Sessões Tab */}
        <TabsContent value="sessoes" className="space-y-4">
          <h2 className="text-2xl font-bold">Histórico de Sessões</h2>
          
          {/* Session Stats */}
          <div className="grid grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Concluídas</p>
                <p className="text-2xl font-bold text-success">{completedSessions}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Agendadas</p>
                <p className="text-2xl font-bold text-primary">{scheduledSessions}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Canceladas</p>
                <p className="text-2xl font-bold text-destructive">
                  {sessions.filter(s => s.status === 'cancelled').length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Frequência</p>
                <p className="text-2xl font-bold text-accent">
                  {sessions.length > 0 ? Math.round((completedSessions / sessions.length) * 100) : 0}%
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Sessions Table */}
          <Card>
            <CardContent className="p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pacote</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        Nenhuma sessão encontrada
                      </TableCell>
                    </TableRow>
                  ) : (
                    sessions.map((session) => {
                      const sessionPackage = packages.find(pkg => pkg.id === session.package_id);
                      
                      return (
                        <TableRow key={session.id}>
                          <TableCell>
                            {format(new Date(session.scheduled_at), "dd/MM/yyyy 'às' HH:mm")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                session.status === 'done'
                                  ? 'default'
                                  : session.status === 'cancelled'
                                  ? 'destructive'
                                  : 'secondary'
                              }
                            >
                              {session.status === 'done'
                                ? 'Concluída'
                                : session.status === 'cancelled'
                                ? 'Cancelada'
                                : 'Agendada'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {sessionPackage ? sessionPackage.name : '-'}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pagamentos Tab */}
        <TabsContent value="pagamentos" className="space-y-4">
          <h2 className="text-2xl font-bold">Histórico de Pagamentos</h2>
          
          {/* Payment Summary */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Pago</p>
                <p className="text-2xl font-bold text-success">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(totalPaid)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Pendente</p>
                <p className="text-2xl font-bold text-warning">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(
                    payments
                      .filter(p => p.status === 'expected')
                      .reduce((sum, p) => sum + Number(p.amount), 0)
                  )}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Próximo Vencimento</p>
                <p className="text-lg font-bold text-foreground">
                  {payments.filter(p => p.status === 'expected').length > 0
                    ? format(
                        new Date(
                          payments
                            .filter(p => p.status === 'expected')
                            .sort((a, b) => new Date(a.expected_at).getTime() - new Date(b.expected_at).getTime())[0]
                            .expected_at
                        ),
                        'dd/MM/yyyy'
                      )
                    : 'N/A'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Payments Table */}
          <Card>
            <CardContent className="p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data Esperada</TableHead>
                    <TableHead>Data Paga</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Método</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        Nenhum pagamento encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>{format(new Date(payment.expected_at), 'dd/MM/yyyy')}</TableCell>
                        <TableCell>
                          {payment.confirmed_at
                            ? format(new Date(payment.confirmed_at), 'dd/MM/yyyy')
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(Number(payment.paid_amount || payment.amount))}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              payment.status === 'confirmed'
                                ? 'default'
                                : payment.status === 'cancelled'
                                ? 'destructive'
                                : 'secondary'
                            }
                          >
                            {payment.status === 'confirmed'
                              ? 'Pago'
                              : payment.status === 'cancelled'
                              ? 'Cancelado'
                              : 'Pendente'}
                          </Badge>
                        </TableCell>
                        <TableCell>{payment.payment_method || '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pacotes Tab */}
        <TabsContent value="pacotes" className="space-y-4">
          <h2 className="text-2xl font-bold">Pacotes Contratados</h2>
          
          {packages.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                Nenhum pacote encontrado
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {packages.map((pkg) => (
                <Card key={pkg.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-semibold text-lg">{pkg.name}</h3>
                      <Badge variant={pkg.active ? 'default' : 'secondary'}>
                        {pkg.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Sessões Totais:</span>
                        <span className="font-medium">{pkg.total_sessions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Sessões Usadas:</span>
                        <span className="font-medium">{pkg.sessions_used}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Sessões Restantes:</span>
                        <span className="font-medium text-primary">
                          {pkg.total_sessions - pkg.sessions_used}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-sm text-muted-foreground">Valor Total:</span>
                        <span className="font-bold text-success">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(Number(pkg.total_amount))}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Calendário Tab */}
        <TabsContent value="calendario" className="space-y-4">
          <h2 className="text-2xl font-bold">Calendário de Sessões</h2>
          <CalendarView sessions={sessions.map(s => ({ 
            ...s, 
            patients: { name: patient.name },
            status: s.status as 'scheduled' | 'done' | 'no_show' | 'canceled',
            duration_minutes: s.duration_minutes || 50
          }))} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
