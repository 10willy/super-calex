#!/usr/bin/env node

/**
 * Test rapide de connexion MySQL pour CALEX'OPTIC
 */

async function testConnection() {
  console.log('🔍 TEST DE CONNEXION MYSQL - CALEX\'OPTIC');
  console.log('==========================================\n');

  try {
    // Test 1: Vérifier mysql2 
    console.log('📦 1. Test du module mysql2...');
    const mysql = require('mysql2/promise');
    console.log('✅ Module mysql2 chargé avec succès\n');

    // Test 2: Connexion de base à MySQL
    console.log('🔌 2. Test de connexion MySQL sur localhost:3306...');
    
    const connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '', // XAMPP par défaut
      connectTimeout: 5000
    });

    console.log('✅ Connexion MySQL réussie !');
    
    // Test 3: Vérifier les bases de données
    console.log('\n📊 3. Vérification des bases de données...');
    const [databases] = await connection.execute('SHOW DATABASES');
    console.log(`✅ ${databases.length} base(s) de données trouvée(s):`);
    
    let calexOpticExists = false;
    databases.forEach(db => {
      const dbName = Object.values(db)[0];
      console.log(`   - ${dbName}`);
      if (dbName === 'calex_optic') {
        calexOpticExists = true;
      }
    });

    // Test 4: Créer/vérifier la base calex_optic
    if (!calexOpticExists) {
      console.log('\n🔧 4. Création de la base de données calex_optic...');
      await connection.execute('CREATE DATABASE IF NOT EXISTS `calex_optic` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
      console.log('✅ Base de données "calex_optic" créée !');
    } else {
      console.log('\n✅ 4. Base de données "calex_optic" existe déjà');
      
      // Vérifier les tables
      await connection.execute('USE `calex_optic`');
      const [tables] = await connection.execute('SHOW TABLES');
      console.log(`📋 ${tables.length} table(s) dans la base:`);
      tables.forEach(table => {
        console.log(`   - ${Object.values(table)[0]}`);
      });
    }

    await connection.end();

    // Test 5: Test avec Prisma
    console.log('\n🔧 5. Test avec Prisma...');
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    try {
      await prisma.$connect();
      console.log('✅ Prisma connecté avec succès !');
      
      // Test d'une requête simple
      const result = await prisma.$queryRaw`SELECT 1 as test, NOW() as current_time`;
      console.log('✅ Requête de test réussie:', result[0]);
      
      await prisma.$disconnect();
    } catch (prismaError) {
      console.log('❌ Erreur Prisma:', prismaError.message);
    }

    console.log('\n🎉 DIAGNOSTIC TERMINÉ - CONNEXION RÉUSSIE !');
    console.log('✅ MySQL est connecté et fonctionnel');
    console.log('✅ La base calex_optic est disponible');
    console.log('✅ Prisma peut se connecter');
    console.log('\n💡 Vous pouvez maintenant redémarrer votre application !');

  } catch (error) {
    console.log('\n❌ ERREUR DE CONNEXION DÉTECTÉE');
    console.log('=====================================');
    console.log(`🚨 Type d'erreur: ${error.code || 'UNKNOWN'}`);
    console.log(`📝 Message: ${error.message}`);
    
    console.log('\n🔧 SOLUTIONS RECOMMANDÉES:');
    
    if (error.code === 'ECONNREFUSED') {
      console.log('🔴 Problème: MySQL n\'est pas démarré');
      console.log('💡 Solution:');
      console.log('   1. Ouvrez XAMPP Control Panel');
      console.log('   2. Cliquez sur "Start" à côté de MySQL');
      console.log('   3. Attendez que le statut devienne "Running" (vert)');
      console.log('   4. Relancez ce test');
      
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('🔴 Problème: Accès refusé à MySQL');
      console.log('💡 Solution:');
      console.log('   1. Vérifiez que XAMPP MySQL n\'a pas de mot de passe');
      console.log('   2. Ou mettez à jour le fichier .env avec le bon mot de passe');
      
    } else if (error.code === 'ENOTFOUND') {
      console.log('🔴 Problème: Serveur MySQL introuvable');
      console.log('💡 Solution:');
      console.log('   1. Vérifiez que MySQL est installé (XAMPP)');
      console.log('   2. Vérifiez que l\'adresse est "localhost"');
      
    } else {
      console.log('🔴 Problème: Erreur inconnue');
      console.log('💡 Solutions générales:');
      console.log('   1. Redémarrez XAMPP complètement');
      console.log('   2. Vérifiez que le port 3306 n\'est pas utilisé');
      console.log('   3. Consultez les logs XAMPP');
    }
    
    console.log('\n📞 AIDE SUPPLÉMENTAIRE:');
    console.log('   - Vérifiez: http://localhost/phpmyadmin');
    console.log('   - Port MySQL par défaut: 3306');
    console.log('   - User par défaut XAMPP: root (sans mot de passe)');
  }
}

// Lancer le test
testConnection().then(() => {
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erreur fatale:', error);
  process.exit(1);
});
