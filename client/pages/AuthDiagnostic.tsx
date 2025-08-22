import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, RefreshCw, Key, User } from 'lucide-react';

export default function AuthDiagnostic() {
  const { user, token, login } = useAuth();
  const [diagnosticResult, setDiagnosticResult] = useState<any>(null);
  const [loginForm, setLoginForm] = useState({
    email: 'admin@calexoptic.com',
    password: 'Admin@2024!'
  });
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);

  const addTestResult = (result: any) => {
    setTestResults(prev => [...prev, { ...result, timestamp: new Date().toLocaleTimeString() }]);
  };

  // Diagnostic automatique au chargement
  useEffect(() => {
    if (token) {
      runAuthDiagnostic();
    }
  }, [token]);

  const runAuthDiagnostic = async () => {
    try {
      console.log('🔍 Diagnostic d\'authentification...');
      
      const response = await fetch('/api/debug/auth', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      setDiagnosticResult(data);
      
      addTestResult({
        type: 'diagnostic',
        status: data.success ? 'success' : 'error',
        message: data.success ? 'Token valide' : 'Problème d\'authentification',
        details: data.debug
      });

    } catch (error) {
      console.error('❌ Erreur diagnostic:', error);
      addTestResult({
        type: 'diagnostic',
        status: 'error',
        message: 'Erreur lors du diagnostic',
        details: error.message
      });
    }
  };

  const testLogin = async () => {
    setIsRunning(true);
    try {
      console.log('🧪 Test de connexion...');
      
      const response = await fetch('/api/debug/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(loginForm)
      });

      const data = await response.json();
      
      if (data.success) {
        addTestResult({
          type: 'login',
          status: 'success',
          message: 'Connexion de test réussie',
          details: {
            user: data.user,
            tokenGenerated: !!data.token
          }
        });

        // Utiliser le nouveau token
        if (data.token) {
          localStorage.setItem('auth_token', data.token);
          localStorage.setItem('auth_user', JSON.stringify(data.user));
          window.location.reload(); // Recharger pour appliquer la nouvelle authentification
        }
      } else {
        addTestResult({
          type: 'login',
          status: 'error',
          message: 'Échec de connexion',
          details: data
        });
      }
    } catch (error) {
      addTestResult({
        type: 'login',
        status: 'error',
        message: 'Erreur lors du test de connexion',
        details: error.message
      });
    } finally {
      setIsRunning(false);
    }
  };

  const fixAuthentication = async () => {
    setIsRunning(true);
    try {
      // Étape 1: Nettoyer l'authentification actuelle
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      
      // Étape 2: Se reconnecter avec les identifiants par défaut
      const success = await login(loginForm.email, loginForm.password);
      
      if (success) {
        addTestResult({
          type: 'fix',
          status: 'success',
          message: 'Authentification corrigée avec succès',
          details: { email: loginForm.email }
        });
        
        // Recharger la page pour appliquer les changements
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        addTestResult({
          type: 'fix',
          status: 'error',
          message: 'Échec de la correction d\'authentification',
          details: 'Vérifiez les identifiants'
        });
      }
    } catch (error) {
      addTestResult({
        type: 'fix',
        status: 'error',
        message: 'Erreur lors de la correction',
        details: error.message
      });
    } finally {
      setIsRunning(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
    setDiagnosticResult(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🔧 Diagnostic d'Authentification</h1>
          <p className="text-gray-600">Résolution des problèmes d'authentification pour la création d'utilisateurs</p>
        </div>

        {/* État actuel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {user ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertCircle className="h-5 w-5 text-red-500" />}
              État d'Authentification Actuel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>Utilisateur:</strong>
                <Badge className={user ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                  {user ? `${user.email} (${user.role})` : 'Non connecté'}
                </Badge>
              </div>
              <div>
                <strong>Token:</strong>
                <Badge className={token ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                  {token ? 'Présent' : 'Absent'}
                </Badge>
              </div>
            </div>
            
            {token && (
              <div className="bg-gray-50 p-3 rounded text-xs">
                <strong>Token (aperçu):</strong> {token.substring(0, 30)}...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Formulaire de connexion de test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Test de Connexion
            </CardTitle>
            <CardDescription>
              Testez la connexion avec les identifiants par défaut
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="flex gap-4">
              <Button 
                onClick={testLogin}
                disabled={isRunning}
                variant="outline"
              >
                <User className="mr-2 h-4 w-4" />
                Tester la Connexion
              </Button>
              
              <Button 
                onClick={runAuthDiagnostic}
                disabled={isRunning || !token}
                variant="outline"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Diagnostic Token
              </Button>
              
              <Button 
                onClick={fixAuthentication}
                disabled={isRunning}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isRunning ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="mr-2 h-4 w-4" />
                )}
                Corriger Authentification
              </Button>
              
              <Button 
                onClick={clearResults}
                variant="ghost"
                disabled={isRunning}
              >
                Effacer
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Résultats des tests */}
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
                      {result.type}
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
            <CardTitle>🎯 Plan de Résolution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
              <strong>Problème:</strong> Erreurs 401 "Invalid or expired token" empêchent la création d'utilisateurs
            </div>
            
            <div className="space-y-2">
              <p><strong>Étape 1:</strong> Cliquez "Diagnostic Token" pour analyser le problème</p>
              <p><strong>Étape 2:</strong> Utilisez "Tester la Connexion" avec les identifiants par défaut</p>
              <p><strong>Étape 3:</strong> Cliquez "Corriger Authentification" pour résoudre automatiquement</p>
              <p><strong>Étape 4:</strong> Une fois corrigé, retournez à la gestion des utilisateurs</p>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded p-3">
              <strong>Résultat attendu:</strong> Authentification fonctionnelle → Création d'utilisateurs possible → Données sauvegardées en base
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
