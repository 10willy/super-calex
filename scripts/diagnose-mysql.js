#!/usr/bin/env node

/**
 * Script de diagnostic MySQL pour CALEX'OPTIC
 * Vérifie et configure la connexion à votre base de données MySQL
 */

import { PrismaClient } from '@prisma/client';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

class MySQLDiagnostic {
  constructor() {
    this.prisma = new PrismaClient();
    this.dbConfig = {
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '', // XAMPP par défaut
      database: 'calex_optic'
    };
  }

  async run() {
    console.log('🔍 DIAGNOSTIC MYSQL POUR CALEX\'OPTIC');
    console.log('=====================================\n');

    await this.checkEnvironment();
    await this.testConnection();
    await this.checkDatabase();
    await this.testPrisma();
    await this.provideSolutions();
  }

  async checkEnvironment() {
    console.log('📋 1. Vérification de l\'environnement...');
    
    // Vérifier le fichier .env
    const envPath = path.join(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      const databaseUrl = envContent.match(/DATABASE_URL="([^"]+)"/);
      if (databaseUrl) {
        console.log('✅ Fichier .env trouvé');
        console.log(`📄 DATABASE_URL: ${databaseUrl[1]}`);
      } else {
        console.log('❌ DATABASE_URL non trouvé dans .env');
      }
    } else {
      console.log('❌ Fichier .env non trouvé');
    }

    // Vérifier les variables d'environnement
    console.log(`🌍 NODE_ENV: ${process.env.NODE_ENV || 'non défini'}`);
    console.log('');
  }

  async testConnection() {
    console.log('🔌 2. Test de connexion MySQL...');
    
    try {
      // Test connexion de base
      const connection = await mysql.createConnection({
        host: this.dbConfig.host,
        port: this.dbConfig.port,
        user: this.dbConfig.user,
        password: this.dbConfig.password
      });

      console.log('✅ Connexion MySQL réussie');
      
      // Tester les privilèges
      const [rows] = await connection.execute('SHOW DATABASES');
      console.log(`📊 ${rows.length} base(s) de données accessible(s)`);
      
      await connection.end();
      
    } catch (error) {
      console.log('❌ Échec de connexion MySQL');
      console.log(`🚨 Erreur: ${error.message}`);
      
      if (error.code === 'ECONNREFUSED') {
        console.log('💡 Solution: Démarrez XAMPP MySQL');
      } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        console.log('💡 Solution: Vérifiez les identifiants MySQL');
      }
    }
    console.log('');
  }

  async checkDatabase() {
    console.log('🗄️  3. Vérification de la base de données...');
    
    try {
      const connection = await mysql.createConnection({
        host: this.dbConfig.host,
        port: this.dbConfig.port,
        user: this.dbConfig.user,
        password: this.dbConfig.password
      });

      // Vérifier si la base de données existe
      const [databases] = await connection.execute(
        'SHOW DATABASES LIKE ?', 
        [this.dbConfig.database]
      );

      if (databases.length > 0) {
        console.log('✅ Base de données "calex_optic" trouvée');
        
        // Compter les tables
        await connection.execute(`USE \`${this.dbConfig.database}\``);
        const [tables] = await connection.execute('SHOW TABLES');
        console.log(`📊 ${tables.length} table(s) dans la base de données`);
        
        if (tables.length > 0) {
          console.log('📋 Tables existantes:');
          tables.forEach(table => {
            console.log(`   - ${Object.values(table)[0]}`);
          });
        }
        
      } else {
        console.log('❌ Base de données "calex_optic" non trouvée');
        console.log('💡 Création de la base de données...');
        
        await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${this.dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        console.log('✅ Base de données "calex_optic" créée');
      }

      await connection.end();
      
    } catch (error) {
      console.log('❌ Erreur lors de la vérification de la base de données');
      console.log(`🚨 Erreur: ${error.message}`);
    }
    console.log('');
  }

  async testPrisma() {
    console.log('🔧 4. Test de Prisma ORM...');
    
    try {
      // Tenter une connexion Prisma
      await this.prisma.$connect();
      console.log('✅ Prisma connecté avec succès');
      
      // Tester une requête simple
      const result = await this.prisma.$queryRaw`SELECT 1 as test`;
      console.log('✅ Requête de test réussie');
      
      await this.prisma.$disconnect();
      
    } catch (error) {
      console.log('❌ Échec de connexion Prisma');
      console.log(`���� Erreur: ${error.message}`);
      
      if (error.code === 'P1001') {
        console.log('💡 Solution: Vérifiez que MySQL est démarré');
      }
    }
    console.log('');
  }

  async provideSolutions() {
    console.log('💡 5. Solutions recommandées...');
    console.log('');
    
    console.log('🔧 Pour résoudre les problèmes de connexion:');
    console.log('');
    
    console.log('📋 ÉTAPE 1: Démarrer XAMPP MySQL');
    console.log('   1. Ouvrez XAMPP Control Panel');
    console.log('   2. Cliquez sur "Start" à côté de MySQL');
    console.log('   3. Vérifiez que MySQL affiche "Running" (vert)');
    console.log('');
    
    console.log('📋 ÉTAPE 2: Vérifier phpMyAdmin');
    console.log('   1. Ouvrez: http://localhost/phpmyadmin');
    console.log('   2. Connectez-vous (user: root, pas de mot de passe)');
    console.log('   3. Créez la base "calex_optic" si elle n\'existe pas');
    console.log('');
    
    console.log('📋 ÉTAPE 3: Migrer le schéma Prisma');
    console.log('   1. Exécutez: npx prisma generate');
    console.log('   2. Exécutez: npx prisma migrate dev --name init');
    console.log('   3. Exécutez: npm run dev');
    console.log('');
    
    console.log('📋 ÉTAPE 4: Vérifier la connexion');
    console.log('   1. Visitez: http://localhost:8080/api/ping');
    console.log('   2. Vérifiez que "database": "up"');
    console.log('   3. Créez un nouvel utilisateur pour tester');
    console.log('');
    
    console.log('🚨 Si les problèmes persistent:');
    console.log('   - Vérifiez le port MySQL (3306 par défaut)');
    console.log('   - Redémarrez XAMPP complètement');
    console.log('   - Vérifiez les logs MySQL dans XAMPP');
    console.log('');
    
    console.log('✅ Une fois MySQL connecté, vos données seront persistantes!');
  }

  async cleanup() {
    try {
      await this.prisma.$disconnect();
    } catch (error) {
      // Ignorer les erreurs de déconnexion
    }
  }
}

// Exécuter le diagnostic
async function main() {
  const diagnostic = new MySQLDiagnostic();
  
  try {
    await diagnostic.run();
  } catch (error) {
    console.error('❌ Erreur lors du diagnostic:', error.message);
  } finally {
    await diagnostic.cleanup();
    process.exit(0);
  }
}

// Gérer les interruptions
process.on('SIGINT', async () => {
  console.log('\n🔄 Interruption du diagnostic...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Arrêt du diagnostic...');
  process.exit(0);
});

if (require.main === module) {
  main();
}

module.exports = MySQLDiagnostic;
