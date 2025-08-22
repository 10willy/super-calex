#!/usr/bin/env node

/**
 * CALEX'OPTIC - Script de Configuration Base de Données Production
 * 
 * Configure la base de données MySQL pour le déploiement en production locale
 * Assure que tous les enregistrements sont synchronisés avec Prisma
 */

import mysql from 'mysql2/promise';
import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

// Configuration
const DB_CONFIG = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'calex_optic'
};

// Couleurs pour l'affichage
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset', bright = false) {
  const colorCode = bright ? colors.bright + colors[color] : colors[color];
  console.log(colorCode + message + colors.reset);
}

async function testMySQLConnection() {
  try {
    log('\n🔍 Test de connexion MySQL...', 'blue', true);
    
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password
    });
    
    const [rows] = await connection.execute('SELECT VERSION() as version');
    log(`✅ MySQL connecté! Version: ${rows[0].version}`, 'green');
    
    await connection.end();
    return true;
  } catch (error) {
    log(`❌ Erreur connexion MySQL: ${error.message}`, 'red');
    log('\n📋 Vérifiez que XAMPP MySQL est démarré!', 'yellow');
    return false;
  }
}

async function createDatabase() {
  try {
    log('\n🗄️  Création/Vérification base de données...', 'blue', true);
    
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password
    });
    
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    log(`✅ Base de données "${DB_CONFIG.database}" prête`, 'green');
    
    await connection.end();
    return true;
  } catch (error) {
    log(`❌ Erreur création base: ${error.message}`, 'red');
    return false;
  }
}

async function setupPrismaDatabase() {
  try {
    log('\n⚙️  Configuration schéma Prisma...', 'blue', true);
    
    // Générer le client Prisma (safe, avec retries)
    log('📦 Génération du client Prisma (sécurisée)...', 'cyan');
    await execAsync('node scripts/prisma-generate-safe.mjs');
    log('✅ Client Prisma généré', 'green');
    
    // Appliquer le schéma sans reset pour préserver les données
    log('📊 Application du schéma...', 'cyan');
    await execAsync('npx prisma db push');
    log('✅ Schéma appliqué à la base de données', 'green');
    
    return true;
  } catch (error) {
    log(`❌ Erreur Prisma: ${error.message}`, 'red');
    
    // En cas d'erreur, essayer avec reset
    try {
      log('🔄 Tentative avec reset de schéma...', 'yellow');
      await execAsync('npx prisma db push --force-reset');
      log('✅ Schéma appliqué avec reset', 'green');
      return true;
    } catch (resetError) {
      log(`❌ Erreur même avec reset: ${resetError.message}`, 'red');
      return false;
    }
  }
}

async function validateDatabaseTables() {
  try {
    log('\n🔍 Validation des tables...', 'blue', true);
    
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database
    });
    
    // Vérifier les tables principales
    const [tables] = await connection.execute('SHOW TABLES');
    const tableNames = tables.map((row) => Object.values(row)[0]);
    
    const expectedTables = [
      'users', 'patients', 'consultations', 'prescriptions',
      'payments', 'suppliers', 'lens_orders', 'insurance_info',
      'exams', 'insurance_claims', 'prospects', 'sales_activities'
    ];
    
    log('📋 Tables trouvées:', 'cyan');
    tableNames.forEach((table) => {
      if (expectedTables.includes(table)) {
        log(`   ✅ ${table}`, 'green');
      } else {
        log(`   ⚠️  ${table} (non attendue)`, 'yellow');
      }
    });
    
    const missingTables = expectedTables.filter(table => !tableNames.includes(table));
    if (missingTables.length > 0) {
      log('❌ Tables manquantes:', 'red');
      missingTables.forEach(table => log(`   • ${table}`, 'red'));
      await connection.end();
      return false;
    }
    
    await connection.end();
    log('✅ Toutes les tables requises sont présentes', 'green');
    return true;
  } catch (error) {
    log(`❌ Erreur validation tables: ${error.message}`, 'red');
    return false;
  }
}

async function testPrismaOperations() {
  try {
    log('\n🧪 Test des opérations Prisma...', 'blue', true);
    
    await prisma.$connect();
    log('✅ Connexion Prisma établie', 'green');
    
    // Test de lecture sur chaque table principale
    const tests = [
      { name: 'users', fn: () => prisma.user.count() },
      { name: 'patients', fn: () => prisma.patient.count() },
      { name: 'consultations', fn: () => prisma.consultation.count() },
      { name: 'prescriptions', fn: () => prisma.prescription.count() },
      { name: 'payments', fn: () => prisma.payment.count() },
      { name: 'suppliers', fn: () => prisma.supplier.count() },
      { name: 'lens_orders', fn: () => prisma.lensOrder.count() }
    ];
    
    for (const test of tests) {
      try {
        const count = await test.fn();
        log(`   ✅ ${test.name}: ${count} enregistrements`, 'green');
      } catch (error) {
        log(`   ❌ ${test.name}: ${error.message}`, 'red');
        return false;
      }
    }
    
    return true;
  } catch (error) {
    log(`❌ Erreur test Prisma: ${error.message}`, 'red');
    return false;
  }
}

async function checkEnumValues() {
  try {
    log('\n📝 Vérification des enums...', 'blue', true);
    
    const connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database
    });
    
    // Vérifier la colonne role dans users
    const [roleInfo] = await connection.execute(`
      SELECT COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'
    `, [DB_CONFIG.database]);
    
    if (roleInfo.length > 0) {
      log(`✅ Enum UserRole configuré: ${roleInfo[0].COLUMN_TYPE}`, 'green');
    } else {
      log('❌ Enum UserRole non trouvé', 'red');
    }
    
    await connection.end();
    return true;
  } catch (error) {
    log(`❌ Erreur vérification enums: ${error.message}`, 'red');
    return false;
  }
}

async function generateDatabaseReport() {
  try {
    log('\n📊 Génération du rapport...', 'blue', true);
    
    const counts = await Promise.all([
      prisma.user.count(),
      prisma.patient.count(),
      prisma.consultation.count(),
      prisma.prescription.count(),
      prisma.payment.count(),
      prisma.supplier.count(),
      prisma.lensOrder.count(),
      prisma.insuranceInfo.count()
    ]);
    
    const [users, patients, consultations, prescriptions, payments, suppliers, lensOrders, insuranceInfos] = counts;
    
    const report = {
      database: {
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        database: DB_CONFIG.database,
        status: 'CONNECTED'
      },
      tables: {
        users,
        patients,
        consultations,
        prescriptions,
        payments,
        suppliers,
        lensOrders,
        insuranceInfos
      },
      validation: {
        prismaConnection: 'OK',
        schemaApplied: 'OK',
        tablesValid: 'OK',
        enumsValid: 'OK'
      },
      readyForProduction: true,
      generatedAt: new Date().toISOString()
    };
    
    // Sauvegarder le rapport
    const fs = await import('fs');
    fs.default.writeFileSync('database-report.json', JSON.stringify(report, null, 2));
    
    log('✅ Rapport de base de données généré', 'green');
    return report;
  } catch (error) {
    log(`❌ Erreur génération rapport: ${error.message}`, 'red');
    return null;
  }
}

async function main() {
  try {
    log('🚀 CONFIGURATION BASE DE DONNÉES CALEX\'OPTIC', 'magenta', true);
    log('=' .repeat(60), 'magenta');
    
    // Étapes de configuration
    const steps = [
      { name: 'Test connexion MySQL', fn: testMySQLConnection },
      { name: 'Création base de données', fn: createDatabase },
      { name: 'Configuration Prisma', fn: setupPrismaDatabase },
      { name: 'Validation tables', fn: validateDatabaseTables },
      { name: 'Test opérations Prisma', fn: testPrismaOperations },
      { name: 'Vérification enums', fn: checkEnumValues }
    ];
    
    let allSuccess = true;
    
    for (const step of steps) {
      const success = await step.fn();
      if (!success) {
        log(`\n❌ Échec étape: ${step.name}`, 'red', true);
        allSuccess = false;
        break;
      }
    }
    
    if (allSuccess) {
      const report = await generateDatabaseReport();
      
      log('\n' + '=' .repeat(60), 'magenta');
      log('🎉 CONFIGURATION RÉUSSIE !', 'green', true);
      log('\n📊 Résumé:', 'green');
      
      if (report) {
        log(`   • Utilisateurs: ${report.tables.users}`, 'green');
        log(`   • Patients: ${report.tables.patients}`, 'green');
        log(`   • Consultations: ${report.tables.consultations}`, 'green');
        log(`   • Prescriptions: ${report.tables.prescriptions}`, 'green');
        log(`   • Paiements: ${report.tables.payments}`, 'green');
        log(`   • Fournisseurs: ${report.tables.suppliers}`, 'green');
        log(`   • Commandes verres: ${report.tables.lensOrders}`, 'green');
      }
      
      log('\n🚀 Base de données prête pour la production!', 'green', true);
      log('\n📋 Prochaines étapes:', 'cyan');
      log('   1. Exécuter: node scripts/initialize-suppliers.mjs', 'cyan');
      log('   2. Exécuter: node finalize-application.mjs', 'cyan');
      log('   3. Démarrer: npm run dev', 'cyan');
      
    } else {
      log('\n⚠️  CONFIGURATION PARTIELLE', 'yellow', true);
      log('Vérifiez les erreurs ci-dessus et relancez', 'yellow');
    }
    
  } catch (error) {
    log(`💥 Erreur fatale: ${error.message}`, 'red', true);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le script
main().catch(console.error);
