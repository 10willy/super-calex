#!/usr/bin/env node
/**
 * Test rapide de connexion MySQL pour CALEX'OPTIC (ESM)
 */

import mysql from 'mysql2/promise';
import { PrismaClient } from '@prisma/client';

async function quickTest() {
  console.log('🔍 DIAGNOSTIC RAPIDE MYSQL - CALEX\'OPTIC (ESM)');
  console.log('===============================================\n');

  try {
    // Test 1: Vérifier si le module mysql2 est disponible
    console.log('📦 1. Test du module mysql2...');
    console.log('✅ Module mysql2 disponible\n');

    // Test 2: Tenter une connexion simple
    console.log('🔌 2. Test de connexion MySQL...');
    const connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '', // XAMPP par défaut
      connectTimeout: 3000
    });

    console.log('✅ MySQL connecté avec succès !');
    
    // Test 3: Vérifier les bases de données
    const [databases] = await connection.execute('SHOW DATABASES');
    const dbNames = databases.map(db => Object.values(db)[0]);
    console.log(`📊 ${databases.length} base(s) de données trouvée(s):`);
    console.log(`   ${dbNames.join(', ')}`);
    
    const calexExists = dbNames.includes('calex_optic');
    console.log(`\n🏥 Base "calex_optic": ${calexExists ? '✅ EXISTE' : '❌ MANQUANTE'}`);

    if (!calexExists) {
      console.log('🔧 Création de la base de données...');
      await connection.execute('CREATE DATABASE `calex_optic` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
      console.log('✅ Base de données "calex_optic" créée !');
    } else {
      // Vérifier les tables
      await connection.execute('USE `calex_optic`');
      const [tables] = await connection.execute('SHOW TABLES');
      console.log(`📋 ${tables.length} table(s) trouvée(s)`);
      
      if (tables.length > 0) {
        const tableNames = tables.map(t => Object.values(t)[0]);
        console.log(`   Tables: ${tableNames.join(', ')}`);
      }
    }

    await connection.end();

    // Test 4: Test Prisma
    console.log('\n🔧 3. Test Prisma...');
    const prisma = new PrismaClient();
    
    await prisma.$connect();
    console.log('✅ Prisma connecté !');
    
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Requête test réussie');
    
    await prisma.$disconnect();

    console.log('\n🎉 DIAGNOSTIC TERMINÉ - TOUT FONCTIONNE (ESM) !');
    console.log('===============================================');
    console.log('✅ MySQL: Connecté');
    console.log('✅ Base calex_optic: Disponible');
    console.log('✅ Prisma: Fonctionnel');
    console.log('✅ Mode ESM: Opérationnel');
    console.log('\n💡 Redémarrez votre serveur de développement pour voir les changements !');

  } catch (error) {
    console.log('\n❌ PROBLÈME DÉTECTÉ !');
    console.log('===================');
    console.log(`🚨 Erreur: ${error.code || 'UNKNOWN'}`);
    console.log(`📝 Message: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔴 PROBLÈME: MySQL n\'est pas démarré');
      console.log('💡 SOLUTION:');
      console.log('   1. Ouvrez XAMPP Control Panel');
      console.log('   2. Démarrez MySQL (bouton "Start")');
      console.log('   3. Vérifiez que le statut soit "Running" (vert)');
      console.log('   4. Relancez ce test avec: node quick-db-test.mjs');
      
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n🔴 PROBLÈME: Accès refusé');
      console.log('💡 SOLUTION:');
      console.log('   1. Vérifiez les identifiants MySQL');
      console.log('   2. Par défaut XAMPP: user=root, password=vide');
      
    } else {
      console.log('\n🔴 PROBLÈME: Erreur inconnue');
      console.log('💡 SOLUTIONS:');
      console.log('   1. Redémarrez XAMPP complètement');
      console.log('   2. Vérifiez que le port 3306 est libre');
      console.log('   3. Consultez les logs XAMPP');
    }
    
    console.log('\n🛠️  AIDE RAPIDE (ESM):');
    console.log('   - XAMPP MySQL doit être en cours d\'exécution');
    console.log('   - Port: 3306');
    console.log('   - User: root');
    console.log('   - Password: (vide par défaut)');
    console.log('   - phpMyAdmin: http://localhost/phpmyadmin');
    console.log('   - Scripts ESM: utilisez les fichiers .mjs');
  }
}

// Exécuter uniquement si le script est lancé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  quickTest().then(() => process.exit(0)).catch(() => process.exit(1));
}

export default quickTest;
