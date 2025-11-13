import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Package, RefreshCw, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { TherapistBadge } from '@/components/TherapistBadge';
import { RenewPackageModal } from '@/components/payments/RenewPackageModal';
import { EditPackageModal } from '@/components/admin/EditPackageModal';

interface PackageType {
  id: string;
  patient_id: string;
  name: string;
  total_sessions: number;
  sessions_used: number;
  total_amount: number;
  active: boolean;
  patients: { name: string };
}

interface Patient {
  id: string;
  name: string;
}

export default function Pacotes() {
  const { user } = useAuth();
  const [packages, setPackages] = useState<PackageType[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [renewModalOpen, setRenewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<PackageType | null>(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    name: '',
    total_sessions: 10,
    total_amount: 0,
  });

  useEffect(() => {
    fetchPackages();
    fetchPatients();
  }, [user]);

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('packages')
        .select('*, patients(name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error('Erro ao carregar pacotes');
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

      const { error } = await supabase
        .from('packages')
        .insert([{
          ...formData,
          therapist_id: profile.therapist_id,
          sessions_used: 0,
          active: true,
        }]);

      if (error) throw error;
      toast.success('Pacote criado!');
      setIsDialogOpen(false);
      resetForm();
      fetchPackages();
    } catch (error) {
      console.error('Error creating package:', error);
      toast.error('Erro ao criar pacote');
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      name: '',
      total_sessions: 10,
      total_amount: 0,
    });
  };

  if (loading) {
    return <div className="flex justify-center py-20">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <TherapistBadge />
      
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Pacotes de Sessões</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Pacote
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Pacote</DialogTitle>
            </DialogHeader>
            
            {/* Indicator showing which therapist the package will be linked to */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-2">
              <p className="text-xs font-medium text-blue-900">
                Este pacote será vinculado ao seu perfil de terapeuta
              </p>
            </div>
            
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
              <div>
                <Label htmlFor="name">Nome do Pacote *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Pacote 10 Sessões"
                  required
                />
              </div>
              <div>
                <Label htmlFor="total_sessions">Total de Sessões *</Label>
                <Input
                  id="total_sessions"
                  type="number"
                  value={formData.total_sessions}
                  onChange={(e) => setFormData({ ...formData, total_sessions: parseInt(e.target.value) })}
                  min="1"
                  required
                />
              </div>
              <div>
                <Label htmlFor="total_amount">Valor Total (R$) *</Label>
                <Input
                  id="total_amount"
                  type="number"
                  step="0.01"
                  value={formData.total_amount}
                  onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })}
                  required
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Criar Pacote</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {packages.map((pkg) => {
          const sessionsUsed = Math.min(pkg.sessions_used, pkg.total_sessions);
          const progress = (sessionsUsed / pkg.total_sessions) * 100;
          const remaining = Math.max(pkg.total_sessions - sessionsUsed, 0);
          const pricePerSession = pkg.total_amount / pkg.total_sessions;
          const isFinished = remaining === 0;

          return (
            <Card 
              key={pkg.id} 
              className="hover:shadow-card-hover transition-shadow"
              style={{ 
                backgroundColor: isFinished ? 'hsl(var(--muted))' : 'hsl(var(--card))'
              }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-primary-light rounded-lg">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{pkg.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{pkg.patients.name}</p>
                    </div>
                  </div>
                  <Badge 
                    variant={isFinished ? 'secondary' : 'default'}
                    className={isFinished ? 'bg-muted-foreground' : ''}
                  >
                    {isFinished ? 'Finalizado' : 'Em Andamento'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Progresso</span>
                    <span className="font-medium">
                      {sessionsUsed} / {pkg.total_sessions} sessões
                    </span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Restantes</p>
                    <p className="font-bold text-lg">{remaining}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Valor Total</p>
                    <p className="font-bold text-lg text-success">
                      R$ {pkg.total_amount.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    Valor por sessão: <span className="font-medium">R$ {pricePerSession.toFixed(2)}</span>
                  </p>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedPackage(pkg);
                      setEditModalOpen(true);
                    }}
                    className="flex-1"
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Editar
                  </Button>
                  {pkg.sessions_used >= pkg.total_sessions && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setRenewModalOpen(true);
                      }}
                      className="flex-1"
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Renovar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {packages.length === 0 && (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">
            Nenhum pacote criado ainda
          </CardContent>
        </Card>
      )}

      {selectedPackage && (
        <>
          <RenewPackageModal
            package={selectedPackage}
            open={renewModalOpen}
            onOpenChange={setRenewModalOpen}
            onSuccess={() => {
              fetchPackages();
              setSelectedPackage(null);
            }}
          />
          <EditPackageModal
            package={selectedPackage}
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            onSuccess={() => {
              fetchPackages();
              setSelectedPackage(null);
            }}
          />
        </>
      )}
    </div>
  );
}
