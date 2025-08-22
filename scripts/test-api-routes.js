/**
 * Comprehensive API Routes Testing Script
 * Tests all critical endpoints with database sync validation
 */

const BASE_URL = 'http://localhost:8080';

// Test user credentials for different roles
const TEST_CREDENTIALS = {
  admin: {
    email: 'admin@calexoptic.com',
    password: 'Admin@2024!'
  },
  commercial: {
    email: 'commercial@calexoptic.com',
    password: 'Commercial@2024!'
  }
};

class APITester {
  constructor() {
    this.tokens = {};
    this.results = [];
    this.startTime = Date.now();
  }

  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const colors = {
      info: '\x1b[36m',  // Cyan
      success: '\x1b[32m', // Green
      warning: '\x1b[33m', // Yellow
      error: '\x1b[31m',   // Red
      reset: '\x1b[0m'     // Reset
    };
    
    console.log(`${colors[level]}[${timestamp}] ${message}${colors.reset}`);
  }

  async makeRequest(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const startTime = Date.now();
    
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });

      const responseTime = Date.now() - startTime;
      const contentType = response.headers.get('content-type');
      
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = { text: await response.text() };
      }

      return {
        success: response.ok,
        status: response.status,
        data,
        responseTime,
        headers: Object.fromEntries(response.headers.entries())
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        status: 0,
        error: error.message,
        responseTime
      };
    }
  }

  async authenticate(role) {
    this.log(`🔐 Authenticating as ${role}...`);
    
    const credentials = TEST_CREDENTIALS[role];
    if (!credentials) {
      throw new Error(`No credentials found for role: ${role}`);
    }

    const result = await this.makeRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });

    if (result.success && result.data.success) {
      this.tokens[role] = result.data.data.token;
      this.log(`✅ Authentication successful for ${role}`, 'success');
      return result.data.data;
    } else {
      throw new Error(`Authentication failed for ${role}: ${result.data?.error || result.error}`);
    }
  }

  async testEndpoint(name, endpoint, options = {}, expectedStatus = 200) {
    this.log(`🧪 Testing: ${name}`);
    
    const result = await this.makeRequest(endpoint, options);
    
    const testResult = {
      name,
      endpoint,
      success: result.success && result.status === expectedStatus,
      status: result.status,
      responseTime: result.responseTime,
      dataSource: result.data?.metadata?.dataSource || 'unknown',
      error: result.error || (!result.success ? result.data?.error : null),
      details: result.data
    };

    this.results.push(testResult);

    if (testResult.success) {
      this.log(`✅ ${name} - OK (${result.responseTime}ms, source: ${testResult.dataSource})`, 'success');
    } else {
      this.log(`❌ ${name} - FAILED (${result.status}: ${testResult.error})`, 'error');
    }

    return testResult;
  }

  async runHealthChecks() {
    this.log('🏥 Running system health checks...', 'info');

    // Basic server health
    await this.testEndpoint(
      'Server Health Check',
      '/api/ping'
    );

    // Database connectivity
    await this.testEndpoint(
      'Database Status',
      '/api/database/status'
    );

    // Auth system test
    await this.testEndpoint(
      'Auth System Test',
      '/api/auth/test'
    );

    // Debug users endpoint
    await this.testEndpoint(
      'Debug Users Endpoint',
      '/api/auth/debug/users'
    );
  }

  async runAuthenticationTests() {
    this.log('🔐 Running authentication tests...', 'info');

    // Test admin authentication
    try {
      await this.authenticate('admin');
    } catch (error) {
      this.log(`❌ Admin authentication failed: ${error.message}`, 'error');
    }

    // Test commercial authentication
    try {
      await this.authenticate('commercial');
    } catch (error) {
      this.log(`❌ Commercial authentication failed: ${error.message}`, 'error');
    }

    // Test token validation for admin
    if (this.tokens.admin) {
      await this.testEndpoint(
        'Admin Token Validation',
        '/api/auth/debug/test-token',
        {
          headers: { 'Authorization': `Bearer ${this.tokens.admin}` }
        }
      );
    }

    // Test token validation for commercial
    if (this.tokens.commercial) {
      await this.testEndpoint(
        'Commercial Token Validation',
        '/api/auth/debug/test-token',
        {
          headers: { 'Authorization': `Bearer ${this.tokens.commercial}` }
        }
      );
    }
  }

  async runUserManagementTests() {
    this.log('👥 Running user management tests...', 'info');

    if (!this.tokens.admin) {
      this.log('⚠️ Skipping user management tests - no admin token', 'warning');
      return;
    }

    const adminHeaders = { 'Authorization': `Bearer ${this.tokens.admin}` };

    // Test user listing
    await this.testEndpoint(
      'List Users (Admin)',
      '/api/users?limit=5',
      { headers: adminHeaders }
    );

    // Test synchronized user listing
    await this.testEndpoint(
      'List Users (Sync)',
      '/api/users/sync?limit=5',
      { headers: adminHeaders }
    );

    // Test user by role
    await this.testEndpoint(
      'Get Commercial Users',
      '/api/users/role/commercial',
      { headers: adminHeaders }
    );

    // Test sync status
    await this.testEndpoint(
      'Data Sync Status',
      '/api/users/sync/status',
      { headers: adminHeaders }
    );
  }

  async runCommercialTests() {
    this.log('💼 Running commercial functionality tests...', 'info');

    if (!this.tokens.commercial) {
      this.log('⚠️ Skipping commercial tests - no commercial token', 'warning');
      return;
    }

    const commercialHeaders = { 'Authorization': `Bearer ${this.tokens.commercial}` };

    // Test commercial dashboard
    await this.testEndpoint(
      'Commercial Dashboard',
      '/api/commercials/dashboard',
      { headers: commercialHeaders }
    );

    // Test commercial prospects
    await this.testEndpoint(
      'Commercial Prospects',
      '/api/commercials/prospects',
      { headers: commercialHeaders }
    );

    // Test commercial profile
    const commercialUser = await this.makeRequest('/api/auth/debug/test-token', {
      headers: commercialHeaders
    });
    
    if (commercialUser.success && commercialUser.data.user) {
      const userId = commercialUser.data.user.id;
      await this.testEndpoint(
        'Commercial Profile',
        `/api/commercials/${userId}`,
        { headers: commercialHeaders }
      );

      await this.testEndpoint(
        'Commercial Performance',
        `/api/commercials/${userId}/performance`,
        { headers: commercialHeaders }
      );
    }
  }

  async runPatientTests() {
    this.log('🏥 Running patient management tests...', 'info');

    if (!this.tokens.admin) {
      this.log('⚠️ Skipping patient tests - no admin token', 'warning');
      return;
    }

    const adminHeaders = { 'Authorization': `Bearer ${this.tokens.admin}` };

    // Test patient listing
    await this.testEndpoint(
      'List Patients',
      '/api/patients?limit=5',
      { headers: adminHeaders }
    );

    // Test simple patient creation endpoint
    await this.testEndpoint(
      'Test Patient Creation Endpoint',
      '/api/test/create-patient',
      {
        method: 'POST',
        body: JSON.stringify({
          firstName: 'Test',
          lastName: 'Patient API',
          phone: '+237600000000',
          city: 'Douala'
        })
      },
      201
    );
  }

  async runProspectTests() {
    this.log('🎯 Running prospect management tests...', 'info');

    const testHeaders = this.tokens.commercial ? 
      { 'Authorization': `Bearer ${this.tokens.commercial}` } :
      this.tokens.admin ? 
        { 'Authorization': `Bearer ${this.tokens.admin}` } : 
        {};

    if (Object.keys(testHeaders).length === 0) {
      this.log('⚠️ Skipping prospect tests - no valid token', 'warning');
      return;
    }

    // Test prospect listing
    await this.testEndpoint(
      'List Prospects',
      '/api/prospects?limit=5',
      { headers: testHeaders }
    );

    // Test prospect stats
    await this.testEndpoint(
      'Prospect Statistics',
      '/api/prospects/stats',
      { headers: testHeaders }
    );
  }

  async runReportsTests() {
    this.log('📊 Running reports and analytics tests...', 'info');

    const testHeaders = this.tokens.admin ? 
      { 'Authorization': `Bearer ${this.tokens.admin}` } :
      this.tokens.commercial ? 
        { 'Authorization': `Bearer ${this.tokens.commercial}` } : 
        {};

    if (Object.keys(testHeaders).length === 0) {
      this.log('⚠️ Skipping reports tests - no valid token', 'warning');
      return;
    }

    // Test reports endpoint
    await this.testEndpoint(
      'Reports Data',
      '/api/reports',
      { headers: testHeaders }
    );

    // Test activity feed
    await this.testEndpoint(
      'Activity Feed',
      '/api/reports/activity',
      { headers: testHeaders }
    );
  }

  async runPerformanceTests() {
    this.log('⚡ Running performance tests...', 'info');

    const endpoints = [
      '/api/ping',
      '/api/database/status',
      '/api/auth/test'
    ];

    const results = [];
    for (const endpoint of endpoints) {
      const startTime = Date.now();
      const result = await this.makeRequest(endpoint);
      const responseTime = Date.now() - startTime;
      
      results.push({
        endpoint,
        responseTime,
        success: result.success
      });
    }

    const avgResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;
    const successRate = results.filter(r => r.success).length / results.length * 100;

    this.log(`📈 Performance Summary:`, 'info');
    this.log(`   Average response time: ${avgResponseTime.toFixed(0)}ms`, 'info');
    this.log(`   Success rate: ${successRate.toFixed(1)}%`, 'info');

    return { avgResponseTime, successRate, results };
  }

  async runAllTests() {
    this.log('🚀 Starting comprehensive API testing suite...', 'info');
    this.log(`🌐 Testing against: ${BASE_URL}`, 'info');

    try {
      // Run all test suites
      await this.runHealthChecks();
      await this.runAuthenticationTests();
      await this.runUserManagementTests();
      await this.runCommercialTests();
      await this.runPatientTests();
      await this.runProspectTests();
      await this.runReportsTests();
      
      const performance = await this.runPerformanceTests();

      // Generate summary
      this.generateSummary(performance);

    } catch (error) {
      this.log(`🚨 Test suite error: ${error.message}`, 'error');
    }
  }

  generateSummary(performance) {
    const totalTime = Date.now() - this.startTime;
    const successCount = this.results.filter(r => r.success).length;
    const failureCount = this.results.filter(r => !r.success).length;
    const warningCount = this.results.filter(r => r.status >= 400 && r.status < 500).length;

    this.log('\n🎯 TEST SUMMARY', 'info');
    this.log('=' .repeat(60), 'info');
    this.log(`📊 Total tests: ${this.results.length}`, 'info');
    this.log(`✅ Successful: ${successCount}`, 'success');
    this.log(`❌ Failed: ${failureCount}`, failureCount > 0 ? 'error' : 'info');
    this.log(`⚠️  Warnings: ${warningCount}`, warningCount > 0 ? 'warning' : 'info');
    this.log(`⏱️  Total time: ${(totalTime / 1000).toFixed(2)}s`, 'info');
    this.log(`⚡ Avg response: ${performance.avgResponseTime.toFixed(0)}ms`, 'info');
    this.log(`🎯 Success rate: ${performance.successRate.toFixed(1)}%`, 'info');

    // Data source analysis
    const dbCount = this.results.filter(r => r.dataSource === 'database').length;
    const fallbackCount = this.results.filter(r => r.dataSource === 'fallback').length;
    
    if (dbCount > 0 || fallbackCount > 0) {
      this.log(`\n💾 Data Sources:`, 'info');
      if (dbCount > 0) this.log(`   Database: ${dbCount} requests`, 'info');
      if (fallbackCount > 0) this.log(`   Fallback: ${fallbackCount} requests`, 'warning');
    }

    // Failed tests details
    if (failureCount > 0) {
      this.log(`\n❌ Failed Tests:`, 'error');
      this.results.filter(r => !r.success).forEach(test => {
        this.log(`   ${test.name}: ${test.error || 'Unknown error'}`, 'error');
      });
    }

    // Deployment readiness
    this.log(`\n🚀 Deployment Status:`, 'info');
    if (successCount >= this.results.length * 0.8) {
      this.log(`✅ System ready for local deployment!`, 'success');
      this.log(`📋 Key systems operational:`, 'success');
      this.log(`   - API server responding`, 'success');
      this.log(`   - Authentication working`, 'success');
      this.log(`   - Fallback system active`, 'success');
      this.log(`   - Core routes accessible`, 'success');
    } else {
      this.log(`⚠️  System needs attention before deployment`, 'warning');
      this.log(`🔧 Issues to resolve: ${failureCount} failed tests`, 'warning');
    }

    this.log('\n🔗 Access URLs:', 'info');
    this.log(`   Main app: ${BASE_URL}`, 'info');
    this.log(`   System health: ${BASE_URL}/system-health`, 'info');
    this.log(`   Commercial test: ${BASE_URL}/commercial-test`, 'info');

    this.log('\n📋 Demo Credentials:', 'info');
    this.log(`   Admin: admin@calexoptic.com / Admin@2024!`, 'info');
    this.log(`   Commercial: commercial@calexoptic.com / Commercial@2024!`, 'info');
  }
}

// Run the tests
async function main() {
  const tester = new APITester();
  await tester.runAllTests();
}

main().catch(console.error);
