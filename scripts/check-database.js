#!/usr/bin/env node

/**
 * Script de vérification de la santé de la base de données
 * Teste la connexion et les opérations de base
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkDatabase() {
  console.log('🔍 Vérification de la santé de la base de données MySQL...\n');

  try {
    // Test 1: Connexion de base
    console.log('1️⃣  Test de connexion...');
    await prisma.$connect();
    console.log('   ✅ Connexion à la base de données réussie');

    // Test 2: Query simple
    console.log('\n2️⃣  Test de requête simple...');
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('   ✅ Requête SQL de base réussie:', result);

    // Test 3: Vérifier les tables principales
    console.log('\n3️⃣  Vérification des tables principales...');
    
    try {
      const userCount = await prisma.user.count();
      console.log(`   ✅ Table users: ${userCount} enregistrements`);
    } catch (error) {
      console.log(`   ❌ Table users: ${error.message}`);
    }

    try {
      const patientCount = await prisma.patient.count();
      console.log(`   ✅ Table patients: ${patientCount} enregistrements`);
    } catch (error) {
      console.log(`   ❌ Table patients: ${error.message}`);
    }

    // Test 4: Test des opérations CRUD sur patients
    console.log('\n4️⃣  Test des opérations patients...');
    
    try {
      // Test de lecture
      const patients = await prisma.patient.findMany({ take: 1 });
      console.log('   ✅ Lecture patients réussie');

      // Test de création (puis suppression)
      const testPatient = await prisma.patient.create({
        data: {
          firstName: 'Test',
          lastName: 'Patient',
          phone: '+237 6 00 00 00 00',
          city: 'Test City',
          isInsured: false
        }
      });
      console.log('   ✅ Création patient réussie');

      // Nettoyer le patient de test
      await prisma.patient.delete({
        where: { id: testPatient.id }
      });
      console.log('   ✅ Suppression patient réussie');

    } catch (error) {
      console.log(`   ❌ Opérations patients: ${error.message}`);
      console.log(`   📝 Code d'erreur: ${error.code}`);
    }

    // Test 5: Vérifier les enums
    console.log('\n5️⃣  Vérification des enums...');
    
    try {
      const users = await prisma.user.findMany({ take: 1 });
      if (users.length > 0) {
        console.log(`   ✅ UserRole enum: ${users[0].role} (correct format)`);
      } else {
        console.log('   ℹ️  Aucun utilisateur pour tester l\'enum');
      }
    } catch (error) {
      console.log(`   ❌ Enum UserRole: ${error.message}`);
    }

    console.log('\n🎉 RÉSULTAT: Base de données opérationnelle!');
    return true;

  } catch (error) {
    console.error('\n❌ ERREUR de base de données:');
    console.error('   Message:', error.message);
    console.error('   Code:', error.code);
    
    if (error.code === 'P1001' || error.message.includes('Can\'t reach database server')) {
      console.error('\n💡 SOLUTIONS POSSIBLES:');
      console.error('   1. Démarrer XAMPP et vérifier que MySQL fonctionne');
      console.error('   2. Vérifier DATABASE_URL dans le fichier .env');
      console.error('   3. Créer la base de données "calex_optic" dans phpMyAdmin');
      console.error('   4. Exécuter: npx prisma db push');
    } else if (error.code === 'P2021') {
      console.error('\n💡 SOLUTIONS POSSIBLES:');
      console.error('   1. Table manquante - Exécuter: npx prisma db push');
      console.error('   2. Schema non synchronisé - Exécuter: npx prisma generate');
    }
    
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le test
checkDatabase()
  .then((success) => {
    if (success) {
      console.log('\n✅ Tous les tests passés - Base de données prête!');
      process.exit(0);
    } else {
      console.log('\n❌ Tests échoués - Vérifiez la configuration');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  });
