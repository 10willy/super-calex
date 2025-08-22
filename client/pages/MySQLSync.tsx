import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Database,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  Play,
  Users,
  FileText,
  Activity
} from 'lucide-react';
import { safeFetch } from '@/lib/error-handling';

interface SyncStatus {
  connected: boolean;
  dataIntegrity: {
    users: { mysql: number; fallback: number; match: boolean };
    patients: { mysql: number; fallback: number; match: boolean };
    prospects: { mysql: number; fallback: number; match: boolean };
    overall: { synchronized: boolean; issues: string[] };
  };
  lastCheck: string;
  recommendedActions: string[];
}

interface SyncResult {
  users?: { synced: number; errors: string[] };
  patients?: { synced: number; errors: string[] };
  prospects?: { synced: number; errors: string[] };
  overall?: { success: boolean; totalSynced: number; totalErrors: number };
}

export default function MySQLSync() {
  const { user, token } = useAuth();
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);

  useEffect(() => {
    if (user && token) {
      fetchSyncStatus();
    }
  }, [user, token]);

  const fetchSyncStatus = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await safeFetch('/api/mysql-sync/status', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSyncStatus(data.data);
        } else {
          setError(data.error || 'Erreur lors de la récupération du statut');
        }
      } else {
        setError('Erreur lors de la récupération du statut');
      }
    } catch (error) {
      console.error('Error fetching sync status:', error);
      setError('Erreur lors de la récupération du statut');
    } finally {
      setIsLoading(false);
    }
  };

  const initializeDatabase = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await safeFetch('/api/mysql-sync/initialize', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          await fetchSyncStatus(); // Refresh status
        } else {
          setError(data.error || 'Erreur lors de l\'initialisation');
        }
      } else {
        setError('Erreur lors de l\'initialisation de la base de données');
      }
    } catch (error) {
      console.error('Error initializing database:', error);
      setError('Erreur lors de l\'initialisation de la base de données');
    } finally {
      setIsLoading(false);
    }
  };

  const syncAllData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await safeFetch('/api/mysql-sync/sync-all', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLastSyncResult(data.data);
        await fetchSyncStatus(); // Refresh status
      } else {
        setError('Erreur lors de la synchronisation');
      }
    } catch (error) {
      console.error('Error syncing data:', error);
      setError('Erreur lors de la synchronisation des données');
    } finally {
      setIsLoading(false);
    }
  };

  const syncUsers = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await safeFetch('/api/mysql-sync/sync-users', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLastSyncResult({ users: data.data });
        await fetchSyncStatus(); // Refresh status
      } else {
        setError('Erreur lors de la synchronisation des utilisateurs');
      }
    } catch (error) {
      console.error('Error syncing users:', error);
      setError('Erreur lors de la synchronisation des utilisateurs');
    } finally {
      setIsLoading(false);
    }
  };

  const testConnection = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await safeFetch('/api/mysql-sync/test-connection', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        await fetchSyncStatus(); // Refresh status
      } else {
        setError(data.error || 'Test de connexion échoué');
      }
    } catch (error) {
      console.error('Error testing connection:', error);
      setError('Erreur lors du test de connexion');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadReport = async () => {
    try {
      const response = await safeFetch('/api/mysql-sync/report', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Create and download JSON report
          const blob = new Blob([JSON.stringify(data.data, null, 2)], {
            type: 'application/json'
          });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          a.download = `mysql_sync_report_${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } else {
          setError('Erreur lors de la génération du rapport');
        }
      }
    } catch (error) {
      console.error('Error downloading report:', error);
      setError('Erreur lors du téléchargement du rapport');
    }
  };

  const getStatusIcon = (connected: boolean) => {
    if (connected) {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    } else {
      return <XCircle className="w-5 h-5 text-red-600" />;
    }
  };

  const getStatusBadge = (synchronized: boolean) => {
    if (synchronized) {
      return <Badge className="bg-green-100 text-green-800">Synchronisé</Badge>;
    } else {
      return <Badge className="bg-red-100 text-red-800">Non synchronisé</Badge>;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">🗄️ Synchronisation MySQL</h1>
          <p className="text-gray-600 mt-1">
            Gestion et synchronisation de la base de données MySQL
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={testConnection} disabled={isLoading} variant="outline">
            <Database className="w-4 h-4 mr-2" />
            Tester Connexion
          </Button>
          <Button onClick={downloadReport} disabled={isLoading} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Rapport
          </Button>
          <Button onClick={fetchSyncStatus} disabled={isLoading}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-red-700">{error}</AlertDescription>
        </Alert>
      )}

      {/* Connection Status */}
      {syncStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {getStatusIcon(syncStatus.connected)}
              État de la Connexion MySQL
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">
                  {syncStatus.connected ? 'Connecté' : 'Déconnecté'}
                </p>
                <p className="text-sm text-gray-500">
                  Dernière vérification: {new Date(syncStatus.lastCheck).toLocaleString('fr-FR')}
                </p>
              </div>
              {getStatusBadge(syncStatus.dataIntegrity.overall.synchronized)}
            </div>

            {syncStatus.recommendedActions.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Actions recommandées:</h4>
                <ul className="list-disc list-inside space-y-1">
                  {syncStatus.recommendedActions.map((action, index) => (
                    <li key={index} className="text-sm text-gray-600">{action}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Data Integrity */}
      {syncStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Intégrité des Données
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 border rounded-lg">
                <h4 className="font-medium text-gray-700">Utilisateurs</h4>
                <p className="text-2xl font-bold text-blue-600">
                  {syncStatus.dataIntegrity.users.mysql}
                </p>
                <p className="text-sm text-gray-500">
                  MySQL / {syncStatus.dataIntegrity.users.fallback} Fallback
                </p>
                {syncStatus.dataIntegrity.users.match ? 
                  <CheckCircle className="w-4 h-4 text-green-600 mx-auto mt-1" /> :
                  <XCircle className="w-4 h-4 text-red-600 mx-auto mt-1" />
                }
              </div>

              <div className="text-center p-4 border rounded-lg">
                <h4 className="font-medium text-gray-700">Patients</h4>
                <p className="text-2xl font-bold text-green-600">
                  {syncStatus.dataIntegrity.patients.mysql}
                </p>
                <p className="text-sm text-gray-500">
                  MySQL / {syncStatus.dataIntegrity.patients.fallback} Fallback
                </p>
                <CheckCircle className="w-4 h-4 text-green-600 mx-auto mt-1" />
              </div>

              <div className="text-center p-4 border rounded-lg">
                <h4 className="font-medium text-gray-700">Prospects</h4>
                <p className="text-2xl font-bold text-purple-600">
                  {syncStatus.dataIntegrity.prospects.mysql}
                </p>
                <p className="text-sm text-gray-500">
                  MySQL / {syncStatus.dataIntegrity.prospects.fallback} Fallback
                </p>
                <CheckCircle className="w-4 h-4 text-green-600 mx-auto mt-1" />
              </div>
            </div>

            {syncStatus.dataIntegrity.overall.issues.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2 text-red-700">Problèmes détectés:</h4>
                <ul className="list-disc list-inside space-y-1">
                  {syncStatus.dataIntegrity.overall.issues.map((issue, index) => (
                    <li key={index} className="text-sm text-red-600">{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sync Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Actions de Synchronisation
          </CardTitle>
          <CardDescription>
            Gérer la synchronisation des données entre le système de fallback et MySQL
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              onClick={initializeDatabase} 
              disabled={isLoading}
              className="h-20 flex flex-col items-center justify-center"
            >
              <Play className="w-6 h-6 mb-2" />
              <span>Initialiser la Base</span>
            </Button>

            <Button 
              onClick={syncUsers} 
              disabled={isLoading}
              variant="outline"
              className="h-20 flex flex-col items-center justify-center"
            >
              <Users className="w-6 h-6 mb-2" />
              <span>Synchroniser Utilisateurs</span>
            </Button>

            <Button 
              onClick={syncAllData} 
              disabled={isLoading}
              variant="outline"
              className="h-20 flex flex-col items-center justify-center"
            >
              <Database className="w-6 h-6 mb-2" />
              <span>Synchronisation Complète</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Last Sync Results */}
      {lastSyncResult && (
        <Card>
          <CardHeader>
            <CardTitle>Résultats de la Dernière Synchronisation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lastSyncResult.overall && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2">Résumé Global</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Enregistrements synchronisés</p>
                      <p className="text-xl font-bold text-green-600">
                        {lastSyncResult.overall.totalSynced}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Erreurs</p>
                      <p className="text-xl font-bold text-red-600">
                        {lastSyncResult.overall.totalErrors}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {lastSyncResult.users && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2">Utilisateurs</h4>
                  <p className="text-sm">
                    {lastSyncResult.users.synced} utilisateurs synchronisés
                  </p>
                  {lastSyncResult.users.errors.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm text-red-600">Erreurs:</p>
                      <ul className="list-disc list-inside text-xs text-red-500">
                        {lastSyncResult.users.errors.slice(0, 3).map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
