import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/lib/auth';

export default function TestAuth() {
  const [email, setEmail] = useState('admin@calexoptic.com');
  const [password, setPassword] = useState('Admin@2024!');
  const [result, setResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login, user, token } = useAuth();

  const testCredentials = [
    { email: 'admin@calexoptic.com', password: 'Admin@2024!', role: 'Admin' },
    { email: 'commercial@calexoptic.com', password: 'Commercial@2024!', role: 'Commercial' },
    { email: 'doctor@calexoptic.com', password: 'Doctor@2024!', role: 'Doctor' },
    { email: 'receptionist@calexoptic.com', password: 'Reception@2024!', role: 'Receptionist' },
    { email: 'cashier@calexoptic.com', password: 'Cashier@2024!', role: 'Cashier' },
    { email: 'technician@calexoptic.com', password: 'Tech@2024!', role: 'Technician' },
    { email: 'insurance@calexoptic.com', password: 'Insurance@2024!', role: 'Insurance Manager' },
    { email: 'accountant@calexoptic.com', password: 'Account@2024!', role: 'Accountant' }
  ];

  const testLogin = async () => {
    try {
      setIsLoading(true);
      setResult(null);
      
      console.log('🔐 Testing login with:', email);
      const success = await login(email, password);
      
      setResult({
        type: 'login',
        success,
        message: success ? 'Login successful!' : 'Login failed!',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      setResult({
        type: 'error',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testUsersAPI = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      setResult({
        type: 'users',
        success: response.ok,
        data,
        status: response.status,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      setResult({
        type: 'error',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Authentication & User Management Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current User Status */}
          {user && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800">Currently Logged In:</h3>
              <p className="text-green-700">
                {user.firstName} {user.lastName} ({user.email}) - Role: {user.role}
              </p>
              <p className="text-sm text-green-600">Token: {token ? 'Available' : 'Missing'}</p>
            </div>
          )}

          {/* Quick Test Credentials */}
          <div>
            <h3 className="font-semibold mb-3">Quick Test Credentials:</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {testCredentials.map((cred) => (
                <Button
                  key={cred.email}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEmail(cred.email);
                    setPassword(cred.password);
                  }}
                >
                  {cred.role}
                </Button>
              ))}
            </div>
          </div>

          {/* Login Test */}
          <div className="space-y-3">
            <h3 className="font-semibold">Test Login:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-x-2">
              <Button onClick={testLogin} disabled={isLoading}>
                Test Login
              </Button>
              <Button onClick={testUsersAPI} disabled={isLoading || !token}>
                Test Users API
              </Button>
            </div>
          </div>

          {/* Results */}
          {result && (
            <div className="space-y-3">
              <h3 className="font-semibold">Result:</h3>
              <div className={`p-4 rounded-lg ${result.success ? 'bg-green-50' : 'bg-red-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`font-medium ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                    {result.type.toUpperCase()}: {result.success ? 'SUCCESS' : 'FAILED'}
                  </span>
                  <span className="text-sm text-gray-500">{result.timestamp}</span>
                </div>
                
                {result.message && (
                  <p className={result.success ? 'text-green-700' : 'text-red-700'}>
                    {result.message}
                  </p>
                )}
                
                {result.error && (
                  <p className="text-red-700 font-mono text-sm">
                    Error: {result.error}
                  </p>
                )}
                
                {result.data && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium">
                      View Raw Data
                    </summary>
                    <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
