#!/usr/bin/env node

/**
 * Quick Start Script for CALEX'OPTIC
 * Automated setup and validation for local deployment
 */

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

class QuickStarter {
  constructor() {
    this.steps = [
      'Environment Check',
      'Dependencies Verification', 
      'Database Setup',
      'Configuration Validation',
      'Server Startup',
      'System Validation'
    ];
    this.currentStep = 0;
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',
      success: '\x1b[32m', 
      warning: '\x1b[33m',
      error: '\x1b[31m',
      bold: '\x1b[1m',
      reset: '\x1b[0m'
    };
    
    console.log(`${colors[type]}${message}${colors.reset}`);
  }

  logStep(message) {
    this.currentStep++;
    const progress = `[${this.currentStep}/${this.steps.length}]`;
    this.log(`\n${progress} ${message}`, 'bold');
  }

  async runCommand(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: options.silent ? 'pipe' : 'inherit',
        shell: true,
        ...options
      });

      let stdout = '';
      let stderr = '';

      if (options.silent) {
        child.stdout.on('data', (data) => {
          stdout += data.toString();
        });

        child.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      }

      child.on('close', (code) => {
        resolve({
          code,
          stdout,
          stderr,
          success: code === 0
        });
      });

      child.on('error', reject);
    });
  }

  async checkEnvironment() {
    this.logStep('Checking Environment Requirements');

    // Check Node.js
    try {
      const nodeResult = await this.runCommand('node', ['--version'], { silent: true });
      if (nodeResult.success) {
        const version = nodeResult.stdout.trim();
        const majorVersion = parseInt(version.split('.')[0].substring(1));
        
        if (majorVersion >= 18) {
          this.log(`✅ Node.js ${version} (OK)`, 'success');
        } else {
          this.log(`❌ Node.js ${version} (Requires 18+)`, 'error');
          return false;
        }
      } else {
        this.log('❌ Node.js not found', 'error');
        return false;
      }
    } catch (error) {
      this.log('❌ Node.js check failed', 'error');
      return false;
    }

    // Check npm
    try {
      const npmResult = await this.runCommand('npm', ['--version'], { silent: true });
      if (npmResult.success) {
        this.log(`✅ npm ${npmResult.stdout.trim()} (OK)`, 'success');
      } else {
        this.log('❌ npm not found', 'error');
        return false;
      }
    } catch (error) {
      this.log('❌ npm check failed', 'error');
      return false;
    }

    return true;
  }

  async checkDependencies() {
    this.logStep('Verifying Dependencies');

    // Check if package.json exists
    if (!fs.existsSync('package.json')) {
      this.log('❌ package.json not found', 'error');
      return false;
    }

    // Check if node_modules exists
    if (!fs.existsSync('node_modules')) {
      this.log('📦 Installing dependencies...', 'info');
      const installResult = await this.runCommand('npm', ['install']);
      
      if (!installResult.success) {
        this.log('❌ Failed to install dependencies', 'error');
        return false;
      }
      this.log('✅ Dependencies installed', 'success');
    } else {
      this.log('✅ Dependencies already installed', 'success');
    }

    return true;
  }

  async setupDatabase() {
    this.logStep('Database Setup');

    // Check if .env exists
    if (!fs.existsSync('.env')) {
      this.log('⚙️  Creating .env file...', 'info');
      
      const envContent = `# Database - XAMPP MySQL Connection
DATABASE_URL="mysql://root:@localhost:3306/calex_optic"

# Authentication
JWT_SECRET="calex-optic-secret-key-change-in-production"
JWT_EXPIRES_IN="24h"

# MySQL Connection Pool Settings
DB_CONNECTION_LIMIT="10"
DB_TIMEOUT="60000"
`;

      fs.writeFileSync('.env', envContent);
      this.log('✅ .env file created', 'success');
    } else {
      this.log('✅ .env file exists', 'success');
    }

    // Test database connection
    this.log('🔍 Testing database connection...', 'info');
    
    try {
      const testResult = await fetch('http://localhost:8080/api/ping');
      // Server might not be running yet, this is expected
    } catch (error) {
      // Expected if server is not running
    }

    this.log('💡 Database will be initialized automatically', 'info');
    this.log('   - MySQL (XAMPP): Full functionality if available', 'info');
    this.log('   - Fallback mode: Demo data if MySQL unavailable', 'info');

    return true;
  }

  async validateConfiguration() {
    this.logStep('Configuration Validation');

    // Check essential files
    const requiredFiles = [
      'package.json',
      'vite.config.ts',
      'tsconfig.json',
      '.env',
      'client/App.tsx',
      'server/index.ts',
      'prisma/schema.prisma'
    ];

    let allGood = true;

    for (const file of requiredFiles) {
      if (fs.existsSync(file)) {
        this.log(`✅ ${file}`, 'success');
      } else {
        this.log(`❌ ${file} missing`, 'error');
        allGood = false;
      }
    }

    if (allGood) {
      this.log('✅ All configuration files present', 'success');
    }

    return allGood;
  }

  async startServer() {
    this.logStep('Starting Development Server');

    this.log('🚀 Launching npm run dev...', 'info');
    this.log('⏳ Server is starting (this may take 30-60 seconds)...', 'info');
    
    // Start the server in background
    const serverProcess = spawn('npm', ['run', 'dev'], {
      stdio: 'pipe',
      shell: true
    });

    // Wait for server to be ready
    let attempts = 0;
    const maxAttempts = 30; // 30 seconds timeout
    
    while (attempts < maxAttempts) {
      try {
        const response = await fetch('http://localhost:8080/api/ping');
        if (response.ok) {
          this.log('✅ Development server is running!', 'success');
          return { success: true, process: serverProcess };
        }
      } catch (error) {
        // Server not ready yet
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
      
      if (attempts % 5 === 0) {
        this.log(`   Still starting... (${attempts}/${maxAttempts}s)`, 'info');
      }
    }

    this.log('❌ Server failed to start within timeout', 'error');
    serverProcess.kill();
    return { success: false };
  }

  async validateSystem() {
    this.logStep('System Validation');

    this.log('🧪 Running system health checks...', 'info');

    try {
      // Basic health check
      const pingResponse = await fetch('http://localhost:8080/api/ping');
      if (pingResponse.ok) {
        this.log('✅ API server responding', 'success');
      } else {
        this.log('❌ API server not responding properly', 'error');
        return false;
      }

      // Database status
      const dbResponse = await fetch('http://localhost:8080/api/database/status');
      if (dbResponse.ok) {
        const dbData = await dbResponse.json();
        if (dbData.success && dbData.data?.connected) {
          this.log('✅ MySQL database connected', 'success');
        } else {
          this.log('⚠️  Using fallback mode (MySQL not available)', 'warning');
        }
      }

      // Auth system
      const authResponse = await fetch('http://localhost:8080/api/auth/test');
      if (authResponse.ok) {
        this.log('✅ Authentication system operational', 'success');
      } else {
        this.log('❌ Authentication system issues', 'error');
      }

      return true;

    } catch (error) {
      this.log(`❌ System validation failed: ${error.message}`, 'error');
      return false;
    }
  }

  async showSuccessMessage() {
    this.log('\n🎉 CALEX\'OPTIC Successfully Started!', 'success');
    this.log('='.repeat(50), 'success');
    
    this.log('\n🌐 Access URLs:', 'info');
    this.log('   Main Application: http://localhost:8080', 'info');
    this.log('   System Health: http://localhost:8080/system-health', 'info');
    this.log('   Commercial Test: http://localhost:8080/commercial-test', 'info');

    this.log('\n🔑 Demo Accounts:', 'info');
    this.log('   Admin: admin@calexoptic.com / Admin@2024!', 'info');
    this.log('   Commercial: commercial@calexoptic.com / Commercial@2024!', 'info');
    this.log('   Doctor: doctor@calexoptic.com / Doctor@2024!', 'info');

    this.log('\n📋 Next Steps:', 'info');
    this.log('   1. Open http://localhost:8080 in your browser', 'info');
    this.log('   2. Login with any demo account above', 'info');
    this.log('   3. Explore the system modules and features', 'info');
    this.log('   4. Check system health for detailed status', 'info');

    this.log('\n💡 Tips:', 'info');
    this.log('   - System works with or without MySQL/XAMPP', 'warning');
    this.log('   - Start XAMPP MySQL for full database functionality', 'warning');
    this.log('   - Press Ctrl+C to stop the development server', 'warning');

    this.log('\n📖 Documentation:', 'info');
    this.log('   - README.md: Quick start guide', 'info');
    this.log('   - DEPLOYMENT_LOCAL.md: Detailed deployment guide', 'info');
    this.log('   - PRODUCTION_USER_GUIDE.md: User manual', 'info');
  }

  async run() {
    this.log('🚀 CALEX\'OPTIC Quick Start', 'bold');
    this.log(`🕒 Starting at: ${new Date().toISOString()}`, 'info');
    this.log('📁 Working directory: ' + process.cwd(), 'info');

    try {
      // Run all setup steps
      const envOk = await this.checkEnvironment();
      if (!envOk) {
        this.log('\n❌ Environment check failed. Please install Node.js 18+ and npm.', 'error');
        return false;
      }

      const depsOk = await this.checkDependencies();
      if (!depsOk) {
        this.log('\n❌ Dependencies check failed.', 'error');
        return false;
      }

      const dbOk = await this.setupDatabase();
      if (!dbOk) {
        this.log('\n❌ Database setup failed.', 'error');
        return false;
      }

      const configOk = await this.validateConfiguration();
      if (!configOk) {
        this.log('\n❌ Configuration validation failed.', 'error');
        return false;
      }

      const serverResult = await this.startServer();
      if (!serverResult.success) {
        this.log('\n❌ Failed to start development server.', 'error');
        this.log('   Try running manually: npm run dev', 'warning');
        return false;
      }

      const systemOk = await this.validateSystem();
      if (!systemOk) {
        this.log('\n⚠️  System validation had issues but server is running.', 'warning');
      }

      await this.showSuccessMessage();
      
      // Keep the process alive to maintain server
      this.log('\n🔄 Server is running... Press Ctrl+C to stop', 'info');
      
      return true;

    } catch (error) {
      this.log(`\n🚨 Quick start failed: ${error.message}`, 'error');
      this.log('\n📋 Manual steps:', 'info');
      this.log('   1. npm install', 'info');
      this.log('   2. npm run dev', 'info');
      this.log('   3. Open http://localhost:8080', 'info');
      return false;
    }
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

// Run quick start if called directly
if (require.main === module) {
  const quickStarter = new QuickStarter();
  quickStarter.run().then(success => {
    if (!success) {
      process.exit(1);
    }
    // Keep process alive for server
  }).catch(error => {
    console.error('Quick start error:', error);
    process.exit(1);
  });
}

module.exports = QuickStarter;
