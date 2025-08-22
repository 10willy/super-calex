import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AuthTest() {
  const [result, setResult] = useState<any>(null);
  const [email, setEmail] = useState('admin@calexoptic.com');
  const [password, setPassword] = useState('Admin@2024!');
  const [loading, setLoading] = useState(false);

  const testUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/debug/users');
      const data = await response.json();
      setResult({ type: 'users', data });
    } catch (error) {
      setResult({ type: 'error', error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testLogin = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/debug/test-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      setResult({ type: 'login', data });
    } catch (error) {
      setResult({ type: 'error', error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testRealLogin = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      const data = await response.json();
      setResult({ type: 'real-login', data, status: response.status });
    } catch (error) {
      setResult({ type: 'error', error: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Authentication Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Button onClick={testUsers} disabled={loading}>
              Test Users
            </Button>
            <Button onClick={testLogin} disabled={loading}>
              Test Debug Login
            </Button>
            <Button onClick={testRealLogin} disabled={loading}>
              Test Real Login
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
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
          
          {result && (
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Result ({result.type}):</h3>
              <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
