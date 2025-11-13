import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface PartialPayment {
  id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  notes: string | null;
  payment_proof_url: string | null;
}

interface PaymentHistoryDialogProps {
  paymentId: string;
  totalAmount: number;
  paidAmount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const methodLabels: Record<string, string> = {
  pix: 'PIX',
  credit_card: 'Cartão Crédito',
  debit_card: 'Cartão Débito',
  cash: 'Dinheiro',
  transfer: 'Transferência',
};

export function PaymentHistoryDialog({ 
  paymentId, 
  totalAmount, 
  paidAmount,
  open, 
  onOpenChange 
}: PaymentHistoryDialogProps) {
  const [loading, setLoading] = useState(true);
  const [partialPayments, setPartialPayments] = useState<PartialPayment[]>([]);

  useEffect(() => {
    if (open && paymentId) {
      fetchPartialPayments();
    }
  }, [open, paymentId]);

  const fetchPartialPayments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('partial_payments')
        .select('*')
        .eq('payment_id', paymentId)
        .order('payment_date', { ascending: false });

      if (error) throw error;
      setPartialPayments(data || []);
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
      toast.error('Erro ao carregar histórico de pagamentos');
    } finally {
      setLoading(false);
    }
  };

  const remaining = totalAmount - paidAmount;
  const progress = (paidAmount / totalAmount) * 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Histórico de Pagamentos</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Resumo do Pagamento */}
          <div className="bg-muted p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Progresso do Pagamento</span>
              <Badge variant={remaining === 0 ? "default" : "secondary"}>
                {progress.toFixed(0)}%
              </Badge>
            </div>
            <div className="w-full bg-background rounded-full h-2.5">
              <div 
                className="bg-primary h-2.5 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="font-semibold">R$ {totalAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pago</p>
                <p className="font-semibold text-green-600">R$ {paidAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Restante</p>
                <p className="font-semibold text-orange-600">R$ {remaining.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Timeline de Pagamentos */}
          <div>
            <h3 className="font-semibold mb-3">Histórico de Pagamentos</h3>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : partialPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhum pagamento registrado ainda
              </p>
            ) : (
              <div className="space-y-3">
                {partialPayments.map((payment, index) => (
                  <div 
                    key={payment.id}
                    className="border rounded-lg p-4 relative"
                  >
                    {index < partialPayments.length - 1 && (
                      <div className="absolute left-8 top-full w-0.5 h-3 bg-border" />
                    )}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <p className="font-semibold">R$ {payment.amount.toFixed(2)}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(payment.payment_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {methodLabels[payment.payment_method] || payment.payment_method}
                          </Badge>
                        </div>
                        {payment.notes && (
                          <p className="text-sm text-muted-foreground mb-2">{payment.notes}</p>
                        )}
                        {payment.payment_proof_url && (
                          <a
                            href={payment.payment_proof_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                          >
                            Ver Comprovante
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}