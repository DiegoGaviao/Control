import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface Payment {
  id: string;
  amount: number;
  paid_amount?: number | null;
  status: string;
}

interface PartialPaymentModalProps {
  payment: Payment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PartialPaymentModal({ payment, open, onOpenChange, onSuccess }: PartialPaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const currentPaid = payment.paid_amount || 0;
  const remaining = payment.amount - currentPaid;
  
  const [formData, setFormData] = useState({
    amount: remaining,
    payment_method: 'pix' as string,
    notes: '',
    payment_proof_url: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.amount <= 0) {
      toast.error('O valor deve ser maior que zero');
      return;
    }
    
    if (formData.amount > remaining) {
      toast.error(`O valor não pode ser maior que o saldo restante (R$ ${remaining.toFixed(2)})`);
      return;
    }
    
    setLoading(true);

    try {
      // Registrar o pagamento parcial
      const { error: partialError } = await supabase
        .from('partial_payments')
        .insert({
          payment_id: payment.id,
          amount: formData.amount,
          payment_method: formData.payment_method,
          payment_date: selectedDate.toISOString(),
          notes: formData.notes || null,
          payment_proof_url: formData.payment_proof_url || null,
        });

      if (partialError) throw partialError;

      // Calcular novo total pago
      const newPaidAmount = currentPaid + formData.amount;
      const isFullyPaid = Math.abs(newPaidAmount - payment.amount) < 0.01; // Margem para erros de ponto flutuante
      
      // Atualizar o pagamento principal
      const { error: updateError } = await supabase
        .from('payments')
        .update({
          paid_amount: newPaidAmount,
          status: isFullyPaid ? 'confirmed' : 'partial',
          confirmed_at: isFullyPaid ? new Date().toISOString() : null,
        })
        .eq('id', payment.id);

      if (updateError) throw updateError;

      toast.success(isFullyPaid ? 'Pagamento quitado!' : 'Pagamento parcial registrado!');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao registrar pagamento parcial:', error);
      toast.error('Erro ao registrar pagamento parcial');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Pagamento Parcial</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Valor Total:</span>
              <span className="font-semibold">R$ {payment.amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Já Pago:</span>
              <span className="font-semibold text-green-600">R$ {currentPaid.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2">
              <span className="text-muted-foreground">Saldo Restante:</span>
              <span className="font-bold text-orange-600">R$ {remaining.toFixed(2)}</span>
            </div>
          </div>

          <div>
            <Label>Data do Pagamento</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="amount">Valor a Pagar (R$)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={remaining}
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Máximo: R$ {remaining.toFixed(2)}
            </p>
          </div>

          <div>
            <Label htmlFor="method">Método de Pagamento</Label>
            <Select
              value={formData.payment_method}
              onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o método" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pix">PIX</SelectItem>
                <SelectItem value="cash">Dinheiro</SelectItem>
                <SelectItem value="credit_card">Cartão de Crédito</SelectItem>
                <SelectItem value="debit_card">Cartão de Débito</SelectItem>
                <SelectItem value="transfer">Transferência Bancária</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="proof">URL do Comprovante (opcional)</Label>
            <Input
              id="proof"
              type="url"
              placeholder="https://..."
              value={formData.payment_proof_url}
              onChange={(e) => setFormData({ ...formData, payment_proof_url: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="notes">Observações (opcional)</Label>
            <Textarea
              id="notes"
              placeholder="Adicione observações sobre o pagamento..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Registrar Pagamento
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}