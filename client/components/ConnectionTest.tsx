import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Clock, Wifi } from 'lucide-react';

interface TestResult {
  test: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  duration?: number;
}

export default function ConnectionTest() {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);

  const runTests = async () => {
    setIsRunning(true);
    setResults([]);

    const tests = [
      {
        name: 'Ping Test',
        url: '/api/ping',
        description: 'Basic server connectivity'
      },
      {
        name: 'Auth Test',
        url: '/api/auth/test',
        description: 'Authentication endpoint'
      },
      {
        name: 'Login Test',
        url: '/api/auth/login',
        description: 'Login endpoint with test credentials',
        method: 'POST',
        body: {
          email: 'admin@calexoptic.com',
          password: 'Admin@2024!'
        }
      }
    ];

    for (const test of tests) {
      const result: TestResult = {
        test: test.name,
        status: 'pending',
        message: `Testing ${test.description}...`
      };
      
      setResults(prev => [...prev, result]);

      try {
        const startTime = Date.now();
        
        const response = await fetch(test.url, {
          method: test.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          body: test.body ? JSON.stringify(test.body) : undefined,
          signal: AbortSignal.timeout(10000) // 10 second timeout
        });

        const duration = Date.now() - startTime;
        const data = await response.json();

        if (response.ok) {
          result.status = 'success';
          result.message = `✅ ${test.description} working (${duration}ms)`;
          result.duration = duration;
        } else {
          result.status = 'error';
          result.message = `❌ ${test.description} failed: ${response.status} - ${data.error || data.message}`;
          result.duration = duration;
        }
      } catch (error: any) {
        result.status = 'error';
        if (error.name === 'TimeoutError') {
          result.message = `⏰ ${test.description} timeout (>10s)`;
        } else if (error.name === 'AbortError') {
          result.message = `🚫 ${test.description} aborted`;
        } else {
          result.message = `❌ ${test.description} failed: ${error.message}`;
        }
      }

      setResults(prev => prev.map(r => r.test === test.name ? result : r));
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsRunning(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500 animate-pulse" />;
      default:
        return <Wifi className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Wifi className="h-5 w-5" />
          <span>Test de Connectivité</span>
        </CardTitle>
        <CardDescription>
          Testez la connectivité avec le serveur et les endpoints d'authentification
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runTests} 
          disabled={isRunning}
          className="w-full"
        >
          {isRunning ? 'Tests en cours...' : 'Lancer les tests'}
        </Button>

        {results.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Résultats des tests:</h3>
            {results.map((result, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(result.status)}
                  <div>
                    <p className="font-medium">{result.test}</p>
                    <p className="text-sm text-gray-600">{result.message}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {result.duration && (
                    <span className="text-xs text-gray-500">{result.duration}ms</span>
                  )}
                  <Badge className={getStatusColor(result.status)}>
                    {result.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-xs text-gray-500 mt-4">
          <p><strong>Note:</strong> Ces tests aident à diagnostiquer les problèmes de connexion et de timeout.</p>
        </div>
      </CardContent>
    </Card>
  );
}
