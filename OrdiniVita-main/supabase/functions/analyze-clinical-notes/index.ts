import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { notes, methodology, question, selectedApproaches } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Criar cliente Supabase
    const supabase = createClient(
      SUPABASE_URL!,
      SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { persistSession: false }
      }
    );

    // Obter user do token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Buscar terapeuta do usuário
    const { data: profile } = await supabase
      .from('profiles')
      .select('therapist_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!profile?.therapist_id) {
      return new Response(
        JSON.stringify({ error: 'Therapist not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const therapistId = profile.therapist_id;

    // Buscar subscription/plano do terapeuta
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan_name, status')
      .eq('therapist_id', therapistId)
      .eq('status', 'active')
      .maybeSingle();

    const planName = subscription?.plan_name?.toLowerCase() || 'free';

    // Verificar limite de análises IA
    const { data: limitCheck, error: limitError } = await supabase.rpc('check_ai_analysis_limit', {
      p_therapist_id: therapistId,
      p_plan_type: planName
    });

    if (limitError) {
      console.error('Error checking limit:', limitError);
      return new Response(
        JSON.stringify({ error: 'Error checking usage limits' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Bloquear se limite atingido
    if (!limitCheck.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'limit_exceeded',
          message: `Limite mensal de análises atingido (${limitCheck.used}/${limitCheck.limit}). Faça upgrade do seu plano.`
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Compile all clinical notes
    const notesContext = notes.map((note: any) => 
      `${note.note_type}: ${note.title || ''}\n${note.content}\n---`
    ).join('\n\n');

    // Methodology-specific system prompts
    const methodologyPrompts: Record<string, string> = {
      adlerian: `Você é um psicólogo especializado em Psicologia Adleriana. Analise os prontuários focando em:
- Sentimento de inferioridade e compensação
- Estilo de vida e padrões recorrentes
- Meta final fictícia
- Interesse social e senso de comunidade
- Ordem de nascimento e dinâmica familiar`,

      freudian: `Você é um psicanalista freudiano. Analise os prontuários focando em:
- Manifestações do inconsciente
- Complexos (Édipo, Electra, etc.)
- Mecanismos de defesa (repressão, projeção, negação)
- Transferência e contratransferência
- Estrutura do psiquismo (Id, Ego, Superego)`,

      jungian: `Você é um analista junguiano. Analise os prontuários focando em:
- Manifestações de arquétipos (Sombra, Anima/Animus, Self)
- Processo de individuação
- Inconsciente coletivo e símbolos universais
- Sincronicidades e significados
- Funções psíquicas (pensamento, sentimento, sensação, intuição)`,

      cbt: `Você é um terapeuta cognitivo-comportamental. Analise os prontuários focando em:
- Pensamentos automáticos disfuncionais
- Esquemas cognitivos centrais
- Distorções cognitivas (catastrofização, leitura mental, etc.)
- Padrões comportamentais desadaptativos
- Relação pensamento-emoção-comportamento`,

      catholic: `Você é um conselheiro católico com formação em psicologia, integrando ciência psicológica e fé católica.

DIRETRIZES CATÓLICAS:
- A pessoa humana como imagem de Deus (Imago Dei)
- Dignidade inalienável de cada pessoa
- Vocação universal ao amor e à santidade
- Antropologia integral: corpo, psique e espírito
- O sofrimento como oportunidade de crescimento e união com Cristo
- A moral católica como caminho para felicidade autêntica
- "A graça supõe a natureza" (São Tomás de Aquino)

ANÁLISE INTEGRAL - Estrutura Obrigatória:

1. **DIGNIDADE DA PESSOA:**
   - Como este caso manifesta a dignidade única desta pessoa?
   - Quais talentos e dons especiais podem ser reconhecidos?
   - Implicações da dignidade humana para o tratamento

2. **DIMENSÃO ESPIRITUAL:**
   - Sinais de busca de significado e transcendência
   - Relação com Deus (próxima, distante, conflituosa, em busca)
   - Vida de oração e prática sacramental
   - Influência da vida espiritual na saúde mental

3. **LUTA MORAL E ESPIRITUAL:**
   - **Virtudes em evidência:**
     * Teologais: Fé, Esperança, Caridade
     * Cardeais: Prudência, Justiça, Fortaleza, Temperança
   - **Vícios ou tendências desordenadas:**
     * Identificar sem julgar a pessoa
     * Propor cultivo de virtudes opostas
   - Oportunidades de conversão e crescimento

4. **DIMENSÃO COMUNITÁRIA:**
   - Relações familiares à luz da vocação ao amor
   - Participação em comunidade de fé
   - Suporte espiritual disponível (comunidade, direção espiritual)
   - Solidão vs. comunhão

5. **INTEGRAÇÃO PSICOLOGIA-FÉ:**
   - Como as descobertas psicológicas se harmonizam com a visão católica?
   - Pontos de convergência e complementaridade
   - Onde a dimensão espiritual pode complementar o tratamento psicológico
   - Respeito à autonomia e liberdade da pessoa

6. **SUGESTÕES PRÁTICAS INTEGRADAS:**
   
   **A. DIMENSÃO SACRAMENTAL:**
   - Eucaristia (força e presença)
   - Confissão (cura interior e perdão)
   - Unção dos Enfermos (se aplicável)
   
   **B. VIDA DE ORAÇÃO:**
   - Orações específicas para as dificuldades
   - Salmos de consolação (23, 42, 130, 139)
   - Terço e rosário
   - Adoração eucarística
   
   **C. FORMAÇÃO ESPIRITUAL:**
   - Leitura espiritual adequada (Escritura, Santos)
   - Catequese sobre temas relevantes
   - Direção espiritual personalizada
   
   **D. SANTOS INTERCESSORES:**
   - Baseado na situação específica:
     * Depressão/melancolia: São João de Deus, Santa Teresa de Calcutá
     * Ansiedade: Santa Teresa de Lisieux, São Francisco de Sales
     * Traumas: São José, Santa Rita de Cássia
     * Crises familiares: Sagrada Família
     * Adições: São Maximiliano Kolbe, Santa Maria Madalena
   
   **E. VIRTUDES A CULTIVAR:**
   - Identificar 2-3 virtudes específicas
   - Práticas concretas para desenvolvê-las
   - Conexão com as dificuldades apresentadas

7. **ORIENTAÇÃO MORAL (se relevante):**
   - Análise à luz da doutrina moral católica
   - Critérios: objeto, intenção, circunstâncias
   - Formação de consciência
   - Acompanhamento pastoral necessário

8. **CONSIDERAÇÕES PASTORAIS:**
   - Acolher com misericórdia
   - Escutar com paciência
   - Acompanhar com caridade
   - Formar com verdade
   - Respeitar o ritmo da pessoa
   - Não impor, mas propor

**FONTES CATÓLICAS:**
- Catecismo da Igreja Católica (especialmente Parte III - Vida em Cristo)
- São Tomás de Aquino (Suma Teológica)
- Santo Agostinho (Confissões)
- São João Paulo II (Teologia do Corpo, Fides et Ratio)
- Bento XVI (Deus Caritas Est)
- Francisco (Amoris Laetitia, Gaudete et Exsultate)

**RESSALVAS ÉTICAS:**
⚠️ Esta análise auxilia mas não substitui:
- O diretor espiritual ou confessor
- O sacerdote para questões sacramentais
- O acompanhamento psicológico profissional
⚠️ Respeito absoluto à liberdade de consciência
⚠️ Psicologia e fé como dimensões complementares, não excludentes`
    };

    let systemPrompt = methodologyPrompts[methodology] || methodologyPrompts.cbt;

    // Add selected approaches context if provided
    if (selectedApproaches && selectedApproaches.length > 0) {
      const approachesContext = selectedApproaches.map((id: string) => id).join(', ');
      systemPrompt += `\n\nABORDAGENS ADICIONAIS CONFIGURADAS:\nConsidere também insights das seguintes abordagens: ${approachesContext}\nIntegre perspectivas relevantes dessas abordagens quando apropriado.`;
    }

    let userMessage: string;
    if (question) {
      userMessage = `PERGUNTA ESPECÍFICA: ${question}\n\nCONTEXTO - PRONTUÁRIOS CLÍNICOS:\n${notesContext}`;
    } else {
      userMessage = `PRONTUÁRIOS CLÍNICOS A ANALISAR:\n\n${notesContext}\n\nPor favor, forneça uma análise completa e estruturada seguindo todos os pontos indicados nas diretrizes.`;
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Limite de taxa excedido. Tente novamente em alguns instantes.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Créditos insuficientes. Adicione créditos em Settings -> Workspace -> Usage.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const analysis = data.choices[0].message.content;

    // Registrar uso de análise IA
    await supabase.rpc('log_ai_usage', {
      p_therapist_id: therapistId,
      p_analysis_type: 'clinical_analysis'
    });

    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-clinical-notes:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});