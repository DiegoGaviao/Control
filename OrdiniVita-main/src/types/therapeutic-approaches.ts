export interface TherapeuticApproach {
  id: string;
  name: string;
  theorist: string;
  era: 'antiguidade' | 'moderna' | 'contemporanea' | 'pos-moderna';
  category: 'psicanalise' | 'humanista' | 'cognitiva' | 'comportamental' | 'sistemica' | 'integrativa' | 'espiritual' | 'filosofica';
  description: string;
  keyConcepts: string[];
  defaultSelected: boolean;
}

export const THERAPEUTIC_APPROACHES: TherapeuticApproach[] = [
  // ANTIGUIDADE & FILOSOFIA
  {
    id: 'aristoteles',
    name: 'Aristotelismo',
    theorist: 'Aristóteles',
    era: 'antiguidade',
    category: 'filosofica',
    description: 'Ética das virtudes e felicidade como fim último',
    keyConcepts: ['Eudaimonia', 'Virtude', 'Meio-termo', 'Potência-ato'],
    defaultSelected: true
  },
  {
    id: 'platao',
    name: 'Platonismo',
    theorist: 'Platão',
    era: 'antiguidade',
    category: 'filosofica',
    description: 'Mundo das ideias e busca da verdade',
    keyConcepts: ['Mundo das Ideias', 'Alma tripartite', 'Anamnese', 'Amor platônico'],
    defaultSelected: false
  },
  {
    id: 'estoicismo',
    name: 'Estoicismo',
    theorist: 'Sêneca, Epicteto, Marco Aurélio',
    era: 'antiguidade',
    category: 'filosofica',
    description: 'Autocontrole e virtude como caminho para a paz interior',
    keyConcepts: ['Dicotomia do controle', 'Apatheia', 'Virtude', 'Natureza'],
    defaultSelected: true
  },
  {
    id: 'epicurismo',
    name: 'Epicurismo',
    theorist: 'Epicuro',
    era: 'antiguidade',
    category: 'filosofica',
    description: 'Prazer como bem supremo e busca da ataraxia',
    keyConcepts: ['Ataraxia', 'Prazer', 'Tetrafármaco', 'Amizade'],
    defaultSelected: false
  },

  // PSICANÁLISE CLÁSSICA
  {
    id: 'freud',
    name: 'Psicanálise Freudiana',
    theorist: 'Sigmund Freud',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Inconsciente, sexualidade e mecanismos de defesa',
    keyConcepts: ['Inconsciente', 'Complexo de Édipo', 'Mecanismos de defesa', 'Pulsão'],
    defaultSelected: true
  },
  {
    id: 'jung',
    name: 'Psicologia Analítica',
    theorist: 'Carl Jung',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Inconsciente coletivo, arquétipos e processo de individuação',
    keyConcepts: ['Inconsciente coletivo', 'Arquétipos', 'Individuação', 'Sincronicidade'],
    defaultSelected: true
  },
  {
    id: 'adler',
    name: 'Psicologia Individual',
    theorist: 'Alfred Adler',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Sentimento de inferioridade e busca de superioridade',
    keyConcepts: ['Complexo de inferioridade', 'Estilo de vida', 'Interesse social', 'Meta final'],
    defaultSelected: true
  },
  {
    id: 'klein',
    name: 'Psicanálise Kleiniana',
    theorist: 'Melanie Klein',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Relações objetais primitivas e posições esquizo-paranoides',
    keyConcepts: ['Posição esquizo-paranoide', 'Posição depressiva', 'Inveja', 'Relações objetais'],
    defaultSelected: false
  },
  {
    id: 'winnicott',
    name: 'Teoria do Desenvolvimento',
    theorist: 'Donald Winnicott',
    era: 'contemporanea',
    category: 'psicanalise',
    description: 'Objeto transicional e ambiente facilitador',
    keyConcepts: ['Objeto transicional', 'Mãe suficientemente boa', 'Falso self', 'Holding'],
    defaultSelected: false
  },
  {
    id: 'lacan',
    name: 'Psicanálise Lacaniana',
    theorist: 'Jacques Lacan',
    era: 'contemporanea',
    category: 'psicanalise',
    description: 'Estrutura da linguagem no inconsciente',
    keyConcepts: ['Real', 'Simbólico', 'Imaginário', 'Objeto a'],
    defaultSelected: false
  },
  {
    id: 'bion',
    name: 'Teoria do Pensamento',
    theorist: 'Wilfred Bion',
    era: 'contemporanea',
    category: 'psicanalise',
    description: 'Função alfa e capacidade de pensar',
    keyConcepts: ['Função alfa', 'Elementos beta', 'Rêverie', 'Continente'],
    defaultSelected: false
  },

  // HUMANISTAS & EXISTENCIALISTAS
  {
    id: 'rogers',
    name: 'Abordagem Centrada na Pessoa',
    theorist: 'Carl Rogers',
    era: 'contemporanea',
    category: 'humanista',
    description: 'Tendência atualizante e condições necessárias para o crescimento',
    keyConcepts: ['Consideração positiva incondicional', 'Congruência', 'Empatia', 'Tendência atualizante'],
    defaultSelected: true
  },
  {
    id: 'maslow',
    name: 'Psicologia Humanista',
    theorist: 'Abraham Maslow',
    era: 'contemporanea',
    category: 'humanista',
    description: 'Hierarquia de necessidades e autorrealização',
    keyConcepts: ['Hierarquia de necessidades', 'Autorrealização', 'Experiências de pico', 'Metanecessidades'],
    defaultSelected: true
  },
  {
    id: 'frankl',
    name: 'Logoterapia',
    theorist: 'Viktor Frankl',
    era: 'contemporanea',
    category: 'humanista',
    description: 'Busca de sentido como força primária do ser humano',
    keyConcepts: ['Vontade de sentido', 'Significado existencial', 'Trágico otimismo', 'Autotranscendência'],
    defaultSelected: true
  },
  {
    id: 'perls',
    name: 'Gestalt-terapia',
    theorist: 'Fritz Perls',
    era: 'contemporanea',
    category: 'humanista',
    description: 'Aqui-e-agora e awareness como caminho para o crescimento',
    keyConcepts: ['Aqui-e-agora', 'Awareness', 'Figura-fundo', 'Ciclo de contato'],
    defaultSelected: false
  },
  {
    id: 'may',
    name: 'Psicologia Existencial',
    theorist: 'Rollo May',
    era: 'contemporanea',
    category: 'humanista',
    description: 'Ansiedade existencial e busca de significado',
    keyConcepts: ['Ansiedade existencial', 'Liberdade', 'Responsabilidade', 'Autenticidade'],
    defaultSelected: false
  },
  {
    id: 'yalom',
    name: 'Psicoterapia Existencial',
    theorist: 'Irvin Yalom',
    era: 'pos-moderna',
    category: 'humanista',
    description: 'Questões existenciais últimas',
    keyConcepts: ['Morte', 'Liberdade', 'Isolamento', 'Falta de sentido'],
    defaultSelected: false
  },

  // COGNITIVOS & COMPORTAMENTAIS
  {
    id: 'beck',
    name: 'Terapia Cognitiva',
    theorist: 'Aaron Beck',
    era: 'contemporanea',
    category: 'cognitiva',
    description: 'Triade cognitiva e reestruturação de pensamentos automáticos',
    keyConcepts: ['Triade cognitiva', 'Pensamentos automáticos', 'Esquemas', 'Reestruturação cognitiva'],
    defaultSelected: true
  },
  {
    id: 'ellis',
    name: 'Terapia Racional Emotiva Comportamental',
    theorist: 'Albert Ellis',
    era: 'contemporanea',
    category: 'cognitiva',
    description: 'Crenças irracionais como fonte de sofrimento emocional',
    keyConcepts: ['ABC da TREC', 'Crenças irracionais', 'Disputa cognitiva', 'Ativação comportamental'],
    defaultSelected: true
  },
  {
    id: 'skinner',
    name: 'Behaviorismo Radical',
    theorist: 'B.F. Skinner',
    era: 'moderna',
    category: 'comportamental',
    description: 'Comportamento operante e condicionamento',
    keyConcepts: ['Comportamento operante', 'Reforço', 'Punição', 'Modelagem'],
    defaultSelected: false
  },
  {
    id: 'bandura',
    name: 'Teoria Social Cognitiva',
    theorist: 'Albert Bandura',
    era: 'contemporanea',
    category: 'cognitiva',
    description: 'Aprendizagem observacional e autoeficácia',
    keyConcepts: ['Aprendizagem social', 'Autoeficácia', 'Modelagem', 'Autorregulação'],
    defaultSelected: false
  },
  {
    id: 'meichenbaum',
    name: 'Terapia Cognitivo-Comportamental',
    theorist: 'Donald Meichenbaum',
    era: 'contemporanea',
    category: 'cognitiva',
    description: 'Modificação cognitiva e treino de inoculação do estresse',
    keyConcepts: ['Autoinstrução', 'Inoculação do estresse', 'Reestruturação', 'Coping'],
    defaultSelected: false
  },
  {
    id: 'linehan',
    name: 'Terapia Comportamental Dialética',
    theorist: 'Marsha Linehan',
    era: 'pos-moderna',
    category: 'cognitiva',
    description: 'Dialética entre aceitação e mudança',
    keyConcepts: ['Mindfulness', 'Regulação emocional', 'Tolerância ao mal-estar', 'Efetividade interpessoal'],
    defaultSelected: false
  },
  {
    id: 'hayes',
    name: 'Terapia de Aceitação e Compromisso',
    theorist: 'Steven Hayes',
    era: 'pos-moderna',
    category: 'cognitiva',
    description: 'Flexibilidade psicológica e aceitação',
    keyConcepts: ['Hexaflex', 'Desfusão cognitiva', 'Valores', 'Ação comprometida'],
    defaultSelected: false
  },

  // SISTÊMICOS & FAMILIARES
  {
    id: 'bowen',
    name: 'Teoria Sistêmica de Bowen',
    theorist: 'Murray Bowen',
    era: 'contemporanea',
    category: 'sistemica',
    description: 'Diferenciação do self e sistemas familiares multigeracionais',
    keyConcepts: ['Diferenciação do self', 'Triangulação', 'Projeção familiar', 'Corte emocional'],
    defaultSelected: false
  },
  {
    id: 'satir',
    name: 'Terapia Familiar Sistêmica',
    theorist: 'Virginia Satir',
    era: 'contemporanea',
    category: 'sistemica',
    description: 'Comunicação e crescimento pessoal no contexto familiar',
    keyConcepts: ['Autoestima', 'Comunicação congruente', 'Processo de mudança', 'Recursos internos'],
    defaultSelected: false
  },
  {
    id: 'minuchin',
    name: 'Terapia Familiar Estrutural',
    theorist: 'Salvador Minuchin',
    era: 'contemporanea',
    category: 'sistemica',
    description: 'Estrutura familiar e limites',
    keyConcepts: ['Estrutura', 'Fronteiras', 'Subsistemas', 'Enmeshment'],
    defaultSelected: false
  },
  {
    id: 'haley',
    name: 'Terapia Estratégica',
    theorist: 'Jay Haley',
    era: 'contemporanea',
    category: 'sistemica',
    description: 'Estratégias e hierarquias familiares',
    keyConcepts: ['Hierarquia', 'Sequências interacionais', 'Paradoxo', 'Diretivas'],
    defaultSelected: false
  },
  {
    id: 'white',
    name: 'Terapia Narrativa',
    theorist: 'Michael White',
    era: 'pos-moderna',
    category: 'sistemica',
    description: 'Narrativas e externalização de problemas',
    keyConcepts: ['Externalização', 'Re-autoria', 'Testemunhas externas', 'História alternativa'],
    defaultSelected: false
  },

  // INTEGRATIVOS & ESPIRITUAIS
  {
    id: 'catolica',
    name: 'Antropologia Católica Integral',
    theorist: 'Tradição Católica',
    era: 'contemporanea',
    category: 'espiritual',
    description: 'Visão integral da pessoa humana como imagem de Deus',
    keyConcepts: ['Dignidade humana', 'Virtudes', 'Vocação ao amor', 'Santidade'],
    defaultSelected: true
  },
  {
    id: 'assagioli',
    name: 'Psicossíntese',
    theorist: 'Roberto Assagioli',
    era: 'contemporanea',
    category: 'integrativa',
    description: 'Síntese entre psicologia e espiritualidade',
    keyConcepts: ['Self transpessoal', 'Subpersonalidades', 'Vontade', 'Superconsciente'],
    defaultSelected: false
  },
  {
    id: 'fromm',
    name: 'Psicanálise Humanista',
    theorist: 'Erich Fromm',
    era: 'contemporanea',
    category: 'integrativa',
    description: 'Liberdade e mecanismos de fuga da solidão existencial',
    keyConcepts: ['Mecanismos de fuga', 'Caráter social', 'Ter ou ser', 'Amor produtivo'],
    defaultSelected: false
  },
  {
    id: 'wilber',
    name: 'Psicologia Integral',
    theorist: 'Ken Wilber',
    era: 'pos-moderna',
    category: 'integrativa',
    description: 'Modelo AQAL e níveis de consciência',
    keyConcepts: ['AQAL', 'Quadrantes', 'Níveis', 'Linhas de desenvolvimento'],
    defaultSelected: false
  },
  {
    id: 'grof',
    name: 'Psicologia Transpessoal',
    theorist: 'Stanislav Grof',
    era: 'contemporanea',
    category: 'espiritual',
    description: 'Estados não-ordinários de consciência',
    keyConcepts: ['Estados holotropicos', 'Matrizes perinatais', 'Experiências transpessoais', 'Emergência espiritual'],
    defaultSelected: false
  },
  {
    id: 'hillman',
    name: 'Psicologia Arquetípica',
    theorist: 'James Hillman',
    era: 'pos-moderna',
    category: 'integrativa',
    description: 'Soul-making e imaginal',
    keyConcepts: ['Alma', 'Imaginal', 'Polytheism', 'Pathologizing'],
    defaultSelected: false
  },

  // OUTROS TEÓRICOS IMPORTANTES
  {
    id: 'erikson',
    name: 'Teoria do Desenvolvimento Psicossocial',
    theorist: 'Erik Erikson',
    era: 'moderna',
    category: 'integrativa',
    description: 'Oito estágios do desenvolvimento ao longo da vida',
    keyConcepts: ['Identidade', 'Crise psicossocial', 'Ego', 'Estágios do desenvolvimento'],
    defaultSelected: false
  },
  {
    id: 'piaget',
    name: 'Epistemologia Genética',
    theorist: 'Jean Piaget',
    era: 'moderna',
    category: 'cognitiva',
    description: 'Desenvolvimento cognitivo e construção do conhecimento',
    keyConcepts: ['Esquemas', 'Assimilação', 'Acomodação', 'Estágios cognitivos'],
    defaultSelected: false
  },
  {
    id: 'vygotsky',
    name: 'Teoria Sociocultural',
    theorist: 'Lev Vygotsky',
    era: 'moderna',
    category: 'cognitiva',
    description: 'Desenvolvimento mediado pela cultura',
    keyConcepts: ['Zona de desenvolvimento proximal', 'Mediação', 'Instrumentos psicológicos', 'Internalização'],
    defaultSelected: false
  },
  {
    id: 'bowlby',
    name: 'Teoria do Apego',
    theorist: 'John Bowlby',
    era: 'moderna',
    category: 'integrativa',
    description: 'Vínculos afetivos e base segura',
    keyConcepts: ['Apego seguro', 'Base segura', 'Modelo interno', 'Separação'],
    defaultSelected: false
  },
  {
    id: 'ainsworth',
    name: 'Padrões de Apego',
    theorist: 'Mary Ainsworth',
    era: 'contemporanea',
    category: 'integrativa',
    description: 'Classificação dos estilos de apego',
    keyConcepts: ['Apego seguro', 'Apego evitante', 'Apego ansioso', 'Situação estranha'],
    defaultSelected: false
  },
  {
    id: 'kohut',
    name: 'Psicologia do Self',
    theorist: 'Heinz Kohut',
    era: 'contemporanea',
    category: 'psicanalise',
    description: 'Narcisismo saudável e self cohesivo',
    keyConcepts: ['Self cohesivo', 'Objetos-self', 'Ferida narcísica', 'Empatia'],
    defaultSelected: false
  },
  {
    id: 'mahler',
    name: 'Separação-Individuação',
    theorist: 'Margaret Mahler',
    era: 'contemporanea',
    category: 'psicanalise',
    description: 'Processo de separação e individuação',
    keyConcepts: ['Simbiose', 'Separação-individuação', 'Constância objetal', 'Rapprochement'],
    defaultSelected: false
  },
  {
    id: 'sullivan',
    name: 'Psiquiatria Interpessoal',
    theorist: 'Harry Stack Sullivan',
    era: 'moderna',
    category: 'integrativa',
    description: 'Importância das relações interpessoais',
    keyConcepts: ['Relações interpessoais', 'Ansiedade', 'Self-system', 'Parataxic distortion'],
    defaultSelected: false
  },
  {
    id: 'horney',
    name: 'Psicanálise Feminista',
    theorist: 'Karen Horney',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Neuroses e busca por segurança',
    keyConcepts: ['Ansiedade básica', 'Estratégias neuróticas', 'Self idealizado', 'Autorrealização'],
    defaultSelected: false
  },
  {
    id: 'berne',
    name: 'Análise Transacional',
    theorist: 'Eric Berne',
    era: 'contemporanea',
    category: 'integrativa',
    description: 'Estados do ego e jogos psicológicos',
    keyConcepts: ['Pai-Adulto-Criança', 'Transações', 'Jogos psicológicos', 'Scripts de vida'],
    defaultSelected: false
  },
  {
    id: 'moreno',
    name: 'Psicodrama',
    theorist: 'Jacob Moreno',
    era: 'moderna',
    category: 'integrativa',
    description: 'Dramatização e espontaneidade',
    keyConcepts: ['Psicodrama', 'Role-playing', 'Espontaneidade', 'Tele'],
    defaultSelected: false
  },
  {
    id: 'reich',
    name: 'Análise do Caráter',
    theorist: 'Wilhelm Reich',
    era: 'moderna',
    category: 'psicanalise',
    description: 'Couraça muscular e energia vital',
    keyConcepts: ['Couraça muscular', 'Orgone', 'Caráter', 'Vegetoterapia'],
    defaultSelected: false
  },
  {
    id: 'lowen',
    name: 'Bioenergética',
    theorist: 'Alexander Lowen',
    era: 'contemporanea',
    category: 'integrativa',
    description: 'Corpo e energia vital',
    keyConcepts: ['Energia biológica', 'Grounding', 'Caráter corporal', 'Respiração'],
    defaultSelected: false
  },
  {
    id: 'bateson',
    name: 'Teoria dos Sistemas',
    theorist: 'Gregory Bateson',
    era: 'contemporanea',
    category: 'sistemica',
    description: 'Comunicação e padrões sistêmicos',
    keyConcepts: ['Double bind', 'Ecologia da mente', 'Padrões de comunicação', 'Cibernética'],
    defaultSelected: false
  },
  {
    id: 'seligman',
    name: 'Psicologia Positiva',
    theorist: 'Martin Seligman',
    era: 'pos-moderna',
    category: 'humanista',
    description: 'Flourishing e bem-estar',
    keyConcepts: ['PERMA', 'Forças de caráter', 'Resiliência', 'Otimismo aprendido'],
    defaultSelected: false
  },
  {
    id: 'csikszentmihalyi',
    name: 'Teoria do Flow',
    theorist: 'Mihaly Csikszentmihalyi',
    era: 'pos-moderna',
    category: 'humanista',
    description: 'Estado de fluxo e experiência ótima',
    keyConcepts: ['Flow', 'Experiência ótima', 'Desafio-habilidade', 'Atenção focada'],
    defaultSelected: false
  },
  {
    id: 'gottman',
    name: 'Terapia de Casais',
    theorist: 'John Gottman',
    era: 'pos-moderna',
    category: 'sistemica',
    description: 'Previsão e intervenção em relacionamentos',
    keyConcepts: ['Quatro cavaleiros', 'Mapas do amor', 'Ritual de conexão', 'Reparação'],
    defaultSelected: false
  }
];
