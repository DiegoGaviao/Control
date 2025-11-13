import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Sparkles, Loader2, Brain, Heart, Cross, BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { THERAPEUTIC_APPROACHES } from '@/types/therapeutic-approaches';
import { useAIAnalysisLimit } from '@/hooks/useAIAnalysisLimit';

interface ClinicalAnalysisDialogProps {
  notes: any[];
  patientName: string;
}

type Methodology = 'adlerian' | 'freudian' | 'jungian' | 'cbt' | 'catholic';

const methodologyInfo = {
  adlerian: {
    name: 'Psicologia Adleriana',
    icon: Brain,
    color: 'text-blue-500',
    description: 'Análise do sentimento de inferioridade, estilo de vida e interesse social',
  },
  freudian: {
    name: 'Psicanálise Freudiana',
    icon: Brain,
    color: 'text-purple-500',
    description: 'Inconsciente, complexos e mecanismos de defesa',
  },
  jungian: {
    name: 'Psicologia Junguiana',
    icon: Brain,
    color: 'text-indigo-500',
    description: 'Arquétipos, individuação e inconsciente coletivo',
  },
  cbt: {
    name: 'TCC',
    icon: Brain,
    color: 'text-green-500',
    description: 'Pensamentos automáticos e distorções cognitivas',
  },
  catholic: {
    name: 'Visão Católica Integral',
    icon: Cross,
    color: 'text-amber-600',
    description: 'Antropologia católica: corpo, psique e espírito',
  },
};

export function ClinicalAnalysisDialog({ notes, patientName }: ClinicalAnalysisDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedMethodology, setSelectedMethodology] = useState<Methodology>('catholic');
  const [analysis, setAnalysis] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [customQuestion, setCustomQuestion] = useState('');
  const [selectedApproaches, setSelectedApproaches] = useState<string[]>([]);
  
  // Hook para verificar limites de IA
  const { allowed, used, limit, refresh } = useAIAnalysisLimit();

  // Load selected approaches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('therapy-approaches');
    if (saved) {
      try {
        setSelectedApproaches(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading approaches:', e);
      }
    } else {
      const defaults = THERAPEUTIC_APPROACHES
        .filter(a => a.defaultSelected)
        .map(a => a.id);
      setSelectedApproaches(defaults);
    }
  }, []);

  const handleAnalyze = async (withQuestion: boolean = false) => {
    if (notes.length === 0) {
      toast.error('Nenhum prontuário disponível para análise');
      return;
    }

    // Verificar limite antes de permitir análise
    if (!allowed) {
      if (limit === -1) {
        toast.error('Você não tem um plano ativo. Faça upgrade para usar análises IA.');
      } else {
        toast.error(`Limite mensal atingido (${used}/${limit}). Faça upgrade para continuar.`);
      }
      return;
    }

    setLoading(true);
    setAnalysis('');

    try {
      const { data, error } = await supabase.functions.invoke('analyze-clinical-notes', {
        body: {
          notes,
          methodology: selectedMethodology,
          question: withQuestion ? customQuestion : null,
          selectedApproaches, // Send selected approaches
        },
      });

      if (error) throw error;

      setAnalysis(data.analysis);
      if (withQuestion) setCustomQuestion('');
      
      // Atualizar contadores após análise bem-sucedida
      refresh();
    } catch (error: any) {
      console.error('Error analyzing notes:', error);
      if (error.message?.includes('limit_exceeded')) {
        toast.error('Limite de análises IA atingido. Faça upgrade do seu plano.');
      } else if (error.message?.includes('429')) {
        toast.error('Limite de requisições excedido. Aguarde alguns instantes.');
      } else if (error.message?.includes('402')) {
        toast.error('Créditos insuficientes. Adicione créditos nas configurações.');
      } else {
        toast.error('Erro ao analisar prontuários');
      }
    } finally {
      setLoading(false);
    }
  };

  const MethodologyIcon = methodologyInfo[selectedMethodology].icon;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Sparkles className="h-4 w-4" />
          Análise com IA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Análise Psicológica Integrada - {patientName}
          </DialogTitle>
          {/* Indicador de limite */}
          <div className="text-xs text-muted-foreground mt-2">
            {limit === -1 ? (
              <span className="text-success">✓ Análises ilimitadas</span>
            ) : (
              <span className={allowed ? 'text-muted-foreground' : 'text-destructive'}>
                {used}/{limit} análises usadas este mês {!allowed && '(limite atingido)'}
              </span>
            )}
          </div>
        </DialogHeader>

        <Tabs value={selectedMethodology} onValueChange={(v) => setSelectedMethodology(v as Methodology)} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="adlerian" className="text-xs">Adleriana</TabsTrigger>
            <TabsTrigger value="freudian" className="text-xs">Freudiana</TabsTrigger>
            <TabsTrigger value="jungian" className="text-xs">Junguiana</TabsTrigger>
            <TabsTrigger value="cbt" className="text-xs">TCC</TabsTrigger>
            <TabsTrigger value="catholic" className="text-xs gap-1">
              <Cross className="h-3 w-3" />
              Católica
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto mt-4 space-y-4">
            {/* Methodology Info Card */}
            <Card className="border-2">
              <CardHeader className="pb-3">
                <CardTitle className={`flex items-center gap-2 text-base ${methodologyInfo[selectedMethodology].color}`}>
                  <MethodologyIcon className="h-5 w-5" />
                  {methodologyInfo[selectedMethodology].name}
                </CardTitle>
                <CardDescription className="text-xs">
                  {methodologyInfo[selectedMethodology].description}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Catholic-specific info */}
            {selectedMethodology === 'catholic' && (
              <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-100">
                    <Heart className="h-4 w-4" />
                    Abordagem Integral da Pessoa
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2 text-amber-900 dark:text-amber-100">
                  <p className="flex items-start gap-2">
                    <span className="font-semibold">•</span>
                    <span>Dignidade humana como imagem de Deus</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-semibold">•</span>
                    <span>Antropologia integral: corpo, psique e espírito</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-semibold">•</span>
                    <span>Virtudes teologais e cardeais</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-semibold">•</span>
                    <span>Sacramentos e vida de oração como meios de graça</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-semibold">•</span>
                    <span>Santos intercessores e orientação moral</span>
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Custom Question */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Pergunta Específica (Opcional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder={
                    selectedMethodology === 'catholic'
                      ? 'Ex: Como a visão católica pode ajudar com a ansiedade deste paciente? Quais virtudes cultivar?'
                      : 'Ex: Quais mecanismos de defesa estão em evidência?'
                  }
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  rows={2}
                  className="text-sm"
                />
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleAnalyze(false)} 
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analisando...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Análise Completa
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => handleAnalyze(true)} 
                    disabled={loading || !customQuestion.trim()}
                    variant="outline"
                    className="flex-1"
                  >
                    <BookOpen className="mr-2 h-4 w-4" />
                    Responder Pergunta
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Analysis Result */}
            {analysis && (
              <Card className="border-primary">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Análise Gerada
                  </CardTitle>
                </CardHeader>
                <CardContent className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{analysis}</ReactMarkdown>
                </CardContent>
              </Card>
            )}

            {loading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
                  <p className="text-sm text-muted-foreground">
                    Analisando prontuários com perspectiva {methodologyInfo[selectedMethodology].name.toLowerCase()}...
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </Tabs>

        <div className="pt-4 border-t text-xs text-muted-foreground">
          <p className="flex items-start gap-2">
            <span>⚠️</span>
            <span>
              Esta análise é uma ferramenta auxiliar. {selectedMethodology === 'catholic' ? 
                'Não substitui direção espiritual, confissão ou acompanhamento pastoral. ' : ''}
              O terapeuta deve usar seu julgamento clínico e ético.
            </span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}