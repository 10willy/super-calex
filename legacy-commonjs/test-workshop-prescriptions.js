#!/usr/bin/env node

/**
 * Test spécifique pour diagnostiquer pourquoi les prescriptions 
 * ne s'affichent pas dans le Workshop
 */

import { PrismaClient } from '@prisma/client';

async function testWorkshopPrescriptions() {
  console.log('🔍 TEST PRESCRIPTIONS WORKSHOP - CALEX\'OPTIC');
  console.log('=============================================\n');

  const prisma = new PrismaClient();

  try {
    // Test 1: Connexion Base de Données
    console.log('📊 1. Test de connexion à la base...');
    await prisma.$connect();
    console.log('✅ Prisma connecté');

    // Test 2: Vérifier les tables
    console.log('\n📋 2. Vérification des tables...');
    let prescriptionsWithDetails = [];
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
      prescriptionsWithDetails = await prisma.prescription.findMany({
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
          consultation: {
            select: {
              id: true,
              date: true,
              medicalNotes: true,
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
        orderBy: { createdAt: 'desc' }
      });

      console.log(`✅ Requête prescriptions réussie: ${prescriptionsWithDetails.length} résultat(s)`);

      if (prescriptionsWithDetails.length > 0) {
        const sample = prescriptionsWithDetails[0];
        console.log('\n📝 Exemple de prescription trouvée:');
        console.log(`   - ID: ${sample.id}`);
        console.log(`   - Patient: ${sample.patient?.firstName} ${sample.patient?.lastName}`);
        console.log(`   - Téléphone: ${sample.patient?.phone || 'N/A'}`);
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
      const requiredFields = ['id', 'rightEye', 'leftEye', 'frameType', 'lensType'];
      const missingFields = requiredFields.filter(field => !sample[field]);
      if (missingFields.length === 0) {
        console.log('✅ Structure prescription correcte');
      } else {
        console.log(`⚠️  Champs manquants: ${missingFields.join(', ')}`);
      }
      if (sample.rightEye && sample.leftEye) {
        console.log('✅ Données des yeux présentes');
      } else {
        console.log('⚠️  Données des yeux manquantes');
      }
    }

    await prisma.$disconnect();

    // Test 5: Recommandations
    console.log('\n💡 5. Recommandations...');
    if (prescriptionsWithDetails.length === 0) {
      console.log('🔧 ACTIONS REQUISES:');
      console.log('   1. Créer des données de test');
      console.log('   2. Ajouter des patients');
      console.log('   3. Créer des consultations');
      console.log('   4. Ajouter des prescriptions');
      console.log('\n📝 Script de données de test disponible: create-test-data.js');
    } else {
      console.log('✅ Les prescriptions existent en base');
      console.log('✅ Le Workshop devrait pouvoir les afficher');
    }

    return true;

  } catch (error) {
    console.log('\n❌ ERREUR GLOBALE');
    console.log('=================');
    console.log(`🚨 Type: ${error.code || 'UNKNOWN'}`);
    console.log(`📝 Message: ${error.message}`);
    return false;
  }
}

// Script de création de données de test
async function createTestData() {
  console.log('\n🎯 CRÉATION DE DONNÉES DE TEST');
  console.log('==============================');

  const prisma = new PrismaClient();
  try {
    await prisma.$connect();

    // Création docteur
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

    // Création commercial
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

    // Patient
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
          create: {
            company: 'CNPS',
            membershipNumber: 'CNPS123456',
            isActive: true
          }
        }
      }
    });

    // Consultation
    const consultation = await prisma.consultation.create({
      data: {
        patientId: patient1.id,
        doctorId: doctor.id,
        date: new Date(),
        medicalNotes: 'Examen de routine - Myopie légère détectée',
        status: 'COMPLETED'
      }
    });

    // Prescription
    const prescription = await prisma.prescription.create({
      data: {
        consultationId: consultation.id,
        rightEye: { sphere: -1.25, cylinder: -0.5, axis: 90, addition: 0 },
        leftEye: { sphere: -1.5, cylinder: -0.25, axis: 85, addition: 0 },
        frameType: 'unifocal',
        lensType: 'anti-reflet',
        specialNotes: 'Adaptation progressive recommandée'
      }
    });

    console.log('✅ Données de test créées:');
    console.log(`   - Docteur: ${doctor.firstName} ${doctor.lastName}`);
    console.log(`   - Commercial: ${commercial.firstName} ${commercial.lastName}`);
    console.log(`   - Patient: ${patient1.firstName} ${patient1.lastName}`);
    console.log(`   - Consultation: ${consultation.id}`);
    console.log(`   - Prescription: ${prescription.id}`);

    await prisma.$disconnect();
  } catch (error) {
    console.log('❌ Erreur lors de la création des données:', error.message);
  }
}

// Lancer les tests
async function main() {
  const success = await testWorkshopPrescriptions();
  if (!success) {
    console.log('\n🔧 Voulez-vous créer des données de test ? (lancez create-test-data.js)');
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  main().then(() => process.exit(0)).catch(() => process.exit(1));
}

export { testWorkshopPrescriptions, createTestData };
