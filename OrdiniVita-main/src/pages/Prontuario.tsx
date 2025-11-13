import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { FileText, Plus, Search, ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PatientSelector } from '@/components/patient/PatientSelector';
import { ClinicalAnalysisDialog } from '@/components/prontuario/ClinicalAnalysisDialog';
import { FeatureGateDynamic } from '@/components/FeatureGateDynamic';

interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

interface ClinicalNote {
  id: string;
  patient_id: string;
  session_id?: string;
  note_type: string;
  title?: string;
  content: string;
  created_at: string;
  patients: { name: string };
}

export default function Prontuario() {
  const { patientId: urlPatientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { therapist } = useTherapist();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(urlPatientId || null);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingNote, setEditingNote] = useState<ClinicalNote | null>(null);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    note_type: 'session_note',
    title: '',
    content: '',
  });

  // Load all patients for selector (when no patientId in URL)
  useEffect(() => {
    if (therapist && !urlPatientId) {
      loadPatients();
    }
  }, [therapist, urlPatientId]);

  // Load selected patient data
  useEffect(() => {
    if (therapist && selectedPatientId) {
      loadPatientData(selectedPatientId);
      fetchNotes(selectedPatientId);
    } else if (!selectedPatientId && !urlPatientId) {
      console.log('⚠️ Aguardando seleção de paciente');
    }
  }, [therapist, selectedPatientId]);

  const loadPatients = async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('id, name, email, phone')
      .eq('therapist_id', therapist?.id)
      .eq('active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error('❌ Erro ao carregar pacientes:', error);
      toast.error('Erro ao carregar lista de pacientes');
      return;
    }

    setPatients(data || []);
  };

  const handlePatientChange = (patientId: string) => {
    setSelectedPatientId(patientId);
    setFormData(prev => ({ ...prev, patient_id: patientId }));
  };

  const loadPatientData = async (id: string) => {
    console.log('👤 DEBUG: Carregando dados do paciente:', id);
    
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .eq('id', id)
      .eq('therapist_id', therapist?.id)
      .single();

    if (error) {
      console.error('❌ Erro ao carregar paciente:', error);
      toast.error('Erro ao carregar dados do paciente');
      return;
    }

    setPatient(data);
    setFormData(prev => ({ ...prev, patient_id: data.id }));
    console.log('✅ Paciente carregado:', data);
  };

  const fetchNotes = async (id: string) => {
    console.log('🩺 DEBUG PRONTUÁRIO: Iniciando carregamento...');
    console.log('📋 Carregando prontuários para terapeuta:', therapist?.id, 'Paciente:', id);
    
    if (!id) {
      console.error('❌ ERRO: patientId é obrigatório');
      toast.error('Patient ID não fornecido');
      return;
    }

    if (!therapist?.id) {
      console.error('❌ Therapist ID não encontrado');
      toast.error('Terapeuta não identificado');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('clinical_notes')
        .select(`
          *,
          patients!inner(name, email, phone)
        `)
        .eq('patient_id', id)
        .eq('therapist_id', therapist.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Erro ao carregar prontuários:', error);
        toast.error('Erro ao carregar prontuários: ' + error.message);
        return;
      }
      
      console.log('✅ Prontuários carregados:', data?.length || 0);
      console.log('📊 Dados:', data);
      
      setNotes(data || []);
    } catch (err) {
      console.error('💥 Exceção ao carregar prontuários:', err);
      toast.error('Erro inesperado ao carregar prontuários');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('clinical_notes').insert({
        therapist_id: therapist?.id,
        ...formData,
      });

      if (error) throw error;

      toast.success('Prontuário salvo com sucesso!');
      setDialogOpen(false);
      setFormData({ patient_id: selectedPatientId || '', note_type: 'session_note', title: '', content: '' });

      // Refresh notes
      if (selectedPatientId) {
        await fetchNotes(selectedPatientId);
      }

      // Auto AI analysis for eligible plans (Professional/Enterprise)
      if (selectedPatientId && therapist?.id) {
        try {
          // Check plan/limit eligibility
          const { data: subscription } = await supabase
            .from('subscriptions')
            .select('plan_name, status')
            .eq('therapist_id', therapist.id)
            .eq('status', 'active')
            .maybeSingle();

          const planName = subscription?.plan_name?.toLowerCase() || 'free';

          const { data: limitData, error: limitErr } = await supabase.rpc('check_ai_analysis_limit', {
            p_therapist_id: therapist.id,
            p_plan_type: planName,
          });

          const isAllowed = !limitErr && limitData?.allowed;

          if (isAllowed) {
            // Load approaches from local storage
            let selectedApproaches: string[] = [];
            try {
              const saved = localStorage.getItem('therapy-approaches');
              if (saved) selectedApproaches = JSON.parse(saved);
            } catch {}

            // Fetch latest notes to analyze (including this insertion)
            const { data: latestNotes } = await supabase
              .from('clinical_notes')
              .select(`*, patients!inner(name, email, phone)`)
              .eq('patient_id', selectedPatientId)
              .eq('therapist_id', therapist.id)
              .order('created_at', { ascending: false })
              .limit(50);

            if (latestNotes && latestNotes.length > 0) {
              const { data: aiData, error: aiError } = await supabase.functions.invoke('analyze-clinical-notes', {
                body: {
                  notes: latestNotes,
                  methodology: 'catholic',
                  question: null,
                  selectedApproaches,
                },
              });

              if (!aiError && aiData?.analysis) {
                await supabase.from('clinical_notes').insert({
                  therapist_id: therapist.id,
                  patient_id: selectedPatientId,
                  note_type: 'ai_analysis',
                  title: 'Análise Assistida por IA',
                  content: aiData.analysis,
                });
                // Refresh again to include AI note
                await fetchNotes(selectedPatientId);
              }
            }
          }
        } catch (aiErr) {
          console.warn('Auto AI analysis skipped:', aiErr);
        }
      }
    } catch (error) {
      console.error('Error saving note:', error);
      toast.error('Erro ao salvar prontuário');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (note: ClinicalNote) => {
    setEditingNote(note);
    setFormData({
      patient_id: note.patient_id,
      note_type: note.note_type,
      title: note.title || '',
      content: note.content,
    });
    setEditDialogOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote) return;
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('clinical_notes')
        .update({
          note_type: formData.note_type,
          title: formData.title,
          content: formData.content,
        })
        .eq('id', editingNote.id);

      if (error) throw error;

      toast.success('Prontuário atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditingNote(null);
      if (selectedPatientId) {
        fetchNotes(selectedPatientId);
      }
    } catch (error) {
      console.error('Error updating note:', error);
      toast.error('Erro ao atualizar prontuário');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (noteId: string) => {
    setDeletingNoteId(noteId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingNoteId) return;

    try {
      const { error } = await supabase
        .from('clinical_notes')
        .delete()
        .eq('id', deletingNoteId);

      if (error) throw error;

      toast.success('Prontuário excluído com sucesso!');
      setDeleteDialogOpen(false);
      setDeletingNoteId(null);
      if (selectedPatientId) {
        fetchNotes(selectedPatientId);
      }
    } catch (error) {
      console.error('Error deleting note:', error);
      toast.error('Erro ao excluir prontuário');
    }
  };

  const filteredNotes = notes.filter(
    (note) =>
      note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Patient Selector - Only show when no patientId in URL */}
      {!urlPatientId && (
        <Card>
          <CardContent className="pt-6">
            <PatientSelector
              patients={patients}
              selectedPatientId={selectedPatientId}
              onPatientChange={handlePatientChange}
            />
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate(urlPatientId ? `/pacientes/${urlPatientId}/dashboard` : '/pacientes')}
              className="hover:bg-accent"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-foreground">Prontuário Clínico</h1>
          <p className="text-muted-foreground mt-2">
            {patient ? `Paciente: ${patient.name}` : selectedPatientId ? 'Carregando paciente...' : 'Selecione um paciente'}
          </p>
        </div>
        <div className="flex gap-2">
          {selectedPatientId && notes.length > 0 && (
            <FeatureGateDynamic feature="ai_analysis" showUpgradePrompt={false}>
              <ClinicalAnalysisDialog 
                notes={notes} 
                patientName={patient?.name || 'Paciente'} 
              />
            </FeatureGateDynamic>
          )}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!selectedPatientId}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Anotação
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nova Anotação Clínica</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Paciente</Label>
                <Input 
                  value={patient?.name || 'Carregando...'} 
                  disabled 
                  className="bg-muted"
                />
              </div>
              <div>
                <Label>Tipo de Anotação</Label>
                <Select
                  value={formData.note_type}
                  onValueChange={(value) => setFormData({ ...formData, note_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="session_note">Nota de Sessão</SelectItem>
                    <SelectItem value="anamnesis">Anamnese</SelectItem>
                    <SelectItem value="evolution">Evolução</SelectItem>
                    <SelectItem value="diagnosis">Diagnóstico</SelectItem>
                    <SelectItem value="treatment_plan">Plano Terapêutico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Título (opcional)</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Primeira sessão - Avaliação inicial"
                />
              </div>
              <div>
                <Label>Conteúdo *</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={10}
                  required
                  placeholder="Descreva a sessão, evolução, diagnóstico ou plano terapêutico..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Editar Anotação Clínica</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <Label>Paciente</Label>
                <Input 
                  value={patient?.name || 'Carregando...'} 
                  disabled 
                  className="bg-muted"
                />
              </div>
              <div>
                <Label>Tipo de Anotação</Label>
                <Select
                  value={formData.note_type}
                  onValueChange={(value) => setFormData({ ...formData, note_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="session_note">Nota de Sessão</SelectItem>
                    <SelectItem value="anamnesis">Anamnese</SelectItem>
                    <SelectItem value="evolution">Evolução</SelectItem>
                    <SelectItem value="diagnosis">Diagnóstico</SelectItem>
                    <SelectItem value="treatment_plan">Plano Terapêutico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Título (opcional)</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Primeira sessão, Anamnese inicial..."
                />
              </div>
              <div>
                <Label>Conteúdo</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={10}
                  required
                  placeholder="Descreva a sessão, evolução, diagnóstico ou plano terapêutico..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Salvando...' : 'Atualizar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir esta anotação? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </div>
      </div>

      <div>
        <Label>Buscar</Label>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar em anotações..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-4">
        {!selectedPatientId ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Selecione um paciente para visualizar o prontuário</p>
            </CardContent>
          </Card>
        ) : filteredNotes.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Nenhuma anotação encontrada</p>
            </CardContent>
          </Card>
        ) : (
          filteredNotes.map((note) => (
            <Card key={note.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {note.title || `${note.note_type === 'session_note' ? 'Nota de Sessão' : note.note_type}`}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {note.patients.name} • {format(new Date(note.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(note)}
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClick(note.id)}
                      className="text-destructive hover:text-destructive"
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{note.content}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
