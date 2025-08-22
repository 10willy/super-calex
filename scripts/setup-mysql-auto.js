#!/usr/bin/env node

/**
 * Script automatique de configuration MySQL pour CALEX'OPTIC
 * Configure automatiquement la base de données dès que MySQL devient disponible
 */

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

class MySQLAutoSetup {
  constructor() {
    this.prisma = new PrismaClient();
    this.maxRetries = 10;
    this.retryDelay = 5000; // 5 secondes
  }

  async waitForMySQL() {
    console.log('🔍 Attente de la disponibilité de MySQL...');
    
    for (let i = 0; i < this.maxRetries; i++) {
      try {
        await this.prisma.$connect();
        await this.prisma.$queryRaw`SELECT 1`;
        console.log('✅ MySQL est maintenant disponible!');
        return true;
      } catch (error) {
        console.log(`⏳ Tentative ${i + 1}/${this.maxRetries}: MySQL non disponible, nouvelle tentative dans ${this.retryDelay/1000}s...`);
        
        if (i < this.maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        }
      } finally {
        try {
          await this.prisma.$disconnect();
        } catch (e) {
          // Ignorer les erreurs de déconnexion
        }
      }
    }
    
    return false;
  }

  async setupDatabase() {
    console.log('🏗️ Configuration de la base de données...');
    
    try {
      // Générer le client Prisma
      console.log('📦 Génération du client Prisma...');
      execSync('npx prisma generate', { stdio: 'inherit' });
      
      // Appliquer les migrations
      console.log('🔄 Application des migrations...');
      execSync('npx prisma migrate deploy', { stdio: 'inherit' });
      
      // Vérifier la base de données
      await this.prisma.$connect();
      const users = await this.prisma.user.count();
      console.log(`📊 Base de données configurée avec ${users} utilisateur(s)`);
      
      console.log('');
      console.log('🎉 CONFIGURATION TERMINÉE!');
      console.log('✅ Votre base de données MySQL est maintenant opérationnelle');
      console.log('✅ Toutes les nouvelles données seront sauvegardées de façon permanente');
      console.log('');
      console.log('🔗 Liens utiles:');
      console.log('   - Application: http://localhost:8080');
      console.log('   - phpMyAdmin: http://localhost/phpmyadmin');
      console.log('   - API Status: http://localhost:8080/api/ping');
      
    } catch (error) {
      console.error('❌ Erreur lors de la configuration:', error.message);
      throw error;
    } finally {
      await this.prisma.$disconnect();
    }
  }

  async run() {
    console.log('🚀 CONFIGURATION AUTOMATIQUE MYSQL - CALEX\'OPTIC');
    console.log('================================================');
    console.log('');
    console.log('📋 Ce script va:');
    console.log('   1. Attendre que MySQL soit disponible');
    console.log('   2. Configurer automatiquement la base de données');
    console.log('   3. Appliquer les migrations Prisma');
    console.log('');
    console.log('💡 Assurez-vous que XAMPP MySQL est démarré');
    console.log('');

    // Attendre MySQL
    const isAvailable = await this.waitForMySQL();
    
    if (!isAvailable) {
      console.log('');
      console.log('❌ ÉCHEC: MySQL n\'est pas devenu disponible');
      console.log('');
      console.log('🔧 Solutions à essayer:');
      console.log('   1. Vérifiez que XAMPP est installé');
      console.log('   2. Démarrez XAMPP Control Panel');
      console.log('   3. Cliquez "Start" à côté de MySQL');
      console.log('   4. Vérifiez le port 3306 (netstat -an | find "3306")');
      console.log('   5. Consultez les logs XAMPP');
      console.log('');
      return false;
    }
    
    // Configurer la base de données
    try {
      await this.setupDatabase();
      return true;
    } catch (error) {
      console.log('');
      console.log('❌ ÉCHEC de la configuration automatique');
      console.log('');
      console.log('🔧 Solutions manuelles:');
      console.log('   1. Exécutez: npx prisma generate');
      console.log('   2. Exécutez: npx prisma migrate dev --name init');
      console.log('   3. Redémarrez le serveur: npm run dev');
      console.log('');
      return false;
    }
  }
}

// Fonction utilitaire pour détecter les changements de statut MySQL
async function monitorMySQL() {
  const setup = new MySQLAutoSetup();
  
  console.log('🔍 SURVEILLANCE MYSQL EN CONTINU');
  console.log('=================================');
  console.log('Ctrl+C pour arrêter');
  console.log('');
  
  let wasConnected = false;
  
  while (true) {
    try {
      await setup.prisma.$connect();
      await setup.prisma.$queryRaw`SELECT 1`;
      
      if (!wasConnected) {
        console.log('✅ MySQL détecté! Lancement de la configuration...');
        await setup.setupDatabase();
        wasConnected = true;
      }
      
      console.log('🟢 MySQL opérationnel -', new Date().toLocaleTimeString());
      
    } catch (error) {
      if (wasConnected) {
        console.log('🔴 MySQL déconnecté -', new Date().toLocaleTimeString());
        wasConnected = false;
      } else {
        console.log('⚪ MySQL non disponible -', new Date().toLocaleTimeString());
      }
    } finally {
      try {
        await setup.prisma.$disconnect();
      } catch (e) {
        // Ignorer
      }
    }
    
    await new Promise(resolve => setTimeout(resolve, 10000)); // Vérifier toutes les 10 secondes
  }
}

// Gestion des arguments de ligne de commande
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'monitor') {
    await monitorMySQL();
  } else {
    const setup = new MySQLAutoSetup();
    const success = await setup.run();
    process.exit(success ? 0 : 1);
  }
}

// Gestion des interruptions
process.on('SIGINT', () => {
  console.log('\n🔄 Arrêt de la surveillance MySQL...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🔄 Arrêt de la surveillance MySQL...');
  process.exit(0);
});

if (require.main === module) {
  main().catch(error => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });
}

module.exports = MySQLAutoSetup;
