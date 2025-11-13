import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Download, Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import * as XLSX from 'xlsx';

interface ExportImportDataProps {
  therapistId?: string;
}

export function ExportImportData({ therapistId }: ExportImportDataProps) {
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportPatients = async () => {
    try {
      toast.loading('Exportando todos os dados...', { id: 'export' });

      if (!therapistId) {
        toast.error('ID do terapeuta não encontrado', { id: 'export' });
        return;
      }

      // Buscar todos os dados
      const { data: patients, error: patientsError } = await supabase
        .from('patients')
        .select('*')
        .eq('therapist_id', therapistId)
        .eq('active', true)
        .order('name');

      if (patientsError) throw patientsError;

      if (!patients || patients.length === 0) {
        toast.error('Nenhum paciente para exportar', { id: 'export' });
        return;
      }

      const patientIds = patients.map(p => p.id);

      // Buscar sessões
      const { data: sessions } = await supabase
        .from('sessions')
        .select('*')
        .eq('therapist_id', therapistId)
        .in('patient_id', patientIds)
        .order('scheduled_at', { ascending: false });

      // Buscar pagamentos
      const { data: payments } = await supabase
        .from('payments')
        .select('*')
        .eq('therapist_id', therapistId)
        .in('patient_id', patientIds)
        .order('expected_at', { ascending: false });

      // Buscar prontuários
      const { data: notes } = await supabase
        .from('clinical_notes')
        .select('*')
        .eq('therapist_id', therapistId)
        .in('patient_id', patientIds)
        .order('created_at', { ascending: false });

      // Buscar pacotes
      const { data: packages } = await supabase
        .from('packages')
        .select('*')
        .eq('therapist_id', therapistId)
        .in('patient_id', patientIds)
        .order('created_at', { ascending: false });

      // Criar workbook Excel
      const workbook = XLSX.utils.book_new();

      // Aba 1: Pacientes
      const patientsData = patients.map(p => ({
        'ID': p.id,
        'Nome': p.name,
        'Email': p.email || '',
        'Telefone': p.phone || '',
        'Notas': p.notes || '',
        'Data de Cadastro': format(new Date(p.created_at), 'dd/MM/yyyy HH:mm'),
      }));
      const patientsSheet = XLSX.utils.json_to_sheet(patientsData);
      XLSX.utils.book_append_sheet(workbook, patientsSheet, 'Pacientes');

      // Aba 2: Sessões
      if (sessions && sessions.length > 0) {
        const sessionsData = sessions.map(s => {
          const patient = patients.find(p => p.id === s.patient_id);
          return {
            'ID': s.id,
            'Paciente': patient?.name || '',
            'ID Paciente': s.patient_id,
            'Data/Hora': format(new Date(s.scheduled_at), 'dd/MM/yyyy HH:mm'),
            'Duração (min)': s.duration_minutes,
            'Status': s.status,
            'Valor': s.amount,
            'Notas': s.notes || '',
            'Nº Sessão': s.session_number || '',
          };
        });
        const sessionsSheet = XLSX.utils.json_to_sheet(sessionsData);
        XLSX.utils.book_append_sheet(workbook, sessionsSheet, 'Sessões');
      }

      // Aba 3: Pagamentos
      if (payments && payments.length > 0) {
        const paymentsData = payments.map(p => {
          const patient = patients.find(pt => pt.id === p.patient_id);
          return {
            'ID': p.id,
            'Paciente': patient?.name || '',
            'ID Paciente': p.patient_id,
            'Valor': p.amount,
            'Valor Pago': p.paid_amount || '',
            'Status': p.status,
            'Método': p.payment_method || '',
            'Data Esperada': format(new Date(p.expected_at), 'dd/MM/yyyy'),
            'Data Confirmação': p.confirmed_at ? format(new Date(p.confirmed_at), 'dd/MM/yyyy HH:mm') : '',
            'Notas': p.notes || '',
          };
        });
        const paymentsSheet = XLSX.utils.json_to_sheet(paymentsData);
        XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Pagamentos');
      }

      // Aba 4: Prontuários
      if (notes && notes.length > 0) {
        const notesData = notes.map(n => {
          const patient = patients.find(p => p.id === n.patient_id);
          return {
            'ID': n.id,
            'Paciente': patient?.name || '',
            'ID Paciente': n.patient_id,
            'Título': n.title || '',
            'Tipo': n.note_type,
            'Conteúdo': n.content,
            'Privado': n.is_private ? 'Sim' : 'Não',
            'Data': format(new Date(n.created_at), 'dd/MM/yyyy HH:mm'),
          };
        });
        const notesSheet = XLSX.utils.json_to_sheet(notesData);
        XLSX.utils.book_append_sheet(workbook, notesSheet, 'Prontuários');
      }

      // Aba 5: Pacotes
      if (packages && packages.length > 0) {
        const packagesData = packages.map(pkg => {
          const patient = patients.find(p => p.id === pkg.patient_id);
          return {
            'ID': pkg.id,
            'Paciente': patient?.name || '',
            'ID Paciente': pkg.patient_id,
            'Nome': pkg.name,
            'Total Sessões': pkg.total_sessions,
            'Sessões Usadas': pkg.sessions_used,
            'Valor Total': pkg.total_amount,
            'Ativo': pkg.active ? 'Sim' : 'Não',
            'Data Criação': format(new Date(pkg.created_at), 'dd/MM/yyyy'),
          };
        });
        const packagesSheet = XLSX.utils.json_to_sheet(packagesData);
        XLSX.utils.book_append_sheet(workbook, packagesSheet, 'Pacotes');
      }

      // Gerar arquivo Excel
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `dados_completos_${format(new Date(), 'yyyy-MM-dd_HHmmss')}.xlsx`;
      link.click();

      toast.success('Todos os dados exportados com sucesso!', { id: 'export' });

    } catch (error) {
      console.error('Export error:', error);
      toast.error('Erro ao exportar dados', { id: 'export' });
    }
  };

  const handleDownloadTemplate = () => {
    // Criar workbook com templates de todas as abas
    const workbook = XLSX.utils.book_new();

    // Aba 1: Pacientes (obrigatória)
    const patientsTemplate = [
      { 'Nome': 'João Silva', 'Email': 'joao@email.com', 'Telefone': '11999999999', 'Notas': 'Paciente exemplo' },
      { 'Nome': 'Maria Santos', 'Email': 'maria@email.com', 'Telefone': '11988888888', 'Notas': 'Paciente exemplo 2' },
    ];
    const patientsSheet = XLSX.utils.json_to_sheet(patientsTemplate);
    XLSX.utils.book_append_sheet(workbook, patientsSheet, 'Pacientes');

    // Aba 2: Sessões (opcional)
    const sessionsTemplate = [
      { 'Nome Paciente': 'João Silva', 'Data/Hora': '01/01/2024 10:00', 'Duração (min)': 50, 'Valor': 150, 'Status': 'done', 'Notas': 'Sessão exemplo' },
    ];
    const sessionsSheet = XLSX.utils.json_to_sheet(sessionsTemplate);
    XLSX.utils.book_append_sheet(workbook, sessionsSheet, 'Sessões');

    // Aba 3: Pagamentos (opcional)
    const paymentsTemplate = [
      { 'Nome Paciente': 'João Silva', 'Valor': 150, 'Status': 'paid', 'Método': 'pix', 'Data Esperada': '01/01/2024', 'Notas': 'Pagamento exemplo' },
    ];
    const paymentsSheet = XLSX.utils.json_to_sheet(paymentsTemplate);
    XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Pagamentos');

    // Aba 4: Prontuários (opcional)
    const notesTemplate = [
      { 'Nome Paciente': 'João Silva', 'Título': 'Primeira consulta', 'Tipo': 'session_note', 'Conteúdo': 'Observações da sessão...', 'Privado': 'Sim' },
    ];
    const notesSheet = XLSX.utils.json_to_sheet(notesTemplate);
    XLSX.utils.book_append_sheet(workbook, notesSheet, 'Prontuários');

    // Aba 5: Pacotes (opcional)
    const packagesTemplate = [
      { 'Nome Paciente': 'João Silva', 'Nome Pacote': 'Pacote Mensal', 'Total Sessões': 4, 'Valor Total': 500 },
    ];
    const packagesSheet = XLSX.utils.json_to_sheet(packagesTemplate);
    XLSX.utils.book_append_sheet(workbook, packagesSheet, 'Pacotes');

    // Gerar arquivo
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'template_importacao_completo.xlsx';
    link.click();
    toast.success('Template Excel baixado');
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        toast.error('Apenas arquivos Excel (.xlsx, .xls) são aceitos');
        return;
      }
      setImportFile(file);
    }
  };

  const handleImportPatients = async () => {
    if (!importFile) {
      toast.error('Selecione um arquivo');
      return;
    }

    if (!therapistId) {
      toast.error('ID do terapeuta não encontrado');
      return;
    }

    setImporting(true);

    try {
      const arrayBuffer = await importFile.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });

      let importedCount = 0;
      const errors: string[] = [];

      // Aba 1: Pacientes (obrigatória)
      if (workbook.SheetNames.includes('Pacientes')) {
        const patientsSheet = workbook.Sheets['Pacientes'];
        const patientsData = XLSX.utils.sheet_to_json<any>(patientsSheet);

        const patientsToInsert = patientsData
          .filter(row => row['Nome'])
          .map(row => ({
            name: row['Nome'],
            email: row['Email'] || null,
            phone: row['Telefone'] || null,
            notes: row['Notas'] || null,
            therapist_id: therapistId,
            active: true,
          }));

        if (patientsToInsert.length > 0) {
          const { data: insertedPatients, error } = await supabase
            .from('patients')
            .insert(patientsToInsert)
            .select();

          if (error) throw error;
          importedCount += insertedPatients.length;

          // Criar mapa nome -> id para usar nas outras abas
          const patientMap = new Map(insertedPatients.map(p => [p.name, p.id]));

          // Aba 2: Sessões (opcional)
          if (workbook.SheetNames.includes('Sessões')) {
            const sessionsSheet = workbook.Sheets['Sessões'];
            const sessionsData = XLSX.utils.sheet_to_json<any>(sessionsSheet);

            const sessionsToInsert = sessionsData
              .filter(row => row['Nome Paciente'] && row['Data/Hora'])
              .map(row => {
                const patientId = patientMap.get(row['Nome Paciente']);
                if (!patientId) {
                  errors.push(`Sessão: Paciente "${row['Nome Paciente']}" não encontrado`);
                  return null;
                }

                // Parse data/hora (formato: dd/MM/yyyy HH:mm)
                const [datePart, timePart] = row['Data/Hora'].split(' ');
                const [day, month, year] = datePart.split('/');
                const [hour, minute] = timePart?.split(':') || ['10', '00'];
                const scheduledAt = new Date(year, month - 1, day, hour, minute);

                return {
                  patient_id: patientId,
                  therapist_id: therapistId,
                  scheduled_at: scheduledAt.toISOString(),
                  duration_minutes: row['Duração (min)'] || 50,
                  amount: row['Valor'] || 0,
                  status: row['Status'] || 'scheduled',
                  notes: row['Notas'] || null,
                };
              })
              .filter(Boolean);

            if (sessionsToInsert.length > 0) {
              const { error } = await supabase.from('sessions').insert(sessionsToInsert);
              if (error) errors.push(`Erro ao importar sessões: ${error.message}`);
            }
          }

          // Aba 3: Pagamentos (opcional)
          if (workbook.SheetNames.includes('Pagamentos')) {
            const paymentsSheet = workbook.Sheets['Pagamentos'];
            const paymentsData = XLSX.utils.sheet_to_json<any>(paymentsSheet);

            const paymentsToInsert = paymentsData
              .filter(row => row['Nome Paciente'] && row['Valor'])
              .map(row => {
                const patientId = patientMap.get(row['Nome Paciente']);
                if (!patientId) {
                  errors.push(`Pagamento: Paciente "${row['Nome Paciente']}" não encontrado`);
                  return null;
                }

                // Parse data esperada
                const [day, month, year] = row['Data Esperada'].split('/');
                const expectedAt = new Date(year, month - 1, day);

                return {
                  patient_id: patientId,
                  therapist_id: therapistId,
                  amount: row['Valor'],
                  status: row['Status'] || 'expected',
                  payment_method: row['Método'] || null,
                  expected_at: expectedAt.toISOString(),
                  notes: row['Notas'] || null,
                };
              })
              .filter(Boolean);

            if (paymentsToInsert.length > 0) {
              const { error } = await supabase.from('payments').insert(paymentsToInsert);
              if (error) errors.push(`Erro ao importar pagamentos: ${error.message}`);
            }
          }

          // Aba 4: Prontuários (opcional)
          if (workbook.SheetNames.includes('Prontuários')) {
            const notesSheet = workbook.Sheets['Prontuários'];
            const notesData = XLSX.utils.sheet_to_json<any>(notesSheet);

            const notesToInsert = notesData
              .filter(row => row['Nome Paciente'] && row['Conteúdo'])
              .map(row => {
                const patientId = patientMap.get(row['Nome Paciente']);
                if (!patientId) {
                  errors.push(`Prontuário: Paciente "${row['Nome Paciente']}" não encontrado`);
                  return null;
                }

                return {
                  patient_id: patientId,
                  therapist_id: therapistId,
                  title: row['Título'] || 'Nota importada',
                  content: row['Conteúdo'],
                  note_type: row['Tipo'] || 'session_note',
                  is_private: row['Privado'] === 'Sim',
                };
              })
              .filter(Boolean);

            if (notesToInsert.length > 0) {
              const { error } = await supabase.from('clinical_notes').insert(notesToInsert);
              if (error) errors.push(`Erro ao importar prontuários: ${error.message}`);
            }
          }

          // Aba 5: Pacotes (opcional)
          if (workbook.SheetNames.includes('Pacotes')) {
            const packagesSheet = workbook.Sheets['Pacotes'];
            const packagesData = XLSX.utils.sheet_to_json<any>(packagesSheet);

            const packagesToInsert = packagesData
              .filter(row => row['Nome Paciente'] && row['Nome Pacote'])
              .map(row => {
                const patientId = patientMap.get(row['Nome Paciente']);
                if (!patientId) {
                  errors.push(`Pacote: Paciente "${row['Nome Paciente']}" não encontrado`);
                  return null;
                }

                return {
                  patient_id: patientId,
                  therapist_id: therapistId,
                  name: row['Nome Pacote'],
                  total_sessions: row['Total Sessões'] || 1,
                  total_amount: row['Valor Total'] || 0,
                  sessions_used: 0,
                  active: true,
                };
              })
              .filter(Boolean);

            if (packagesToInsert.length > 0) {
              const { error } = await supabase.from('packages').insert(packagesToInsert);
              if (error) errors.push(`Erro ao importar pacotes: ${error.message}`);
            }
          }
        }
      } else {
        toast.error('Aba "Pacientes" não encontrada no arquivo');
        return;
      }

      if (errors.length > 0) {
        toast.warning(`Importado com ${errors.length} avisos. Verifique o console.`);
        console.warn('Avisos de importação:', errors);
      } else {
        toast.success(`${importedCount} paciente(s) e dados relacionados importados com sucesso!`);
      }

      setShowImportDialog(false);
      setImportFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      console.error('Import error:', error);
      toast.error('Erro ao importar dados');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={handleExportPatients}>
        <Download className="h-4 w-4 mr-2" />
        Exportar Tudo (Excel)
      </Button>
      <Button variant="outline" size="sm" onClick={() => setShowImportDialog(true)}>
        <Upload className="h-4 w-4 mr-2" />
        Importar Dados (Excel)
      </Button>

      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar Dados Completos</DialogTitle>
            <DialogDescription>
              Importe pacientes, sessões, pagamentos, prontuários e pacotes de uma só vez
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Formato:</strong> Arquivo Excel (.xlsx) com múltiplas abas:
                <ul className="list-disc ml-4 mt-1 text-xs">
                  <li><strong>Pacientes</strong> (obrigatória) - dados básicos</li>
                  <li><strong>Sessões</strong> (opcional) - histórico de sessões</li>
                  <li><strong>Pagamentos</strong> (opcional) - registros financeiros</li>
                  <li><strong>Prontuários</strong> (opcional) - anotações clínicas</li>
                  <li><strong>Pacotes</strong> (opcional) - pacotes de sessões</li>
                </ul>
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>1. Baixe o template Excel</Label>
              <Button variant="outline" onClick={handleDownloadTemplate} className="w-full">
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Baixar Template Excel Completo
              </Button>
            </div>

            <div className="space-y-2">
              <Label>2. Selecione o arquivo Excel preenchido</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary-hover"
              />
              {importFile && (
                <p className="text-sm text-muted-foreground">
                  Arquivo selecionado: {importFile.name}
                </p>
              )}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Importante:</strong> Os nomes dos pacientes nas abas de sessões, pagamentos, etc devem corresponder EXATAMENTE aos nomes na aba Pacientes.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)} disabled={importing}>
              Cancelar
            </Button>
            <Button onClick={handleImportPatients} disabled={!importFile || importing}>
              {importing ? 'Importando...' : 'Importar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
