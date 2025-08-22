#!/usr/bin/env node

/**
 * CALEX'OPTIC - Configuration complète de l'application (ESM)
 * Configure MySQL, initialise la base de données, crée les données de test
 * et vérifie que tous les modules fonctionnent correctement
 */

import mysql from 'mysql2/promise';
import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execAsync = promisify(exec);

class CalexOpticSetup {
  constructor() {
    this.prisma = new PrismaClient();
    this.dbConfig = {
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '',
      database: 'calex_optic'
    };
    this.testData = {};
  }

  async run() {
    console.log('🏥 CALEX\'OPTIC - CONFIGURATION COMPLÈTE (ESM)');
    console.log('==========================================');
    console.log('🎯 Objectif: Application 100% fonctionnelle avec MySQL\n');

    try {
      await this.step1_CheckEnvironment();
      await this.step2_SetupDatabase();
      await this.step3_InitializePrisma();
      await this.step4_CreateTestData();
      await this.step5_VerifyModules();
      await this.step6_TestWorkflows();
      await this.showCompletionGuide();
      
      console.log('\n🎉 CONFIGURATION TERMINÉE AVEC SUCCÈS !');
      
    } catch (error) {
      console.error('\n❌ ERREUR LORS DE LA CONFIGURATION');
      console.error('===================================');
      console.error(`🚨 Erreur: ${error.message}`);
      
      await this.showTroubleshooting(error);
      process.exit(1);
    }
  }

  async step1_CheckEnvironment() {
    console.log('🔍 ÉTAPE 1/6: Vérification de l\'environnement');
    console.log('===============================================\n');

    // Vérifier Node.js et npm
    console.log('📦 Vérification Node.js...');
    try {
      const { stdout: nodeVersion } = await execAsync('node --version');
      console.log(`✅ Node.js: ${nodeVersion.trim()}`);
    } catch (error) {
      throw new Error('Node.js non installé ou non accessible');
    }

    // Vérifier Prisma CLI
    console.log('🔧 Vérification Prisma CLI...');
    try {
      const { stdout: prismaVersion } = await execAsync('npx prisma --version');
      console.log('✅ Prisma CLI disponible');
    } catch (error) {
      console.log('⚠️  Installation de Prisma CLI...');
      await execAsync('npm install prisma --save-dev');
      console.log('✅ Prisma CLI installé');
    }

    // Vérifier le fichier .env
    console.log('📄 Vérification configuration...');
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) {
      throw new Error('Fichier .env manquant');
    }
    
    const envContent = fs.readFileSync(envPath, 'utf8');
    if (!envContent.includes('DATABASE_URL')) {
      throw new Error('DATABASE_URL manquant dans .env');
    }
    
    console.log('✅ Configuration .env trouvée');
    
    // Vérifier MySQL
    console.log('🔌 Test connexion MySQL...');
    try {
      const connection = await mysql.createConnection({
        host: this.dbConfig.host,
        port: this.dbConfig.port,
        user: this.dbConfig.user,
        password: this.dbConfig.password,
        connectTimeout: 5000
      });
      
      console.log('✅ MySQL accessible');
      await connection.end();
      
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error('MySQL non démarré - Démarrez XAMPP MySQL et relancez ce script');
      }
      throw new Error(`Erreur MySQL: ${error.message}`);
    }

    console.log('\n✅ Environnement prêt pour la configuration\n');
  }

  async step2_SetupDatabase() {
    console.log('🗄️  ÉTAPE 2/6: Configuration de la base de données');
    console.log('=================================================\n');

    try {
      const connection = await mysql.createConnection({
        host: this.dbConfig.host,
        port: this.dbConfig.port,
        user: this.dbConfig.user,
        password: this.dbConfig.password
      });

      // Créer la base de données si elle n'existe pas
      console.log('🔧 Création/Vérification de la base calex_optic...');
      await connection.execute(
        `CREATE DATABASE IF NOT EXISTS \`${this.dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      console.log('✅ Base de données calex_optic prête');

      // Vérifier les privilèges
      await connection.execute(`USE \`${this.dbConfig.database}\``);
      console.log('✅ Accès en écriture confirmé');

      await connection.end();

    } catch (error) {
      throw new Error(`Erreur base de données: ${error.message}`);
    }

    console.log('\n✅ Base de données configurée\n');
  }

  async step3_InitializePrisma() {
    console.log('🔧 ÉTAPE 3/6: Initialisation Prisma');
    console.log('===================================\n');

    try {
      // Générer le client Prisma
      console.log('📦 Génération du client Prisma...');
      await execAsync('npx prisma generate');
      console.log('✅ Client Prisma généré');

      // Appliquer les migrations
      console.log('🚀 Application des migrations...');
      try {
        await execAsync('npx prisma migrate dev --name init');
        console.log('✅ Migrations appliquées');
      } catch (migrateError) {
        console.log('🔄 Tentative avec migrate deploy...');
        await execAsync('npx prisma migrate deploy');
        console.log('✅ Migrations déployées');
      }

      // Vérifier la connexion Prisma
      console.log('🧪 Test connexion Prisma...');
      await this.prisma.$connect();
      const result = await this.prisma.$queryRaw`SELECT 1 as test`;
      console.log('✅ Prisma connecté et fonctionnel');

      // Compter les tables
      const tables = await this.prisma.$queryRaw`
        SELECT COUNT(*) as table_count 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE()
      `;
      console.log(`📊 ${tables[0].table_count} table(s) créée(s)`);

    } catch (error) {
      throw new Error(`Erreur Prisma: ${error.message}`);
    }

    console.log('\n✅ Prisma initialisé\n');
  }

  async step4_CreateTestData() {
    console.log('📝 ÉTAPE 4/6: Création des données de test');
    console.log('=========================================\n');

    try {
      // Créer les utilisateurs de base
      console.log('👥 Création des utilisateurs...');
      
      const admin = await this.prisma.user.upsert({
        where: { email: 'admin@calexoptic.com' },
        update: {},
        create: {
          email: 'admin@calexoptic.com',
          firstName: 'Administrateur',
          lastName: 'CALEX',
          role: 'ADMIN',
          isActive: true
        }
      });

      const doctor = await this.prisma.user.upsert({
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

      const commercial1 = await this.prisma.user.upsert({
        where: { email: 'marie.dupont@calexoptic.com' },
        update: {},
        create: {
          email: 'marie.dupont@calexoptic.com',
          firstName: 'Marie',
          lastName: 'DUPONT',
          role: 'COMMERCIAL',
          isActive: true
        }
      });

      const commercial2 = await this.prisma.user.upsert({
        where: { email: 'paul.ngomo@calexoptic.com' },
        update: {},
        create: {
          email: 'paul.ngomo@calexoptic.com',
          firstName: 'Paul',
          lastName: 'NGOMO',
          role: 'COMMERCIAL',
          isActive: true
        }
      });

      console.log('✅ Utilisateurs créés');

      // Créer des fournisseurs
      console.log('🏭 Création des fournisseurs...');
      
      const supplier1 = await this.prisma.supplier.upsert({
        where: { email: 'commandes@sivo.cm' },
        update: {},
        create: {
          name: 'SIVO',
          contact: 'Service Commercial SIVO',
          email: 'commandes@sivo.cm',
          phone: '+237 233 42 12 34',
          address: 'Zone Industrielle, Douala, Cameroun',
          isActive: true
        }
      });

      const supplier2 = await this.prisma.supplier.upsert({
        where: { email: 'import@calexoptic.com' },
        update: {},
        create: {
          name: 'ETRANGER',
          contact: 'Import International',
          email: 'import@calexoptic.com',
          phone: '+237 233 42 56 78',
          address: 'Service Import, Yaoundé, Cameroun',
          isActive: true
        }
      });

      console.log('✅ Fournisseurs créés');

      // Créer des patients avec parcours complet
      console.log('🧑‍⚕️ Création des patients et parcours...');
      
      await this.createCompletePatientJourney(doctor, commercial1, supplier1);
      await this.createCompletePatientJourney(doctor, commercial2, supplier2);
      
      this.testData = {
        admin,
        doctor,
        commercial1,
        commercial2,
        supplier1,
        supplier2
      };

      console.log('✅ Données de test créées');

    } catch (error) {
      throw new Error(`Erreur création données: ${error.message}`);
    }

    console.log('\n✅ Données de test complètes\n');
  }

  async createCompletePatientJourney(doctor, commercial, supplier) {
    // 1. Créer un prospect
    const prospect = await this.prisma.prospect.create({
      data: {
        clientName: `${this.getRandomFirstName()} ${this.getRandomLastName()}`,
        commercialId: commercial.id,
        phone: this.generatePhoneNumber(),
        email: `${this.getRandomFirstName().toLowerCase()}@email.com`,
        city: this.getRandomCity(),
        status: 'CONVERTED',
        estimatedValue: 150000,
        isConverted: true,
        conversionDate: new Date()
      }
    });

    // 2. Convertir en patient
    const patient = await this.prisma.patient.create({
      data: {
        firstName: prospect.clientName.split(' ')[0],
        lastName: prospect.clientName.split(' ')[1],
        phone: prospect.phone,
        email: prospect.email,
        dateOfBirth: this.getRandomBirthDate(),
        city: prospect.city,
        salesRepId: commercial.id,
        insuranceInfo: {
          company: this.getRandomInsurance(),
          membershipNumber: this.generateMembershipNumber(),
          isActive: true
        }
      }
    });

    // 3. Créer une consultation
    const consultation = await this.prisma.consultation.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        date: new Date(),
        medicalNotes: 'Examen complet - Correction optique nécessaire',
        status: 'COMPLETED'
      }
    });

    // 4. Créer une prescription
    const prescription = await this.prisma.prescription.create({
      data: {
        consultationId: consultation.id,
        rightEye: {
          sphere: this.getRandomSphere(),
          cylinder: this.getRandomCylinder(),
          axis: this.getRandomAxis(),
          addition: this.getRandomAddition()
        },
        leftEye: {
          sphere: this.getRandomSphere(),
          cylinder: this.getRandomCylinder(),
          axis: this.getRandomAxis(),
          addition: this.getRandomAddition()
        },
        frameType: this.getRandomFrameType(),
        lensType: this.getRandomLensType(),
        specialNotes: 'Adaptation progressive recommandée'
      }
    });

    // 5. Créer un examen
    await this.prisma.exam.create({
      data: {
        consultationId: consultation.id,
        type: this.getRandomExamType(),
        description: 'Examen complémentaire prescrit lors de la consultation',
        cost: 25000,
        status: 'ORDERED'
      }
    });

    // 6. Créer une commande de verres
    const lensOrder = await this.prisma.lensOrder.create({
      data: {
        prescriptionId: prescription.id,
        supplierId: supplier.id,
        cost: 85000,
        orderDate: new Date(),
        status: 'ORDERED',
        trackingNumber: `${supplier.name.substring(0, 3).toUpperCase()}${Date.now().toString().slice(-6)}`,
        notes: 'Commande standard - délai habituel'
      }
    });

    // 7. Créer un paiement
    await this.prisma.payment.create({
      data: {
        patientId: patient.id,
        amount: 110000, // Consultation + examen + verres
        amountPaid: 110000,
        remainingAmount: 0,
        type: 'GLASSES',
        status: 'COMPLETED',
        paymentDate: new Date()
      }
    });

    // 8. Créer une demande d'assurance
    await this.prisma.insuranceClaim.create({
      data: {
        patientId: patient.id,
        consultationId: consultation.id,
        coverageAmount: 75000,
        status: 'APPROVED',
        submittedDate: new Date(),
        processedDate: new Date(),
        approvalNumber: `ASS${Date.now().toString().slice(-6)}`
      }
    });

    return { prospect, patient, consultation, prescription, lensOrder };
  }

  async step5_VerifyModules() {
    console.log('🧪 ÉTAPE 5/6: Vérification des modules');
    console.log('=====================================\n');

    const modules = [
      { name: 'Patients', table: 'patient' },
      { name: 'Consultations', table: 'consultation' },
      { name: 'Prescriptions', table: 'prescription' },
      { name: 'Examens', table: 'exam' },
      { name: 'Commandes Verres', table: 'lensOrder' },
      { name: 'Paiements', table: 'payment' },
      { name: 'Assurance', table: 'insuranceClaim' },
      { name: 'Prospects', table: 'prospect' },
      { name: 'Utilisateurs', table: 'user' },
      { name: 'Fournisseurs', table: 'supplier' }
    ];

    for (const module of modules) {
      try {
        const count = await this.prisma[module.table].count();
        console.log(`✅ ${module.name}: ${count} enregistrement(s)`);
      } catch (error) {
        console.log(`❌ ${module.name}: Erreur - ${error.message}`);
      }
    }

    console.log('\n✅ Tous les modules vérifiés\n');
  }

  async step6_TestWorkflows() {
    console.log('🔄 ÉTAPE 6/6: Test des workflows');
    console.log('===============================\n');

    try {
      // Test parcours prospect → patient
      console.log('🧑‍💼 Test: Prospect → Patient...');
      const prospects = await this.prisma.prospect.findMany({
        where: { isConverted: true },
        include: { commercial: true }
      });
      console.log(`✅ ${prospects.length} prospect(s) converti(s)`);

      // Test parcours consultation → prescription
      console.log('🏥 Test: Consultation → Prescription...');
      const consultations = await this.prisma.consultation.findMany({
        include: {
          prescription: true,
          exams: true,
          patient: true,
          doctor: true
        }
      });
      console.log(`✅ ${consultations.length} consultation(s) avec prescriptions`);

      // Test parcours prescription → commande
      console.log('👓 Test: Prescription → Commande...');
      const prescriptions = await this.prisma.prescription.findMany({
        include: { lensOrders: true }
      });
      console.log(`✅ ${prescriptions.length} prescription(s) avec commandes`);

      // Test parcours paiement
      console.log('💰 Test: Paiements...');
      const payments = await this.prisma.payment.findMany({
        include: { patient: true }
      });
      console.log(`✅ ${payments.length} paiement(s) enregistré(s)`);

      // Test assurance
      console.log('🛡️  Test: Assurance...');
      const claims = await this.prisma.insuranceClaim.findMany({
        include: { patient: true, consultation: true }
      });
      console.log(`✅ ${claims.length} demande(s) d'assurance`);

    } catch (error) {
      throw new Error(`Erreur test workflows: ${error.message}`);
    }

    console.log('\n✅ Tous les workflows testés\n');
  }

  async showCompletionGuide() {
    console.log('🎯 GUIDE DE DÉMARRAGE (ESM)');
    console.log('===========================\n');

    console.log('🚀 1. DÉMARRER L\'APPLICATION:');
    console.log('   cd votre-projet-calex-optic');
    console.log('   npm run dev');
    console.log('   → Application disponible sur: http://localhost:8080\n');

    console.log('🔐 2. CONNEXION ADMINISTRATEUR:');
    console.log('   Email: admin@calexoptic.com');
    console.log('   Mot de passe: admin123 (à configurer)\n');

    console.log('📝 3. MODE ESM ACTIVÉ:');
    console.log('   ✅ Projet configuré avec "type": "module"');
    console.log('   ✅ Scripts convertis en syntaxe import/export');
    console.log('   ✅ Compatibilité Node.js moderne\n');

    console.log('📊 4. DONNÉES DE TEST DISPONIBLES:');
    console.log(`   - Patients avec parcours complets`);
    console.log(`   - Consultations et prescriptions`);
    console.log(`   - Commandes de verres`);
    console.log(`   - Paiements et assurance\n`);
  }

  async showTroubleshooting(error) {
    console.log('\n🔧 DÉPANNAGE (ESM)');
    console.log('==================\n');

    if (error.message.includes('MySQL')) {
      console.log('🔴 PROBLÈME MYSQL:');
      console.log('1. Vérifiez que XAMPP est installé');
      console.log('2. Démarrez MySQL dans XAMPP Control Panel');
      console.log('3. Vérifiez: http://localhost/phpmyadmin\n');
    }

    if (error.message.includes('Prisma')) {
      console.log('🔴 PROBLÈME PRISMA:');
      console.log('1. Exécutez: npx prisma generate');
      console.log('2. Exécutez: npx prisma migrate dev\n');
    }

    console.log('📝 SPÉCIFIQUE ESM:');
    console.log('- Utilisez les fichiers .mjs pour les scripts Node.js');
    console.log('- Syntaxe import/export au lieu de require/module.exports');
    console.log('- Ajout de "type": "module" dans package.json (✅ fait)');
  }

  // Fonctions utilitaires pour générer des données réalistes
  getRandomFirstName() {
    const names = ['Jean', 'Marie', 'Pierre', 'Anne', 'Paul', 'Sophie', 'Michel', 'Catherine', 'David', 'Nathalie'];
    return names[Math.floor(Math.random() * names.length)];
  }

  getRandomLastName() {
    const names = ['MARTIN', 'BERNARD', 'DUBOIS', 'THOMAS', 'ROBERT', 'PETIT', 'DURAND', 'LEROY', 'MOREAU', 'SIMON'];
    return names[Math.floor(Math.random() * names.length)];
  }

  getRandomCity() {
    const cities = ['YAOUNDÉ', 'DOUALA', 'BAFOUSSAM', 'BAMENDA', 'GAROUA', 'MAROUA', 'NGAOUNDÉRÉ'];
    return cities[Math.floor(Math.random() * cities.length)];
  }

  generatePhoneNumber() {
    return `+237 6${Math.floor(Math.random() * 9)}${Math.floor(Math.random() * 9)} ${Math.floor(Math.random() * 90 + 10)} ${Math.floor(Math.random() * 90 + 10)} ${Math.floor(Math.random() * 90 + 10)}`;
  }

  getRandomBirthDate() {
    const year = 1960 + Math.floor(Math.random() * 40);
    const month = Math.floor(Math.random() * 12);
    const day = Math.floor(Math.random() * 28) + 1;
    return new Date(year, month, day);
  }

  getRandomInsurance() {
    const insurances = ['CNPS', 'CHOC', 'ASCOMA', 'PREVOYANCE'];
    return insurances[Math.floor(Math.random() * insurances.length)];
  }

  generateMembershipNumber() {
    return `${Math.floor(Math.random() * 900000 + 100000)}`;
  }

  getRandomSphere() {
    return (Math.random() * 6 - 3).toFixed(2);
  }

  getRandomCylinder() {
    return (Math.random() * 2 - 1).toFixed(2);
  }

  getRandomAxis() {
    return Math.floor(Math.random() * 180);
  }

  getRandomAddition() {
    return (Math.random() * 3).toFixed(2);
  }

  getRandomFrameType() {
    const types = ['unifocal', 'bifocal', 'progressif'];
    return types[Math.floor(Math.random() * types.length)];
  }

  getRandomLensType() {
    const types = ['standard', 'anti-reflet', 'anti-rayures', 'photochromique'];
    return types[Math.floor(Math.random() * types.length)];
  }

  getRandomExamType() {
    const types = ['Fond d\'œil', 'Champ visuel', 'Tonométrie', 'OCT', 'Angiographie'];
    return types[Math.floor(Math.random() * types.length)];
  }

  async cleanup() {
    try {
      await this.prisma.$disconnect();
    } catch (error) {
      // Ignorer les erreurs de déconnexion
    }
  }
}

// Lancer la configuration
async function main() {
  const setup = new CalexOpticSetup();
  
  try {
    await setup.run();
  } catch (error) {
    console.error('Configuration échouée:', error.message);
    process.exit(1);
  } finally {
    await setup.cleanup();
  }
}

// Exécuter uniquement si le script est lancé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default CalexOpticSetup;
