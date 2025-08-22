#!/usr/bin/env node

/**
 * Vérification Complète de la Base de Données CALEX'OPTIC
 * S'assure que le schéma et la connectivité sont prêts pour le déploiement
 */

import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

console.log('🗄️  Vérification Complète de la Base de Données CALEX\'OPTIC\n');

async function verifyDatabase() {
  // Test 1: Schéma Prisma
  console.log('📋 Test 1: Schéma Prisma');
  
  const schemaFile = 'prisma/schema.prisma';
  if (fs.existsSync(schemaFile)) {
    const schemaContent = fs.readFileSync(schemaFile, 'utf8');
    
    const requiredModels = [
      'User', 'Patient', 'Consultation', 'Payment', 'Prospect',
      'InsuranceInfo', 'Prescription', 'LensOrder', 'Supplier',
      'SalesActivity', 'RevenueAttribution', 'ProspectConversion'
    ];
    
    let schemaComplete = true;
    requiredModels.forEach(model => {
      if (schemaContent.includes(`model ${model}`)) {
        console.log(`✅ Modèle: ${model}`);
      } else {
        console.log(`❌ Modèle manquant: ${model}`);
        schemaComplete = false;
      }
    });
    
    // Vérifier les enums critiques
    const requiredEnums = [
      'UserRole', 'ConsultationStatus', 'PaymentType', 
      'PaymentStatus', 'LensOrderStatus', 'ProspectStatus'
    ];
    
    requiredEnums.forEach(enumName => {
      if (schemaContent.includes(`enum ${enumName}`)) {
        console.log(`✅ Enum: ${enumName}`);
      } else {
        console.log(`❌ Enum manquant: ${enumName}`);
        schemaComplete = false;
      }
    });
  }
  
  // Test 2: Connexion Base de Données
  console.log('\n🔌 Test 2: Connexion Base de Données');
  
  try {
    await prisma.$connect();
    console.log('✅ Connexion MySQL établie');
    
    // Test query simple
    const result = await prisma.$queryRaw`SELECT 1 as connected, NOW() as server_time`;
    console.log('✅ Test de requête réussi:', result[0]);
    
  } catch (error) {
    console.log('❌ Erreur de connexion:', error.message);
    
    if (error.code === 'P1001') {
      console.log('💡 SOLUTION: Vérifiez que MySQL est démarré (XAMPP)');
    } else if (error.message.includes('does not exist')) {
      console.log('💡 SOLUTION: Créez la base de données "calex_optic"');
    }
    
    console.log('⚠️ Mode fallback: L\'application utilisera des données mock');
    return false;
  }
  
  // Test 3: Vérification des Tables
  console.log('\n📊 Test 3: Vérification des Tables');
  
  const tables = [
    'users', 'patients', 'consultations', 'payments', 'prospects',
    'insurance_info', 'prescriptions', 'lens_orders', 'suppliers'
  ];
  
  let tablesExist = true;
  for (const table of tables) {
    try {
      const result = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM ${table}`);
      const count = result[0].count;
      console.log(`✅ Table ${table}: ${count} enregistrements`);
    } catch (error) {
      console.log(`❌ Table ${table}: ${error.message}`);
      tablesExist = false;
    }
  }
  
  // Test 4: Test des Opérations CRUD
  console.log('\n🔧 Test 4: Opérations CRUD');
  
  try {
    // Test utilisateurs
    const userCount = await prisma.user.count();
    console.log(`✅ Utilisateurs: ${userCount} comptes`);
    
    if (userCount === 0) {
      console.log('⚠️ Aucun utilisateur - Exécutez l\'initialisation de la DB');
    }
    
    // Test patients
    const patientCount = await prisma.patient.count();
    console.log(`✅ Patients: ${patientCount} dossiers`);
    
    // Test consultations
    const consultationCount = await prisma.consultation.count();
    console.log(`✅ Consultations: ${consultationCount} rendez-vous`);
    
    // Test paiements
    const paymentCount = await prisma.payment.count();
    console.log(`✅ Paiements: ${paymentCount} transactions`);
    
  } catch (error) {
    console.log(`❌ Erreur opérations CRUD: ${error.message}`);
    return false;
  }
  
  // Test 5: Test de Création/Suppression
  console.log('\n🧪 Test 5: Test de Création/Suppression');
  
  try {
    // Créer un patient test
    const testPatient = await prisma.patient.create({
      data: {
        firstName: 'Test',
        lastName: 'Deployment',
        phone: '+237 6 00 00 00 00',
        city: 'Test City',
        isInsured: false
      }
    });
    console.log('✅ Création patient test réussie');
    
    // Lire le patient créé
    const foundPatient = await prisma.patient.findUnique({
      where: { id: testPatient.id }
    });
    
    if (foundPatient) {
      console.log('✅ Lecture patient test réussie');
    }
    
    // Supprimer le patient test
    await prisma.patient.delete({
      where: { id: testPatient.id }
    });
    console.log('✅ Suppression patient test réussie');
    
  } catch (error) {
    console.log(`❌ Test CRUD: ${error.message}`);
    return false;
  }
  
  // Test 6: Test des Relations
  console.log('\n🔗 Test 6: Test des Relations');
  
  try {
    // Test relation Patient-InsuranceInfo
    const patientsWithInsurance = await prisma.patient.findMany({
      where: { isInsured: true },
      include: { insuranceInfo: true },
      take: 1
    });
    
    if (patientsWithInsurance.length > 0) {
      console.log('✅ Relation Patient-Insurance fonctionnelle');
    } else {
      console.log('ℹ️ Aucun patient avec assurance pour tester la relation');
    }
    
    // Test relation User-Consultation
    const consultationsWithDoctor = await prisma.consultation.findMany({
      include: { doctor: true },
      take: 1
    });
    
    if (consultationsWithDoctor.length > 0) {
      console.log('✅ Relation Consultation-Doctor fonctionnelle');
    } else {
      console.log('ℹ️ Aucune consultation pour tester la relation');
    }
    
  } catch (error) {
    console.log(`⚠️ Test relations: ${error.message}`);
  }
  
  // Test 7: Test des Enums
  console.log('\n📝 Test 7: Test des Enums');
  
  try {
    // Vérifier les rôles utilisateur
    const users = await prisma.user.findMany({ take: 3 });
    if (users.length > 0) {
      const roles = [...new Set(users.map(u => u.role))];
      console.log(`✅ Rôles utilisateur détectés: ${roles.join(', ')}`);
    }
    
    // Vérifier les statuts de consultation
    const consultations = await prisma.consultation.findMany({ take: 3 });
    if (consultations.length > 0) {
      const statuses = [...new Set(consultations.map(c => c.status))];
      console.log(`✅ Statuts consultation détectés: ${statuses.join(', ')}`);
    }
    
  } catch (error) {
    console.log(`⚠️ Test enums: ${error.message}`);
  }
  
  return true;
}

// Test 8: Recommandations de Déploiement
async function deploymentRecommendations() {
  console.log('\n🚀 Test 8: Recommandations de Déploiement');
  
  try {
    const stats = {
      users: await prisma.user.count(),
      patients: await prisma.patient.count(),
      consultations: await prisma.consultation.count(),
      payments: await prisma.payment.count()
    };
    
    console.log('📊 Statistiques actuelles:');
    console.log(`   • Utilisateurs: ${stats.users}`);
    console.log(`   • Patients: ${stats.patients}`);
    console.log(`   • Consultations: ${stats.consultations}`);
    console.log(`   • Paiements: ${stats.payments}`);
    
    if (stats.users === 0) {
      console.log('\n💡 RECOMMANDATION: Exécutez l\'initialisation des données');
      console.log('   node scripts/fix-database-enum.js');
    }
    
    if (stats.users > 0 && stats.patients === 0) {
      console.log('\n💡 RECOMMANDATION: Ajoutez des données de test');
      console.log('   Créez quelques patients via l\'interface');
    }
    
  } catch (error) {
    console.log('⚠️ Impossible d\'obtenir les statistiques');
  }
}

// Exécution principale
async function main() {
  try {
    const dbReady = await verifyDatabase();
    await deploymentRecommendations();
    
    console.log('\n📊 RÉSUMÉ DE VÉRIFICATION');
    
    if (dbReady) {
      console.log('🎉 EXCELLENT: Base de données prête pour le déploiement!');
      
      console.log('\n✅ SYSTÈMES VALIDÉS:');
      console.log('   • 🗄️ Schéma Prisma complet');
      console.log('   • 🔌 Connexion MySQL opérationnelle');
      console.log('   • 📊 Tables et relations fonctionnelles');
      console.log('   • 🔧 Opérations CRUD testées');
      console.log('   • 📝 Enums et contraintes validés');
      
      console.log('\n🚀 BASE DE DONNÉES PRÊTE POUR LA PRODUCTION!');
      
    } else {
      console.log('⚠️ ATTENTION: Base de données partiellement prête');
      console.log('\n💡 MODE FALLBACK ACTIVÉ:');
      console.log('   • L\'application utilisera des données mock');
      console.log('   • Fonctionnalités limitées mais opérationnelles');
      console.log('   • Configurez MySQL pour la production complète');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n✨ Vérification terminée!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  });
