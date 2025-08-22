import { useState } from 'react';

const ApiTest = () => {
  const [testResult, setTestResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testApiConnection = async () => {
    setIsLoading(true);
    setTestResult('Testing...');

    try {
      // Test basic ping endpoint
      const response = await fetch('/api/ping');
      const data = await response.json();
      
      if (response.ok) {
        setTestResult(`✅ API Connected: ${data.message || 'pong'}`);
      } else {
        setTestResult(`❌ API Error: ${response.status} - ${data.error || 'Unknown error'}`);
      }
    } catch (error) {
      setTestResult(`❌ Network Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testAuthEndpoint = async () => {
    setIsLoading(true);
    setTestResult('Testing auth...');

    try {
      const response = await fetch('/api/auth/test');
      const data = await response.json();
      
      if (response.ok) {
        setTestResult(`✅ Auth Endpoint: ${data.message || 'Working'}`);
      } else {
        setTestResult(`❌ Auth Error: ${response.status} - ${data.error || 'Unknown error'}`);
      }
    } catch (error) {
      setTestResult(`❌ Auth Network Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white border border-gray-300 shadow-lg px-4 py-3 rounded z-50 max-w-sm">
      <div className="text-sm">
        <strong className="font-bold text-gray-800">API Test:</strong>
        <div className="mt-2 space-y-2">
          <div className="space-x-2">
            <button
              onClick={testApiConnection}
              disabled={isLoading}
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-1 px-2 rounded text-xs disabled:opacity-50"
            >
              Test Ping
            </button>
            <button
              onClick={testAuthEndpoint}
              disabled={isLoading}
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-1 px-2 rounded text-xs disabled:opacity-50"
            >
              Test Auth
            </button>
          </div>
          <div className="text-xs bg-gray-100 p-2 rounded min-h-[40px]">
            {testResult || 'Click buttons to test API connectivity'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiTest;
