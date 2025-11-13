import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Mail, MapPin, Phone, User } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import vitaLogo from '@/assets/vita-logo.png';

interface TherapistProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  specialties: string[] | null;
  clinic_name: string | null;
  clinic_address: string | null;
}

export default function PerfilPublico() {
  const { slug } = useParams<{ slug: string }>();
  const [therapist, setTherapist] = useState<TherapistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTherapist = async () => {
      if (!slug) return;

      try {
        const { data, error: fetchError } = await supabase
          .from('therapists')
          .select('id, name, email, phone, bio, specialties, clinic_name, clinic_address')
          .eq('profile_slug', slug)
          .eq('public_profile_enabled', true)
          .eq('active', true)
          .maybeSingle();

        if (fetchError) throw fetchError;

        if (!data) {
          setError('Perfil não encontrado ou não está público.');
        } else {
          setTherapist(data);
        }
      } catch (err: any) {
        console.error('Error fetching therapist:', err);
        setError('Erro ao carregar perfil do terapeuta.');
      } finally {
        setLoading(false);
      }
    };

    fetchTherapist();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <Card className="w-full max-w-3xl">
          <CardHeader>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !therapist) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <Card className="w-full max-w-3xl">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-primary p-4 rounded-2xl shadow-card">
                <img src={vitaLogo} alt="Vita" className="h-16 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertDescription>
                {error || 'Perfil não encontrado.'}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero p-4 md:p-8">
      {/* Header with Logo */}
      <div className="max-w-3xl mx-auto mb-6">
        <div className="flex justify-center">
          <div className="bg-white p-3 rounded-2xl shadow-lg">
            <img src={vitaLogo} alt="Vita" className="h-12 w-auto animate-[fade-in_0.5s_ease-out,scale-in_0.4s_ease-out]" />
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto space-y-6">
        {/* Main Profile Card */}
        <Card className="shadow-card-hover">
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="bg-primary-light p-4 rounded-full">
                <User className="h-8 w-8 text-primary" />
              </div>
              <div>
                <CardTitle className="text-3xl">{therapist.name}</CardTitle>
                <CardDescription className="text-lg">Terapeuta</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Bio */}
            {therapist.bio && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Sobre</h3>
                <p className="text-muted-foreground whitespace-pre-line">{therapist.bio}</p>
              </div>
            )}

            {/* Specialties */}
            {therapist.specialties && therapist.specialties.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Especialidades</h3>
                <div className="flex flex-wrap gap-2">
                  {therapist.specialties.map((specialty, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      {specialty}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Clinic Info */}
            {therapist.clinic_name && (
              <div className="pt-4 border-t">
                <h3 className="text-lg font-semibold mb-3">Informações do Consultório</h3>
                <div className="space-y-2">
                  <p className="font-medium">{therapist.clinic_name}</p>
                  {therapist.clinic_address && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="h-5 w-5 mt-0.5 flex-shrink-0" />
                      <span>{therapist.clinic_address}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contact Card */}
        <Card className="shadow-card-hover">
          <CardHeader>
            <CardTitle>Entre em Contato</CardTitle>
            <CardDescription>
              Para agendar uma consulta ou tirar dúvidas
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              {therapist.email && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  asChild
                >
                  <a href={`mailto:${therapist.email}`}>
                    <Mail className="h-5 w-5 mr-3" />
                    {therapist.email}
                  </a>
                </Button>
              )}

              {therapist.phone && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  asChild
                >
                  <a href={`tel:${therapist.phone}`}>
                    <Phone className="h-5 w-5 mr-3" />
                    {therapist.phone}
                  </a>
                </Button>
              )}

              <Button className="w-full" size="lg" asChild>
                <a href={`mailto:${therapist.email}?subject=Solicitação de Agendamento`}>
                  <Calendar className="h-5 w-5 mr-2" />
                  Solicitar Agendamento
                </a>
              </Button>
            </div>

            <p className="text-xs text-center text-muted-foreground mt-4">
              Powered by <span className="font-semibold">Ordini</span>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
