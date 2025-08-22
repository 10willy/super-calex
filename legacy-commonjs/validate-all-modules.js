#!/usr/bin/env node

/**
 * CALEX'OPTIC - Validation complète de tous les modules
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
    console.log('🧪 CALEX\'OPTIC - VALIDATION DES MODULES');
    console.log('======================================\n');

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

  // ... toutes les méthodes de validation restent identiques ...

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
    // méthode inchangée
  }
}

// Lancer la validation
async function main() {
  const validator = new ModuleValidator();
  const success = await validator.run();
  process.exit(success ? 0 : 1);
}

// Vérification ESM pour lancer le script directement
if (process.argv[1] === new URL(import.meta.url).pathname) {
  main();
}

export default ModuleValidator;
