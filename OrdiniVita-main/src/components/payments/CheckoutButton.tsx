import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { CreditCard, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface CheckoutButtonProps {
  payment: {
    id: string;
    amount: number;
    patients: { name: string };
    session_id?: string | null;
  };
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export function CheckoutButton({ payment, variant = 'outline', size = 'sm' }: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      toast.loading('Criando checkout...', { id: 'checkout' });

      const { data, error } = await supabase.functions.invoke('mp_checkout', {
        body: {
          type: payment.session_id ? 'session' : 'package',
          session_id: payment.session_id,
          amount: payment.amount,
          description: `Pagamento - ${payment.patients.name}`,
          payment_id: payment.id,
        },
      });

      toast.dismiss('checkout');

      if (error) throw error;

      if (data?.init_point) {
        window.open(data.init_point, '_blank');
        toast.success('Checkout aberto! PIX e Cartão disponíveis.');
      }
    } catch (error) {
      console.error('Error creating checkout:', error);
      toast.dismiss('checkout');
      toast.error('Erro ao criar checkout. Verifique as configurações do Mercado Pago.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleCheckout}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
      ) : (
        <CreditCard className="h-4 w-4 mr-1" />
      )}
      Checkout
    </Button>
  );
}