#!/usr/bin/env node

/**
 * Test spécifique pour diagnostiquer pourquoi les prescriptions 
 * ne s'affichent pas dans le Workshop (ESM)
 */

import { PrismaClient } from '@prisma/client';

async function testWorkshopPrescriptions() {
  console.log('🔍 TEST PRESCRIPTIONS WORKSHOP - CALEX\'OPTIC (ESM)');
  console.log('==================================================\n');

  const prisma = new PrismaClient();

  try {
    // Test 1: Connexion Base de Données
    console.log('📊 1. Test de connexion à la base...');
    
    await prisma.$connect();
    console.log('✅ Prisma connecté');

    // Test 2: Vérifier les tables
    console.log('\n📋 2. Vérification des tables...');
    
    try {
      const prescriptions = await prisma.prescription.findMany({
        take: 5,
        include: {
          patient: true,
          consultation: true
        }
      });
      console.log(`✅ Table prescriptions: ${prescriptions.length} enregistrement(s)`);
      
      const patients = await prisma.patient.findMany({ take: 5 });
      console.log(`✅ Table patients: ${patients.length} enregistrement(s)`);
      
      const consultations = await prisma.consultation.findMany({ take: 5 });
      console.log(`✅ Table consultations: ${consultations.length} enregistrement(s)`);

    } catch (tableError) {
      console.log('❌ Erreur d\'accès aux tables:', tableError.message);
      
      if (tableError.code === 'P2021') {
        console.log('🔧 Les tables n\'existent pas - Migration nécessaire');
        return false;
      }
    }

    // Test 3: Simuler l'appel API du Workshop
    console.log('\n🌐 3. Test de l\'endpoint /api/prescriptions...');
    
    try {
      // Simuler la requête que fait le Workshop
      const prescriptionsWithDetails = await prisma.prescription.findMany({
        include: {
          consultation: {
            include: {
              patient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                  dateOfBirth: true,
                  city: true,
                  salesRepId: true,
                  salesRep: {
                    select: {
                      firstName: true,
                      lastName: true
                    }
                  }
                }
              },
              doctor: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          },
          lensOrders: {
            select: {
              id: true,
              cost: true,
              status: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      console.log(`✅ Requête prescriptions réussie: ${prescriptionsWithDetails.length} résultat(s)`);
      
      if (prescriptionsWithDetails.length > 0) {
        console.log('\n📝 Exemple de prescription trouvée:');
        const sample = prescriptionsWithDetails[0];
        console.log(`   - ID: ${sample.id}`);
        console.log(`   - Patient: ${sample.consultation?.patient?.firstName} ${sample.consultation?.patient?.lastName}`);
        console.log(`   - Téléphone: ${sample.consultation?.patient?.phone || 'N/A'}`);
        console.log(`   - Date consultation: ${sample.consultation?.date || 'N/A'}`);
        console.log(`   - Docteur: ${sample.consultation?.doctor?.firstName || 'N/A'} ${sample.consultation?.doctor?.lastName || ''}`);
        console.log(`   - Commandes existantes: ${sample.lensOrders?.length || 0}`);
      } else {
        console.log('⚠️  Aucune prescription trouvée dans la base');
      }

    } catch (apiError) {
      console.log('❌ Erreur de requête API:', apiError.message);
    }

    // Test 4: Vérifier la structure attendue par le Workshop
    console.log('\n🔧 4. Vérification de la structure Workshop...');
    
    if (prescriptionsWithDetails.length > 0) {
      const sample = prescriptionsWithDetails[0];
      const requiredFields = [
        'id', 'rightEye', 'leftEye', 'frameType', 'lensType'
      ];
      
      const missingFields = requiredFields.filter(field => !sample[field]);
      
      if (missingFields.length === 0) {
        console.log('✅ Structure prescription correcte');
      } else {
        console.log(`⚠️  Champs manquants: ${missingFields.join(', ')}`);
      }
      
      // Vérifier les données des yeux
      if (sample.rightEye && sample.leftEye) {
        console.log('✅ Données des yeux présentes');
      } else {
        console.log('⚠️  Données des yeux manquantes');
      }
    }

    await prisma.$disconnect();

    // Test 5: Recommandations
    console.log('\n💡 5. Recommandations (ESM)...');
    
    if (prescriptionsWithDetails.length === 0) {
      console.log('🔧 ACTIONS REQUISES:');
      console.log('   1. Créer des données de test avec: node setup-complete-application.mjs');
      console.log('   2. Ajouter des patients');
      console.log('   3. Créer des consultations');
      console.log('   4. Ajouter des prescriptions');
    } else {
      console.log('✅ Les prescriptions existent en base');
      console.log('✅ Le Workshop devrait pouvoir les afficher');
      console.log('✅ Mode ESM configuré correctement');
      console.log('\n🔄 Si le problème persiste:');
      console.log('   1. Redémarrez le serveur de développement');
      console.log('   2. Vérifiez les logs du navigateur (F12)');
      console.log('   3. Testez l\'endpoint: http://localhost:8080/api/prescriptions');
    }

    return true;

  } catch (error) {
    console.log('\n❌ ERREUR GLOBALE (ESM)');
    console.log('=======================');
    console.log(`🚨 Type: ${error.code || 'UNKNOWN'}`);
    console.log(`📝 Message: ${error.message}`);
    
    if (error.code === 'P1001') {
      console.log('\n🔴 PROBLÈME: Base de données non accessible');
      console.log('💡 SOLUTION:');
      console.log('   1. Démarrez MySQL (XAMPP)');
      console.log('   2. Vérifiez la base "calex_optic"');
      console.log('   3. Exécutez: npx prisma migrate dev');
      
    } else if (error.code === 'P2021') {
      console.log('\n🔴 PROBLÈME: Tables manquantes');
      console.log('💡 SOLUTION:');
      console.log('   1. Exécutez: npx prisma migrate dev --name init');
      console.log('   2. Ou: npx prisma migrate reset');
      
    } else {
      console.log('\n🔴 PROBLÈME: Erreur inconnue');
      console.log('💡 SOLUTIONS:');
      console.log('   1. Vérifiez les logs MySQL');
      console.log('   2. Redémarrez XAMPP');
      console.log('   3. Vérifiez le fichier .env');
    }
    
    console.log('\n📝 SPÉCIFIQUE ESM:');
    console.log('   - Scripts utilisent import/export');
    console.log('   - Fichiers .mjs pour Node.js');
    console.log('   - "type": "module" dans package.json ✅');
    
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// Script de création de données de test
async function createTestData() {
  console.log('\n🎯 CRÉATION DE DONNÉES DE TEST (ESM)');
  console.log('===================================');
  
  const prisma = new PrismaClient();
  
  try {
    await prisma.$connect();
    
    // Créer un utilisateur docteur si pas existant
    const doctor = await prisma.user.upsert({
      where: { email: 'docteur@calexoptic.com' },
      update: {},
      create: {
        email: 'docteur@calexoptic.com',
        firstName: 'Dr. Jean',
        lastName: 'MARTIN',
        role: 'DOCTOR',
        isActive: true
      }
    });
    
    // Créer un commercial si pas existant
    const commercial = await prisma.user.upsert({
      where: { email: 'commercial@calexoptic.com' },
      update: {},
      create: {
        email: 'commercial@calexoptic.com',
        firstName: 'Marie',
        lastName: 'DUPONT',
        role: 'COMMERCIAL',
        isActive: true
      }
    });
    
    // Créer des patients de test
    const patient1 = await prisma.patient.upsert({
      where: { phone: '+237 691 23 45 67' },
      update: {},
      create: {
        firstName: 'Pierre',
        lastName: 'MBALLA',
        phone: '+237 691 23 45 67',
        email: 'pierre.mballa@email.com',
        dateOfBirth: new Date('1985-03-15'),
        city: 'YAOUNDÉ',
        salesRepId: commercial.id,
        insuranceInfo: {
          company: 'CNPS',
          membershipNumber: 'CNPS123456',
          isActive: true
        }
      }
    });
    
    // Créer une consultation
    const consultation = await prisma.consultation.create({
      data: {
        patientId: patient1.id,
        doctorId: doctor.id,
        date: new Date(),
        medicalNotes: 'Examen de routine - Myopie légère détectée',
        status: 'COMPLETED'
      }
    });
    
    // Créer une prescription
    const prescription = await prisma.prescription.create({
      data: {
        consultationId: consultation.id,
        rightEye: {
          sphere: -1.25,
          cylinder: -0.50,
          axis: 90,
          addition: 0
        },
        leftEye: {
          sphere: -1.50,
          cylinder: -0.25,
          axis: 85,
          addition: 0
        },
        frameType: 'unifocal',
        lensType: 'anti-reflet',
        specialNotes: 'Adaptation progressive recommandée'
      }
    });
    
    console.log('✅ Données de test créées (ESM):');
    console.log(`   - Docteur: ${doctor.firstName} ${doctor.lastName}`);
    console.log(`   - Commercial: ${commercial.firstName} ${commercial.lastName}`);
    console.log(`   - Patient: ${patient1.firstName} ${patient1.lastName}`);
    console.log(`   - Consultation: ${consultation.id}`);
    console.log(`   - Prescription: ${prescription.id}`);
    
    await prisma.$disconnect();
    
  } catch (error) {
    console.log('❌ Erreur lors de la création des données:', error.message);
    await prisma.$disconnect();
  }
}

// Lancer les tests
async function main() {
  const success = await testWorkshopPrescriptions();
  
  if (!success) {
    console.log('\n🔧 Créer des données de test ? Exécutez: node setup-complete-application.mjs');
  }
}

// Exécuter uniquement si le script est lancé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(() => process.exit(0)).catch(() => process.exit(1));
}

export { testWorkshopPrescriptions, createTestData };
