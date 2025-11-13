import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Package {
  id: string;
  name: string;
  total_sessions: number;
  sessions_used: number;
  total_amount: number;
}

interface EditPackageModalProps {
  package: Package;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditPackageModal({ package: pkg, open, onOpenChange, onSuccess }: EditPackageModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    total_sessions: 0,
    total_amount: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (pkg && open) {
      setFormData({
        name: pkg.name,
        total_sessions: pkg.total_sessions,
        total_amount: pkg.total_amount,
      });
    }
  }, [pkg, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('packages')
        .update({
          name: formData.name,
          total_sessions: formData.total_sessions,
          total_amount: formData.total_amount,
        })
        .eq('id', pkg.id);

      if (error) throw error;

      toast.success('Pacote atualizado com sucesso!');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating package:', error);
      toast.error('Erro ao atualizar pacote');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Pacote</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="edit-name">Nome do Pacote *</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ex: Pacote 10 Sessões"
              required
            />
          </div>

          <div>
            <Label htmlFor="edit-total-sessions">Total de Sessões *</Label>
            <Input
              id="edit-total-sessions"
              type="number"
              value={formData.total_sessions}
              onChange={(e) => setFormData({ ...formData, total_sessions: parseInt(e.target.value) })}
              min="1"
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Sessões usadas: {pkg.sessions_used} (calculado automaticamente)
            </p>
          </div>

          <div>
            <Label htmlFor="edit-total-amount">Valor Total (R$) *</Label>
            <Input
              id="edit-total-amount"
              type="number"
              step="0.01"
              value={formData.total_amount}
              onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })}
              required
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
