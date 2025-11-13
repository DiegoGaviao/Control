import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { payment_id } = await req.json();

    if (!payment_id) {
      throw new Error('payment_id é obrigatório');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Buscar dados do pagamento
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select(`
        *,
        patients(name, email),
        therapists(name, clinic_name, clinic_address, email, phone)
      `)
      .eq('id', payment_id)
      .single();

    if (paymentError || !payment) {
      throw new Error('Pagamento não encontrado');
    }

    // Gerar HTML do recibo
    const html = generateReceiptHTML(payment);

    // Retornar HTML (em produção, você geraria um PDF aqui)
    return new Response(JSON.stringify({ html, payment }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error generating receipt:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function generateReceiptHTML(payment: any): string {
  const amount = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(payment.amount);

  const date = new Date(payment.confirmed_at || payment.created_at).toLocaleDateString('pt-BR');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
    .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
    .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    .section { margin: 20px 0; }
    .label { font-weight: bold; }
    .value { margin-left: 10px; }
    .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    td { padding: 10px; border-bottom: 1px solid #ddd; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">RECIBO DE PAGAMENTO</div>
    <div>${payment.therapists.clinic_name || payment.therapists.name}</div>
    ${payment.therapists.clinic_address ? `<div>${payment.therapists.clinic_address}</div>` : ''}
  </div>

  <div class="section">
    <table>
      <tr>
        <td><span class="label">Recebido de:</span></td>
        <td>${payment.patients.name}</td>
      </tr>
      <tr>
        <td><span class="label">Valor:</span></td>
        <td><strong>${amount}</strong></td>
      </tr>
      <tr>
        <td><span class="label">Data:</span></td>
        <td>${date}</td>
      </tr>
      <tr>
        <td><span class="label">Forma de Pagamento:</span></td>
        <td>${payment.payment_method || 'Não informado'}</td>
      </tr>
      <tr>
        <td><span class="label">Referente a:</span></td>
        <td>Consulta psicológica</td>
      </tr>
      ${payment.notes ? `
      <tr>
        <td><span class="label">Observações:</span></td>
        <td>${payment.notes}</td>
      </tr>
      ` : ''}
    </table>
  </div>

  <div class="footer">
    <p>Este é um recibo gerado eletronicamente.</p>
    <p>${payment.therapists.name} - ${payment.therapists.email}</p>
    ${payment.therapists.phone ? `<p>Tel: ${payment.therapists.phone}</p>` : ''}
  </div>
</body>
</html>
  `.trim();
}
