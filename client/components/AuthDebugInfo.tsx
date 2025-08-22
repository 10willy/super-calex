import React from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Copy } from 'lucide-react';

export const AuthDebugInfo: React.FC = () => {
  const { user, token, isLoading } = useAuth();

  const copyToken = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      alert('Token copié dans le presse-papiers');
    }
  };

  const debugData = {
    isAuthenticated: !!user && !!token,
    userEmail: user?.email || 'Aucun',
    userRole: user?.role || 'Aucun',
    userId: user?.id || 'Aucun',
    tokenExists: !!token,
    tokenLength: token?.length || 0,
    tokenPrefix: token ? token.substring(0, 20) + '...' : 'Aucun',
    isLoading
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {debugData.isAuthenticated ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-500" />
          )}
          Debug Authentification
        </CardTitle>
        <CardDescription>
          Informations de debug pour l'authentification en cours
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <strong>État:</strong>
            <Badge className={debugData.isAuthenticated ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
              {debugData.isAuthenticated ? 'Authentifié' : 'Non authentifié'}
            </Badge>
          </div>
          <div>
            <strong>Chargement:</strong>
            <Badge className={isLoading ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-800"}>
              {isLoading ? 'En cours...' : 'Terminé'}
            </Badge>
          </div>
        </div>

        <div className="space-y-2">
          <div><strong>Email:</strong> {debugData.userEmail}</div>
          <div><strong>Rôle:</strong> {debugData.userRole}</div>
          <div><strong>ID Utilisateur:</strong> {debugData.userId}</div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <strong>Token:</strong>
            <Badge className={debugData.tokenExists ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
              {debugData.tokenExists ? 'Présent' : 'Absent'}
            </Badge>
            {token && (
              <Button
                size="sm"
                variant="outline"
                onClick={copyToken}
                className="h-6 px-2"
              >
                <Copy className="h-3 w-3" />
              </Button>
            )}
          </div>
          <div><strong>Longueur du token:</strong> {debugData.tokenLength} caractères</div>
          <div className="text-xs text-gray-500"><strong>Aperçu:</strong> {debugData.tokenPrefix}</div>
        </div>

        <div className="bg-gray-50 p-3 rounded text-xs">
          <strong>Tests recommandés:</strong>
          <ul className="list-disc list-inside mt-1 space-y-1">
            <li>Vérifier que le token est valide</li>
            <li>Tester la création d'utilisateur</li>
            <li>Contrôler les permissions d'admin</li>
            <li>Valider la synchronisation avec la base de données</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuthDebugInfo;
