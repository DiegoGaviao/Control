import { useTherapist } from '@/hooks/useTherapist';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Loader2, User, Shield, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function TherapistBadge() {
  const { user, isSuperuser } = useAuth();
  const { therapist, loading } = useTherapist();

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg border">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Carregando perfil...</span>
      </div>
    );
  }

  if (!therapist) {
    return (
      <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <Shield className="h-4 w-4 text-amber-600" />
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-900">
            {isSuperuser ? 'Modo Administrador' : 'Perfil Incompleto'}
          </p>
          <p className="text-xs text-amber-700">{user?.email}</p>
        </div>
        {isSuperuser && (
          <Badge variant="default" className="bg-amber-600">
            Admin
          </Badge>
        )}
      </div>
    );
  }

  // Check if user email differs from therapist email
  const isDifferentEmail = user?.email !== therapist.email;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 p-3 bg-primary/5 border border-primary/20 rounded-lg">
        <User className="h-4 w-4 text-primary" />
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">{therapist.name}</p>
          <p className="text-xs text-muted-foreground">
            Perfil do Terapeuta: {therapist.email}
          </p>
        </div>
        <div className="flex gap-1">
          <Badge variant="secondary" className="text-xs">
            Terapeuta
          </Badge>
          {isSuperuser && (
            <Badge variant="default" className="text-xs">
              Admin
            </Badge>
          )}
        </div>
      </div>
      
      {isDifferentEmail && (
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-xs text-blue-900">
            <strong>Login:</strong> {user?.email} • <strong>Operando como:</strong> {therapist.name}
            <br />
            Todos os registros criados serão vinculados ao perfil do terapeuta <strong>{therapist.name}</strong>.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
