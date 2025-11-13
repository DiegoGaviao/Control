import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const testDate = new Date('2025-08-29T14:00:00');
    
    const response = {
      input: '2025-08-29T14:00:00',
      toISOString: testDate.toISOString(),
      toLocaleString_BRT: testDate.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      dateKey_UTC: testDate.toISOString().split('T')[0],
      dateKey_BRT: new Date(testDate.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
        .toISOString().split('T')[0],
      serverTime: new Date().toISOString(),
      serverTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    return new Response(
      JSON.stringify(response, null, 2),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    );
  }
});
