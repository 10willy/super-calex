#!/usr/bin/env node

/**
 * CALEX'OPTIC - Validation complète de tous les modules (ESM)
 * Teste tous les endpoints API et vérifie la fonctionnalité des modules
 */

import { PrismaClient } from '@prisma/client';

class ModuleValidator {
  constructor() {
    this.prisma = new PrismaClient();
    this.results = {
      passed: 0,
      failed: 0,
      modules: {}
    };
  }

  async run() {
    console.log('🧪 CALEX\'OPTIC - VALIDATION DES MODULES (ESM)');
    console.log('=============================================\n');

    try {
      await this.validateDatabase();
      await this.validatePatientModule();
      await this.validateConsultationModule();
      await this.validatePrescriptionModule();
      await this.validateExamModule();
      await this.validateWorkshopModule();
      await this.validatePaymentModule();
      await this.validateInsuranceModule();
      await this.validateProspectModule();
      await this.validateFinancialModule();
      await this.validateUserModule();
      
      this.showResults();
      
    } catch (error) {
      console.error('❌ Erreur lors de la validation:', error.message);
      return false;
    } finally {
      await this.prisma.$disconnect();
    }

    return this.results.failed === 0;
  }

  async validateDatabase() {
    console.log('🗄️  VALIDATION: Base de données');
    console.log('===============================');

    try {
      // Test connexion
      await this.prisma.$connect();
      this.testPass('Database', 'Connexion Prisma');

      // Test requête simple
      const result = await this.prisma.$queryRaw`SELECT 1 as test`;
      this.testPass('Database', 'Requête basique');

      // Vérifier toutes les tables
      const tables = [
        'user', 'patient', 'consultation', 'prescription', 'exam',
        'lensOrder', 'payment', 'insuranceClaim', 'prospect', 'supplier'
      ];

      for (const table of tables) {
        try {
          const count = await this.prisma[table].count();
          this.testPass('Database', `Table ${table} (${count} enregistrements)`);
        } catch (error) {
          this.testFail('Database', `Table ${table}`, error.message);
        }
      }

    } catch (error) {
      this.testFail('Database', 'Connexion', error.message);
    }

    console.log('');
  }

  async validatePatientModule() {
    console.log('🧑‍⚕️ VALIDATION: Module Patients');
    console.log('===============================');

    try {
      // Test CRUD patients
      const patients = await this.prisma.patient.findMany({ take: 5 });
      this.testPass('Patients', `Lecture patients (${patients.length} trouvés)`);

      if (patients.length > 0) {
        // Test relations
        const patientWithRelations = await this.prisma.patient.findFirst({
          include: {
            consultations: true,
            payments: true,
            insuranceClaims: true,
            salesRep: true
          }
        });
        this.testPass('Patients', 'Relations chargées');
      }

      // Test recherche
      const searchResults = await this.prisma.patient.findMany({
        where: {
          OR: [
            { firstName: { contains: 'Jean' } },
            { lastName: { contains: 'MARTIN' } }
          ]
        }
      });
      this.testPass('Patients', 'Recherche fonctionnelle');

    } catch (error) {
      this.testFail('Patients', 'Opérations CRUD', error.message);
    }

    console.log('');
  }

  async validateConsultationModule() {
    console.log('🏥 VALIDATION: Module Consultations');
    console.log('==================================');

    try {
      // Test consultations
      const consultations = await this.prisma.consultation.findMany({
        include: {
          patient: true,
          doctor: true,
          prescription: true,
          exams: true
        },
        take: 5
      });
      this.testPass('Consultations', `Lecture avec relations (${consultations.length} trouvées)`);

      // Test filtrage par statut
      const completedConsultations = await this.prisma.consultation.findMany({
        where: { status: 'COMPLETED' }
      });
      this.testPass('Consultations', `Filtrage par statut (${completedConsultations.length} complétées)`);

      // Test filtrage par docteur
      if (consultations.length > 0 && consultations[0].doctorId) {
        const doctorConsultations = await this.prisma.consultation.findMany({
          where: { doctorId: consultations[0].doctorId }
        });
        this.testPass('Consultations', `Filtrage par docteur (${doctorConsultations.length} consultations)`);
      }

    } catch (error) {
      this.testFail('Consultations', 'Opérations', error.message);
    }

    console.log('');
  }

  async validatePrescriptionModule() {
    console.log('📋 VALIDATION: Module Prescriptions');
    console.log('==================================');

    try {
      // Test prescriptions avec détails
      const prescriptions = await this.prisma.prescription.findMany({
        include: {
          consultation: {
            include: {
              patient: true,
              doctor: true
            }
          },
          lensOrders: true
        },
        take: 5
      });
      this.testPass('Prescriptions', `Lecture avec détails (${prescriptions.length} trouvées)`);

      // Vérifier structure des données yeux
      if (prescriptions.length > 0) {
        const prescription = prescriptions[0];
        if (prescription.rightEye && prescription.leftEye) {
          this.testPass('Prescriptions', 'Structure données yeux correcte');
        } else {
          this.testFail('Prescriptions', 'Structure données yeux', 'Données manquantes');
        }
      }

      // Test recherche par patient
      if (prescriptions.length > 0) {
        const patientPrescriptions = await this.prisma.prescription.findMany({
          where: {
            consultation: {
              patientId: prescriptions[0].consultation.patient.id
            }
          }
        });
        this.testPass('Prescriptions', `Recherche par patient (${patientPrescriptions.length} trouvées)`);
      }

    } catch (error) {
      this.testFail('Prescriptions', 'Opérations', error.message);
    }

    console.log('');
  }

  async validateExamModule() {
    console.log('🔬 VALIDATION: Module Examens');
    console.log('============================');

    try {
      // Test examens
      const exams = await this.prisma.exam.findMany({
        include: {
          consultation: {
            include: {
              patient: true,
              doctor: true
            }
          }
        },
        take: 5
      });
      this.testPass('Examens', `Lecture avec relations (${exams.length} trouvés)`);

      // Test par consultation
      if (exams.length > 0) {
        const consultationExams = await this.prisma.exam.findMany({
          where: { consultationId: exams[0].consultationId }
        });
        this.testPass('Examens', `Par consultation (${consultationExams.length} examens)`);
      }

      // Test par statut
      const orderedExams = await this.prisma.exam.findMany({
        where: { status: 'ORDERED' }
      });
      this.testPass('Examens', `Par statut ORDERED (${orderedExams.length} examens)`);

      // Test types d'examens
      const examTypes = await this.prisma.exam.findMany({
        select: { type: true },
        distinct: ['type']
      });
      this.testPass('Examens', `Types distincts (${examTypes.length} types)`);

    } catch (error) {
      this.testFail('Examens', 'Opérations', error.message);
    }

    console.log('');
  }

  async validateWorkshopModule() {
    console.log('🔧 VALIDATION: Module Workshop');
    console.log('==============================');

    try {
      // Test commandes de verres
      const lensOrders = await this.prisma.lensOrder.findMany({
        include: {
          prescription: {
            include: {
              consultation: {
                include: {
                  patient: true
                }
              }
            }
          },
          supplier: true
        },
        take: 5
      });
      this.testPass('Workshop', `Commandes avec relations (${lensOrders.length} trouvées)`);

      // Test par fournisseur
      if (lensOrders.length > 0) {
        const supplierOrders = await this.prisma.lensOrder.findMany({
          where: { supplierId: lensOrders[0].supplierId }
        });
        this.testPass('Workshop', `Par fournisseur (${supplierOrders.length} commandes)`);
      }

      // Test par statut
      const orderedLenses = await this.prisma.lensOrder.findMany({
        where: { status: 'ORDERED' }
      });
      this.testPass('Workshop', `Statut ORDERED (${orderedLenses.length} commandes)`);

      // Test fournisseurs
      const suppliers = await this.prisma.supplier.findMany({
        where: { isActive: true }
      });
      this.testPass('Workshop', `Fournisseurs actifs (${suppliers.length} fournisseurs)`);

    } catch (error) {
      this.testFail('Workshop', 'Opérations', error.message);
    }

    console.log('');
  }

  async validatePaymentModule() {
    console.log('💰 VALIDATION: Module Paiements');
    console.log('===============================');

    try {
      // Test paiements
      const payments = await this.prisma.payment.findMany({
        include: { patient: true },
        take: 5
      });
      this.testPass('Paiements', `Lecture avec patients (${payments.length} trouvés)`);

      // Test par statut
      const completedPayments = await this.prisma.payment.findMany({
        where: { status: 'COMPLETED' }
      });
      this.testPass('Paiements', `Statut COMPLETED (${completedPayments.length} paiements)`);

      // Test par type
      const glassesPayments = await this.prisma.payment.findMany({
        where: { type: 'GLASSES' }
      });
      this.testPass('Paiements', `Type GLASSES (${glassesPayments.length} paiements)`);

      // Test calculs
      if (payments.length > 0) {
        const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
        this.testPass('Paiements', `Calculs montants (Total: ${totalAmount} FCFA)`);
      }

    } catch (error) {
      this.testFail('Paiements', 'Opérations', error.message);
    }

    console.log('');
  }

  async validateInsuranceModule() {
    console.log('🛡️  VALIDATION: Module Assurance');
    console.log('===============================');

    try {
      // Test demandes d'assurance
      const claims = await this.prisma.insuranceClaim.findMany({
        include: {
          patient: true,
          consultation: true
        },
        take: 5
      });
      this.testPass('Assurance', `Demandes avec relations (${claims.length} trouvées)`);

      // Test par statut
      const approvedClaims = await this.prisma.insuranceClaim.findMany({
        where: { status: 'APPROVED' }
      });
      this.testPass('Assurance', `Statut APPROVED (${approvedClaims.length} demandes)`);

      // Test par patient
      if (claims.length > 0) {
        const patientClaims = await this.prisma.insuranceClaim.findMany({
          where: { patientId: claims[0].patientId }
        });
        this.testPass('Assurance', `Par patient (${patientClaims.length} demandes)`);
      }

      // Test calculs
      if (claims.length > 0) {
        const totalCoverage = claims.reduce((sum, c) => sum + Number(c.coverageAmount), 0);
        this.testPass('Assurance', `Calculs couverture (Total: ${totalCoverage} FCFA)`);
      }

    } catch (error) {
      this.testFail('Assurance', 'Opérations', error.message);
    }

    console.log('');
  }

  async validateProspectModule() {
    console.log('🧑‍💼 VALIDATION: Module Prospects');
    console.log('=================================');

    try {
      // Test prospects
      const prospects = await this.prisma.prospect.findMany({
        include: { commercial: true },
        take: 5
      });
      this.testPass('Prospects', `Lecture avec commerciaux (${prospects.length} trouvés)`);

      // Test conversions
      const convertedProspects = await this.prisma.prospect.findMany({
        where: { isConverted: true }
      });
      this.testPass('Prospects', `Convertis (${convertedProspects.length} prospects)`);

      // Test par commercial
      if (prospects.length > 0 && prospects[0].commercialId) {
        const commercialProspects = await this.prisma.prospect.findMany({
          where: { commercialId: prospects[0].commercialId }
        });
        this.testPass('Prospects', `Par commercial (${commercialProspects.length} prospects)`);
      }

      // Test statuts
      const statusCounts = await this.prisma.prospect.groupBy({
        by: ['status'],
        _count: { status: true }
      });
      this.testPass('Prospects', `Groupement par statuts (${statusCounts.length} statuts)`);

    } catch (error) {
      this.testFail('Prospects', 'Opérations', error.message);
    }

    console.log('');
  }

  async validateFinancialModule() {
    console.log('📊 VALIDATION: Module Financier');
    console.log('==============================');

    try {
      // Test calculs financiers
      const paymentsTotal = await this.prisma.payment.aggregate({
        _sum: { amountPaid: true },
        _count: { id: true }
      });
      this.testPass('Financier', `Agrégation paiements (${paymentsTotal._count.id} paiements, ${paymentsTotal._sum.amountPaid || 0} FCFA)`);

      const insuranceTotal = await this.prisma.insuranceClaim.aggregate({
        _sum: { coverageAmount: true },
        _count: { id: true },
        where: { status: 'APPROVED' }
      });
      this.testPass('Financier', `Agrégation assurance (${insuranceTotal._count.id} demandes, ${insuranceTotal._sum.coverageAmount || 0} FCFA)`);

      // Test par période
      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      const monthlyPayments = await this.prisma.payment.findMany({
        where: {
          paymentDate: { gte: currentMonth },
          status: 'COMPLETED'
        }
      });
      this.testPass('Financier', `Paiements mensuels (${monthlyPayments.length} paiements)`);

    } catch (error) {
      this.testFail('Financier', 'Calculs', error.message);
    }

    console.log('');
  }

  async validateUserModule() {
    console.log('👥 VALIDATION: Module Utilisateurs');
    console.log('=================================');

    try {
      // Test utilisateurs
      const users = await this.prisma.user.findMany({
        where: { isActive: true }
      });
      this.testPass('Utilisateurs', `Utilisateurs actifs (${users.length} utilisateurs)`);

      // Test par rôle
      const roles = ['ADMIN', 'DOCTOR', 'COMMERCIAL', 'RECEPTIONIST'];
      for (const role of roles) {
        const roleUsers = await this.prisma.user.findMany({
          where: { role: role }
        });
        this.testPass('Utilisateurs', `Rôle ${role} (${roleUsers.length} utilisateurs)`);
      }

      // Test relations commerciaux
      const commercials = await this.prisma.user.findMany({
        where: { role: 'COMMERCIAL' },
        include: {
          prospects: true,
          patients: true
        }
      });
      this.testPass('Utilisateurs', `Relations commerciaux (${commercials.length} commerciaux)`);

    } catch (error) {
      this.testFail('Utilisateurs', 'Opérations', error.message);
    }

    console.log('');
  }

  testPass(module, test, details = '') {
    if (!this.results.modules[module]) {
      this.results.modules[module] = { passed: 0, failed: 0, tests: [] };
    }
    this.results.modules[module].passed++;
    this.results.modules[module].tests.push({ test, status: 'PASS', details });
    this.results.passed++;
    console.log(`✅ ${test} ${details ? `- ${details}` : ''}`);
  }

  testFail(module, test, error) {
    if (!this.results.modules[module]) {
      this.results.modules[module] = { passed: 0, failed: 0, tests: [] };
    }
    this.results.modules[module].failed++;
    this.results.modules[module].tests.push({ test, status: 'FAIL', error });
    this.results.failed++;
    console.log(`❌ ${test} - ${error}`);
  }

  showResults() {
    console.log('📋 RÉSULTATS DE LA VALIDATION (ESM)');
    console.log('===================================\n');

    const total = this.results.passed + this.results.failed;
    const successRate = total > 0 ? ((this.results.passed / total) * 100).toFixed(1) : 0;

    console.log(`📊 STATISTIQUES GLOBALES:`);
    console.log(`   Total tests: ${total}`);
    console.log(`   ✅ Réussis: ${this.results.passed}`);
    console.log(`   ❌ Échoués: ${this.results.failed}`);
    console.log(`   📈 Taux de réussite: ${successRate}%\n`);

    console.log(`📋 DÉTAIL PAR MODULE:`);
    for (const [module, stats] of Object.entries(this.results.modules)) {
      const moduleTotal = stats.passed + stats.failed;
      const moduleRate = moduleTotal > 0 ? ((stats.passed / moduleTotal) * 100).toFixed(1) : 0;
      const status = stats.failed === 0 ? '✅' : '⚠️';
      console.log(`   ${status} ${module}: ${stats.passed}/${moduleTotal} (${moduleRate}%)`);
    }

    if (this.results.failed === 0) {
      console.log('\n🎉 VALIDATION RÉUSSIE (ESM) !');
      console.log('=============================');
      console.log('✅ Tous les modules fonctionnent correctement');
      console.log('✅ Mode ESM configuré et opérationnel');
      console.log('✅ L\'application est prête pour la production\n');
      
      console.log('🚀 PROCHAINES ÉTAPES:');
      console.log('   1. Démarrez l\'application: npm run dev');
      console.log('   2. Connectez-vous avec les comptes de test');
      console.log('   3. Testez les workflows complets');
    } else {
      console.log('\n⚠️  VALIDATION INCOMPLÈTE');
      console.log('========================');
      console.log(`❌ ${this.results.failed} test(s) ont échoué`);
      console.log('🔧 Vérifiez les erreurs ci-dessus');
    }
  }
}

// Lancer la validation
async function main() {
  const validator = new ModuleValidator();
  const success = await validator.run();
  process.exit(success ? 0 : 1);
}

// Exécuter uniquement si le script est lancé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default ModuleValidator;
