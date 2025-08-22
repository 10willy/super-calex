/**
 * Complete System Validation Script for CALEX'OPTIC
 * Orchestrates all validation checks for deployment readiness
 */

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

class SystemValidator {
  constructor() {
    this.results = {
      environment: null,
      database: null,
      api: null,
      authentication: null,
      performance: null
    };
    this.startTime = Date.now();
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',
      success: '\x1b[32m',
      warning: '\x1b[33m',
      error: '\x1b[31m',
      reset: '\x1b[0m',
      bold: '\x1b[1m'
    };
    
    console.log(`${colors[type]}${message}${colors.reset}`);
  }

  async runCommand(command, args = [], timeout = 30000) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: 'pipe',
        shell: true
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Command timeout after ${timeout}ms`));
      }, timeout);

      child.on('close', (code) => {
        clearTimeout(timer);
        resolve({
          code,
          stdout,
          stderr,
          success: code === 0
        });
      });

      child.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  async checkServerStatus() {
    this.log('🌐 Checking if development server is running...', 'info');
    
    try {
      const response = await fetch('http://localhost:8080/api/ping');
      if (response.ok) {
        const data = await response.json();
        this.log(`✅ Development server is running (${data.message})`, 'success');
        return { running: true, data };
      } else {
        throw new Error(`Server responded with status ${response.status}`);
      }
    } catch (error) {
      this.log(`❌ Development server not running: ${error.message}`, 'error');
      this.log('   Please run: npm run dev', 'warning');
      return { running: false, error: error.message };
    }
  }

  async runEnvironmentValidation() {
    this.log('\n🔍 Running environment validation...', 'info');
    
    try {
      // Check if the environment validator exists
      const validatorPath = path.join(__dirname, 'validate-environment.js');
      if (!fs.existsSync(validatorPath)) {
        throw new Error('Environment validator script not found');
      }

      const result = await this.runCommand('node', ['scripts/validate-environment.js']);
      
      this.results.environment = {
        success: result.success,
        output: result.stdout,
        errors: result.stderr
      };

      if (result.success) {
        this.log('✅ Environment validation passed', 'success');
      } else {
        this.log('❌ Environment validation failed', 'error');
        this.log(result.stderr, 'error');
      }

      return this.results.environment;

    } catch (error) {
      this.log(`❌ Environment validation error: ${error.message}`, 'error');
      this.results.environment = {
        success: false,
        error: error.message
      };
      return this.results.environment;
    }
  }

  async runDatabaseTests() {
    this.log('\n🗄️  Running database connectivity tests...', 'info');
    
    try {
      // Test database status endpoint
      const dbResponse = await fetch('http://localhost:8080/api/database/status');
      
      if (dbResponse.ok) {
        const dbData = await dbResponse.json();
        const isConnected = dbData.success && dbData.data?.connected;
        
        this.results.database = {
          success: true,
          connected: isConnected,
          data: dbData.data,
          fallbackAvailable: !isConnected
        };

        if (isConnected) {
          this.log(`✅ MySQL database connected (${dbData.data.tablesCount || 0} tables)`, 'success');
        } else {
          this.log(`⚠️  MySQL not connected, fallback system active`, 'warning');
        }

      } else {
        throw new Error(`Database status check failed: ${dbResponse.status}`);
      }

    } catch (error) {
      this.log(`❌ Database test error: ${error.message}`, 'error');
      this.results.database = {
        success: false,
        error: error.message
      };
    }

    return this.results.database;
  }

  async runAPITests() {
    this.log('\n🔗 Running API endpoint tests...', 'info');
    
    try {
      // Check if API test script exists
      const apiTestPath = path.join(__dirname, 'test-api-routes.js');
      if (!fs.existsSync(apiTestPath)) {
        throw new Error('API test script not found');
      }

      this.log('   Running comprehensive API tests...', 'info');
      const result = await this.runCommand('node', ['scripts/test-api-routes.js'], 60000);
      
      // Parse results from stdout
      const output = result.stdout;
      const successCount = (output.match(/✅/g) || []).length;
      const errorCount = (output.match(/❌/g) || []).length;
      const warningCount = (output.match(/⚠️/g) || []).length;

      this.results.api = {
        success: result.success,
        totalTests: successCount + errorCount + warningCount,
        successCount,
        errorCount,
        warningCount,
        output: output,
        errors: result.stderr
      };

      if (result.success || successCount > errorCount) {
        this.log(`✅ API tests completed (${successCount} passed, ${errorCount} failed, ${warningCount} warnings)`, 'success');
      } else {
        this.log(`❌ API tests failed (${errorCount} errors)`, 'error');
      }

    } catch (error) {
      this.log(`❌ API test error: ${error.message}`, 'error');
      this.results.api = {
        success: false,
        error: error.message
      };
    }

    return this.results.api;
  }

  async runAuthenticationTests() {
    this.log('\n🔐 Running authentication system tests...', 'info');
    
    try {
      // Test authentication endpoints
      const tests = [
        { name: 'Auth test endpoint', url: 'http://localhost:8080/api/auth/test' },
        { name: 'Debug users endpoint', url: 'http://localhost:8080/api/auth/debug/users' }
      ];

      const results = [];
      
      for (const test of tests) {
        try {
          const response = await fetch(test.url);
          const success = response.ok;
          const data = success ? await response.json() : null;
          
          results.push({
            name: test.name,
            success,
            status: response.status,
            data
          });

          if (success) {
            this.log(`   ✅ ${test.name}`, 'success');
          } else {
            this.log(`   ❌ ${test.name} (${response.status})`, 'error');
          }
        } catch (error) {
          results.push({
            name: test.name,
            success: false,
            error: error.message
          });
          this.log(`   ❌ ${test.name}: ${error.message}`, 'error');
        }
      }

      const successCount = results.filter(r => r.success).length;
      const totalTests = results.length;

      this.results.authentication = {
        success: successCount === totalTests,
        successCount,
        totalTests,
        results
      };

      if (successCount === totalTests) {
        this.log(`✅ Authentication tests passed (${successCount}/${totalTests})`, 'success');
      } else {
        this.log(`⚠️  Authentication tests partial (${successCount}/${totalTests})`, 'warning');
      }

    } catch (error) {
      this.log(`❌ Authentication test error: ${error.message}`, 'error');
      this.results.authentication = {
        success: false,
        error: error.message
      };
    }

    return this.results.authentication;
  }

  async runPerformanceTests() {
    this.log('\n⚡ Running performance tests...', 'info');
    
    try {
      const endpoints = [
        '/api/ping',
        '/api/database/status',
        '/api/auth/test'
      ];

      const results = [];
      
      for (const endpoint of endpoints) {
        const startTime = Date.now();
        try {
          const response = await fetch(`http://localhost:8080${endpoint}`);
          const responseTime = Date.now() - startTime;
          
          results.push({
            endpoint,
            responseTime,
            success: response.ok,
            status: response.status
          });

          if (response.ok) {
            this.log(`   ✅ ${endpoint}: ${responseTime}ms`, 'success');
          } else {
            this.log(`   ❌ ${endpoint}: ${response.status} (${responseTime}ms)`, 'error');
          }
        } catch (error) {
          const responseTime = Date.now() - startTime;
          results.push({
            endpoint,
            responseTime,
            success: false,
            error: error.message
          });
          this.log(`   ❌ ${endpoint}: ${error.message}`, 'error');
        }
      }

      const avgResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;
      const successRate = results.filter(r => r.success).length / results.length * 100;

      this.results.performance = {
        success: successRate >= 80,
        avgResponseTime,
        successRate,
        results
      };

      this.log(`   📊 Average response time: ${avgResponseTime.toFixed(0)}ms`, 'info');
      this.log(`   📊 Success rate: ${successRate.toFixed(1)}%`, 'info');

      if (avgResponseTime < 1000 && successRate >= 80) {
        this.log(`✅ Performance tests passed`, 'success');
      } else {
        this.log(`⚠️  Performance could be improved`, 'warning');
      }

    } catch (error) {
      this.log(`❌ Performance test error: ${error.message}`, 'error');
      this.results.performance = {
        success: false,
        error: error.message
      };
    }

    return this.results.performance;
  }

  generateSystemReport() {
    const totalTime = Date.now() - this.startTime;
    
    this.log('\n📊 COMPLETE SYSTEM VALIDATION REPORT', 'bold');
    this.log('='.repeat(70), 'info');
    
    // Overall status
    const validationResults = Object.values(this.results).filter(r => r !== null);
    const successfulValidations = validationResults.filter(r => r.success).length;
    const totalValidations = validationResults.length;
    
    this.log(`🕒 Total validation time: ${(totalTime / 1000).toFixed(2)}s`, 'info');
    this.log(`📋 Validation modules: ${successfulValidations}/${totalValidations} passed`, 'info');

    // Detailed results
    this.log('\n📋 DETAILED RESULTS:', 'info');
    
    Object.entries(this.results).forEach(([module, result]) => {
      if (result === null) {
        this.log(`   ⏭️  ${module}: Skipped`, 'warning');
      } else if (result.success) {
        this.log(`   ✅ ${module}: Passed`, 'success');
      } else {
        this.log(`   ��� ${module}: Failed`, 'error');
      }
    });

    // System readiness assessment
    this.log('\n🚀 DEPLOYMENT READINESS ASSESSMENT:', 'bold');
    
    const criticalFailures = [
      !this.results.environment?.success,
      !this.results.authentication?.success
    ].filter(Boolean).length;

    const warnings = [
      this.results.database && !this.results.database.connected,
      this.results.api && this.results.api.errorCount > 0,
      this.results.performance && this.results.performance.avgResponseTime > 1000
    ].filter(Boolean).length;

    if (criticalFailures === 0) {
      this.log('✅ SYSTEM READY FOR LOCAL DEPLOYMENT!', 'success');
      this.log('🎉 All critical components are operational', 'success');
      
      if (warnings > 0) {
        this.log(`⚠️  ${warnings} warnings detected (system will work but could be optimized)`, 'warning');
      }
      
      // Database status
      if (this.results.database?.connected) {
        this.log('💾 MySQL database connected - full functionality available', 'success');
      } else {
        this.log('💾 Using fallback mode - limited but functional', 'warning');
      }
      
    } else {
      this.log('❌ SYSTEM NOT READY FOR DEPLOYMENT', 'error');
      this.log(`🔧 ${criticalFailures} critical issues must be resolved`, 'error');
    }

    // Recommendations
    this.log('\n💡 RECOMMENDATIONS:', 'info');
    
    if (this.results.database && !this.results.database.connected) {
      this.log('   🗄️  Start XAMPP MySQL for full database functionality', 'warning');
    }
    
    if (this.results.api && this.results.api.errorCount > 0) {
      this.log('   🔗 Some API endpoints need attention (check authentication)', 'warning');
    }
    
    if (this.results.performance && this.results.performance.avgResponseTime > 1000) {
      this.log('   ⚡ Consider performance optimization for better user experience', 'warning');
    }

    // Next steps
    this.log('\n📋 NEXT STEPS:', 'info');
    
    if (criticalFailures === 0) {
      this.log('1. ✅ System is ready for use!', 'success');
      this.log('2. 🌐 Access the application at: http://localhost:8080', 'info');
      this.log('3. 🧪 Run system health check: http://localhost:8080/system-health', 'info');
      this.log('4. 🔐 Test commercial features: http://localhost:8080/commercial-test', 'info');
      this.log('5. 📖 Review user guide for deployment instructions', 'info');
    } else {
      this.log('1. 🔧 Resolve critical issues identified above', 'error');
      this.log('2. 🔄 Re-run validation: node scripts/system-validation.js', 'info');
      this.log('3. 📞 Contact support if issues persist', 'info');
    }

    // Demo credentials reminder
    this.log('\n🔑 DEMO CREDENTIALS:', 'info');
    this.log('   Admin: admin@calexoptic.com / Admin@2024!', 'info');
    this.log('   Commercial: commercial@calexoptic.com / Commercial@2024!', 'info');
    this.log('   Doctor: doctor@calexoptic.com / Doctor@2024!', 'info');

    return {
      ready: criticalFailures === 0,
      criticalFailures,
      warnings,
      totalTime,
      results: this.results
    };
  }

  async run() {
    this.log('🚀 CALEX\'OPTIC Complete System Validation', 'bold');
    this.log(`🕒 Started at: ${new Date().toISOString()}`, 'info');

    try {
      // Check if server is running first
      const serverStatus = await this.checkServerStatus();
      
      if (!serverStatus.running) {
        this.log('\n❌ Cannot proceed - development server not running', 'error');
        this.log('Please start the server with: npm run dev', 'warning');
        return { ready: false, error: 'Server not running' };
      }

      // Run all validation modules
      await this.runEnvironmentValidation();
      await this.runDatabaseTests();
      await this.runAuthenticationTests();
      await this.runAPITests();
      await this.runPerformanceTests();

      // Generate final report
      const report = this.generateSystemReport();
      
      return report;

    } catch (error) {
      this.log(`🚨 System validation failed: ${error.message}`, 'error');
      return {
        ready: false,
        error: error.message,
        results: this.results
      };
    }
  }
}

// Run validation if called directly
if (require.main === module) {
  const validator = new SystemValidator();
  validator.run().then(report => {
    process.exit(report.ready ? 0 : 1);
  }).catch(error => {
    console.error('System validation failed:', error);
    process.exit(1);
  });
}

module.exports = SystemValidator;
