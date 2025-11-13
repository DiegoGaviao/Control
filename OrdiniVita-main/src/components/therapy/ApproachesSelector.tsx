import { useState } from 'react';
import { THERAPEUTIC_APPROACHES } from '@/types/therapeutic-approaches';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Filter, Check, X } from 'lucide-react';

interface ApproachesSelectorProps {
  selectedApproaches: string[];
  onApproachesChange: (approaches: string[]) => void;
}

export function ApproachesSelector({ selectedApproaches, onApproachesChange }: ApproachesSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEra, setSelectedEra] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = [...new Set(THERAPEUTIC_APPROACHES.map(a => a.category))];
  const eras = [...new Set(THERAPEUTIC_APPROACHES.map(a => a.era))];

  const categoryLabels: Record<string, string> = {
    psicanalise: 'Psicanálise',
    humanista: 'Humanista',
    cognitiva: 'Cognitiva',
    comportamental: 'Comportamental',
    sistemica: 'Sistêmica',
    integrativa: 'Integrativa',
    espiritual: 'Espiritual',
    filosofica: 'Filosófica'
  };

  const eraLabels: Record<string, string> = {
    antiguidade: 'Antiguidade',
    moderna: 'Moderna',
    contemporanea: 'Contemporânea',
    'pos-moderna': 'Pós-Moderna'
  };

  const filteredApproaches = THERAPEUTIC_APPROACHES.filter(approach => {
    const matchesSearch = approach.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         approach.theorist.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         approach.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesEra = selectedEra === 'all' || approach.era === selectedEra;
    const matchesCategory = selectedCategory === 'all' || approach.category === selectedCategory;
    
    return matchesSearch && matchesEra && matchesCategory;
  });

  const toggleApproach = (approachId: string) => {
    const newSelection = selectedApproaches.includes(approachId)
      ? selectedApproaches.filter(id => id !== approachId)
      : [...selectedApproaches, approachId];
    
    onApproachesChange(newSelection);
  };

  const selectAll = () => {
    onApproachesChange(THERAPEUTIC_APPROACHES.map(a => a.id));
  };

  const clearAll = () => {
    onApproachesChange([]);
  };

  const selectDefaults = () => {
    const defaults = THERAPEUTIC_APPROACHES.filter(a => a.defaultSelected).map(a => a.id);
    onApproachesChange(defaults);
  };

  const selectByCategory = (category: string) => {
    const categoryApproaches = THERAPEUTIC_APPROACHES
      .filter(a => a.category === category)
      .map(a => a.id);
    
    const newSelection = [...new Set([...selectedApproaches, ...categoryApproaches])];
    onApproachesChange(newSelection);
  };

  const getApproachById = (id: string) => THERAPEUTIC_APPROACHES.find(a => a.id === id);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Abordagens Terapêuticas</CardTitle>
            <CardDescription>
              Selecione as abordagens que a IA deve considerar nas análises
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-lg font-semibold">
            {selectedApproaches.length} / {THERAPEUTIC_APPROACHES.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button onClick={selectAll} size="sm" variant="secondary">
            <Check className="mr-2 h-4 w-4" />
            Selecionar Todas
          </Button>
          <Button onClick={clearAll} size="sm" variant="outline">
            <X className="mr-2 h-4 w-4" />
            Limpar
          </Button>
          <Button onClick={selectDefaults} size="sm" variant="outline">
            Padrão
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="search">
              <Search className="inline mr-2 h-4 w-4" />
              Buscar
            </Label>
            <Input
              id="search"
              placeholder="Nome, teórico ou descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div>
            <Label htmlFor="era">
              <Filter className="inline mr-2 h-4 w-4" />
              Época
            </Label>
            <Select value={selectedEra} onValueChange={setSelectedEra}>
              <SelectTrigger id="era">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as épocas</SelectItem>
                {eras.map(era => (
                  <SelectItem key={era} value={era}>
                    {eraLabels[era]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="category">Categoria</Label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>
                    {categoryLabels[category]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Quick category selection */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-muted-foreground">Seleção rápida:</span>
          {categories.map(category => (
            <Button
              key={category}
              onClick={() => selectByCategory(category)}
              size="sm"
              variant="outline"
            >
              {categoryLabels[category]}
            </Button>
          ))}
        </div>

        {/* Approaches List */}
        <ScrollArea className="h-[500px] rounded-md border p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredApproaches.map(approach => (
              <Card
                key={approach.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedApproaches.includes(approach.id)
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                }`}
                onClick={() => toggleApproach(approach.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-2">
                    <Checkbox
                      checked={selectedApproaches.includes(approach.id)}
                      onCheckedChange={() => toggleApproach(approach.id)}
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-2">
                      <h4 className="font-semibold text-sm leading-tight">
                        {approach.name}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {approach.theorist}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {approach.description}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-xs">
                          {eraLabels[approach.era]}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {categoryLabels[approach.category]}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {approach.keyConcepts.slice(0, 2).map(concept => (
                          <Badge
                            key={concept}
                            variant="outline"
                            className="text-xs bg-background"
                          >
                            {concept}
                          </Badge>
                        ))}
                        {approach.keyConcepts.length > 2 && (
                          <Badge variant="outline" className="text-xs bg-background">
                            +{approach.keyConcepts.length - 2}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>

        {/* Selected Summary */}
        {selectedApproaches.length > 0 && (
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <h4 className="font-semibold text-sm mb-3">Abordagens selecionadas:</h4>
              <div className="flex flex-wrap gap-2">
                {selectedApproaches.slice(0, 10).map(approachId => {
                  const approach = getApproachById(approachId);
                  return approach ? (
                    <Badge key={approach.id} variant="default">
                      {approach.name}
                    </Badge>
                  ) : null;
                })}
                {selectedApproaches.length > 10 && (
                  <Badge variant="secondary">
                    +{selectedApproaches.length - 10} mais
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {filteredApproaches.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Nenhuma abordagem encontrada com os filtros atuais.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
