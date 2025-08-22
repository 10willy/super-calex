import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, TestTube, User, RefreshCw } from 'lucide-react';
import AuthDebugInfo from '@/components/AuthDebugInfo';

export default function TestUserCreation() {
  const { user, token } = useAuth();
  const [testResults, setTestResults] = useState<any[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addResult = (result: any) => {
    setTestResults(prev => [...prev, { ...result, timestamp: new Date().toLocaleTimeString() }]);
  };

  const testAuthentication = async () => {
    try {
      console.log('🧪 Test d\'authentification...');
      
      const response = await fetch('/api/test/auth', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (response.ok) {
        addResult({
          type: 'auth',
          status: 'success',
          message: 'Authentification réussie',
          details: data.data
        });
      } else {
        addResult({
          type: 'auth',
          status: 'error',
          message: 'Échec authentification',
          details: data
        });
      }
    } catch (error) {
      addResult({
        type: 'auth',
        status: 'error',
        message: 'Erreur lors du test d\'authentification',
        details: error.message
      });
    }
  };

  const testUserCreation = async () => {
    try {
      console.log('🧪 Test de création d\'utilisateur...');
      
      const testUserData = {
        email: `test.commercial.${Date.now()}@calexoptic.com`,
        firstName: 'Test',
        lastName: 'Commercial',
        role: 'commercial',
        password: 'Commercial@2024!',
        isActive: true
      };

      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testUserData)
      });

      const responseText = await response.text();
      let data;
      
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        data = { rawResponse: responseText };
      }
      
      if (response.ok) {
        addResult({
          type: 'creation',
          status: 'success',
          message: 'Utilisateur créé avec succès',
          details: {
            createdUser: data.data,
            email: testUserData.email,
            role: testUserData.role
          }
        });
      } else {
        addResult({
          type: 'creation',
          status: 'error',
          message: `Échec création (${response.status})`,
          details: data
        });
      }
    } catch (error) {
      addResult({
        type: 'creation',
        status: 'error',
        message: 'Erreur lors du test de création',
        details: error.message
      });
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);
    setTestResults([]);
    
    try {
      await testAuthentication();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Pause entre les tests
      await testUserCreation();
    } finally {
      setIsRunning(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🧪 Test de Création d'Utilisateurs</h1>
          <p className="text-gray-600">Diagnostic et test des fonctionnalités de création d'utilisateurs/commerciaux</p>
        </div>

        {/* Auth Debug Info */}
        <AuthDebugInfo />

        {/* Test Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="h-5 w-5" />
              Tests Disponibles
            </CardTitle>
            <CardDescription>
              Exécutez les tests pour diagnostiquer les problèmes de création d'utilisateurs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Button 
                onClick={testAuthentication}
                disabled={isRunning || !token}
                variant="outline"
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Test Authentification
              </Button>
              
              <Button 
                onClick={testUserCreation}
                disabled={isRunning || !token || user?.role !== 'admin'}
                variant="outline"
              >
                <User className="mr-2 h-4 w-4" />
                Test Création Utilisateur
              </Button>
              
              <Button 
                onClick={runAllTests}
                disabled={isRunning || !token}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isRunning ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <TestTube className="mr-2 h-4 w-4" />
                )}
                {isRunning ? 'Tests en cours...' : 'Lancer Tous les Tests'}
              </Button>
              
              <Button 
                onClick={clearResults}
                disabled={isRunning}
                variant="ghost"
              >
                Effacer Résultats
              </Button>
            </div>

            {(!token || user?.role !== 'admin') && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <p className="text-yellow-800 text-sm">
                  ⚠️ {!token ? 'Vous devez être connecté' : 'Vous devez être administrateur'} pour exécuter tous les tests.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Test Results */}
        {testResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Résultats des Tests</CardTitle>
              <CardDescription>
                {testResults.length} test(s) exécuté(s)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {testResults.map((result, index) => (
                <div key={index} className="border rounded p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    {result.status === 'success' ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    )}
                    <Badge className={result.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                      {result.type === 'auth' ? 'Authentification' : 'Création'}
                    </Badge>
                    <span className="font-medium">{result.message}</span>
                    <span className="text-sm text-gray-500">{result.timestamp}</span>
                  </div>
                  
                  <div className="bg-gray-50 rounded p-3 text-xs">
                    <strong>Détails:</strong>
                    <pre className="mt-1 whitespace-pre-wrap">
                      {JSON.stringify(result.details, null, 2)}
                    </pre>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>1.</strong> Vérifiez d'abord l'état de votre authentification dans la section "Debug Authentification"</p>
            <p><strong>2.</strong> Lancez le "Test Authentification" pour vérifier que votre token est valide</p>
            <p><strong>3.</strong> Utilisez "Test Création Utilisateur" pour tester la création d'un commercial</p>
            <p><strong>4.</strong> Si des erreurs surviennent, examinez les détails dans les résultats</p>
            <p><strong>5.</strong> Les tests créent de vrais utilisateurs - supprimez-les si nécessaire</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
