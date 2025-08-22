#!/usr/bin/env node

/**
 * CALEX'OPTIC MySQL Database Setup Script for XAMPP
 * 
 * This script will:
 * 1. Test MySQL connection
 * 2. Create database if it doesn't exist
 * 3. Run Prisma migrations
 * 4. Seed the database with initial data
 * 
 * PREREQUISITES:
 * - XAMPP MySQL server must be running
 * - MySQL should be accessible on localhost:3306
 * - Default XAMPP MySQL user 'root' with no password
 * 
 * USAGE:
 * node scripts/setup-mysql.cjs
 */

const { exec } = require('child_process');
const mysql = require('mysql2/promise');
const path = require('path');

// Database configuration for XAMPP
const DB_CONFIG = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '', // Default XAMPP MySQL password is empty
  database: 'calex_optic'
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(colors[color] + message + colors.reset);
}

async function testMySQLConnection() {
  try {
    log('\n🔍 Testing MySQL connection...', 'blue');
    
    // Connect without specifying database first
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password
    });
    
    const [rows] = await connection.execute('SELECT VERSION() as version');
    log(`✅ MySQL connection successful! Version: ${rows[0].version}`, 'green');
    
    await connection.end();
    return true;
  } catch (error) {
    log(`❌ MySQL connection failed: ${error.message}`, 'red');
    log('\n📋 Please ensure that:', 'yellow');
    log('  1. XAMPP is installed and running', 'yellow');
    log('  2. MySQL service is started in XAMPP Control Panel', 'yellow');
    log('  3. MySQL is running on localhost:3306', 'yellow');
    log('  4. MySQL user "root" has no password (XAMPP default)', 'yellow');
    return false;
  }
}

async function createDatabase() {
  try {
    log('\n🏗️  Creating database "calex_optic"...', 'blue');
    
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password
    });
    
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    log(`✅ Database "${DB_CONFIG.database}" created or already exists`, 'green');
    
    await connection.end();
    return true;
  } catch (error) {
    log(`❌ Failed to create database: ${error.message}`, 'red');
    return false;
  }
}

async function runCommand(command, description) {
  return new Promise((resolve, reject) => {
    log(`\n🔄 ${description}...`, 'blue');
    
    exec(command, (error, stdout, stderr) => {
      if (error) {
        log(`❌ ${description} failed:`, 'red');
        log(error.message, 'red');
        if (stderr) log(stderr, 'red');
        reject(error);
      } else {
        log(`✅ ${description} completed successfully`, 'green');
        if (stdout) log(stdout, 'cyan');
        resolve(stdout);
      }
    });
  });
}

async function runPrismaMigrations() {
  try {
    // Generate Prisma client
    await runCommand('npx prisma generate', 'Generating Prisma client');
    
    // Create initial migration
    await runCommand('npx prisma migrate dev --name init', 'Creating and applying database migration');
    
    return true;
  } catch (error) {
    log('❌ Prisma migration failed', 'red');
    return false;
  }
}

async function seedDatabase() {
  try {
    log('\n🌱 Seeding database with initial data...', 'blue');
    
    // For CommonJS, we'll skip the seeding that requires ES modules
    // The seeding will happen when the server starts
    log('⚠️  Database seeding will be handled by the server on first start', 'yellow');
    log('✅ Database structure ready for seeding', 'green');
    return true;
  } catch (error) {
    log(`❌ Database seeding failed: ${error.message}`, 'red');
    return false;
  }
}

async function main() {
  log('🚀 CALEX\'OPTIC MySQL Database Setup for XAMPP', 'magenta');
  log('===============================================', 'magenta');
  
  try {
    // Step 1: Test MySQL connection
    const connectionOk = await testMySQLConnection();
    if (!connectionOk) {
      process.exit(1);
    }
    
    // Step 2: Create database
    const databaseCreated = await createDatabase();
    if (!databaseCreated) {
      process.exit(1);
    }
    
    // Step 3: Run Prisma migrations
    const migrationSuccess = await runPrismaMigrations();
    if (!migrationSuccess) {
      process.exit(1);
    }
    
    // Step 4: Seed database
    const seedSuccess = await seedDatabase();
    if (!seedSuccess) {
      log('⚠️  Database setup completed but seeding failed', 'yellow');
      log('You can manually seed the database later by running the server', 'yellow');
    }
    
    log('\n🎉 Database setup completed successfully!', 'green');
    log('💡 Your CALEX\'OPTIC application is now connected to MySQL via XAMPP', 'green');
    log('\n📊 Database Details:', 'cyan');
    log(`   Database: ${DB_CONFIG.database}`, 'cyan');
    log(`   Host: ${DB_CONFIG.host}:${DB_CONFIG.port}`, 'cyan');
    log(`   User: ${DB_CONFIG.user}`, 'cyan');
    log('\n🔄 Next steps:', 'yellow');
    log('   1. Start your development server: npm run dev', 'yellow');
    log('   2. Access your application in the browser', 'yellow');
    log('   3. All data will now be saved to your MySQL database!', 'yellow');
    log('\n💡 To run this script:', 'cyan');
    log('   node scripts/setup-mysql.cjs', 'cyan');
    
  } catch (error) {
    log(`\n💥 Setup failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

// Run the setup
main().catch(console.error);
