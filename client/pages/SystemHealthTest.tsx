import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  Database, 
  Wifi,
  WifiOff,
  Server,
  Activity,
  Shield,
  Zap,
  Clock,
  HardDrive
} from 'lucide-react';

interface TestResult {
  name: string;
  status: 'success' | 'error' | 'warning' | 'pending';
  message: string;
  details?: any;
  timing?: number;
}

interface SystemHealth {
  database: 'connected' | 'disconnected' | 'error';
  api: 'online' | 'offline' | 'degraded';
  auth: 'valid' | 'invalid' | 'expired';
  fallback: 'available' | 'unavailable' | 'active';
  sync: 'synced' | 'pending' | 'failed';
}

export default function SystemHealthTest() {
  const { user, token, isAuthenticated } = useAuth();
  const [tests, setTests] = useState<TestResult[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    database: 'disconnected',
    api: 'offline',
    auth: 'invalid',
    fallback: 'unavailable',
    sync: 'failed'
  });
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const updateTest = (index: number, updates: Partial<TestResult>) => {
    setTests(prev => prev.map((test, i) => i === index ? { ...test, ...updates } : test));
    setProgress(((index + 1) / 10) * 100);
  };

  const updateSystemHealth = (component: keyof SystemHealth, status: SystemHealth[keyof SystemHealth]) => {
    setSystemHealth(prev => ({ ...prev, [component]: status }));
  };

  const runSystemHealthTests = async () => {
    setIsRunning(true);
    setProgress(0);
    setLastUpdate(new Date());
    
    setTests([
      { name: 'Database Connectivity', status: 'pending', message: 'Testing MySQL connection...' },
      { name: 'API Server Health', status: 'pending', message: 'Checking API server status...' },
      { name: 'Authentication System', status: 'pending', message: 'Validating auth system...' },
      { name: 'Data Sync Status', status: 'pending', message: 'Checking data synchronization...' },
      { name: 'Fallback System', status: 'pending', message: 'Testing fallback mechanisms...' },
      { name: 'Commercial Routes', status: 'pending', message: 'Testing commercial API routes...' },
      { name: 'Patient Management', status: 'pending', message: 'Testing patient operations...' },
      { name: 'Prospect Management', status: 'pending', message: 'Testing prospect operations...' },
      { name: 'Performance Metrics', status: 'pending', message: 'Checking system performance...' },
      { name: 'Overall System Status', status: 'pending', message: 'Evaluating overall health...' }
    ]);

    try {
      // Test 1: Database Connectivity
      const startTime = Date.now();
      try {
        const dbResponse = await fetch('/api/database/status', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        
        const timing = Date.now() - startTime;
        
        if (dbResponse.ok) {
          const dbData = await dbResponse.json();
          if (dbData.success && dbData.data?.connected) {
            updateTest(0, {
              status: 'success',
              message: `✅ MySQL connected (${dbData.data.tablesCount || 0} tables)`,
              details: dbData.data,
              timing
            });
            updateSystemHealth('database', 'connected');
          } else {
            updateTest(0, {
              status: 'warning',
              message: '⚠️ Database available but not connected',
              details: dbData.data,
              timing
            });
            updateSystemHealth('database', 'disconnected');
          }
        } else {
          throw new Error(`HTTP ${dbResponse.status}`);
        }
      } catch (error) {
        updateTest(0, {
          status: 'error',
          message: '❌ Database connection failed',
          details: { error: error.message },
          timing: Date.now() - startTime
        });
        updateSystemHealth('database', 'error');
      }

      // Test 2: API Server Health
      try {
        const apiStart = Date.now();
        const pingResponse = await fetch('/api/ping');
        const timing = Date.now() - apiStart;
        
        if (pingResponse.ok) {
          const pingData = await pingResponse.json();
          updateTest(1, {
            status: 'success',
            message: `✅ API server healthy (${timing}ms response)`,
            details: pingData,
            timing
          });
          updateSystemHealth('api', 'online');
        } else {
          throw new Error(`HTTP ${pingResponse.status}`);
        }
      } catch (error) {
        updateTest(1, {
          status: 'error',
          message: '❌ API server unreachable',
          details: { error: error.message }
        });
        updateSystemHealth('api', 'offline');
      }

      // Test 3: Authentication System
      if (isAuthenticated && token) {
        try {
          const authStart = Date.now();
          const authResponse = await fetch('/api/auth/debug/test-token', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const timing = Date.now() - authStart;
          
          if (authResponse.ok) {
            const authData = await authResponse.json();
            updateTest(2, {
              status: 'success',
              message: `✅ Authentication valid for ${user?.email}`,
              details: authData,
              timing
            });
            updateSystemHealth('auth', 'valid');
          } else {
            throw new Error(`HTTP ${authResponse.status}`);
          }
        } catch (error) {
          updateTest(2, {
            status: 'error',
            message: '❌ Authentication validation failed',
            details: { error: error.message }
          });
          updateSystemHealth('auth', 'invalid');
        }
      } else {
        updateTest(2, {
          status: 'warning',
          message: '⚠️ Not authenticated',
          details: { authenticated: false }
        });
        updateSystemHealth('auth', 'invalid');
      }

      // Test 4: Data Sync Status
      try {
        const syncStart = Date.now();
        const syncResponse = await fetch('/api/users/sync/status', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        const timing = Date.now() - syncStart;
        
        if (syncResponse.ok) {
          const syncData = await syncResponse.json();
          const isConnected = syncData.data?.isConnected;
          
          updateTest(3, {
            status: isConnected ? 'success' : 'warning',
            message: isConnected ? '✅ Data sync active' : '⚠️ Using fallback mode',
            details: syncData.data,
            timing
          });
          updateSystemHealth('sync', isConnected ? 'synced' : 'pending');
        } else {
          throw new Error(`HTTP ${syncResponse.status}`);
        }
      } catch (error) {
        updateTest(3, {
          status: 'warning',
          message: '⚠️ Sync status unavailable, testing fallback',
          details: { error: error.message }
        });
        updateSystemHealth('sync', 'failed');
      }

      // Test 5: Fallback System
      try {
        const fallbackStart = Date.now();
        const fallbackResponse = await fetch('/api/auth/debug/users');
        const timing = Date.now() - fallbackStart;
        
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          updateTest(4, {
            status: 'success',
            message: `✅ Fallback system active (${fallbackData.mockUsers} users)`,
            details: fallbackData,
            timing
          });
          updateSystemHealth('fallback', 'available');
        } else {
          throw new Error(`HTTP ${fallbackResponse.status}`);
        }
      } catch (error) {
        updateTest(4, {
          status: 'error',
          message: '❌ Fallback system unavailable',
          details: { error: error.message }
        });
        updateSystemHealth('fallback', 'unavailable');
      }

      // Test 6: Commercial Routes
      if (token) {
        try {
          const commercialStart = Date.now();
          const commercialResponse = await fetch('/api/commercials', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const timing = Date.now() - commercialStart;
          
          if (commercialResponse.ok) {
            const commercialData = await commercialResponse.json();
            updateTest(5, {
              status: 'success',
              message: `✅ Commercial routes accessible (${commercialData.data?.length || 0} records)`,
              details: commercialData,
              timing
            });
          } else {
            const errorText = await commercialResponse.text();
            updateTest(5, {
              status: 'warning',
              message: `⚠️ Commercial routes limited access (${commercialResponse.status})`,
              details: { status: commercialResponse.status, error: errorText },
              timing
            });
          }
        } catch (error) {
          updateTest(5, {
            status: 'error',
            message: '❌ Commercial routes failed',
            details: { error: error.message }
          });
        }
      } else {
        updateTest(5, {
          status: 'warning',
          message: '⚠️ Authentication required for commercial routes'
        });
      }

      // Test 7: Patient Management
      if (token) {
        try {
          const patientStart = Date.now();
          const patientResponse = await fetch('/api/patients?limit=1', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const timing = Date.now() - patientStart;
          
          if (patientResponse.ok) {
            const patientData = await patientResponse.json();
            updateTest(6, {
              status: 'success',
              message: `✅ Patient management functional`,
              details: patientData,
              timing
            });
          } else {
            updateTest(6, {
              status: 'warning',
              message: `⚠️ Patient management limited (${patientResponse.status})`,
              timing
            });
          }
        } catch (error) {
          updateTest(6, {
            status: 'error',
            message: '❌ Patient management failed',
            details: { error: error.message }
          });
        }
      } else {
        updateTest(6, {
          status: 'warning',
          message: '⚠️ Authentication required for patient management'
        });
      }

      // Test 8: Prospect Management
      if (token) {
        try {
          const prospectStart = Date.now();
          const prospectResponse = await fetch('/api/prospects?limit=1', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const timing = Date.now() - prospectStart;
          
          if (prospectResponse.ok) {
            const prospectData = await prospectResponse.json();
            updateTest(7, {
              status: 'success',
              message: `✅ Prospect management functional`,
              details: prospectData,
              timing
            });
          } else {
            updateTest(7, {
              status: 'warning',
              message: `⚠️ Prospect management limited (${prospectResponse.status})`,
              timing
            });
          }
        } catch (error) {
          updateTest(7, {
            status: 'error',
            message: '❌ Prospect management failed',
            details: { error: error.message }
          });
        }
      } else {
        updateTest(7, {
          status: 'warning',
          message: '⚠️ Authentication required for prospect management'
        });
      }

      // Test 9: Performance Metrics
      try {
        const perfStart = Date.now();
        const perfResponse = await fetch('/api/ping');
        const timing = Date.now() - perfStart;
        
        updateTest(8, {
          status: timing < 1000 ? 'success' : timing < 3000 ? 'warning' : 'error',
          message: timing < 1000 ? 
            `✅ Good performance (${timing}ms)` : 
            timing < 3000 ? 
              `⚠️ Moderate performance (${timing}ms)` : 
              `❌ Poor performance (${timing}ms)`,
          details: { responseTime: timing },
          timing
        });
      } catch (error) {
        updateTest(8, {
          status: 'error',
          message: '❌ Performance test failed',
          details: { error: error.message }
        });
      }

      // Test 10: Overall System Status
      const successCount = tests.filter(t => t.status === 'success').length;
      const warningCount = tests.filter(t => t.status === 'warning').length;
      const errorCount = tests.filter(t => t.status === 'error').length;
      
      let overallStatus: 'success' | 'warning' | 'error';
      let overallMessage: string;
      
      if (errorCount === 0 && warningCount <= 2) {
        overallStatus = 'success';
        overallMessage = '✅ System fully operational';
      } else if (errorCount <= 2) {
        overallStatus = 'warning';
        overallMessage = '⚠️ System operational with warnings';
      } else {
        overallStatus = 'error';
        overallMessage = '❌ System experiencing issues';
      }
      
      updateTest(9, {
        status: overallStatus,
        message: overallMessage,
        details: { successCount, warningCount, errorCount }
      });

    } catch (error) {
      console.error('System health test error:', error);
    } finally {
      setIsRunning(false);
      setProgress(100);
      setLastUpdate(new Date());
    }
  };

  useEffect(() => {
    // Run initial test on mount
    runSystemHealthTests();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'pending':
        return <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800">Operational</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800">Error</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>;
      case 'pending':
        return <Badge className="bg-blue-100 text-blue-800">Testing</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">Unknown</Badge>;
    }
  };

  const getHealthIcon = (component: keyof SystemHealth) => {
    const status = systemHealth[component];
    switch (component) {
      case 'database':
        return status === 'connected' ? 
          <Database className="h-6 w-6 text-green-600" /> : 
          <Database className="h-6 w-6 text-red-600" />;
      case 'api':
        return status === 'online' ? 
          <Server className="h-6 w-6 text-green-600" /> : 
          <Server className="h-6 w-6 text-red-600" />;
      case 'auth':
        return status === 'valid' ? 
          <Shield className="h-6 w-6 text-green-600" /> : 
          <Shield className="h-6 w-6 text-red-600" />;
      case 'fallback':
        return status === 'available' ? 
          <HardDrive className="h-6 w-6 text-green-600" /> : 
          <HardDrive className="h-6 w-6 text-red-600" />;
      case 'sync':
        return status === 'synced' ? 
          <Wifi className="h-6 w-6 text-green-600" /> : 
          <WifiOff className="h-6 w-6 text-yellow-600" />;
      default:
        return <Activity className="h-6 w-6 text-gray-600" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            System Health Monitor
          </h1>
          <p className="text-gray-600">
            Monitoring database connectivity, fallback systems, and overall health
          </p>
          <p className="text-sm text-gray-500">
            Last updated: {lastUpdate.toLocaleString('fr-FR')}
          </p>
        </div>

        {/* System Health Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              System Status Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Object.entries(systemHealth).map(([component, status]) => (
                <div key={component} className="text-center">
                  <div className="flex justify-center mb-2">
                    {getHealthIcon(component as keyof SystemHealth)}
                  </div>
                  <p className="text-sm font-medium capitalize">{component}</p>
                  <p className="text-xs text-gray-500 capitalize">{status}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Progress */}
        {isRunning && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <div className="flex-1">
                  <Progress value={progress} className="w-full" />
                </div>
                <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Control Panel */}
        <div className="flex justify-center gap-4">
          <Button 
            onClick={runSystemHealthTests} 
            disabled={isRunning}
            size="lg"
            className="flex items-center gap-2"
          >
            {isRunning ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {isRunning ? 'Running Tests...' : 'Run Health Check'}
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => window.location.reload()}
            size="lg"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Page
          </Button>
        </div>

        {/* Test Results */}
        {tests.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Detailed Test Results
              </CardTitle>
              <CardDescription>
                Comprehensive system health validation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {tests.map((test, index) => (
                  <div key={index} className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex-shrink-0 mt-0.5">
                      {getStatusIcon(test.status)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{test.name}</h3>
                        <div className="flex items-center gap-2">
                          {test.timing && (
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {test.timing}ms
                            </span>
                          )}
                          {getStatusBadge(test.status)}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{test.message}</p>
                      {test.details && (
                        <details className="mt-2">
                          <summary className="text-xs text-blue-600 cursor-pointer">
                            Show Technical Details
                          </summary>
                          <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto max-h-32">
                            {JSON.stringify(test.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Deployment Readiness */}
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertTitle>Deployment Readiness</AlertTitle>
          <AlertDescription>
            Le système utilise un fallback robuste qui permet un fonctionnement en mode hors ligne quand MySQL n'est pas disponible. 
            Pour un déploiement local optimal, assurez-vous que XAMPP MySQL est en cours d'exécution.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}
