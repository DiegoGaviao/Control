import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useTherapist } from '@/hooks/useTherapist';
import { toast } from 'sonner';
import { Globe, Copy, Check, X } from 'lucide-react';

export function PublicProfileSettings() {
  const { therapist, refetch } = useTherapist();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [bio, setBio] = useState('');
  const [specialtiesInput, setSpecialtiesInput] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);

  useEffect(() => {
    if (therapist) {
      const therapistData = therapist as any;
      setEnabled(therapistData.public_profile_enabled || false);
      setBio(therapistData.bio || '');
      const savedSpecialties = therapistData.specialties || [];
      setSpecialties(savedSpecialties);
    }
  }, [therapist]);

  const therapistData = therapist as any;
  const profileUrl = therapistData?.profile_slug
    ? `${window.location.origin}/#/perfil/${therapistData.profile_slug}`
    : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    toast.success('Link copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddSpecialty = () => {
    if (specialtiesInput.trim()) {
      setSpecialties([...specialties, specialtiesInput.trim()]);
      setSpecialtiesInput('');
    }
  };

  const handleRemoveSpecialty = (index: number) => {
    setSpecialties(specialties.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!therapist?.id) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('therapists')
        .update({
          public_profile_enabled: enabled,
          bio,
          specialties,
        })
        .eq('id', therapist.id);

      if (error) throw error;

      toast.success('Perfil público atualizado!');
      refetch();
    } catch (error: any) {
      console.error('Error updating public profile:', error);
      toast.error('Erro ao atualizar perfil público.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-accent" />
              Perfil Público
            </CardTitle>
            <CardDescription>
              Compartilhe seu perfil profissional com potenciais pacientes
            </CardDescription>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
            disabled={loading}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {enabled && (
          <>
            {/* Public Profile URL */}
            {profileUrl && (
              <div className="p-3 bg-muted rounded-lg space-y-2">
                <Label className="text-xs text-muted-foreground">Link do Perfil Público</Label>
                <div className="flex gap-2">
                  <Input
                    value={profileUrl}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Bio */}
            <div>
              <Label htmlFor="bio">Sobre Você</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Conte um pouco sobre sua experiência, formação e abordagem terapêutica..."
                rows={6}
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {bio.length}/1000 caracteres
              </p>
            </div>

            {/* Specialties */}
            <div>
              <Label htmlFor="specialties">Especialidades</Label>
              <div className="flex gap-2">
                <Input
                  id="specialties"
                  value={specialtiesInput}
                  onChange={(e) => setSpecialtiesInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSpecialty())}
                  placeholder="Ex: Ansiedade, Depressão..."
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddSpecialty}
                >
                  Adicionar
                </Button>
              </div>
              {specialties.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {specialties.map((specialty, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="gap-1 pr-1"
                    >
                      {specialty}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(index)}
                        className="ml-1 hover:bg-muted rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={handleSave} disabled={loading}>
                {loading ? 'Salvando...' : 'Salvar Perfil Público'}
              </Button>
            </div>
          </>
        )}

        {!enabled && (
          <p className="text-sm text-muted-foreground">
            Ative o perfil público para compartilhar suas informações profissionais e permitir que
            potenciais pacientes entrem em contato com você.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
