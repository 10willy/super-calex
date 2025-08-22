import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  User, 
  Users, 
  Target, 
  BarChart3,
  Database,
  Shield,
  Settings
} from 'lucide-react';

interface TestResult {
  name: string;
  status: 'success' | 'error' | 'pending';
  message: string;
  details?: any;
}

export default function CommercialTest() {
  const { user, token, isAuthenticated } = useAuth();
  const [tests, setTests] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentCommercial, setCurrentCommercial] = useState<any>(null);

  const updateTest = (index: number, updates: Partial<TestResult>) => {
    setTests(prev => prev.map((test, i) => i === index ? { ...test, ...updates } : test));
  };

  const runCommercialTests = async () => {
    setIsRunning(true);
    setTests([
      { name: 'Authentication Status', status: 'pending', message: 'Checking authentication...' },
      { name: 'User Role Verification', status: 'pending', message: 'Verifying commercial role...' },
      { name: 'Token Validation', status: 'pending', message: 'Validating JWT token...' },
      { name: 'Commercial Profile Access', status: 'pending', message: 'Testing profile API access...' },
      { name: 'Prospects Access', status: 'pending', message: 'Testing prospects API access...' },
      { name: 'Dashboard Data Access', status: 'pending', message: 'Testing dashboard API access...' },
      { name: 'Performance Data Access', status: 'pending', message: 'Testing performance API access...' },
      { name: 'Database Connection', status: 'pending', message: 'Testing database connectivity...' }
    ]);

    try {
      // Test 1: Authentication Status
      if (isAuthenticated && user && token) {
        updateTest(0, {
          status: 'success',
          message: `✅ Authenticated as ${user.firstName} ${user.lastName}`,
          details: { userId: user.id, email: user.email }
        });
      } else {
        updateTest(0, {
          status: 'error',
          message: '❌ Not authenticated or missing user data'
        });
        setIsRunning(false);
        return;
      }

      // Test 2: User Role Verification
      if (user.role === 'commercial') {
        updateTest(1, {
          status: 'success',
          message: '✅ User has commercial role',
          details: { role: user.role }
        });
      } else {
        updateTest(1, {
          status: 'error',
          message: `❌ User has role "${user.role}", expected "commercial"`
        });
      }

      // Test 3: Token Validation
      try {
        const tokenResponse = await fetch('/api/auth/debug/test-token', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (tokenResponse.ok) {
          const tokenData = await tokenResponse.json();
          updateTest(2, {
            status: 'success',
            message: '✅ Token is valid and accepted by server',
            details: tokenData
          });
        } else {
          updateTest(2, {
            status: 'error',
            message: `❌ Token validation failed: ${tokenResponse.status}`
          });
        }
      } catch (error) {
        updateTest(2, {
          status: 'error',
          message: `❌ Token validation error: ${error.message}`
        });
      }

      // Test 4: Commercial Profile Access
      try {
        const profileResponse = await fetch(`/api/commercials/${user.id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          setCurrentCommercial(profileData.data);
          updateTest(3, {
            status: 'success',
            message: '✅ Commercial profile accessible',
            details: profileData.data
          });
        } else {
          const errorData = await profileResponse.text();
          updateTest(3, {
            status: 'error',
            message: `❌ Profile access failed: ${profileResponse.status}`,
            details: errorData
          });
        }
      } catch (error) {
        updateTest(3, {
          status: 'error',
          message: `❌ Profile access error: ${error.message}`
        });
      }

      // Test 5: Prospects Access
      try {
        const prospectsResponse = await fetch('/api/commercials/prospects', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (prospectsResponse.ok) {
          const prospectsData = await prospectsResponse.json();
          updateTest(4, {
            status: 'success',
            message: `✅ Prospects accessible (${prospectsData.data?.length || 0} prospects)`,
            details: prospectsData.data
          });
        } else {
          const errorData = await prospectsResponse.text();
          updateTest(4, {
            status: 'error',
            message: `❌ Prospects access failed: ${prospectsResponse.status}`,
            details: errorData
          });
        }
      } catch (error) {
        updateTest(4, {
          status: 'error',
          message: `❌ Prospects access error: ${error.message}`
        });
      }

      // Test 6: Dashboard Data Access
      try {
        const dashboardResponse = await fetch('/api/commercials/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (dashboardResponse.ok) {
          const dashboardData = await dashboardResponse.json();
          updateTest(5, {
            status: 'success',
            message: '✅ Dashboard data accessible',
            details: dashboardData.data
          });
        } else {
          const errorData = await dashboardResponse.text();
          updateTest(5, {
            status: 'error',
            message: `❌ Dashboard access failed: ${dashboardResponse.status}`,
            details: errorData
          });
        }
      } catch (error) {
        updateTest(5, {
          status: 'error',
          message: `❌ Dashboard access error: ${error.message}`
        });
      }

      // Test 7: Performance Data Access
      try {
        const performanceResponse = await fetch(`/api/commercials/${user.id}/performance`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (performanceResponse.ok) {
          const performanceData = await performanceResponse.json();
          updateTest(6, {
            status: 'success',
            message: '✅ Performance data accessible',
            details: performanceData.data
          });
        } else {
          const errorData = await performanceResponse.text();
          updateTest(6, {
            status: 'error',
            message: `❌ Performance access failed: ${performanceResponse.status}`,
            details: errorData
          });
        }
      } catch (error) {
        updateTest(6, {
          status: 'error',
          message: `❌ Performance access error: ${error.message}`
        });
      }

      // Test 8: Database Connection
      try {
        const dbResponse = await fetch('/api/database/status', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (dbResponse.ok) {
          const dbData = await dbResponse.json();
          updateTest(7, {
            status: dbData.data?.isConnected ? 'success' : 'error',
            message: dbData.data?.isConnected ? '✅ Database connected' : '⚠️ Database disconnected (fallback mode)',
            details: dbData.data
          });
        } else {
          updateTest(7, {
            status: 'error',
            message: `❌ Database status check failed: ${dbResponse.status}`
          });
        }
      } catch (error) {
        updateTest(7, {
          status: 'error',
          message: `❌ Database status error: ${error.message}`
        });
      }

    } catch (error) {
      console.error('Test suite error:', error);
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user?.role === 'commercial') {
      runCommercialTests();
    }
  }, [isAuthenticated, user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'pending':
        return <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800">Success</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800">Error</Badge>;
      case 'pending':
        return <Badge className="bg-blue-100 text-blue-800">Pending</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800">Unknown</Badge>;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <Alert className="max-w-md">
          <Shield className="h-4 w-4" />
          <AlertTitle>Authentication Required</AlertTitle>
          <AlertDescription>
            Please login as a commercial user to run the authentication tests.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (user?.role !== 'commercial') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Role Mismatch</AlertTitle>
          <AlertDescription>
            This test suite is designed for commercial users. Your current role is: {user?.role}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Commercial Authentication Test Suite
          </h1>
          <p className="text-gray-600">
            Testing authentication and API access for commercial users
          </p>
        </div>

        {/* User Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Current User Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Name</label>
                <p className="text-lg font-semibold">{user.firstName} {user.lastName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-lg">{user.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Role</label>
                <p className="text-lg">
                  <Badge className="bg-blue-100 text-blue-800">{user.role}</Badge>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Test Controls */}
        <div className="flex justify-center">
          <Button 
            onClick={runCommercialTests} 
            disabled={isRunning}
            size="lg"
            className="flex items-center gap-2"
          >
            {isRunning ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Settings className="h-4 w-4" />
            )}
            {isRunning ? 'Running Tests...' : 'Run Authentication Tests'}
          </Button>
        </div>

        {/* Test Results */}
        {tests.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Test Results
              </CardTitle>
              <CardDescription>
                Authentication and API access test results
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {tests.map((test, index) => (
                  <div key={index} className="flex items-start gap-3 p-4 border rounded-lg">
                    <div className="flex-shrink-0 mt-0.5">
                      {getStatusIcon(test.status)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{test.name}</h3>
                        {getStatusBadge(test.status)}
                      </div>
                      <p className="text-sm text-gray-600">{test.message}</p>
                      {test.details && (
                        <details className="mt-2">
                          <summary className="text-xs text-blue-600 cursor-pointer">
                            Show Details
                          </summary>
                          <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto">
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

        {/* Commercial Profile */}
        {currentCommercial && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Commercial Profile Data
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">ID</label>
                  <p className="font-mono text-sm">{currentCommercial.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <p>
                    <Badge className={currentCommercial.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {currentCommercial.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </p>
                </div>
                {currentCommercial.performance && (
                  <>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Total Prospects</label>
                      <p className="text-lg font-semibold">{currentCommercial.performance.totalProspects}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Conversion Rate</label>
                      <p className="text-lg font-semibold">{currentCommercial.performance.conversionRate.toFixed(1)}%</p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
