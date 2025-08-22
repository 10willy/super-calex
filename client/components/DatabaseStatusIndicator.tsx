import { useState, useEffect } from 'react';
import { AlertTriangle, Database, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth';

interface DatabaseStatus {
  connected: boolean;
  type: string;
  connection?: {
    version: string;
    database: string;
    host: string;
    status: string;
  };
  error?: string;
  fallbackActive: boolean;
}

interface DatabaseStatusResponse {
  success: boolean;
  database: DatabaseStatus;
  recommendations: string[];
}

export function DatabaseStatusIndicator() {
  const { token } = useAuth();
  const [status, setStatus] = useState<DatabaseStatus | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkDatabaseStatus = async () => {
    if (!token) return;
    
    setIsChecking(true);
    try {
      const response = await fetch('/api/database/status-enhanced', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data: DatabaseStatusResponse = await response.json();
        setStatus(data.database);
        setLastCheck(new Date());
      }
    } catch (error) {
      console.error('Erreur lors de la vérification du statut de la base de données:', error);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkDatabaseStatus();
    // Vérifier le statut toutes les 30 secondes
    const interval = setInterval(checkDatabaseStatus, 30000);
    return () => clearInterval(interval);
  }, [token]);

  if (!status) {
    return null;
  }

  return (
    <div className="mb-6">
      <Alert className={status.connected ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}>
        <div className="flex items-center gap-2">
          {status.connected ? (
            <Database className="h-4 w-4 text-green-600" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          )}
          
          <div className="flex-1">
            <AlertTitle className="flex items-center gap-2">
              État de la Base de Données
              <Badge variant={status.connected ? 'default' : 'destructive'}>
                {status.connected ? (
                  <><Wifi className="h-3 w-3 mr-1" /> Connecté</>
                ) : (
                  <><WifiOff className="h-3 w-3 mr-1" /> Déconnecté</>
                )}
              </Badge>
            </AlertTitle>
            
            <AlertDescription className="mt-2">
              {status.connected ? (
                <div className="space-y-1">
                  <p className="text-green-700 font-medium">
                    ✅ MySQL connecté - Vos données sont sauvegardées de façon permanente
                  </p>
                  {status.connection && (
                    <div className="text-sm text-green-600">
                      <p>📊 Base: {status.connection.database}</p>
                      <p>🔗 Serveur: {status.connection.host}</p>
                      <p>📋 Version: {status.connection.version}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-orange-700 font-medium">
                    ⚠️ MySQL non accessible - Données temporaires en mémoire
                  </p>
                  <div className="text-sm text-orange-600">
                    <p className="font-medium">🚨 IMPORTANT: Vos données ne sont PAS sauvegardées!</p>
                    <p>Les utilisateurs/patients créés seront perdus au redémarrage.</p>
                  </div>
                  <div className="bg-orange-100 p-3 rounded-md mt-3">
                    <p className="font-medium text-orange-800 mb-2">Pour résoudre:</p>
                    <ol className="text-sm text-orange-700 space-y-1">
                      <li>1. Démarrez XAMPP Control Panel</li>
                      <li>2. Cliquez "Start" à côté de MySQL</li>
                      <li>3. Vérifiez que MySQL affiche "Running"</li>
                      <li>4. Actualisez cette page</li>
                    </ol>
                  </div>
                </div>
              )}
            </AlertDescription>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <Button 
              onClick={checkDatabaseStatus} 
              disabled={isChecking}
              variant="outline"
              size="sm"
            >
              {isChecking ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Vérifier
            </Button>
            {lastCheck && (
              <p className="text-xs text-gray-500">
                Dernière vérif: {lastCheck.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
      </Alert>
    </div>
  );
}

export default DatabaseStatusIndicator;
