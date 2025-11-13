import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface Package {
  id: string;
  name: string;
  total_sessions: number;
  total_amount: number;
  patient_id: string;
}

interface RenewPackageModalProps {
  package: Package;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function RenewPackageModal({ package: pkg, open, onOpenChange, onSuccess }: RenewPackageModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: `${pkg.name} - Renovação`,
    total_sessions: pkg.total_sessions,
    total_amount: pkg.total_amount,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data: profile } = await supabase
        .from('profiles')
        .select('therapist_id')
        .eq('user_id', user.id)
        .single();

      if (!profile?.therapist_id) throw new Error('Terapeuta não encontrado');

      // 1. Criar novo pacote
      const { data: newPackage, error: packageError } = await supabase
        .from('packages')
        .insert({
          therapist_id: profile.therapist_id,
          patient_id: pkg.patient_id,
          name: formData.name,
          total_sessions: formData.total_sessions,
          total_amount: formData.total_amount,
          sessions_used: 0,
          active: true,
        })
        .select()
        .single();

      if (packageError) throw packageError;

      // 2. Criar pagamento vinculado com flag de renovação
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          therapist_id: profile.therapist_id,
          patient_id: pkg.patient_id,
          package_id: newPackage.id,
          previous_package_id: pkg.id,
          is_renewal: true,
          amount: formData.total_amount,
          status: 'expected',
          payment_method: 'cash',
          expected_at: new Date().toISOString(),
          external_reference: `package:${newPackage.id}`,
          notes: `Renovação do pacote: ${pkg.name}`,
        });

      if (paymentError) throw paymentError;

      toast.success('Pacote renovado com sucesso!');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao renovar pacote:', error);
      toast.error('Erro ao renovar pacote');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renovar Pacote</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Nome do Pacote</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="sessions">Número de Sessões</Label>
            <Input
              id="sessions"
              type="number"
              min="1"
              value={formData.total_sessions}
              onChange={(e) => setFormData({ ...formData, total_sessions: parseInt(e.target.value) })}
              required
            />
          </div>
          <div>
            <Label htmlFor="amount">Valor Total (R$)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.total_amount}
              onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Renovar Pacote
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
