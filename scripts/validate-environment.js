/**
 * Environment Validation Script for CALEX'OPTIC Local Deployment
 * Validates all requirements and configurations before deployment
 */

import fs from 'fs';
import path from 'path';

class EnvironmentValidator {
  constructor() {
    this.results = [];
    this.errors = [];
    this.warnings = [];
    this.projectRoot = process.cwd();
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',
      success: '\x1b[32m',
      warning: '\x1b[33m',
      error: '\x1b[31m',
      reset: '\x1b[0m'
    };
    
    console.log(`${colors[type]}${message}${colors.reset}`);
  }

  checkFile(filePath, required = true, description = '') {
    const fullPath = path.join(this.projectRoot, filePath);
    const exists = fs.existsSync(fullPath);
    
    const result = {
      type: 'file',
      path: filePath,
      exists,
      required,
      description,
      size: exists ? fs.statSync(fullPath).size : 0
    };

    this.results.push(result);

    if (required && !exists) {
      this.errors.push(`Missing required file: ${filePath} - ${description}`);
      this.log(`❌ Missing: ${filePath} - ${description}`, 'error');
    } else if (exists) {
      this.log(`✅ Found: ${filePath} - ${description} (${result.size} bytes)`, 'success');
    } else {
      this.log(`⚠️  Optional: ${filePath} - ${description} (not found)`, 'warning');
    }

    return result;
  }

  checkDirectory(dirPath, required = true, description = '') {
    const fullPath = path.join(this.projectRoot, dirPath);
    const exists = fs.existsSync(fullPath);
    const isDirectory = exists && fs.statSync(fullPath).isDirectory();
    
    const result = {
      type: 'directory',
      path: dirPath,
      exists: exists && isDirectory,
      required,
      description,
      fileCount: exists && isDirectory ? fs.readdirSync(fullPath).length : 0
    };

    this.results.push(result);

    if (required && !result.exists) {
      this.errors.push(`Missing required directory: ${dirPath} - ${description}`);
      this.log(`❌ Missing: ${dirPath} - ${description}`, 'error');
    } else if (result.exists) {
      this.log(`✅ Found: ${dirPath} - ${description} (${result.fileCount} files)`, 'success');
    } else {
      this.log(`⚠️  Optional: ${dirPath} - ${description} (not found)`, 'warning');
    }

    return result;
  }

  checkPackageJson() {
    this.log('\n📦 Checking package.json and dependencies...', 'info');
    
    const packageFile = this.checkFile('package.json', true, 'Project package configuration');
    
    if (packageFile.exists) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(path.join(this.projectRoot, 'package.json'), 'utf8'));
        
        // Check essential scripts
        const requiredScripts = ['dev', 'build', 'start'];
        const scripts = packageJson.scripts || {};
        
        requiredScripts.forEach(script => {
          if (scripts[script]) {
            this.log(`✅ Script "${script}": ${scripts[script]}`, 'success');
          } else {
            this.errors.push(`Missing required script: ${script}`);
            this.log(`❌ Missing script: ${script}`, 'error');
          }
        });

        // Check essential dependencies
        const requiredDeps = [
          '@prisma/client',
          'express',
          'react',
          'vite',
          'bcryptjs',
          'jsonwebtoken'
        ];
        
        const allDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };
        
        requiredDeps.forEach(dep => {
          if (allDeps[dep]) {
            this.log(`✅ Dependency "${dep}": ${allDeps[dep]}`, 'success');
          } else {
            this.errors.push(`Missing required dependency: ${dep}`);
            this.log(`❌ Missing dependency: ${dep}`, 'error');
          }
        });

      } catch (error) {
        this.errors.push(`Invalid package.json: ${error.message}`);
        this.log(`❌ Invalid package.json: ${error.message}`, 'error');
      }
    }
  }

  checkEnvironmentFiles() {
    this.log('\n🌍 Checking environment configuration...', 'info');
    
    const envFile = this.checkFile('.env', true, 'Environment configuration');
    
    if (envFile.exists) {
      try {
        const envContent = fs.readFileSync(path.join(this.projectRoot, '.env'), 'utf8');
        
        // Check required environment variables
        const requiredVars = [
          'DATABASE_URL',
          'JWT_SECRET',
          'JWT_EXPIRES_IN'
        ];
        
        requiredVars.forEach(varName => {
          if (envContent.includes(`${varName}=`)) {
            const value = envContent.match(new RegExp(`${varName}=(.*)`))?.[1] || '';
            const maskedValue = varName.includes('SECRET') || varName.includes('PASSWORD') ? 
              '*'.repeat(Math.min(value.length, 8)) : value;
            this.log(`✅ Environment variable "${varName}": ${maskedValue}`, 'success');
          } else {
            this.errors.push(`Missing required environment variable: ${varName}`);
            this.log(`❌ Missing environment variable: ${varName}`, 'error');
          }
        });

        // Validate DATABASE_URL format
        const dbUrlMatch = envContent.match(/DATABASE_URL="?([^"\n]+)"?/);
        if (dbUrlMatch) {
          const dbUrl = dbUrlMatch[1];
          if (dbUrl.includes('mysql://') && dbUrl.includes('localhost:3306') && dbUrl.includes('calex_optic')) {
            this.log(`✅ Database URL format valid for XAMPP MySQL`, 'success');
          } else {
            this.warnings.push('Database URL might not be configured for XAMPP MySQL');
            this.log(`⚠️  Database URL format: ${dbUrl}`, 'warning');
          }
        }

      } catch (error) {
        this.errors.push(`Error reading .env file: ${error.message}`);
        this.log(`❌ Error reading .env: ${error.message}`, 'error');
      }
    }

    // Check for environment examples
    this.checkFile('.env.example', false, 'Environment configuration template');
  }

  checkPrismaConfiguration() {
    this.log('\n🗃️  Checking Prisma/Database configuration...', 'info');
    
    this.checkDirectory('prisma', true, 'Prisma configuration directory');
    this.checkFile('prisma/schema.prisma', true, 'Prisma database schema');
    this.checkDirectory('prisma/migrations', false, 'Database migrations');
    
    // Check if Prisma schema is valid
    const schemaFile = path.join(this.projectRoot, 'prisma/schema.prisma');
    if (fs.existsSync(schemaFile)) {
      try {
        const schemaContent = fs.readFileSync(schemaFile, 'utf8');
        
        // Check for essential models
        const requiredModels = [
          'User',
          'Patient', 
          'Prospect',
          'Consultation',
          'Payment'
        ];
        
        requiredModels.forEach(model => {
          if (schemaContent.includes(`model ${model}`)) {
            this.log(`✅ Model "${model}" defined in schema`, 'success');
          } else {
            this.errors.push(`Missing required model: ${model}`);
            this.log(`❌ Missing model: ${model}`, 'error');
          }
        });

        // Check database provider
        if (schemaContent.includes('provider = "mysql"')) {
          this.log(`✅ MySQL provider configured`, 'success');
        } else {
          this.warnings.push('Database provider might not be MySQL');
          this.log(`⚠️  Database provider configuration`, 'warning');
        }

      } catch (error) {
        this.errors.push(`Error reading Prisma schema: ${error.message}`);
        this.log(`❌ Error reading Prisma schema: ${error.message}`, 'error');
      }
    }
  }

  checkProjectStructure() {
    this.log('\n📁 Checking project structure...', 'info');
    
    // Check main directories
    const requiredDirs = [
      ['client', 'Frontend React application'],
      ['server', 'Backend Express server'],
      ['shared', 'Shared types and utilities'],
      ['scripts', 'Utility scripts'],
      ['public', 'Static assets']
    ];
    
    requiredDirs.forEach(([dir, desc]) => {
      this.checkDirectory(dir, true, desc);
    });

    // Check essential files
    const requiredFiles = [
      ['client/App.tsx', 'Main React application component'],
      ['server/index.ts', 'Express server entry point'],
      ['server/lib/auth.ts', 'Authentication system'],
      ['server/lib/prisma.ts', 'Prisma database client'],
      ['server/lib/database-init.ts', 'Database initialization'],
      ['shared/api.ts', 'Shared API types'],
      ['shared/rbac.ts', 'Role-based access control'],
      ['vite.config.ts', 'Vite build configuration'],
      ['tsconfig.json', 'TypeScript configuration']
    ];
    
    requiredFiles.forEach(([file, desc]) => {
      this.checkFile(file, true, desc);
    });

    // Check optional but recommended files
    const optionalFiles = [
      ['README.md', 'Project documentation'],
      ['DEPLOYMENT.md', 'Deployment instructions'],
      ['netlify.toml', 'Netlify deployment configuration'],
      ['.gitignore', 'Git ignore patterns']
    ];
    
    optionalFiles.forEach(([file, desc]) => {
      this.checkFile(file, false, desc);
    });
  }

  checkBuildConfiguration() {
    this.log('\n⚙️  Checking build configuration...', 'info');
    
    this.checkFile('vite.config.ts', true, 'Vite build configuration');
    this.checkFile('tsconfig.json', true, 'TypeScript configuration');
    this.checkFile('tailwind.config.ts', false, 'Tailwind CSS configuration');
    this.checkFile('postcss.config.js', false, 'PostCSS configuration');
    
    // Check for build output directory
    this.checkDirectory('dist', false, 'Build output directory');
    this.checkDirectory('node_modules', true, 'Node.js dependencies');
  }

  checkDeploymentFiles() {
    this.log('\n🚀 Checking deployment configuration...', 'info');
    
    // Netlify deployment
    this.checkFile('netlify.toml', false, 'Netlify deployment configuration');
    this.checkDirectory('netlify/functions', false, 'Netlify serverless functions');
    
    // Check for deployment scripts
    const deploymentScripts = [
      'scripts/validate-environment.js',
      'scripts/test-api-routes.js',
      'scripts/test-commercial-auth.js'
    ];
    
    deploymentScripts.forEach(script => {
      this.checkFile(script, false, 'Deployment utility script');
    });
  }

  generateReport() {
    const totalChecks = this.results.length;
    const successCount = this.results.filter(r => r.exists || !r.required).length;
    const failureCount = this.errors.length;
    const warningCount = this.warnings.length;

    this.log('\n📊 ENVIRONMENT VALIDATION REPORT', 'info');
    this.log('='.repeat(60), 'info');
    this.log(`📋 Total checks: ${totalChecks}`, 'info');
    this.log(`✅ Passed: ${successCount}`, 'success');
    this.log(`❌ Failed: ${failureCount}`, failureCount > 0 ? 'error' : 'success');
    this.log(`⚠️  Warnings: ${warningCount}`, warningCount > 0 ? 'warning' : 'info');

    // Deployment readiness assessment
    this.log(`\n🚀 DEPLOYMENT READINESS:`, 'info');
    
    if (failureCount === 0) {
      this.log(`✅ READY FOR LOCAL DEPLOYMENT!`, 'success');
      this.log(`🎉 All critical requirements satisfied`, 'success');
      
      if (warningCount > 0) {
        this.log(`⚠️  ${warningCount} warnings to consider`, 'warning');
      }
    } else {
      this.log(`❌ NOT READY FOR DEPLOYMENT`, 'error');
      this.log(`🔧 ${failureCount} critical issues must be resolved`, 'error');
    }

    // Detailed issues
    if (this.errors.length > 0) {
      this.log(`\n❌ CRITICAL ISSUES TO RESOLVE:`, 'error');
      this.errors.forEach((error, index) => {
        this.log(`   ${index + 1}. ${error}`, 'error');
      });
    }

    if (this.warnings.length > 0) {
      this.log(`\n⚠️  WARNINGS TO CONSIDER:`, 'warning');
      this.warnings.forEach((warning, index) => {
        this.log(`   ${index + 1}. ${warning}`, 'warning');
      });
    }

    // Next steps
    this.log(`\n📋 NEXT STEPS:`, 'info');
    
    if (failureCount === 0) {
      this.log(`1. Start XAMPP and ensure MySQL is running`, 'info');
      this.log(`2. Run: npm install (if not done)`, 'info');
      this.log(`3. Run: npm run dev`, 'info');
      this.log(`4. Access: http://localhost:8080`, 'info');
      this.log(`5. Test with: node scripts/test-api-routes.js`, 'info');
    } else {
      this.log(`1. Resolve critical issues listed above`, 'error');
      this.log(`2. Re-run: node scripts/validate-environment.js`, 'info');
      this.log(`3. Continue with deployment steps`, 'info');
    }

    this.log(`\n🔗 USEFUL LINKS:`, 'info');
    this.log(`   📖 Documentation: See DEPLOYMENT.md`, 'info');
    this.log(`   🧪 System Health: http://localhost:8080/system-health`, 'info');
    this.log(`   🔐 Auth Test: http://localhost:8080/commercial-test`, 'info');
    
    return {
      totalChecks,
      successCount,
      failureCount,
      warningCount,
      ready: failureCount === 0,
      errors: this.errors,
      warnings: this.warnings
    };
  }

  async run() {
    this.log('🔍 CALEX\'OPTIC Environment Validation', 'info');
    this.log(`📂 Project root: ${this.projectRoot}`, 'info');
    this.log(`🕒 ${new Date().toISOString()}`, 'info');

    try {
      this.checkPackageJson();
      this.checkEnvironmentFiles();
      this.checkPrismaConfiguration();
      this.checkProjectStructure();
      this.checkBuildConfiguration();
      this.checkDeploymentFiles();

      const report = this.generateReport();
      return report;

    } catch (error) {
      this.log(`🚨 Validation error: ${error.message}`, 'error');
      return {
        totalChecks: 0,
        successCount: 0,
        failureCount: 1,
        warningCount: 0,
        ready: false,
        errors: [error.message],
        warnings: []
      };
    }
  }
}

// Run validation if called directly
if (require.main === module) {
  const validator = new EnvironmentValidator();
  validator.run().then(report => {
    process.exit(report.ready ? 0 : 1);
  }).catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

module.exports = EnvironmentValidator;
